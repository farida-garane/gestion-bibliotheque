// =========================
// SERVER.JS 
// =========================

const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const db = new Database('bibliotheque.db');

const PORT = 3000;

// =========================
// CONFIG
// =========================

app.use(express.json());

app.use(express.static(
  path.join(__dirname, 'frontend')
));

// =========================
// BASE DE DONNÉES
// =========================

db.exec(`

CREATE TABLE IF NOT EXISTS livres (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titre TEXT,
  auteur TEXT,
  annee_publication INTEGER,
  disponible INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS lecteurs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT,
  email TEXT
);

CREATE TABLE IF NOT EXISTS reservations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  livre_id INTEGER,
  lecteur_id INTEGER,
  date_reservation TEXT
);

`);

// =========================
// DONNÉES TEST
// =========================

const total = db.prepare(
  "SELECT COUNT(*) as nb FROM livres"
).get();

if (total.nb === 0) {

  db.prepare(`
    INSERT INTO livres
    (titre, auteur, annee_publication)
    VALUES (?, ?, ?)
  `).run(
    "Le Petit Prince",
    "Saint-Exupéry",
    1943
  );

  db.prepare(`
    INSERT INTO livres
    (titre, auteur, annee_publication)
    VALUES (?, ?, ?)
  `).run(
    "1984",
    "George Orwell",
    1949
  );

  db.prepare(`
    INSERT INTO lecteurs
    (nom, email)
    VALUES (?, ?)
  `).run(
    "Alice",
    "alice@email.com"
  );
}

// =========================
// LIVRES
// =========================

// Tous les livres

app.get('/api/livres', (req, res) => {

  const livres = db.prepare(
    "SELECT * FROM livres"
  ).all();

  res.json(livres);
});

// Ajouter livre

app.post('/api/livres', (req, res) => {

  const {
    titre,
    auteur,
    annee_publication
  } = req.body;

  db.prepare(`
    INSERT INTO livres
    (titre, auteur, annee_publication)
    VALUES (?, ?, ?)
  `).run(
    titre,
    auteur,
    annee_publication
  );

  res.json({
    message: 'Livre ajouté'
  });
});

// Supprimer livre

app.delete('/api/livres/:id', (req, res) => {

  db.prepare(`
    DELETE FROM livres
    WHERE id = ?
  `).run(req.params.id);

  res.json({
    message: 'Livre supprimé'
  });
});

// =========================
// LECTEURS
// =========================

// Tous les lecteurs

app.get('/api/lecteurs', (req, res) => {

  const lecteurs = db.prepare(
    "SELECT * FROM lecteurs"
  ).all();

  res.json(lecteurs);
});

// Ajouter lecteur

app.post('/api/lecteurs', (req, res) => {

  const { nom, email } = req.body;

  db.prepare(`
    INSERT INTO lecteurs
    (nom, email)
    VALUES (?, ?)
  `).run(nom, email);

  res.json({
    message: 'Lecteur ajouté'
  });
});

// =========================
// RÉSERVATIONS
// =========================

// Voir réservations

app.get('/api/reservations', (req, res) => {

  const reservations = db.prepare(`

    SELECT
      reservations.id,
      livres.titre as livre_titre,
      lecteurs.nom as lecteur_nom,
      reservations.date_reservation

    FROM reservations

    JOIN livres
    ON reservations.livre_id = livres.id

    JOIN lecteurs
    ON reservations.lecteur_id = lecteurs.id

  `).all();

  res.json(reservations);
});

// Réserver livre

app.post('/api/reservations', (req, res) => {

  const {
    livre_id,
    lecteur_id
  } = req.body;

  // vérifier disponibilité

  const livre = db.prepare(`
    SELECT * FROM livres
    WHERE id = ?
  `).get(livre_id);

  if (!livre.disponible) {

    return res.json({
      error: 'Livre déjà réservé'
    });
  }

  // ajouter réservation

  db.prepare(`
    INSERT INTO reservations
    (livre_id, lecteur_id, date_reservation)
    VALUES (?, ?, ?)
  `).run(
    livre_id,
    lecteur_id,
    new Date().toISOString()
  );

  // rendre indisponible

  db.prepare(`
    UPDATE livres
    SET disponible = 0
    WHERE id = ?
  `).run(livre_id);

  res.json({
    message: 'Réservation effectuée'
  });
});

// Annuler réservation

app.delete('/api/reservations/:id', (req, res) => {

  // chercher réservation

  const reservation = db.prepare(`
    SELECT * FROM reservations
    WHERE id = ?
  `).get(req.params.id);

  // supprimer réservation

  db.prepare(`
    DELETE FROM reservations
    WHERE id = ?
  `).run(req.params.id);

  // remettre livre disponible

  db.prepare(`
    UPDATE livres
    SET disponible = 1
    WHERE id = ?
  `).run(reservation.livre_id);

  res.json({
    message: 'Réservation annulée'
  });
});

// =========================
// DASHBOARD
// =========================

app.get('/api/dashboard', (req, res) => {

  const totalLivres = db.prepare(`
    SELECT COUNT(*) as total FROM livres
  `).get().total;

  const livresDispos = db.prepare(`
    SELECT COUNT(*) as total FROM livres WHERE disponible = 1
  `).get().total;

  const livresReserves = db.prepare(`
    SELECT COUNT(*) as total FROM livres WHERE disponible = 0
  `).get().total;

  const totalLecteurs = db.prepare(`
    SELECT COUNT(*) as total FROM lecteurs
  `).get().total;

  const totalReservations = db.prepare(`
    SELECT COUNT(*) as total FROM reservations
  `).get().total;

  res.json({
    totalLivres,
    livresDispos,
    livresReserves,
    totalLecteurs,
    totalReservations
  });
});

// =========================
// LANCEMENT SERVEUR
// =========================

app.listen(PORT, () => {

  console.log(`
  ==========================
  Serveur démarré
  http://localhost:${PORT}
  ==========================
  `);

});