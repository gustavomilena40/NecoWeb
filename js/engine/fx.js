// Efeitos visuais genéricos.

import { raiz as raizDaNeco } from "../core/ambiente.js";
import { INFO, aplicar, duracao } from "./sprite.js";

// Feixe real do laser (efeito do jogo), saindo do olho do sprite `spr` que está tocando "laser".
// virado: o sprite está espelhado (olhando pra esquerda). angulo: mira (rad); sem ele, o feixe segue o olhar.
// Devolve a posição do olho na tela.
const ANG_FEIXE = -0.2; // inclinação natural dos dois feixes
export function feixe(spr, esc, { virado = false, angulo = null } = {}) {
  const f = INFO.feixe;
  const r = spr.getBoundingClientRect();
  // tiras com acessório em cima (ex.: "idle-cartola") têm `pad` linhas a mais no topo
  const pad = INFO[spr.dataset.anim]?.pad ?? 0;
  const ex = f.olhoX * esc, ey = (f.olhoY + pad) * esc;
  const olho = { x: virado ? r.right - ex : r.left + ex, y: r.top + ey };
  const el = document.createElement("div");
  el.className = "feixe spr";
  aplicar(el, "feixe", esc, { vezes: 1 });
  el.style.left = `${olho.x - f.origX * esc}px`;
  el.style.top = `${olho.y - f.origY * esc}px`;
  el.style.transformOrigin = `${f.origX * esc}px ${f.origY * esc}px`;
  el.style.transform = angulo === null ? (virado ? "scaleX(-1)" : "") : `rotate(${angulo - ANG_FEIXE}rad)`;
  raizDaNeco().append(el);
  setTimeout(() => el.remove(), duracao("feixe") + 60);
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
