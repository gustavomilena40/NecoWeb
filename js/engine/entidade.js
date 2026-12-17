// Entidade: algo que vive numa cena, com posição e um sprite.
//   class Soldado extends Entidade { update(dt, agora) { ... } }
// `el` é o elemento posicionado (translate x,y); `spr` o .spr dentro dele.

export class Entidade {
  constructor({ el, spr, x = 0, y = 0 }) {
    Object.assign(this, { el, spr, x, y });
    this.vivo = true;
    this.cena = null;
  }
  update() {}
  desenhar() { this.el.style.transform = `translate(${this.x}px, ${this.y}px)`; }
  // Centro aproximado do sprite (pra mirar e colidir).
  centro(fy = 0.5) {
    return { x: this.x + this.spr.offsetWidth / 2, y: this.y + this.spr.offsetHeight * fy };
  }
  // Tira da cena (o elemento fica: quem chama decide a animação de saída).
  morrer() {
    this.vivo = false;
    this.cena?.remover(this);
  }
}
