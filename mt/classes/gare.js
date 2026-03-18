export class Gare {
  constructor(x, y, couleur) {
    this.x = x;
    this.y = y;
    this.couleur = couleur;
    this.taille = 34;
  }

  estAtteintePar(train) {
    return Math.abs(train.x - this.x) < this.taille * 0.8 &&
           Math.abs(train.y - this.y) < this.taille * 0.8;
  }

  dessiner(ctx) {
    const d = this.taille;
    ctx.fillStyle = this.couleur;
    ctx.fillRect(this.x - d / 2, this.y - d / 2, d, d);
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 2;
    ctx.strokeRect(this.x - d / 2, this.y - d / 2, d, d);
  }
}
