import { Rail }       from './rail.js';
import { Gare }       from './gare.js';
import { Aiguillage } from './aiguillage.js';

function nS(x, y) { return { x, y, type: 'simple',     suivant: null }; }
function nG(gare)  { return { x: gare.x, y: gare.y, type: 'gare',       ref: gare, suivant: null }; }
function nA(aig)   { return { x: aig.x,  y: aig.y,  type: 'aiguillage', ref: aig,  suivant: null }; }

function dir(ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy);
  if (l === 0) return { dx: 1, dy: 0 };
  return { dx: dx / l, dy: dy / l };
}

function rnd(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

const DIST_MIN = 80;

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

function positionLibre(xMin, xMax, yMin, yMax, occupees, maxT = 300) {
  for (let t = 0; t < maxT; t++) {
    const p = { x: rnd(xMin, xMax), y: rnd(yMin, yMax) };
    if (occupees.every(o => dist(p, o) >= DIST_MIN)) return p;
  }
  // Fallback grille
  const cols = Math.ceil(Math.sqrt(occupees.length + 8));
  const stepX = Math.max(1, Math.floor((xMax - xMin) / cols));
  const stepY = Math.max(1, Math.floor((yMax - yMin) / cols));
  for (let row = 0; row < cols * 2; row++) {
    for (let col = 0; col < cols * 2; col++) {
      const p = { x: xMin + stepX * col, y: yMin + stepY * row };
      if (p.x <= xMax && p.y <= yMax && occupees.every(o => dist(p, o) >= DIST_MIN)) return p;
    }
  }
  return { x: rnd(xMin, xMax), y: rnd(yMin, yMax) };
}

function melanger(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Crée un aiguillage entre deux noeuds
function mkAig(px, py, noeudA, noeudB) {
  const cA = premiereCouleur(noeudA);
  const cB = premiereCouleur(noeudB);
  return new Aiguillage(px, py, [
    { ...dir(px, py, noeudA.x, noeudA.y), couleur: cA, prochainPoint: noeudA },
    { ...dir(px, py, noeudB.x, noeudB.y), couleur: cB, prochainPoint: noeudB },
  ]);
}

function premiereCouleur(noeud) {
  if (noeud.type === 'gare')       return noeud.ref.couleur;
  if (noeud.type === 'aiguillage') return noeud.ref.sorties[0].couleur;
  return '#888';
}

//couleur fixe

const C_FACILE    = ['#cc0000', '#0055cc', '#007700', '#ccaa00', '#7700cc'];
const C_MOYEN     = ['#cc0000', '#0055cc', '#007700', '#ccaa00', '#7700cc', '#cc6600'];
const C_DIFFICILE = ['#cc0000', '#0055cc', '#007700', '#ccaa00', '#7700cc', '#cc6600', '#008888'];
const C_CUSTOM    = ['#cc0000', '#0055cc', '#007700', '#ccaa00', '#7700cc', '#cc6600', '#008888'];

export class GenerateurDeMap {

  generer(niveau, W, H, nbGaresOverride) {
    if (niveau === 'facile')    return this._facile(W, H);
    if (niveau === 'moyen')     return this._moyen(W, H);
    if (niveau === 'difficile') return this._difficile(W, H);
    if (niveau === 'custom') {
      const nb = nbGaresOverride || 5;
      return this._custom(W, H, nb);
    }
  }

  _facile(W, H) {
    const [R, B, V, J, Vi] = C_FACILE;
    const t = { x: 55, y: Math.round(H / 2) };

    // Positions fixes en proportions du canvas
    const p = (fx, fy) => ({ x: Math.round(W * fx), y: Math.round(H * fy) });

    const gG1  = new Gare(p(0.55, 0.15).x, p(0.55, 0.15).y, R);
    const gG2  = new Gare(p(0.80, 0.15).x, p(0.80, 0.15).y, B);
    const gG3  = new Gare(p(0.90, 0.48).x, p(0.90, 0.48).y, V);
    const gG4  = new Gare(p(0.65, 0.78).x, p(0.65, 0.78).y, J);
    const gG5  = new Gare(p(0.88, 0.82).x, p(0.88, 0.82).y, Vi);

    const nG1 = nG(gG1), nG2 = nG(gG2), nG3 = nG(gG3), nG4 = nG(gG4), nG5 = nG(gG5);

    // Aig-C : G2 ou G3
    const pC  = p(0.72, 0.30);
    const aigC = new Aiguillage(pC.x, pC.y, [
      { ...dir(pC.x, pC.y, nG2.x, nG2.y), couleur: B, prochainPoint: nG2 },
      { ...dir(pC.x, pC.y, nG3.x, nG3.y), couleur: V, prochainPoint: nG3 },
    ]);
    const nC = nA(aigC);

    // Aig-B : G1 ou Aig-C
    const pB  = p(0.47, 0.22);
    const aigB = new Aiguillage(pB.x, pB.y, [
      { ...dir(pB.x, pB.y, nG1.x, nG1.y), couleur: R, prochainPoint: nG1 },
      { ...dir(pB.x, pB.y, nC.x,  nC.y),  couleur: B, prochainPoint: nC  },
    ]);
    const nB = nA(aigB);

    // Aig-D : G4 ou G5
    const pD  = p(0.55, 0.72);
    const aigD = new Aiguillage(pD.x, pD.y, [
      { ...dir(pD.x, pD.y, nG4.x, nG4.y), couleur: J,  prochainPoint: nG4 },
      { ...dir(pD.x, pD.y, nG5.x, nG5.y), couleur: Vi, prochainPoint: nG5 },
    ]);
    const nD = nA(aigD);

    // Aig-A (racine) : branche haute (Aig-B) ou branche basse (Aig-D)
    const pA  = p(0.28, 0.50);
    const aigA = new Aiguillage(pA.x, pA.y, [
      { ...dir(pA.x, pA.y, nB.x, nB.y), couleur: R, prochainPoint: nB },
      { ...dir(pA.x, pA.y, nD.x, nD.y), couleur: J, prochainPoint: nD },
    ]);
    const nAigA = nA(aigA);

    const nDepart = nS(t.x, t.y);
    nDepart.suivant = nAigA;

    const rails = [
      new Rail(t.x,   t.y,   pA.x,  pA.y),
      new Rail(pA.x,  pA.y,  pB.x,  pB.y),
      new Rail(pA.x,  pA.y,  pD.x,  pD.y),
      new Rail(pB.x,  pB.y,  gG1.x, gG1.y),
      new Rail(pB.x,  pB.y,  pC.x,  pC.y),
      new Rail(pC.x,  pC.y,  gG2.x, gG2.y),
      new Rail(pC.x,  pC.y,  gG3.x, gG3.y),
      new Rail(pD.x,  pD.y,  gG4.x, gG4.y),
      new Rail(pD.x,  pD.y,  gG5.x, gG5.y),
    ];

    return {
      rails, gares: [gG1, gG2, gG3, gG4, gG5],
      aiguillages: [aigA, aigB, aigC, aigD],
      tunnel: t, noeudDepart: nDepart, couleurs: C_FACILE,
    };
  }


  _moyen(W, H) {
    const [R, B, V, J, Vi, O] = C_MOYEN;
    const t = { x: 55, y: Math.round(H / 2) };
    const p = (fx, fy) => ({ x: Math.round(W * fx), y: Math.round(H * fy) });

    const gG1 = new Gare(p(0.40, 0.10).x, p(0.40, 0.10).y, R);
    const gG2 = new Gare(p(0.72, 0.10).x, p(0.72, 0.10).y, B);
    const gG3 = new Gare(p(0.90, 0.28).x, p(0.90, 0.28).y, V);
    const gG4 = new Gare(p(0.72, 0.52).x, p(0.72, 0.52).y, J);
    const gG5 = new Gare(p(0.60, 0.78).x, p(0.60, 0.78).y, Vi);
    const gG6 = new Gare(p(0.87, 0.82).x, p(0.87, 0.82).y, O);

    const nG1 = nG(gG1), nG2 = nG(gG2), nG3 = nG(gG3);
    const nG4 = nG(gG4), nG5 = nG(gG5), nG6 = nG(gG6);

    // Aig-C : G2 ou G3
    const pC = p(0.75, 0.25);
    const aigC = new Aiguillage(pC.x, pC.y, [
      { ...dir(pC.x, pC.y, nG2.x, nG2.y), couleur: B, prochainPoint: nG2 },
      { ...dir(pC.x, pC.y, nG3.x, nG3.y), couleur: V, prochainPoint: nG3 },
    ]);
    const nC = nA(aigC);

    // Aig-B : G1 ou Aig-C
    const pB = p(0.48, 0.20);
    const aigB = new Aiguillage(pB.x, pB.y, [
      { ...dir(pB.x, pB.y, nG1.x, nG1.y), couleur: R, prochainPoint: nG1 },
      { ...dir(pB.x, pB.y, nC.x,  nC.y),  couleur: B, prochainPoint: nC  },
    ]);
    const nB = nA(aigB);

    // Aig-E : G5 ou G6
    const pE = p(0.68, 0.72);
    const aigE = new Aiguillage(pE.x, pE.y, [
      { ...dir(pE.x, pE.y, nG5.x, nG5.y), couleur: Vi, prochainPoint: nG5 },
      { ...dir(pE.x, pE.y, nG6.x, nG6.y), couleur: O,  prochainPoint: nG6 },
    ]);
    const nE = nA(aigE);

    // Aig-D : G4 ou Aig-E
    const pD = p(0.50, 0.58);
    const aigD = new Aiguillage(pD.x, pD.y, [
      { ...dir(pD.x, pD.y, nG4.x, nG4.y), couleur: J,  prochainPoint: nG4 },
      { ...dir(pD.x, pD.y, nE.x,  nE.y),  couleur: Vi, prochainPoint: nE  },
    ]);
    const nD = nA(aigD);

    // Aig-A (racine) : branche haute (Aig-B) ou branche basse (Aig-D)
    const pA = p(0.27, 0.40);
    const aigA = new Aiguillage(pA.x, pA.y, [
      { ...dir(pA.x, pA.y, nB.x, nB.y), couleur: R, prochainPoint: nB },
      { ...dir(pA.x, pA.y, nD.x, nD.y), couleur: J, prochainPoint: nD },
    ]);
    const nAigA = nA(aigA);

    const nDepart = nS(t.x, t.y);
    nDepart.suivant = nAigA;

    const rails = [
      new Rail(t.x,  t.y,   pA.x,  pA.y),
      new Rail(pA.x, pA.y,  pB.x,  pB.y),
      new Rail(pA.x, pA.y,  pD.x,  pD.y),
      new Rail(pB.x, pB.y,  gG1.x, gG1.y),
      new Rail(pB.x, pB.y,  pC.x,  pC.y),
      new Rail(pC.x, pC.y,  gG2.x, gG2.y),
      new Rail(pC.x, pC.y,  gG3.x, gG3.y),
      new Rail(pD.x, pD.y,  gG4.x, gG4.y),
      new Rail(pD.x, pD.y,  pE.x,  pE.y),
      new Rail(pE.x, pE.y,  gG5.x, gG5.y),
      new Rail(pE.x, pE.y,  gG6.x, gG6.y),
    ];

    return {
      rails, gares: [gG1, gG2, gG3, gG4, gG5, gG6],
      aiguillages: [aigA, aigB, aigC, aigD, aigE],
      tunnel: t, noeudDepart: nDepart, couleurs: C_MOYEN,
    };
  }

 _difficile(W, H) {
    const [R, B, V, J, Vi, O, Cy] = C_DIFFICILE;
    const t = { x: 55, y: Math.round(H / 2) };
    const p = (fx, fy) => ({ x: Math.round(W * fx), y: Math.round(H * fy) });

    const gG1 = new Gare(p(0.38, 0.08).x, p(0.38, 0.08).y, R);
    const gG2 = new Gare(p(0.58, 0.08).x, p(0.58, 0.08).y, B);
    const gG3 = new Gare(p(0.88, 0.12).x, p(0.88, 0.12).y, V);
    const gG4 = new Gare(p(0.88, 0.38).x, p(0.88, 0.38).y, J);
    const gG5 = new Gare(p(0.55, 0.60).x, p(0.55, 0.60).y, Vi);
    const gG6 = new Gare(p(0.70, 0.82).x, p(0.70, 0.82).y, O);
    const gG7 = new Gare(p(0.88, 0.82).x, p(0.88, 0.82).y, Cy);

    const nG1 = nG(gG1), nG2 = nG(gG2), nG3 = nG(gG3), nG4 = nG(gG4);
    const nG5 = nG(gG5), nG6 = nG(gG6), nG7 = nG(gG7);

    // Aig-B : G1 ou G2
    const pB = p(0.47, 0.16);
    const aigB = new Aiguillage(pB.x, pB.y, [
      { ...dir(pB.x, pB.y, nG1.x, nG1.y), couleur: R, prochainPoint: nG1 },
      { ...dir(pB.x, pB.y, nG2.x, nG2.y), couleur: B, prochainPoint: nG2 },
    ]);
    const nB = nA(aigB);

    // Aig-D : G3 ou G4
    const pD = p(0.74, 0.25);
    const aigD = new Aiguillage(pD.x, pD.y, [
      { ...dir(pD.x, pD.y, nG3.x, nG3.y), couleur: V, prochainPoint: nG3 },
      { ...dir(pD.x, pD.y, nG4.x, nG4.y), couleur: J, prochainPoint: nG4 },
    ]);
    const nD = nA(aigD);

    // Aig-E : G6 ou G7
    const pE = p(0.72, 0.75);
    const aigE = new Aiguillage(pE.x, pE.y, [
      { ...dir(pE.x, pE.y, nG6.x, nG6.y), couleur: O,  prochainPoint: nG6 },
      { ...dir(pE.x, pE.y, nG7.x, nG7.y), couleur: Cy, prochainPoint: nG7 },
    ]);
    const nE = nA(aigE);

    // Aig-C : G5 ou Aig-E
    const pC = p(0.50, 0.68);
    const aigC = new Aiguillage(pC.x, pC.y, [
      { ...dir(pC.x, pC.y, nG5.x, nG5.y), couleur: Vi, prochainPoint: nG5 },
      { ...dir(pC.x, pC.y, nE.x,  nE.y),  couleur: O,  prochainPoint: nE  },
    ]);
    const nC = nA(aigC);

    // Aig-F : Aig-B ou Aig-D  (branche du haut)
    const pF = p(0.57, 0.28);
    const aigF = new Aiguillage(pF.x, pF.y, [
      { ...dir(pF.x, pF.y, nB.x, nB.y), couleur: R, prochainPoint: nB },
      { ...dir(pF.x, pF.y, nD.x, nD.y), couleur: V, prochainPoint: nD },
    ]);
    const nF = nA(aigF);

    // Aig-A (racine) : branche haute (Aig-F) ou branche basse (Aig-C)
    const pA = p(0.27, 0.45);
    const aigA = new Aiguillage(pA.x, pA.y, [
      { ...dir(pA.x, pA.y, nF.x, nF.y), couleur: R,  prochainPoint: nF },
      { ...dir(pA.x, pA.y, nC.x, nC.y), couleur: Vi, prochainPoint: nC },
    ]);
    const nAigA = nA(aigA);

    const nDepart = nS(t.x, t.y);
    nDepart.suivant = nAigA;

    const rails = [
      new Rail(t.x,  t.y,   pA.x,  pA.y),
      new Rail(pA.x, pA.y,  pF.x,  pF.y),
      new Rail(pA.x, pA.y,  pC.x,  pC.y),
      new Rail(pF.x, pF.y,  pB.x,  pB.y),
      new Rail(pF.x, pF.y,  pD.x,  pD.y),
      new Rail(pB.x, pB.y,  gG1.x, gG1.y),
      new Rail(pB.x, pB.y,  gG2.x, gG2.y),
      new Rail(pD.x, pD.y,  gG3.x, gG3.y),
      new Rail(pD.x, pD.y,  gG4.x, gG4.y),
      new Rail(pC.x, pC.y,  gG5.x, gG5.y),
      new Rail(pC.x, pC.y,  pE.x,  pE.y),
      new Rail(pE.x, pE.y,  gG6.x, gG6.y),
      new Rail(pE.x, pE.y,  gG7.x, gG7.y),
    ];

    return {
      rails, gares: [gG1, gG2, gG3, gG4, gG5, gG6, gG7],
      aiguillages: [aigA, aigB, aigC, aigD, aigE, aigF],
      tunnel: t, noeudDepart: nDepart, couleurs: C_DIFFICILE,
    };
  }

  _custom(W, H, nb) {
    const couleurs = this._melangerCouleurs(C_CUSTOM.slice(0, nb));
    const pad = 60;
    const xMin = Math.round(W * 0.22), xMax = W - pad;
    const yMin = pad, yMax = H - pad;

    const occupees = [];
    const pTunnel  = { x: 55, y: Math.round(H / 2) };
    occupees.push(pTunnel);

    // Placement aléatoire des gares
    const posGares = [];
    for (let i = 0; i < nb; i++) {
      const p = positionLibre(xMin, xMax, yMin, yMax, occupees);
      posGares.push(p);
      occupees.push(p);
    }

    const gares      = posGares.map((p, i) => new Gare(p.x, p.y, couleurs[i]));
    const noeudsGare = gares.map(g => nG(g));

    const rails = [], aiguillages = [];
    const racine = this._arbre(pTunnel, noeudsGare, rails, aiguillages, occupees, W, H, pad, 0);

    const nDepart = nS(pTunnel.x, pTunnel.y);
    nDepart.suivant = racine;

    return { rails, gares, aiguillages, tunnel: pTunnel, noeudDepart: nDepart, couleurs };
  }

  // Arbre récursif pour le mode custom
  _arbre(pParent, noeuds, rails, aiguillages, occupees, W, H, pad, profondeur) {
    if (noeuds.length === 1) {
      rails.push(new Rail(pParent.x, pParent.y, noeuds[0].x, noeuds[0].y));
      return noeuds[0];
    }

    const sorted = [...noeuds].sort((a, b) =>
      profondeur % 2 === 0 ? a.x - b.x : a.y - b.y
    );
    const mid    = Math.ceil(sorted.length / 2);
    const gA     = sorted.slice(0, mid);
    const gB     = sorted.slice(mid);

    const cA     = this._centroide(gA);
    const cB     = this._centroide(gB);
    const idealX = Math.round(pParent.x + (cA.x + cB.x) / 2 - pParent.x) * 0.45 + pParent.x;
    const idealY = Math.round((cA.y + cB.y) / 2);
    const marge  = 55;

    const pAig = positionLibre(
      Math.max(pParent.x + 40, idealX - marge), Math.min(W - pad, idealX + marge),
      Math.max(pad, idealY - marge),             Math.min(H - pad, idealY + marge),
      occupees
    );
    occupees.push(pAig);

    const noeudA = this._arbre(pAig, gA, rails, aiguillages, occupees, W, H, pad, profondeur + 1);
    const noeudB = this._arbre(pAig, gB, rails, aiguillages, occupees, W, H, pad, profondeur + 1);

    const aig = mkAig(pAig.x, pAig.y, noeudA, noeudB);
    aiguillages.push(aig);
    rails.push(new Rail(pParent.x, pParent.y, pAig.x, pAig.y));
    return nA(aig);
  }

  _centroide(noeuds) {
    return {
      x: Math.round(noeuds.reduce((s, n) => s + n.x, 0) / noeuds.length),
      y: Math.round(noeuds.reduce((s, n) => s + n.y, 0) / noeuds.length),
    };
  }

  _melangerCouleurs(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = rnd(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}
