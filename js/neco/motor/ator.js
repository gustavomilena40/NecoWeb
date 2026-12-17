// Ator: uma Neco solta na tela, sem clique, posicionada pelos PÉS em coordenadas da viewport.
//   el (posição, translate) > corpo (vira pro lado) > .spr  +  balão (não vira, segue o ator)
// Tudo devolve promessa, pra as cenas encadearem: surgir → falar → pular → sumir.

import { INFO, aplicar, duracao } from "../../engine/sprite.js";
import { espera } from "../../engine/rng.js";
import { abrirPortal } from "./portal.js";

// Espera uma animação WAAPI acabar, com teto de tempo: fora da tela o navegador pode nem rodar os quadros
// (o gato gigante começa escondido embaixo da borda) e o .finished nunca chegaria.
const terminar = (an, ms) => Promise.race([an.finished.catch(() => {}), espera(ms + 80)]);

export class Ator {
  constructor(palco, { escala = 2, cartola = false, x = -200, y = -200, lado = 1, som = () => {} } = {}) {
    this.palco = palco;
    this.esc = escala;
    this.cartola = cartola;
    this.som = som;
    this.el = document.createElement("div");
    this.el.className = "motor-ator";
    this.corpo = document.createElement("div");
    this.corpo.className = "motor-corpo";
    this.spr = document.createElement("div");
    this.spr.className = "spr";
    this.corpo.append(this.spr);
    this.el.append(this.corpo);
    palco.append(this.el);
    this.portal = null;
    this.por(x, y);
    this.olhar(lado);
    this.oculto = true;
  }

  anim(a) { return this.cartola && INFO[`${a}-cartola`] ? `${a}-cartola` : a; }
  set oculto(v) { this.el.style.visibility = v ? "hidden" : ""; }

  por(x, y) { this.x = x; this.y = y; this.el.style.translate = `${x}px ${y}px`; }
  olhar(lado) { this.lado = lado < 0 ? -1 : 1; this.corpo.style.scale = `${this.lado} 1`; }
  olharPara(x) { this.olhar(x < this.x ? -1 : 1); }

  // Toca uma animação (uma vez por padrão). Devolve a duração (ms) já descontado o `desde`.
  tocar(a, { vezes = 1, desde = 0, rapido = 1 } = {}) {
    const nome = this.anim(a);
    const s = INFO[nome];
    if (!s) return 0;
    const t = aplicar(this.spr, nome, this.esc, { vezes, desde, rapido });
    this.spr.style.left = `${-(s.pesX ?? s.w / 2) * this.esc}px`;
    this.spr.style.top = `${-(s.pesY ?? s.h) * this.esc}px`;
    this.alto = (s.h - (s.pad ?? 0)) * this.esc;
    this.oculto = false;
    return Math.max(0, t - desde);
  }
  // Toca em loop (pose).
  pose(a = "idle") { this.tocar(a, { vezes: "infinite" }); }
  async tocarAte(a, opts) { await espera(this.tocar(a, opts)); }

  // Sai do chão por um portal (2ª metade do mergulho) ou pela animação `anim` ("surge", "saltita").
  async surgir(x, y, { portal = true, anim = "dive", som = "teleporte", depois = "idle" } = {}) {
    this.por(x, y);
    if (portal) {
      this.portal = abrirPortal(this.palco, x, y, { largura: 34 * this.esc });
      await espera(180);
    }
    if (som) this.som(som);
    const meio = anim === "dive" ? duracao(this.anim("dive")) * 0.5 : 0;
    await espera(this.tocar(anim, { desde: meio }));
    if (depois) this.pose(depois);
  }

  // Afunda no chão (1ª metade do mergulho) e some; fecha o portal.
  async sumir({ portal = true } = {}) {
    if (portal && !this.portal) this.portal = abrirPortal(this.palco, this.x, this.y, { largura: 34 * this.esc });
    this.tocar("dive");
    await espera(duracao(this.anim("dive")) * 0.5);
    this.oculto = true;
    await this.portal?.fechar();
    this.portal = null;
  }

  // Balão de fala em cima da cabeça por `ms`.
  async falar(texto, ms = 1300) {
    const b = document.createElement("div");
    b.className = "motor-balao";
    b.textContent = texto;
    b.style.bottom = `${(this.alto ?? 45 * this.esc) + 6}px`;
    this.el.append(b);
    // não deixa o balão sair da tela
    // (pela largura de layout: o retângulo na tela ainda está encolhido pela animação de entrada)
    const meio = b.offsetWidth / 2 + 4;
    const dx = Math.max(0, meio - this.x) - Math.max(0, this.x + meio - innerWidth);
    if (dx) b.style.translate = `calc(-50% + ${dx}px) 0`;
    await espera(ms);
    b.remove();
  }

  // Vai até (x, y) em `ms`, com um arco pra cima de `arco` px (pulo). Vira pro lado do movimento.
  async ir(x, y, { ms = 600, arco = 0, anim = null, virar = true, easing = "ease-in-out" } = {}) {
    // saiu de cima do portal: ele fecha (sumir() abre outro onde ela estiver)
    if (this.portal && (x !== this.x || y !== this.y)) { this.portal.fechar(); this.portal = null; }
    if (virar && x !== this.x) this.olharPara(x);
    if (anim) this.pose(anim);
    const de = [this.x, this.y];
    const meio = [(de[0] + x) / 2, Math.min(de[1], y) - arco];
    const quadros = arco
      ? [{ translate: `${de[0]}px ${de[1]}px` }, { translate: `${meio[0]}px ${meio[1]}px` }, { translate: `${x}px ${y}px` }]
      : [{ translate: `${de[0]}px ${de[1]}px` }, { translate: `${x}px ${y}px` }];
    this.por(x, y);
    await terminar(this.el.animate(quadros, { duration: ms, easing }), ms);
  }

  // Pulo no lugar (ou até x, y) com a animação de pulo.
  async pular({ x = this.x, y = this.y, altura = 40, ms = 520, anim = "pulo" } = {}) {
    this.tocar(anim, { rapido: duracao(this.anim(anim)) / ms });
    await this.ir(x, y, { ms, arco: altura, easing: "ease-out" });
  }

  // Voa por uma lista de pontos [[x, y], ...] em `ms` (caminho em curva suave pelo WAAPI).
  async voar(pontos, { ms = 1400, anim = "aviao" } = {}) {
    this.pose(anim);
    this.oculto = false;
    const [x0, y0] = pontos[0];
    const [x1, y1] = pontos.at(-1);
    this.olhar(x1 < x0 ? -1 : 1);
    this.por(x1, y1);
    await terminar(this.el.animate(pontos.map(([x, y]) => ({ translate: `${x}px ${y}px` })), { duration: ms, easing: "linear" }), ms);
  }

  remover() { this.portal?.el.remove(); this.el.remove(); }
}
