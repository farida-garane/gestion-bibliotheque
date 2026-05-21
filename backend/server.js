
const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
// Serve static files from the public frontend folder
app.use(express.static(path.join(__dirname, '..', 'public')));

// Initialise SQLite database
const db = new Database('bibliotheque.db');
db.pragma('foreign_keys = ON');

// Create tables if they don't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS livres (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titre TEXT NOT NULL,
    auteur TEXT NOT NULL,
    annee_publication INTEGER NOT NULL,
    disponible INTEGER DEFAULT 1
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
`);

// Simple seed data if empty
if (db.prepare('SELECT COUNT(*) AS c FROM livres').get().c === 0) {
  const addLivre = db.prepare('INSERT INTO livres (titre, auteur, annee_publication) VALUES (?, ?, ?)');
  addLivre.run('Le Petit Prince', 'Antoine de Saint‑Exupéry', 1943);
  addLivre.run('1984', 'George Orwell', 1949);
  const addLecteur = db.prepare('INSERT INTO lecteurs (nom, email) VALUES (?, ?)');
  addLecteur.run('Alice', 'alice@example.com');
}

// ---------- CRUD Livres ----------
app.get('/api/livres', (req, res) => {
  const rows = db.prepare('SELECT * FROM livres').all();
  res.json(rows);
});
app.post('/api/livres', (req, res) => {
  const { titre, auteur, annee_publication } = req.body;
  const info = db.prepare('INSERT INTO livres (titre, auteur, annee_publication) VALUES (?, ?, ?)').run(titre, auteur, annee_publication);
  res.status(201).json({ id: info.lastInsertRowid, titre, auteur, annee_publication, disponible: 1 });
});
app.put('/api/livres/:id', (req, res) => {
  const { id } = req.params;
  const { titre, auteur, annee_publication } = req.body;
  const info = db.prepare('UPDATE livres SET titre = ?, auteur = ?, annee_publication = ? WHERE id = ?').run(titre, auteur, annee_publication, id);
  if (info.changes === 0) return res.status(404).json({ error: 'Livre non trouvé' });
  res.json({ id, titre, auteur, annee_publication });
});
app.delete('/api/livres/:id', (req, res) => {
  const { id } = req.params;
  const info = db.prepare('DELETE FROM livres WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Livre non trouvé' });
  res.json({ message: 'Livre supprimé' });
});

// ---------- CRUD Lecteurs ----------
app.get('/api/lecteurs', (req, res) => {
  const rows = db.prepare('SELECT * FROM lecteurs').all();
  res.json(rows);
});
app.post('/api/lecteurs', (req, res) => {
  const { nom, email } = req.body;
  const info = db.prepare('INSERT INTO lecteurs (nom, email) VALUES (?, ?)').run(nom, email);
  res.status(201).json({ id: info.lastInsertRowid, nom, email });
});
app.put('/api/lecteurs/:id', (req, res) => {
  const { id } = req.params;
  const { nom, email } = req.body;
  const info = db.prepare('UPDATE lecteurs SET nom = ?, email = ? WHERE id = ?').run(nom, email, id);
  if (info.changes === 0) return res.status(404).json({ error: 'Lecteur non trouvé' });
  res.json({ id, nom, email });
});
app.delete('/api/lecteurs/:id', (req, res) => {
  const { id } = req.params;
  const info = db.prepare('DELETE FROM lecteurs WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Lecteur non trouvé' });
  res.json({ message: 'Lecteur supprimé' });
});

// ---------- Réservations avec transaction ----------
const reservationDateColumn = db.prepare("PRAGMA table_info(reservations)").all()
  .some(col => col.name === 'date') ? 'date' : 'date_reservation';

const reserve = db.transaction((livreId, lecteurId) => {
  const livre = db.prepare('SELECT disponible FROM livres WHERE id = ?').get(livreId);
  if (!livre) throw new Error('LIVRE_INEXISTANT');
  if (livre.disponible === 0) throw new Error('LIVRE_DEJA_RESERVE');
  db.prepare(`INSERT INTO reservations (livre_id, lecteur_id, ${reservationDateColumn}) VALUES (?, ?, ?)`)
    .run(livreId, lecteurId, new Date().toISOString());
  db.prepare('UPDATE livres SET disponible = 0 WHERE id = ?').run(livreId);
});

console.log('Registering GET /api/reservations route');
app.get('/api/reservations', (req, res) => {
  const rows = db.prepare(`
    SELECT
      reservations.id,
      livres.titre AS livre_titre,
      lecteurs.nom AS lecteur_nom,
      reservations.${reservationDateColumn} AS date_reservation
    FROM reservations
    JOIN livres ON reservations.livre_id = livres.id
    JOIN lecteurs ON reservations.lecteur_id = lecteurs.id
  `).all();
  res.json(rows);
});

app.post('/api/reservations', (req, res) => {
  const { livre_id, lecteur_id } = req.body;
  try {
    const result = reserve(livre_id, lecteur_id);
    res.status(201).json({ message: 'Réservation ok', reservation: result });
  } catch (e) {
    if (e.message === 'LIVRE_DEJA_RESERVE') return res.status(400).json({ error: 'Livre déjà réservé' });
    if (e.message === 'LIVRE_INEXISTANT') return res.status(404).json({ error: 'Livre inexistant' });
    res.status(500).json({ error: e.message });
  }
});
app.delete('/api/reservations/:id', (req, res) => {
  const { id } = req.params;
  const reservation = db.prepare('SELECT livre_id FROM reservations WHERE id = ?').get(id);
  if (!reservation) return res.status(404).json({ error: 'Réservation introuvable' });
  const t = db.transaction(() => {
    db.prepare('DELETE FROM reservations WHERE id = ?').run(id);
    db.prepare('UPDATE livres SET disponible = 1 WHERE id = ?').run(reservation.livre_id);
  });
  t();
  res.json({ message: 'Réservation annulée' });
});

// ---------- DASHBOARD ----------
app.get('/api/dashboard', (req, res) => {
  const totalLivres = db.prepare('SELECT COUNT(*) as total FROM livres').get().total;
  const totalLecteurs = db.prepare('SELECT COUNT(*) as total FROM lecteurs').get().total;
  const totalReservations = db.prepare('SELECT COUNT(*) as total FROM reservations').get().total;
  res.json({ totalLivres, totalLecteurs, totalReservations });
});

// SPA fallback for non-API routes
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return next();
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
