// Transforma "qualquer coisa" num retângulo da tela (coordenadas da viewport), pra uma cena acontecer em volta:
//   um elemento (card, botão, título), um retângulo {x, y, w, h}, "centro", ou nada (um lugar qualquer).
// O retângulo é preso à parte visível da tela, pra as Necos não nascerem fora dela.

import { entre } from "../../engine/rng.js";

const MARGEM_TOPO = 40, MARGEM_BAIXO = 90;

export function retangulo(alvo) {
  let r;
  if (alvo instanceof Element) {
    const b = alvo.getBoundingClientRect();
    r = { left: b.left, top: b.top, width: b.width, height: b.height };
  } else if (alvo && typeof alvo === "object" && "x" in alvo) {
    r = { left: alvo.x, top: alvo.y, width: alvo.w ?? 0, height: alvo.h ?? 0 };
  } else if (alvo === "centro") {
    const l = Math.min(220, innerWidth * 0.6);
    r = { left: (innerWidth - l) / 2, top: (innerHeight - l) / 2, width: l, height: l };
  } else {
    const l = 140;
    r = { left: entre(20, Math.max(21, innerWidth - l - 20)), top: entre(MARGEM_TOPO + 60, Math.max(MARGEM_TOPO + 61, innerHeight - MARGEM_BAIXO - l)), width: l, height: l };
  }
  // preso à tela visível
  const top = Math.max(MARGEM_TOPO, Math.min(r.top, innerHeight - MARGEM_BAIXO - 40));
  const bottom = Math.max(top + 40, Math.min(r.top + r.height, innerHeight - MARGEM_BAIXO));
  const left = Math.max(8, Math.min(r.left, innerWidth - 48));
  const right = Math.max(left + 40, Math.min(r.left + r.width, innerWidth - 8));
  return { left, top, right, bottom, width: right - left, height: bottom - top, cx: (left + right) / 2, cy: (top + bottom) / 2 };
}

// Nome pra fala: um texto curto que a página já mostra (data-nome, aria-label, alt, o próprio texto) ou nada.
export function nomeDe(alvo) {
  if (!(alvo instanceof Element)) return "";
  const t = [alvo.dataset.nome, alvo.getAttribute("aria-label"), alvo.getAttribute("alt"), alvo.textContent]
    .map((x) => (x ?? "").replace(/\s+/g, " ").trim()).find(Boolean) ?? "";
  return t.length <= 28 ? t : "";
}
