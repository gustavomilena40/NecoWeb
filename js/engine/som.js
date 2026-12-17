// Som: só depois do primeiro toque, volume baixo, e dá pra mutar (no popup).

import { url } from "../core/ambiente.js";

let liberado = false;
let mudo = false;
const liberar = () => { liberado = true; };
addEventListener("pointerdown", liberar, { once: true, capture: true });
addEventListener("keydown", liberar, { once: true, capture: true });
// Pra quem segura o pointerdown (stopPropagation) e mesmo assim é um toque do usuário (galeria).
export const liberarSom = liberar;

export const setMudo = (v) => { mudo = v; };
export const estaMudo = () => mudo;
// Volume baixo de propósito (as vozes do jogo vêm muito altas) e no máximo SIMULTANEOS sons de uma vez:
// o mais antigo para quando chega outro (vários tiros seguidos na galeria não estouram a caixa de som).
export const VOLUME = 0.16;
let ganho = 1; // 0 a 2, por cima do volume de cada som (popup)
export const setGanho = (v) => { ganho = Math.min(2, Math.max(0, +v || 0)); };
const SIMULTANEOS = 2;
const tocando = [];
// nome: um dos sons do site (assets/neco/sons) ou "personagem/sons/S3" (os do jogo, por passo da animação)
export function som(nome, volume = VOLUME) {
  if (!liberado || mudo) return;
  const a = new Audio(url(`assets/neco/${nome.includes("/") ? nome : `sons/${nome}`}.mp3`));
  a.volume = Math.min(1, Math.min(volume, VOLUME * 1.5) * ganho);
  while (tocando.length >= SIMULTANEOS) tocando.shift().pause();
  tocando.push(a);
  a.addEventListener("ended", () => { const i = tocando.indexOf(a); if (i >= 0) tocando.splice(i, 1); }, { once: true });
  a.play().catch(() => {});
}
