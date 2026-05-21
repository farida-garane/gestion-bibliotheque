📚 BiblioSphere — Gestion de Bibliothèque Full Stack

BiblioSphere est une application web full stack permettant de gérer une bibliothèque complète.

Elle prend en charge :
les livres
les lecteurs
les réservations

Le projet a été réalisé dans le cadre d’un test technique pour un stage de développeur Full Stack, avec un objectif clair :
montrer un code propre, une API robuste et une bonne gestion des accès concurrents.

⚙️ Stack technique
🖥️ Backend

Node.js
Express.js

👉 Utilisé pour construire une API REST simple, rapide et bien structurée.

🗄️ Base de données

SQLite
better-sqlite3

👉 Choix d’une base légère, locale, sans serveur externe.
👉 Exécution synchrone → meilleure maîtrise des opérations critiques.

🎨 Frontend

HTML5 (sémantique)
CSS3 (Glassmorphism + Dark Mode)
JavaScript ES6 (Vanilla + Fetch API)

👉 Application SPA sans framework.
👉 Objectif : maîtriser les fondamentaux du web.

 Tests

Jest
Supertest

👉 Tests unitaires + tests d’intégration
👉 Inclut un test de concurrence (cas critique)

🚨 Gestion de la concurrence (Race Condition)
⚠️ Problème initial

Deux utilisateurs peuvent cliquer en même temps sur “réserver”.

Résultat possible :
➡️ le même livre est réservé deux fois
➡️ incohérence dans la base de données

🔐 Solution implémentée

👉 Utilisation d’une transaction SQLite atomique

const reserver = db.transaction((livreId, lecteurId) => {

    const livre = db.prepare(
        "SELECT disponible FROM livres WHERE id = ?"
    ).get(livreId);

    if (!livre) throw new Error("LIVRE_NOT_FOUND");

    if (livre.disponible === 0)
        throw new Error("LIVRE_ALREADY_RESERVED");

    db.prepare(`
        INSERT INTO reservations (livre_id, lecteur_id, date_reservation)
        VALUES (?, ?, ?)
    `).run(livreId, lecteurId, new Date().toISOString());

    db.prepare(
        "UPDATE livres SET disponible = 0 WHERE id = ?"
    ).run(livreId);
});
Pourquoi ça marche ?

✔ Atomicité (ACID) → tout ou rien
✔ Exécution synchrone → aucune interruption possible
✔ Suppression de la race condition → une seule réservation valide

📌 Fonctionnalités
📊 Dashboard
Statistiques des livres (total / disponibles / réservés)
Graphiques de répartition
Lecteurs les plus actifs
📚 Gestion des livres
Ajouter un livre
Modifier un livre
Supprimer un livre
Recherche en temps réel
Filtrage avancé
👤 Gestion des lecteurs
Ajouter un lecteur
Suivi des emprunts
Visualisation des réservations
Annulation de prêt
 Interface utilisateur
Design moderne (Glassmorphism + Dark mode)
Navigation fluide (SPA)
Notifications toast (succès / erreur)
Expérience sans rechargement
📁 Structure du projet
gestion-bibliotheque/
│
├── package.json
├── README.md
│
├── src/
│   ├── database/
│   │   ├── connection.js
│   │   ├── schema.sql
│   │   └── seed.js
│   │
│   ├── controllers/
│   │   ├── livres.js
│   │   ├── lecteurs.js
│   │   └── reservations.js
│   │
│   ├── app.js
│   │
│   └── public/
│       ├── index.html
│       ├── css/style.css
│       └── js/main.js
│
└── tests/
    └── reservations.test.js
🚀 Installation & lancement
1️⃣ Installer les dépendances
npm install
2️⃣ Initialiser la base de données
npm run seed
3️⃣ Lancer le serveur

Mode développement :

npm run dev

Mode production :

npm start

➡️ Application accessible ici :
http://localhost:3000

🧪Tests
npm test
✔️ Ce qui est testé :
API livres / lecteurs / réservations
Création de réservation
Blocage si livre indisponible
Annulation de réservation
Test de concurrence (10 requêtes simultanées)
🏁 Résultat final

✔ API REST robuste
✔ Frontend SPA fluide
✔ Gestion correcte des accès concurrents
✔ Code structuré et maintenable
✔ Tests automatisés fiables