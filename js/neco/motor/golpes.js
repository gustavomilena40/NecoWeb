// Índice de golpes da Neco: tudo que ela sabe fazer, como dado. A gente "só chama":
//   await golpe(ator, "chama")            // toca, solta o efeito, fala e grita
//   listarGolpes(["clique"])              // os golpes com essas tags (só os ligados)
//   ligarGolpe("gigante", false)          // desliga um golpe (some dos sorteios e golpe() recusa)
//
// Cada golpe: { anim, fx?: { anim, em: [dx, dy] (px do sprite a partir dos pés), aos: ms }, som?, fala?, tags }.
// As animações são as do NecoBrowser, com o efeito (fogo, patinhas, luz) já montado no quadro certo, e trazem os
// próprios sons. `som` só toca quando a animação não tem nenhum.

import { achar, aplicar, duracao } from "../../engine/sprite.js";
import { espera } from "../../engine/rng.js";

export const GOLPES = {
  chama: { anim: "fire", fala: "Queime tudo!", tags: ["ataque", "fogo", "clique", "fundo"] },
  labareda: { anim: "fire2", fala: "Nyaaa!", tags: ["ataque", "fogo", "clique"] },
  boom: { anim: "grab", fx: { anim: "boom", em: [43, 14], aos: 134 }, som: "bokaan", fala: "Time… bokaan!", tags: ["ataque", "clique", "fundo"] },
  patadas: { anim: "kicks", som: "shaa", fala: "Shaaa!", tags: ["ataque", "clique"] },
  socos: { anim: "shubaba", som: "shaa", fala: "Shubababa!", tags: ["ataque", "clique"] },
  soco: { anim: "punch", som: "panch", fala: "Paaanch!", tags: ["ataque", "clique"] },
  garra: { anim: "catpunch", som: "panch", fala: "Nya!", tags: ["ataque", "clique"] },
  chute: { anim: "kick", som: "kick", fala: "Kiiick!", tags: ["ataque", "clique"] },
  cabecona: { anim: "bigface", som: "nyanya", fala: "NYA!", tags: ["ataque", "clique"] },
  tornado: { anim: "roll", som: "immelmann", fala: "Nyampsey Roll!", tags: ["grande", "ataque", "clique"] },
  pilar: { anim: "m_earth", som: "love", fala: "Vencedora, nya!", tags: ["festa", "fundo"] },
  gigante: { anim: "m_giant", som: "godcat", fala: "Gooood… Caaat!", tags: ["grande", "fundo"] },
  continencia: { anim: "salute", som: "sim", fala: "Sir, yes sir!", tags: ["pose", "clique"] },
  seria: { anim: "pose", som: "seria", fala: "Agora você me deixou séria, nya.", tags: ["pose", "clique"] },
  carrega: { anim: "charge", som: "nhowa", fala: "Nhowaaa!", tags: ["pose", "clique"] },
  grito: { anim: "kiai", som: "nhowa", fala: "Nya?!", tags: ["pose", "reacao", "clique"] },
  pirueta: { anim: "flip", som: "immelmann", fala: "Immelmann!", tags: ["movimento", "clique"] },
  defesa: { anim: "guard", som: "naoacerta", fala: "Não acerta, nyaa!", tags: ["movimento", "reacao", "clique"] },
  // reações a dano (tiro ao alvo)
  tapa: { anim: "ouch", som: "hidebu", tags: ["dano"] },
  barriga: { anim: "ouch2", som: "gyafun", tags: ["dano"] },
  rodopio: { anim: "blown", som: "ko", tags: ["dano"] },
  barrigada: { anim: "flop", som: "hidebu", tags: ["dano"] },
};

const desligados = new Set();
export const ligarGolpe = (id, sim = true) => { if (sim) desligados.delete(id); else desligados.add(id); };
export const golpeLigado = (id) => !!GOLPES[id] && !desligados.has(id);
// Ids dos golpes ligados que têm TODAS as tags pedidas (e cujas tiras existem no sprites.json carregado).
export const listarGolpes = (tags = []) => Object.keys(GOLPES).filter((id) =>
  golpeLigado(id) && tags.every((t) => GOLPES[id].tags.includes(t)) && !!achar(GOLPES[id].anim));

// Duração estimada do golpe (ms), sem tocar.
export function duracaoGolpe(id) {
  const g = GOLPES[id];
  if (!g || !achar(g.anim)) return 0;
  return Math.max(duracao(g.anim), g.fx ? g.fx.aos + duracao(g.fx.anim) : 0);
}

// Efeito solto dentro de um corpo (origem = pés). Some sozinho no fim; devolve a duração.
export function soltarEfeito(corpo, anim, esc, { em = [0, 0] } = {}) {
  const s = achar(anim);
  if (!s) return 0;
  const el = document.createElement("div");
  el.className = "spr motor-fx";
  const t = aplicar(el, anim, esc, { vezes: 1 });
  el.style.left = `${(em[0] - s.pesX) * esc}px`;
  el.style.top = `${(em[1] - s.pesY) * esc}px`;
  corpo.append(el);
  setTimeout(() => el.remove(), t);
  return t;
}

// Começa um golpe num Ator: animação, sons e efeito. Devolve a duração (ms). A fala fica com quem chama.
export function comecarGolpe(ator, id, { som = true } = {}) {
  const g = GOLPES[id];
  if (!g || !golpeLigado(id) || !achar(g.anim)) return 0;
  ator.tocar(g.anim, { sonora: som });
  if (som && g.som && !achar(g.anim).sons) ator.som(g.som);
  if (g.fx) setTimeout(() => {
    if (ator.el.isConnected && ator.spr.dataset.anim === g.anim) soltarEfeito(ator.corpo, g.fx.anim, ator.esc, g.fx);
  }, g.fx.aos);
  return duracaoGolpe(id);
}

// Executa um golpe num Ator (motor/ator.js). Devolve uma promessa que resolve com a duração (ms)
// quando o golpe acaba; 0 se o golpe não existe, está desligado ou falta a animação.
// opções: { falar = true, som = true, depois = "idle" (pose ao fim; null = deixa no último quadro) }
export async function golpe(ator, id, { falar = true, som = true, depois = "idle" } = {}) {
  const total = comecarGolpe(ator, id, { som });
  if (!total) return 0;
  if (falar && GOLPES[id].fala) ator.falar(GOLPES[id].fala, Math.max(900, total));
  await espera(total);
  if (depois && ator.el.isConnected) ator.pose(depois);
  return total;
}
