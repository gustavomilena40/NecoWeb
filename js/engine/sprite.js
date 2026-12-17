// Sprites em div com CSS steps(): cada animação é uma tira PNG descrita no sprites.json
// (gerado por tools/build_assets.py: w, h, n quadros, ms por quadro; "feixe" tem origX/origY/olhoX/olhoY).

import { url } from "../core/ambiente.js";

export let INFO = null;
export async function carregar() {
  INFO ??= await (await fetch(url("assets/neco/sprites.json"))).json();
  return INFO;
}

export const duracao = (anim) => INFO[anim].ms.reduce((a, b) => a + b, 0);

// Põe a tira `anim` num elemento .spr. `desde` (ms) começa a animação no meio. Devolve a duração (ms).
export function aplicar(el, anim, esc, { vezes = "infinite", desde = 0, rapido = 1 } = {}) {
  const s = INFO[anim];
  const tempo = duracao(anim) / rapido;
  el.style.width = `${s.w * esc}px`;
  el.style.height = `${s.h * esc}px`;
  el.style.backgroundImage = `url("${url(`assets/neco/${anim}.png`)}")`;
  el.style.backgroundSize = `${s.w * s.n * esc}px ${s.h * esc}px`;
  el.style.setProperty("--w", `${s.w * s.n * esc}px`);
  el.style.setProperty("--n", s.n);
  el.style.setProperty("--t", `${tempo}ms`);
  el.style.animationIterationCount = vezes;
  el.dataset.anim = anim;
  el.style.animationDelay = `-${desde}ms`;
  el.style.animationName = "none";
  void el.offsetWidth; // reinicia a animação
  el.style.animationName = "";
  return tempo;
}

// Cria um div .spr já tocando `anim`.
export function criar(anim, esc, opts) {
  const el = document.createElement("div");
  el.className = "spr";
  aplicar(el, anim, esc, opts);
  return el;
}
