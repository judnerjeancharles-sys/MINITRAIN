import { Jeu } from './jeu.js';

const ecranAccueil = document.getElementById('ecran-accueil');
const ecranCustom  = document.getElementById('ecran-custom');
const ecranJeu     = document.getElementById('ecran-jeu');
const ecranFin     = document.getElementById('ecran-fin');
const canvas       = document.getElementById('canvas');
const jaugeContainer = document.getElementById('jauge-container');

let jeuCourant    = null;
let niveauCourant = null;

// Etat mode personnalisé
let customNbGares  = 5;
let customNbTrains = 10;
let customVitesse  = 2.0;

// Accueil
document.querySelectorAll('.btn-diff').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.dataset.niveau === 'custom') {
      afficher(ecranCustom);
    } else {
      demarrerPartie(btn.dataset.niveau, null);
    }
  });
});

// mode personnalisé
const elNbGares  = document.getElementById('custom-nb-gares');
const elNbTrains = document.getElementById('custom-nb-trains');
const elVitInit  = document.getElementById('custom-vitesse-init');
const elVitVal   = document.getElementById('custom-vitesse-val');

document.getElementById('btn-gares-moins').addEventListener('click', () => {
  if (customNbGares > 3) { customNbGares--; elNbGares.textContent = customNbGares; }
});
document.getElementById('btn-gares-plus').addEventListener('click', () => {
  if (customNbGares < 7) { customNbGares++; elNbGares.textContent = customNbGares; }
});
document.getElementById('btn-trains-moins').addEventListener('click', () => {
  if (customNbTrains > 5) { customNbTrains--; elNbTrains.textContent = customNbTrains; }
});
document.getElementById('btn-trains-plus').addEventListener('click', () => {
  if (customNbTrains < 30) { customNbTrains++; elNbTrains.textContent = customNbTrains; }
});
elVitInit.addEventListener('input', () => {
  customVitesse = parseFloat(elVitInit.value);
  elVitVal.textContent = customVitesse.toFixed(1);
});

document.getElementById('btn-custom-lancer').addEventListener('click', () => {
  demarrerPartie('custom', { nbGares: customNbGares, nbTrains: customNbTrains, vitesse: customVitesse });
});
document.getElementById('btn-custom-retour').addEventListener('click', () => {
  afficher(ecranAccueil);
});

// En jeu 
document.getElementById('btn-retour').addEventListener('click', () => {
  if (jeuCourant) { jeuCourant.arreter(); jeuCourant = null; }
  afficher(ecranAccueil);
});

document.getElementById('btn-changer-map').addEventListener('click', () => {
  if (jeuCourant && jeuCourant.custom) {
    jeuCourant.changerMap();
  }
});

// Fin
document.getElementById('btn-rejouer').addEventListener('click', () => {
  if (niveauCourant === 'custom') {
    demarrerPartie('custom', { nbGares: customNbGares, nbTrains: customNbTrains, vitesse: customVitesse });
  } else {
    demarrerPartie(niveauCourant, null);
  }
});
document.getElementById('btn-menu').addEventListener('click', () => afficher(ecranAccueil));

// Demarrer 
function demarrerPartie(niveau, options) {
  niveauCourant = niveau;
  canvas.width  = Math.min(740, window.innerWidth  - 30);
  canvas.height = Math.min(480, window.innerHeight - 160);

  const labels = { facile: 'Facile', moyen: 'Moyen', difficile: 'Difficile', custom: 'Personnalise' };
  document.getElementById('hud-niveau').textContent = 'Niveau : ' + labels[niveau];

  if (niveau === 'custom') {
    jaugeContainer.classList.remove('cache');
    document.getElementById('score').textContent           = '0';
    document.getElementById('trains-restants').textContent = options.nbTrains;
  } else {
    jaugeContainer.classList.add('cache');
    const nbTrains = { facile: 10, moyen: 14, difficile: 18 };
    document.getElementById('score').textContent           = '0';
    document.getElementById('trains-restants').textContent = nbTrains[niveau];
  }

  if (jeuCourant) jeuCourant.arreter();

  if (niveau === 'custom') {
    jeuCourant = Jeu.creerCustom(canvas, options, afficherFin);
  } else {
    jeuCourant = new Jeu(canvas, niveau, afficherFin);
  }

  afficher(ecranJeu);
  jeuCourant.demarrer();
}

function afficherFin(score, total) {
  const pct = Math.round((score / total) * 100);
  document.getElementById('fin-score').textContent   = 'Score : ' + score + ' / ' + total;
  let titre, message;
  if (pct === 100)    { titre = 'Parfait !';   message = 'Tous les trains sont arrives !'; }
  else if (pct >= 75) { titre = 'Tres bien !'; message = pct + '% de reussite.'; }
  else if (pct >= 50) { titre = 'Pas mal...';  message = pct + '% de reussite. Reessayez !'; }
  else                { titre = 'A ameliorer'; message = 'Seulement ' + pct + '%...'; }
  document.getElementById('fin-titre').textContent   = titre;
  document.getElementById('fin-message').textContent = message;
  afficher(ecranFin);
}

function afficher(ecran) {
  [ecranAccueil, ecranCustom, ecranJeu, ecranFin].forEach(e => e.classList.add('cache'));
  ecran.classList.remove('cache');
}
