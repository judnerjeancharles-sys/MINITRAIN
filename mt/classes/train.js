export class Train {
  constructor(couleur, depart, vitesse, reseau) {
    this.couleur    = couleur;
    this.vitesse    = vitesse;
    this.reseau     = reseau;  //{ aiguillages, gares }
    this.x          = depart.x;
    this.y          = depart.y;
    this.actif      = true;
    this.angle      = 0;      

    
    this.noeudCourant = depart;
    this.noeudCible   = depart.suivant; // le prochain noeud sur le chemin
  }

  mettreAJour() {
    if (!this.actif || !this.noeudCible) { this.actif = false; return; }

    const dx   = this.noeudCible.x - this.x;
    const dy   = this.noeudCible.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 0) this.angle = Math.atan2(dy, dx);

    if (dist <= this.vitesse) {
      // On arrive au noeud cible
      this.x = this.noeudCible.x;
      this.y = this.noeudCible.y;
      this.noeudCourant = this.noeudCible;

      // on verifie est ce que c'est une gare
      if (this.noeudCible.type === 'gare') {
        this.actif = false;
        return;
      }

      // la meme pour l'aiguillage
      if (this.noeudCible.type === 'aiguillage') {
        const aig = this.noeudCible.ref;
        this.noeudCible = aig.getProchainPoint();
        return;
      }

      if (this.noeudCible.suivant) {
        this.noeudCible = this.noeudCible.suivant;
      } else {
        this.actif = false;
      }

    } else {
      this.x += (dx / dist) * this.vitesse;
      this.y += (dy / dist) * this.vitesse;
    }
  }

  dessiner(ctx) {
    if (!this.actif) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const L = 26;  
    const H = 12;  
    const H2 = H / 2;

    // Corps principal
    ctx.fillStyle = this.couleur;
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(-L / 2, -H2, L, H);
    ctx.fill();
    ctx.stroke();

    // Cabine 
    ctx.fillStyle = this._assombrir(this.couleur);
    ctx.beginPath();
    ctx.rect(L / 2 - 8, -H2, 8, H);
    ctx.fill();
    ctx.stroke();

    // Fenetre de cabine
    ctx.fillStyle = '#ddeeff';
    ctx.fillRect(L / 2 - 7, -H2 + 2, 5, H - 4);

    // Cheminee
    ctx.fillStyle = '#333';
    ctx.fillRect(-L / 2 + 4, -H2 - 4, 4, 4);

    // Roues
    ctx.fillStyle = '#222';
    [-L / 2 + 6, 0, L / 2 - 6].forEach(rx => {
      ctx.beginPath();
      ctx.arc(rx, H2, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  _assombrir(hex) {
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    r = Math.max(0, r - 50);
    g = Math.max(0, g - 50);
    b = Math.max(0, b - 50);
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  }
}
