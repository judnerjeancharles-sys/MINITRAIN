export class Aiguillage {
  constructor(x, y, sorties) {
    this.x = x;
    this.y = y;
    this.sorties = sorties;
    this.etat = 0;   // 0 ou 1
    this.rayon = 16;
  }

  basculer() {
    this.etat = this.etat === 0 ? 1 : 0;
  }

  estClique(cx, cy) {
    return Math.hypot(cx - this.x, cy - this.y) <= this.rayon + 8;
  }

  // ça renvoie le prochain point par rapport a l'etat actuel
  getProchainPoint() {
    return this.sorties[this.etat].prochainPoint;
  }

  dessiner(ctx) {
    // Cercle aiguillage
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.rayon, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Carre coloré = couleur de la gare vers laquelle pointe l'etat actuel
    const couleur = this.sorties[this.etat].couleur;
    const d = 11;
    ctx.fillStyle = couleur;
    ctx.fillRect(this.x - d / 2, this.y - d / 2, d, d);

    // Petite fleche pour la direction active
    const s = this.sorties[this.etat];
    ctx.strokeStyle = couleur;
    ctx.lineWidth = 2.5;
    const ex = this.x + s.dx * (this.rayon + 10);
    const ey = this.y + s.dy * (this.rayon + 10);
    ctx.beginPath();
    ctx.moveTo(this.x + s.dx * this.rayon, this.y + s.dy * this.rayon);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    // Pointe
    const angle = Math.atan2(s.dy, s.dx);
    ctx.fillStyle = couleur;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - 7 * Math.cos(angle - 0.5), ey - 7 * Math.sin(angle - 0.5));
    ctx.lineTo(ex - 7 * Math.cos(angle + 0.5), ey - 7 * Math.sin(angle + 0.5));
    ctx.closePath();
    ctx.fill();
  }
}
