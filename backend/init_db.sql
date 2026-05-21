-- init_db.sql – création des tables pour la gestion de bibliothèque
-- Ce script est exécuté automatiquement la première fois que le serveur démarre,
-- mais vous pouvez le lancer manuellement avec `sqlite3 bibliotheque.db < init_db.sql`

CREATE TABLE IF NOT EXISTS livres (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titre TEXT NOT NULL,
    auteur TEXT NOT NULL,
    annee INTEGER NOT NULL,
    disponible INTEGER DEFAULT 1 -- 1 = disponible, 0 = réservé
);

CREATE TABLE IF NOT EXISTS lecteurs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    livre_id INTEGER NOT NULL,
    lecteur_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    FOREIGN KEY(livre_id) REFERENCES livres(id) ON DELETE CASCADE,
    FOREIGN KEY(lecteur_id) REFERENCES lecteurs(id) ON DELETE CASCADE
);
