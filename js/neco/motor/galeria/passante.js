// Passantes: Necos pequenas atravessando uma área (camada fixa da tela, tapete do header…).
// Cada passante é um Ator (posição pelos PÉS) dentro de uma Entidade da engine. Às vezes para no meio
// e faz uma pose (continência, dança, luta) e depois segue. Se houver galeria, cada uma vira alvo.
//   const d = ligarDesfile(raiz, { galeria, max: 6, intervalo: () => [1.5, 4] });  d.parar();
// Depende só da engine, do core/pausa e do Ator. Não sabe de votação.

import { Entidade } from "../../../engine/entidade.js";
import { criarCena } from "../../../engine/cena.js";
import { criarLoop } from "../../../engine/loop.js";
import { entre, sorteio, chance } from "../../../engine/rng.js";
import { INFO } from "../../../engine/sprite.js";
import { pausado as pausadoCore } from "../../../core/pausa.js";
import { Ator } from "../ator.js";

// Jeitos de andar: velocidade (px/s) e, no walk, a anim acelerada junto.
export const ANDARES = {
  walk: { v: [45, 95], peso: 3, rapido: [1, 1.6] },
  corre: { v: [130, 190], peso: 2 },
  saltita: { v: [60, 100], peso: 2 },
  engatinha: { v: [25, 45], peso: 1 },
  cats: { v: [70, 120], peso: 1 },
  // voo de cobra (o meio do dash) em loop do começo ao fim da travessia, sem parar pra pose
  cobra: { v: [220, 300], peso: 1, semPose: true },
};
// Poses no meio do caminho (anim, vezes).
export const POSES = [
  { anim: "continencia", vezes: 3 },
  { anim: "danca", vezes: 1 },
  { anim: "luta", vezes: 2 },
];

function sortearAndar(lista) {
  const ok = lista.filter((a) => ANDARES[a] && (!INFO || INFO[a]));
  const total = ok.reduce((s, a) => s + ANDARES[a].peso, 0);
  let r = Math.random() * total;
  for (const a of ok) if ((r -= ANDARES[a].peso) < 0) return a;
  return ok[0] ?? "walk";
}

export class Passante extends Entidade {
  // palco: onde entra; largura: da área; y: dos pés; esc: escala; andares: ids de ANDARES; pose: chance de parar.
  constructor(palco, { largura, y, esc = 2, andares = Object.keys(ANDARES), pose = 0.3, opacidade = 1 } = {}) {
    const praDireita = chance(0.5);
    const x = praDireita ? -40 : largura + 40;
    const ator = new Ator(palco, { escala: esc, x, y, lado: praDireita ? 1 : -1 });
    ator.el.classList.add("passante");
    if (opacidade < 1) ator.el.style.opacity = opacidade;
    super({ el: ator.el, spr: ator.spr, x, y });
    this.ator = ator;
    this.largura = largura;
    this.andar = sortearAndar(andares);
    const a = ANDARES[this.andar];
    this.v = (praDireita ? 1 : -1) * entre(...a.v);
    this.rapido = a.rapido ? entre(...a.rapido) : 1;
    this.andando();
    // vai parar pra uma pose? (num ponto entre 25% e 75% da travessia)
    this.pararEm = !ANDARES[this.andar]?.semPose && chance(pose) ? entre(0.25, 0.75) * largura : null;
    this.parada = 0;
  }
  andando() { this.ator.tocar(this.andar, { vezes: "infinite", rapido: this.rapido }); }
  // Segurada pelo dedo/mouse (galeria): fica parada e não some.
  get presa() { return this.el.classList.contains("galeria-mira"); }
  update(dt) {
    if (this.presa) return;
    if (this.parada > 0) {
      this.parada -= dt;
      if (this.parada <= 0) this.andando();
      return;
    }
    const antes = this.x;
    this.x += this.v * dt;
    if (this.pararEm != null && (antes - this.pararEm) * (this.x - this.pararEm) <= 0) {
      this.pararEm = null;
      const p = sorteio(POSES.filter((p) => !INFO || INFO[p.anim]));
      if (p) this.parada = this.ator.tocar(p.anim, { vezes: p.vezes }) / 1000 || 0;
    }
    if (this.x < -140 || this.x > this.largura + 140) {
      this.morrer();
      this.el.remove();
    }
  }
  desenhar() { this.ator.por(this.x, this.y); }
}

// Liga um desfile de passantes dentro de `raiz` (posicionada: fixed ou relative, overflow hidden).
// opções:
//   galeria   — criarGaleria(...) ou null: cada passante vira alvo;
//   max       — passantes ao mesmo tempo; intervalo() → [min, max] s entre um e outro; primeira (s);
//   y(alturaDaRaiz) → y dos pés; esc() → escala; andares; pose (chance de parar); opacidade;
//   modo      — "raf" (navegador) ou "intervalo" (teste headless);
//   pausado   — () => bool: enquanto true, nada anda e a raiz fica escondida (classe .desfile-pausado).
// Devolve { raiz, parar() } (parar não remove a raiz: só os passantes).
export function ligarDesfile(raiz, {
  galeria = null, max = 6, intervalo = () => [1.5, 4], primeira = 1.5,
  y = (h) => entre(0.15, 0.85) * h, esc = () => 2, andares, pose = 0.3, opacidade = 1,
  modo = "raf", pausado = pausadoCore,
} = {}) {
  const cena = criarCena(raiz);
  let falta = primeira;
  const nascer = () => {
    const p = new Passante(raiz, { largura: raiz.clientWidth || innerWidth, y: y(raiz.clientHeight || innerHeight), esc: esc(), andares, pose, opacidade });
    cena.add(p);
    galeria?.alvo(p.el, { ator: p.ator, aoAcertar: () => p.morrer() });
  };
  const loop = criarLoop((dt, agora) => {
    const parado = pausado();
    raiz.classList.toggle("desfile-pausado", parado);
    if (parado) return;
    if (!INFO) return; // sprites ainda carregando
    falta -= dt;
    if (falta <= 0) {
      falta = entre(...intervalo());
      if (cena.tamanho < max) nascer();
    }
    cena.tick(dt, agora);
  }, { modo });
  return {
    raiz,
    get tamanho() { return cena.tamanho; },
    parar() {
      loop.parar();
      for (const p of [...cena]) { p.morrer(); p.el.remove(); }
      raiz.querySelectorAll(".passante").forEach((el) => el.remove());
      raiz.classList.remove("desfile-pausado");
    },
  };
}

