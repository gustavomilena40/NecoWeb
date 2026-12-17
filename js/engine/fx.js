// Efeitos visuais genéricos.

import { raiz as raizDaNeco } from "../core/ambiente.js";
import { achar, aplicar } from "./sprite.js";

// O olho (na tela) da Neco do sprite `spr`, que está tocando "laser". virado: olhando pra esquerda.
export function olhoDe(spr, esc, virado = false) {
  const s = achar(spr.dataset.anim), [dx, dy] = achar("feixe").olho;
  const r = spr.getBoundingClientRect();
  const x = (s.pesX + dx) * esc;
  return { x: virado ? r.right - x : r.left + x, y: r.top + (s.pesY + dy) * esc };
}

// Feixe real do laser (partes do jogo montadas no NecoBrowser), saindo do olho. angulo: mira (rad); sem ele, vai reto.
export function feixe(spr, esc, { virado = false, angulo = null } = {}) {
  const f = achar("feixe");
  const olho = olhoDe(spr, esc, virado);
  const el = document.createElement("div");
  el.className = "feixe spr";
  const t = aplicar(el, "feixe", esc, { vezes: 1 });
  el.style.left = `${olho.x - f.pesX * esc}px`;
  el.style.top = `${olho.y - f.pesY * esc}px`;
  el.style.transformOrigin = `${f.pesX * esc}px ${f.pesY * esc}px`;
  el.style.transform = angulo === null ? (virado ? "scaleX(-1)" : "") : `rotate(${angulo}rad)`;
  raizDaNeco().append(el);
  setTimeout(() => el.remove(), t);
  return olho;
}

// Confete saindo do centro de `el` (ou de um ponto {x, y} da tela). Peças em DOM com WAAPI, sem clique.
const CORES_CONFETE = ["#f8d46e", "#ff4f3a", "#f7eee8", "#9d6bd1", "#5ad1a0"];
export function confete(el, { qtd = 36, forca = 1 } = {}) {
  const r = el.getBoundingClientRect ? el.getBoundingClientRect() : { left: el.x, top: el.y, width: 0, height: 0 };
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const raiz = document.createElement("div");
  raiz.className = "confete";
  raizDaNeco().append(raiz);
  for (let i = 0; i < qtd; i++) {
    const p = document.createElement("i");
    p.style.background = CORES_CONFETE[i % CORES_CONFETE.length];
    p.style.left = `${cx}px`;
    p.style.top = `${cy}px`;
    raiz.append(p);
    const ang = Math.random() * Math.PI * 2;
    const v = (90 + Math.random() * 140) * forca;
    const dx = Math.cos(ang) * v, dy = Math.sin(ang) * v - 80 * forca;
    p.animate([
      { transform: "translate(0, 0) rotate(0)", opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx * 1.2}px, ${dy + 160}px) rotate(${Math.random() * 900}deg)`, opacity: 0 },
    ], { duration: 1100 + Math.random() * 500, easing: "cubic-bezier(.2, .7, .4, 1)", fill: "forwards" });
  }
  setTimeout(() => raiz.remove(), 1800);
}
