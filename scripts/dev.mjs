import { spawn, execFile } from "node:child_process";
import process from "node:process";

const shouldOpenBrowser = process.argv.includes("--open");
const isWindows = process.platform === "win32";

const ANSI = {
  reset: "\x1b[0m",
  cyan: "\x1b[36m",
  magenta: "\x1b[35m",
  red: "\x1b[31m",
  dim: "\x1b[2m",
};

const services = [
  { name: "server", dir: "server", color: ANSI.cyan },
  { name: "client", dir: "client", color: ANSI.magenta },
];

const children = [];
let shuttingDown = false;
let browserOpened = false;

function stripAnsi(text) {
  return text.replace(/\x1b\[[0-9;]*m/g, "");
}

function openUrl(url) {
  if (browserOpened) return;
  browserOpened = true;
  console.log(`${ANSI.dim}[launcher] Ouverture du navigateur : ${url}${ANSI.reset}`);

  if (isWindows) {
    execFile(process.env.ComSpec || "cmd.exe", ["/d", "/c", "start", "", url], {
      windowsHide: true,
    });
  } else if (process.platform === "darwin") {
    execFile("open", [url]);
  } else {
    execFile("xdg-open", [url]);
  }
}

function pipePrefixed(stream, prefix, target, onLine) {
  let buffer = "";
  stream.setEncoding("utf8");
  stream.on("data", (chunk) => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      target.write(`${prefix} ${line}\n`);
      if (onLine) onLine(line);
    }
  });
  stream.on("end", () => {
    if (buffer.length > 0) {
      target.write(`${prefix} ${buffer}\n`);
      if (onLine) onLine(buffer);
      buffer = "";
    }
  });
}

function killTree(child) {
  if (!child || child.exitCode !== null || child.killed) return Promise.resolve();

  if (isWindows && child.pid) {
    return new Promise((resolve) => {
      execFile("taskkill", ["/pid", String(child.pid), "/T", "/F"], { windowsHide: true }, (err) => {
        if (err) {
          try {
            child.kill("SIGTERM");
          } catch {
            // ignore
          }
        }
        resolve();
      });
    });
  }

  child.kill("SIGTERM");
  return Promise.resolve();
}

async function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  await Promise.all(children.map(killTree));
  process.exit(exitCode);
}

for (const service of services) {
  const command = isWindows ? process.env.ComSpec || "cmd.exe" : "npm";
  const args = isWindows
    ? ["/d", "/c", "npm", "run", "dev", "--prefix", service.dir]
    : ["run", "dev", "--prefix", service.dir];

  const child = spawn(command, args, {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, FORCE_COLOR: "1" },
    windowsHide: false,
  });

  children.push(child);

  const prefix = `${service.color}[${service.name}]${ANSI.reset}`;

  pipePrefixed(child.stdout, prefix, process.stdout, (line) => {
    if (!shouldOpenBrowser || browserOpened || service.name !== "client") return;
    const clean = stripAnsi(line);
    const match = clean.match(/https?:\/\/localhost:\d+/);
    if (match) {
      openUrl(match[0]);
    }
  });

  pipePrefixed(child.stderr, prefix, process.stderr);

  child.on("error", (err) => {
    console.error(`${ANSI.red}[${service.name}] Erreur de lancement : ${err.message}${ANSI.reset}`);
    shutdown(1);
  });

  child.on("exit", (code) => {
    if (!shuttingDown) {
      console.error(
        `${ANSI.red}[${service.name}] Processus arrete (code ${code ?? 0}). Arret global...${ANSI.reset}`,
      );
      shutdown(code ?? 0);
    }
  });
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
process.on("SIGHUP", () => shutdown(0));
