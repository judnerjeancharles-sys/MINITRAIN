import { Train }           from './train.js';
import { GenerateurDeMap } from './generateurdemap.js';

const CONFIGS = {
  facile:    { nbTrains: 10, intervalleSpawn: 3000, vitesse: 1.6 },
  moyen:     { nbTrains: 14, intervalleSpawn: 1800, vitesse: 2.8 },
  difficile: { nbTrains: 18, intervalleSpawn: 1000, vitesse: 4.2 },
};

export class Jeu {

  // Niveau fixe
  constructor(canvas, niveau, onFin) {
    this.canvas  = canvas;
    this.ctx     = canvas.getContext('2d');
    this.niveau  = niveau;
    this.onFin   = onFin;
    this.custom  = false;

    const cfg = CONFIGS[niveau];
    this.nbTrainsTotal   = cfg.nbTrains;
    this.intervalleSpawn = cfg.intervalleSpawn;
    this.vitesse         = cfg.vitesse;
    this.nbGares         = { facile: 5, moyen: 6, difficile: 7 }[niveau];

    this._setup();
  }

  // Mode personnalisé
  static creerCustom(canvas, options, onFin) {
    const jeu = Object.create(Jeu.prototype);
    jeu.canvas          = canvas;
    jeu.ctx             = canvas.getContext('2d');
    jeu.niveau          = 'custom';
    jeu.onFin           = onFin;
    jeu.custom          = true;
    jeu.nbTrainsTotal   = options.nbTrains;
    jeu.intervalleSpawn = 2000;
    jeu.vitesse         = options.vitesse;
    jeu.nbGares         = options.nbGares;
    jeu._setup();
    return jeu;
  }

  // Initialise ou réinitialise la carte et les trains
  _setup() {
    this.score         = 0;
    this.trainsEnvoyes = 0;
    this.trains        = [];
    this.enCours       = false;
    this.animId        = null;
    this.dernierSpawn  = null;

    const gen  = new GenerateurDeMap();
    this.carte = gen.generer(this.niveau, this.canvas.width, this.canvas.height, this.nbGares);
    this.fileCouleurs = this._genererFile();
  }

  // Attache les listeners
  _attacherListeners() {
    this._onClic = (e) => this._gererClic(e);
    this.canvas.addEventListener('click', this._onClic);

    if (this.custom) {
      this._jauge    = document.getElementById('jauge-vitesse');
      this._jaugeVal = document.getElementById('jauge-valeur');
      this._onJauge  = () => {
        this.vitesse = parseFloat(this._jauge.value);
        this._jaugeVal.textContent = this.vitesse.toFixed(1);
        for (const t of this.trains) if (t.actif) t.vitesse = this.vitesse;
      };
      this._jauge.value = String(this.vitesse);
      this._jaugeVal.textContent = this.vitesse.toFixed(1);
      this._jauge.addEventListener('input', this._onJauge);
    }
  }

  demarrer() {
    this._attacherListeners();
    this.enCours      = true;
    this.dernierSpawn = performance.now();
    this._miseAJourHUD();
    this.animId = requestAnimationFrame((t) => this._boucle(t));
  }

  arreter() {
    this.enCours = false;
    if (this.animId) { cancelAnimationFrame(this.animId); this.animId = null; }
    if (this._onClic) this.canvas.removeEventListener('click', this._onClic);
    if (this.custom && this._jauge && this._onJauge) {
      this._jauge.removeEventListener('input', this._onJauge);
    }
  }

  // Recharge une nouvelle carte aléatoire sans changer le score
  changerMap() {
    // Stop la boucle courante
    this.enCours = false;
    if (this.animId) { cancelAnimationFrame(this.animId); this.animId = null; }

    // Nouvelle carte, remise à zéro des trains et de l'envoi
    this.trains        = [];
    this.trainsEnvoyes = 0;
    this.score         = 0;
    this.dernierSpawn  = null;

    const gen = new GenerateurDeMap();
    this.carte = gen.generer(this.niveau, this.canvas.width, this.canvas.height, this.nbGares);
    this.fileCouleurs = this._genererFile();

    this._miseAJourHUD();

    // Redémarre la boucle
    this.enCours      = true;
    this.dernierSpawn = performance.now();
    this.animId = requestAnimationFrame((t) => this._boucle(t));
  }

  _boucle(timestamp) {
    if (!this.enCours) return;

    if (
      this.trainsEnvoyes < this.nbTrainsTotal &&
      timestamp - this.dernierSpawn >= this.intervalleSpawn
    ) {
      this._spawnerTrain();
      this.dernierSpawn = timestamp;
      this._miseAJourHUD();
    }

    for (const train of this.trains) {
      if (!train.actif) continue;
      train.mettreAJour();
      this._verifierArrivee(train);
    }

    this._dessiner();

    if (
      this.trainsEnvoyes >= this.nbTrainsTotal &&
      this.trains.every(t => !t.actif)
    ) {
      this.enCours = false;
      this.onFin(this.score, this.nbTrainsTotal);
      return;
    }

    this.animId = requestAnimationFrame((t) => this._boucle(t));
  }

  _spawnerTrain() {
    const couleur = this.fileCouleurs[this.trainsEnvoyes];
    const depart  = this.carte.noeudDepart;
    const train   = new Train(couleur, depart, this.vitesse);
    train.noeudCible = depart.suivant;
    this.trains.push(train);
    this.trainsEnvoyes++;
  }

  _verifierArrivee(train) {
    if (!train.actif) return;
    for (const gare of this.carte.gares) {
      if (gare.estAtteintePar(train)) {
        train.actif = false;
        if (gare.couleur === train.couleur) this.score++;
        this._miseAJourHUD();
        return;
      }
    }
  }

  _dessiner() {
    const ctx = this.ctx;
    const W   = this.canvas.width;
    const H   = this.canvas.height;

    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);

    for (const rail  of this.carte.rails)       rail.dessiner(ctx);
    this._dessinerTunnel(ctx);
    for (const gare  of this.carte.gares)        gare.dessiner(ctx);
    for (const aig   of this.carte.aiguillages)  aig.dessiner(ctx);
    for (const train of this.trains)             train.dessiner(ctx);
    this._dessinerProchain(ctx);
  }

  _dessinerTunnel(ctx) {
    const t = this.carte.tunnel;
    const d = 34;
    ctx.fillStyle = '#111';
    ctx.fillRect(t.x - d / 2, t.y - d / 2, d, d);
    ctx.fillStyle = '#aaa';
    ctx.font = '9px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('depart', t.x, t.y + d / 2 + 2);
  }

  _dessinerProchain(ctx) {
    if (this.trainsEnvoyes >= this.nbTrainsTotal) return;
    const couleur = this.fileCouleurs[this.trainsEnvoyes];
    const t = this.carte.tunnel;
    ctx.fillStyle = couleur;
    ctx.fillRect(t.x - 9, t.y - 9, 18, 18);
  }

  _gererClic(e) {
    const rect   = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width  / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const cx     = (e.clientX - rect.left) * scaleX;
    const cy     = (e.clientY - rect.top)  * scaleY;
    for (const aig of this.carte.aiguillages) {
      if (aig.estClique(cx, cy)) { aig.basculer(); break; }
    }
  }

  _miseAJourHUD() {
    document.getElementById('score').textContent           = this.score;
    document.getElementById('trains-restants').textContent = Math.max(0, this.nbTrainsTotal - this.trainsEnvoyes);
  }

  _genererFile() {
    const couleurs   = this.carte.couleurs;
    const file       = [];
    const parCouleur = Math.ceil(this.nbTrainsTotal / couleurs.length);
    for (const c of couleurs) for (let i = 0; i < parCouleur; i++) file.push(c);
    for (let i = file.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [file[i], file[j]] = [file[j], file[i]];
    }
    return file.slice(0, this.nbTrainsTotal);
  }
}
