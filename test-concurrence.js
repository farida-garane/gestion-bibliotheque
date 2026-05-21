// test.js 

const URL = 'http://localhost:3000/api/reservations';

// envoyer une réservation

async function tester(numero) {

  const res = await fetch(URL, {

    method: 'POST',

    headers: {
      'Content-Type': 'application/json'
    },

    body: JSON.stringify({
      livre_id: 1,
      lecteur_id: 1
    })

  });

  const data = await res.json();

  if (res.ok) {

    console.log(
      `Requête ${numero} réussie`
    );

  } else {

    console.log(
      `Requête ${numero} échouée`
    );

  }
}

// lancer plusieurs requêtes

async function lancerTest() {

  console.log('Test démarré...');

  const tests = [];

  for (let i = 1; i <= 10; i++) {

    tests.push(
      tester(i)
    );

  }

  await Promise.all(tests);

  console.log('Test terminé');
}

lancerTest();