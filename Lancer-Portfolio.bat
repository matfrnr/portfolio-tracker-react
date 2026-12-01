@echo off
title Portfolio Tracker - Serveur & Client
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
    echo [ERREUR] Node.js n'est pas installe ou introuvable dans le PATH.
    pause
    exit /b 1
)

if not exist "server\node_modules" (
    echo Installation des dependances du serveur...
    call npm install --prefix server
    if errorlevel 1 (
        echo [ERREUR] Echec de l'installation des dependances serveur.
        pause
        exit /b 1
    )
)

if not exist "client\node_modules" (
    echo Installation des dependances du client...
    call npm install --prefix client
    if errorlevel 1 (
        echo [ERREUR] Echec de l'installation des dependances client.
        pause
        exit /b 1
    )
)

echo Demarrage du Backend (3001) et du Frontend (5173)...
echo Fermez cette fenetre ou appuyez sur Ctrl+C pour tout arreter.
echo.

node scripts\dev.mjs --open

if errorlevel 1 (
    echo.
    echo Le lancement s'est arrete avec une erreur.
    pause
)
