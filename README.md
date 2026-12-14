# 📈 Portfolio Tracker — Suivi de Portefeuille Boursier

Application moderne de suivi et d'analyse de portefeuille d'actifs financiers (actions, ETF, cryptos) construite avec **React**, **Vite**, **Express** et **Prisma (SQLite)**.

---

## ⚡ Démarrage Rapide

L'application est composée de deux parties distinctes :
1. Le **Backend API** (`server`) qui gère la base de données SQLite et les cotations boursières en direct.
2. Le **Frontend Web** (`client`) sous React & Vite.

> [!NOTE]
> Cette application utilise **React / Vite**, et **non Angular**. N'utilisez pas `ng serve`, mais `npm run dev`.

---

### Option 1 : Lancement en 1 clic ou 1 commande (Recommandé)

- **Via l'explorateur Windows** : double-cliquez sur **`Lancer-Portfolio.bat`** à la racine du projet (vous pouvez aussi en créer un raccourci sur votre Bureau). Il lance le serveur et le client dans une seule fenêtre et ouvre automatiquement **`http://localhost:5173`**.
- **Via le terminal (à la racine du projet)** :
```bash
npm run dev       # Lance le Backend (3001) et le Frontend (5173) ensemble
# ou
npm run dev:open  # Lance les deux et ouvre le navigateur automatiquement
```

---

### Option 2 : Lancement manuel (2 terminaux)

Ouvrez deux terminaux dans le dossier racine du projet :

#### Terminal 1 — Lancer le Serveur Backend (API)
```bash
cd server
npm install    # (uniquement lors de la première installation)
npm run dev
```
*Le serveur sera accessible sur : **`http://localhost:3001`***

---

#### Terminal 2 — Lancer le Client Web (Interface)
```bash
cd client
npm install    # (uniquement lors de la première installation)
npm run dev
```
*L'interface s'ouvrira sur : **`http://localhost:5173`***

---

### Option 3 : Commandes séparées depuis la racine du projet

Un fichier `package.json` à la racine vous permet également de lancer les services :

```bash
# Lancer le serveur backend
npm run dev:server

# Lancer le client frontend (dans un autre terminal)
npm run dev:client
```

---

## 🧭 Fonctionnalités de l'Application

- 📊 **Tableau de bord interactif** :
  - **Graphique Donut** (Recharts) d'allocation du portefeuille par actif.
  - **Graphique à barres** des plus-values et moins-values latentes (€) par ligne.
  - **KPIs** : valeur des positions, capital encore investi, plus-values latentes et réalisées, dividendes nets et performance cumulée.
- 💼 **Positions ouvertes** :
  - Valorisation en temps réel (Qté × Cours).
  - Poids de chaque ligne dans le portefeuille (%).
  - Bouton **"Actualiser les cours"** en un clic pour interroger le marché en direct.
  - Actions rapides **Achat** et **Vente** directement sur chaque ligne.
  - Tri multi-colonnes et barre de recherche instantanée.
- ➕ **Enregistrement de transactions** :
  - **Autocomplétion dynamique** : tapez un symbole ou un nom d'entreprise (ex. *AAPL*, *MC.PA*, *CW8.PA*...) pour récupérer automatiquement son cours en direct et son nom.
  - Transactions **achat, vente et dividende**; le dividende se saisit en montant brut avec retenues fiscales/frais.
  - Contrôle chronologique des ventes : une vente ne peut pas dépasser les titres détenus à sa date.
  - Calcul instantané du montant brut, des frais et du montant net crédité ou débité.
  - Taux de change enregistré pour chaque opération étrangère; le taux historique reste modifiable.
- 📜 **Historique des opérations** :
  - Journal complet triable et filtrable par type (*Tous*, *Achats*, *Ventes*, *Dividendes*) ou par mot-clé.
  - Modification et suppression sécurisée avec boîte de dialogue de confirmation.
- 💾 **Sauvegarde & Portabilité** :
  - Exportation complète du portefeuille au format **JSON**.
  - Importation des opérations depuis un **CSV** (modèle téléchargeable) ou restauration depuis un JSON, avec aperçu et choix entre ajout et remplacement de l'historique.

### Base de calcul

- Les achats augmentent le PRU avec les frais; les ventes réalisent un gain ou une perte selon le coût moyen des titres vendus et les frais de vente.
- La performance cumulée additionne gains/pertes réalisés, gains/pertes latents et dividendes nets, puis la rapporte au total des achats cumulés. C'est une mesure simple de suivi, pas un rendement annualisé ou pondéré par les flux (TRI/XIRR).
- La valeur affichée correspond aux positions boursières. Les liquidités du compte (dépôts, retraits et solde espèces) ne sont pas suivies.
- Pour les devises étrangères, `exchangeRate` dans le CSV signifie **nombre d'unités de devise pour 1 €**. Si ce champ manque, l'application prévient et utilise le taux actuel comme estimation.

---

## 🛠️ Stack Technique

- **Frontend** : React 18, Vite, Recharts, Lucide React, Vanilla CSS moderne (design fintech responsive avec dark mode automatique).
- **Backend** : Node.js, Express, Prisma ORM, SQLite (`dev.db`), API Quotes en direct.

### Mises à jour des dépendances
Chaque lundi à 09:00 UTC, GitHub Actions exécute `npm update` puis `npm audit fix` dans `client/` et `server/`. Une pull request est créée ou actualisée pour permettre de vérifier les changements avant leur fusion. Le workflow peut aussi être lancé manuellement depuis l’onglet **Actions**. Pour autoriser sa création de PR, activez **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests**.

---

## ❓ En cas de problème

- **Erreur "port déjà utilisé" (3001 ou 5173)** :
  Assurez-vous qu'aucun autre processus ne tourne sur ces ports ou redémarrez votre terminal.
- **Les cours ne s'actualisent pas** :
  Vérifiez que votre connexion Internet est active et que le serveur backend (`http://localhost:3001`) est bien démarré.
