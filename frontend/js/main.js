// main.js – Logique frontend Bibliothèque

// ========== UTILITAIRES ==========

function showToast(message, type = 'success') {
  let toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast' + (type === 'error' ? ' error' : '');
  toast.hidden = false;
  setTimeout(() => { toast.hidden = true; }, 3000);
}

function openModal(title, formHTML, onSave) {
  const modal = document.getElementById('modal');
  const content = document.getElementById('modal-content');
  content.innerHTML = `
    <h2>${title}</h2>
    <form id="modal-form">
      ${formHTML}
      <button type="submit">Enregistrer</button>
      <button type="button" id="modal-cancel-btn" style="background:#64748b;margin-top:0.5rem;">Annuler</button>
    </form>
  `;
  modal.hidden = false;
  document.getElementById('modal-cancel-btn').onclick = () => { modal.hidden = true; };
  document.getElementById('modal-form').onsubmit = (e) => {
    e.preventDefault();
    onSave();
    modal.hidden = true;
  };
}

// ========== API ==========

const api = (path, options) =>
  fetch('/api/' + path, options).then(r => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  });

// ========== INITIALISATION ==========

document.addEventListener('DOMContentLoaded', () => {

  // ----- Navigation par onglets -----
  function switchTab(tabId) {
    document.querySelectorAll('.tab-panel').forEach(p => { p.hidden = true; });
    document.getElementById(tabId).hidden = false;
    document.querySelectorAll('.tab-button').forEach(b => b.classList.remove('active'));
    const activeBtn = document.querySelector(`.tab-button[data-tab="${tabId}"]`);
    if (activeBtn) activeBtn.classList.add('active');
  }

  document.querySelectorAll('.tab-button').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // ----- DASHBOARD -----
  function renderDashboard() {
    api('dashboard').then(data => {
      document.getElementById('stats-grid').innerHTML = `
        <div class="stat-card">
          <div class="stat-icon">📚</div>
          <div class="stat-value">${data.totalLivres}</div>
          <div class="stat-label">Total Livres</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">✅</div>
          <div class="stat-value">${data.livresDispos}</div>
          <div class="stat-label">Disponibles</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">🔒</div>
          <div class="stat-value">${data.livresReserves}</div>
          <div class="stat-label">Réservés</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">👤</div>
          <div class="stat-value">${data.totalLecteurs}</div>
          <div class="stat-label">Lecteurs</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">🗓️</div>
          <div class="stat-value">${data.totalReservations}</div>
          <div class="stat-label">Réservations</div>
        </div>
      `;
    }).catch(() => showToast('Erreur tableau de bord', 'error'));
  }

  // ----- LIVRES -----
  function renderLivres() {
    api('livres').then(livres => {
      const grid = document.getElementById('livre-grid');
      grid.innerHTML = '';
      if (livres.length === 0) {
        grid.innerHTML = '<p style="color:#64748b;text-align:center;">Aucun livre</p>';
        return;
      }
      livres.forEach(l => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
          <h3>${l.titre}</h3>
          <p>✍️ ${l.auteur}</p>
          <p>📅 ${l.annee_publication}</p>
          <span class="badge ${l.disponible ? 'available' : 'borrowed'}">
            ${l.disponible ? 'Disponible' : 'Réservé'}
          </span>
          <div class="actions">
            <button class="btn-delete del-livre" data-id="${l.id}">🗑️ Supprimer</button>
          </div>
        `;
        grid.appendChild(card);
      });
      grid.querySelectorAll('.del-livre').forEach(btn => {
        btn.onclick = () => {
          if (confirm('Supprimer ce livre ?')) {
            api('livres/' + btn.dataset.id, { method: 'DELETE' })
              .then(() => { showToast('Livre supprimé'); renderLivres(); renderDashboard(); })
              .catch(() => showToast('Erreur suppression', 'error'));
          }
        };
      });
    }).catch(() => showToast('Erreur chargement livres', 'error'));
  }

  document.getElementById('add-livre').addEventListener('click', () => {
    openModal('Ajouter un livre', `
      <input id="f-titre" placeholder="Titre" required />
      <input id="f-auteur" placeholder="Auteur" required />
      <input id="f-annee" type="number" placeholder="Année de publication" required />
    `, () => {
      const payload = {
        titre: document.getElementById('f-titre').value.trim(),
        auteur: document.getElementById('f-auteur').value.trim(),
        annee_publication: parseInt(document.getElementById('f-annee').value, 10)
      };
      api('livres', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(() => { showToast('Livre ajouté ✅'); renderLivres(); renderDashboard(); })
        .catch(() => showToast('Erreur ajout livre', 'error'));
    });
  });

  // Recherche livres
  document.getElementById('search-livre').addEventListener('input', function () {
    const q = this.value.toLowerCase();
    document.querySelectorAll('#livre-grid .card').forEach(card => {
      const text = card.textContent.toLowerCase();
      card.style.display = text.includes(q) ? '' : 'none';
    });
  });

  // ----- LECTEURS -----
  function renderLecteurs() {
    api('lecteurs').then(lecteurs => {
      const grid = document.getElementById('lecteur-grid');
      grid.innerHTML = '';
      if (lecteurs.length === 0) {
        grid.innerHTML = '<p style="color:#64748b;text-align:center;">Aucun lecteur</p>';
        return;
      }
      lecteurs.forEach(l => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
          <h3>${l.nom}</h3>
          <p>📧 ${l.email}</p>
          <div class="actions">
            <button class="btn-delete del-lecteur" data-id="${l.id}">🗑️ Supprimer</button>
          </div>
        `;
        grid.appendChild(card);
      });
      grid.querySelectorAll('.del-lecteur').forEach(btn => {
        btn.onclick = () => {
          if (confirm('Supprimer ce lecteur ?')) {
            api('lecteurs/' + btn.dataset.id, { method: 'DELETE' })
              .then(() => { showToast('Lecteur supprimé'); renderLecteurs(); renderDashboard(); })
              .catch(() => showToast('Erreur suppression', 'error'));
          }
        };
      });
    }).catch(() => showToast('Erreur chargement lecteurs', 'error'));
  }

  document.getElementById('add-lecteur').addEventListener('click', () => {
    openModal('Ajouter un lecteur', `
      <input id="f-nom" placeholder="Nom complet" required />
      <input id="f-email" type="email" placeholder="Adresse email" required />
    `, () => {
      const payload = {
        nom: document.getElementById('f-nom').value.trim(),
        email: document.getElementById('f-email').value.trim()
      };
      api('lecteurs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(() => { showToast('Lecteur ajouté ✅'); renderLecteurs(); renderDashboard(); })
        .catch(() => showToast('Erreur ajout lecteur', 'error'));
    });
  });

  // ----- RÉSERVATIONS -----
  function renderReservations() {
    api('reservations').then(reservations => {
      const grid = document.getElementById('reservation-grid');
      grid.innerHTML = '';
      if (reservations.length === 0) {
        grid.innerHTML = '<p style="color:#64748b;text-align:center;">Aucune réservation</p>';
        return;
      }
      reservations.forEach(r => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
          <h3>📖 ${r.livre_titre}</h3>
          <p>👤 ${r.lecteur_nom}</p>
          <p>📅 ${r.date_reservation ? new Date(r.date_reservation).toLocaleDateString('fr-FR') : ''}</p>
          <div class="actions">
            <button class="btn-delete del-res" data-id="${r.id}">❌ Annuler</button>
          </div>
        `;
        grid.appendChild(card);
      });
      grid.querySelectorAll('.del-res').forEach(btn => {
        btn.onclick = () => {
          if (confirm('Annuler cette réservation ?')) {
            api('reservations/' + btn.dataset.id, { method: 'DELETE' })
              .then(() => { showToast('Réservation annulée'); renderReservations(); renderLivres(); renderDashboard(); })
              .catch(() => showToast('Erreur annulation', 'error'));
          }
        };
      });
    }).catch(() => showToast('Erreur chargement réservations', 'error'));
  }

  document.getElementById('add-reservation').addEventListener('click', () => {
    Promise.all([api('livres'), api('lecteurs')]).then(([livres, lecteurs]) => {
      const disponibles = livres.filter(b => b.disponible === 1);
      if (disponibles.length === 0) {
        showToast('Aucun livre disponible !', 'error');
        return;
      }
      const bookOptions = disponibles.map(b =>
        `<option value="${b.id}">${b.titre} – ${b.auteur}</option>`
      ).join('');
      const lecteurOptions = lecteurs.map(l =>
        `<option value="${l.id}">${l.nom}</option>`
      ).join('');
      openModal('Nouvelle réservation', `
        <select id="f-livre-id" required>${bookOptions}</select>
        <select id="f-lecteur-id" required>${lecteurOptions}</select>
      `, () => {
        const payload = {
          livre_id: parseInt(document.getElementById('f-livre-id').value, 10),
          lecteur_id: parseInt(document.getElementById('f-lecteur-id').value, 10)
        };
        api('reservations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).then(() => { showToast('Réservation créée ✅'); renderReservations(); renderLivres(); renderDashboard(); })
          .catch(() => showToast('Erreur réservation', 'error'));
      });
    }).catch(() => showToast('Erreur chargement données', 'error'));
  });

  // ----- Chargement initial -----
  switchTab('dashboard');
  renderDashboard();
  renderLivres();
  renderLecteurs();
  renderReservations();
});
