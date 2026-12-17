// Ator: uma Neco solta na tela, sem clique, posicionada pelos PÉS em coordenadas da viewport.
//   el (posição, translate) > corpo (vira pro lado) > .spr  +  balão (não vira, segue o ator)
// Tudo devolve promessa, pra as cenas encadearem: surgir → falar → pular → sumir.

import { achar, aplicar, duracao, personagem } from "../../engine/sprite.js";
import { ELENCO } from "../../engine/elenco.js";
import { espera } from "../../engine/rng.js";
import { abrirPortal } from "./portal.js";

// Espera uma animação WAAPI acabar, com teto de tempo: fora da tela o navegador pode nem rodar os quadros
// (o gato gigante começa escondido embaixo da borda) e o .finished nunca chegaria.
const terminar = (an, ms) => Promise.race([an.finished.catch(() => {}), espera(ms + 80)]);

// Alinha ao pixel da tela: sem isto o pixel art treme quando anda.
const noPixel = (v) => Math.round(v * devicePixelRatio) / devicePixelRatio;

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

  set oculto(v) { this.el.style.visibility = v ? "hidden" : ""; }

  por(x, y) { this.x = x; this.y = y; this.el.style.translate = `${noPixel(x)}px ${noPixel(y)}px`; }
  olhar(lado) { this.lado = lado < 0 ? -1 : 1; this.corpo.style.scale = `${this.lado} 1`; }
  olharPara(x) { this.olhar(x < this.x ? -1 : 1); }

  // Toca uma animação (uma vez por padrão, e fica no último quadro). Opções: as de aplicar(). Devolve a duração (ms).
  tocar(a, opts = {}) {
    const s = achar(a);
    if (!s) return 0;
    const t = aplicar(this.spr, a, this.esc, { vezes: 1, cartola: this.cartola, ...opts });
    this.spr.style.left = `${-(s.pesX ?? s.w / 2) * this.esc}px`;
    this.spr.style.top = `${-(s.pesY ?? s.h) * this.esc}px`;
    // altura da cabeça, pro balão (golpe com efeito alto não empurra o balão pra longe)
    this.alto = (Math.min(s.pesY, 46) + (this.cartola && s.chapeu ? 9 : 0)) * this.esc;
    this.oculto = false;
    return Math.max(0, t - (opts.desde ?? 0));
  }
  // Toca em loop (pose).
  pose(a = "idle", opts = {}) { this.tocar(a, { ...opts, vezes: "infinite" }); }
  // Rodopiando no ar, até alguém parar.
  poseNoAr() { const { anim, trecho } = ELENCO[personagem()].ar; this.pose(anim, { trecho }); }
  async tocarAte(a, opts) { await espera(this.tocar(a, opts)); }

  // Sai do chão por um portal; `anim` é como ela sai ("diveout", "emerge").
  async surgir(x, y, { portal = true, anim = "diveout", som = "teleporte", depois = "idle" } = {}) {
    this.por(x, y);
    if (portal) {
      this.portal = abrirPortal(this.palco, x, y, { largura: 34 * this.esc });
      await espera(180);
    }
    if (som) this.som(som);
    await espera(this.tocar(anim));
    if (depois) this.pose(depois);
  }

  // Mergulha no chão e some; fecha o portal.
  async sumir({ portal = true } = {}) {
    if (portal && !this.portal) this.portal = abrirPortal(this.palco, this.x, this.y, { largura: 34 * this.esc });
    await espera(this.tocar("divein"));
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
  async pular({ x = this.x, y = this.y, altura = 40, ms = 520, anim = "jump" } = {}) {
    this.tocar(anim, { rapido: duracao(anim) / ms });
    await this.ir(x, y, { ms, arco: altura, easing: "ease-out" });
  }

  // Voa por uma lista de pontos [[x, y], ...] em `ms` (caminho em curva suave pelo WAAPI).
  async voar(pontos, { ms = 1400, anim = "buun" } = {}) {
    if (anim === "ar") this.poseNoAr(); else this.pose(anim);
    this.oculto = false;
    const [x0, y0] = pontos[0];
    const [x1, y1] = pontos.at(-1);
    this.olhar(x1 < x0 ? -1 : 1);
    this.por(x1, y1);
    await terminar(this.el.animate(pontos.map(([x, y]) => ({ translate: `${x}px ${y}px` })), { duration: ms, easing: "linear" }), ms);
  }

  remover() { this.portal?.el.remove(); this.el.remove(); }
}
