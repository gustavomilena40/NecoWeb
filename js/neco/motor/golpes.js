// Índice de golpes da Neco: tudo que ela sabe fazer, como dado. A gente "só chama":
//   await golpe(ator, "chama")            // toca, solta o efeito, fala e grita
//   listarGolpes(["clique"])              // os golpes com essas tags (só os ligados)
//   ligarGolpe("gigante", false)          // desliga um golpe (some dos sorteios e golpe() recusa)
//
// Cada golpe: { anim, vezes?, fx?: { anim, em: [dx, dy] (px do sprite a partir dos pés), aos: ms },
//   som?, fala?, ms? (tempo total mínimo), tags }.
// As tiras vêm do Dossiê Neco-Arc (tools/build_assets.py, TIRAS). O efeito fica DENTRO do corpo do ator,
// então vira junto com ela (lado) e usa a mesma âncora dos pés.
// Ver neco/motor/LEIAME.md (Índice de golpes).

import { INFO, aplicar, duracao } from "../../engine/sprite.js";
import { espera } from "../../engine/rng.js";

export const GOLPES = {
  chama: { anim: "cospe", fx: { anim: "chama", em: [17, -19], aos: 250 }, som: "queime", fala: "Queime tudo!", tags: ["ataque", "fogo", "clique", "fundo"] },
  boom: { anim: "agarra", fx: { anim: "boom", em: [36, 0], aos: 450 }, som: "bokaan", fala: "Time… bokaan!", tags: ["ataque", "clique", "fundo"] },
  patadas: { anim: "patada", vezes: 4, fx: { anim: "pata", em: [34, -26], aos: 0, vezes: 4 }, som: "shaa", fala: "Shaaa!", tags: ["ataque", "clique"] },
  soco: { anim: "soco", som: "panch", fala: "Paaanch!", tags: ["ataque", "clique"] },
  chute: { anim: "chute", som: "kick", fala: "Kiiick!", tags: ["ataque", "clique"] },
  pilar: { anim: "princesa", fx: { anim: "pilar", em: [0, 0], aos: 200 }, som: "love", fala: "Vencedora, nya!", tags: ["festa", "clique", "fundo"] },
  gigante: { anim: "gigante", vezes: 2, som: "godcat", fala: "Gooood… Caaat!", tags: ["grande", "clique", "fundo"] },
  continencia: { anim: "continencia", vezes: 2, som: "sim", fala: "Sir, yes sir!", tags: ["pose", "clique"] },
  seria: { anim: "luta", som: "seria", fala: "Agora você me deixou séria, nya.", ms: 1600, tags: ["pose", "clique"] },
  carrega: { anim: "carrega", vezes: 5, som: "nhowa", fala: "Nhowaaa!", tags: ["pose", "clique"] },
  susto: { anim: "susto", som: "nhowa", fala: "Nya?!", ms: 700, tags: ["pose", "reacao", "clique"] },
  dash: { anim: "dash", som: "immelmann", fala: "Immelmann!", tags: ["movimento", "clique"] },
  esquiva: { anim: "esquiva", vezes: 2, som: "naoacerta", fala: "Não acerta, nyaa!", tags: ["movimento", "reacao", "clique"] },
  // reações a dano (tiro ao alvo)
  apanha: { anim: "apanha", som: "hidebu", tags: ["dano"] },
  apanhaar: { anim: "apanhaar", som: "gyafun", tags: ["dano"] },
  cai: { anim: "cai", som: "hidebu", tags: ["dano"] },
  voa: { anim: "voa", som: "ko", tags: ["dano"] },
  esmagada: { anim: "esmagada", som: "gyafun", ms: 500, tags: ["dano"] },
  ko: { anim: "ko", fx: { anim: "boom", em: [0, 0], aos: 0 }, som: "ko", tags: ["dano"] },
};

const desligados = new Set();
export const ligarGolpe = (id, sim = true) => { if (sim) desligados.delete(id); else desligados.add(id); };
export const golpeLigado = (id) => !!GOLPES[id] && !desligados.has(id);
// Ids dos golpes ligados que têm TODAS as tags pedidas (e cujas tiras existem no sprites.json carregado).
export const listarGolpes = (tags = []) => Object.keys(GOLPES).filter((id) =>
  golpeLigado(id) && tags.every((t) => GOLPES[id].tags.includes(t)) && (!INFO || INFO[GOLPES[id].anim]));

// Duração estimada do golpe (ms), sem tocar.
export function duracaoGolpe(id) {
  const g = GOLPES[id];
  if (!g || !INFO?.[g.anim]) return 0;
  const corpo = duracao(g.anim) * (g.vezes ?? 1);
  const fx = g.fx && INFO[g.fx.anim] ? g.fx.aos + duracao(g.fx.anim) * (g.fx.vezes ?? 1) : 0;
  return Math.max(corpo, fx, g.ms ?? 0);
}

// Efeito solto dentro de um corpo (origem = pés). Some sozinho no fim; devolve a duração.
export function soltarEfeito(corpo, anim, esc, { em = [0, 0], vezes = 1 } = {}) {
  const s = INFO?.[anim];
  if (!s) return 0;
  const el = document.createElement("div");
  el.className = `spr motor-fx${s.mistura ? " mistura" : ""}`;
  const t = aplicar(el, anim, esc, { vezes });
  el.style.left = `${(em[0] - (s.pesX ?? s.w / 2)) * esc}px`;
  el.style.top = `${(em[1] - (s.pesY ?? s.h)) * esc}px`;
  corpo.append(el);
  setTimeout(() => el.remove(), t * vezes + 30);
  return t * vezes;
}

// Executa um golpe num Ator (motor/ator.js). Devolve uma promessa que resolve com a duração (ms)
// quando o golpe acaba; 0 se o golpe não existe, está desligado ou falta a tira.
// opções: { falar = true, som = true, depois = "idle" (pose ao fim; null = deixa no último quadro) }
export async function golpe(ator, id, { falar = true, som = true, depois = "idle" } = {}) {
  const g = GOLPES[id];
  if (!g || !golpeLigado(id) || !INFO?.[g.anim]) return 0;
  const total = duracaoGolpe(id);
  ator.tocar(g.anim, { vezes: g.vezes ?? 1 });
  if (som && g.som) ator.som(g.som);
  if (falar && g.fala) ator.falar(g.fala, Math.max(900, total));
  if (g.fx) setTimeout(() => {
    if (ator.el.isConnected) soltarEfeito(ator.corpo, g.fx.anim, ator.esc, g.fx);
  }, g.fx.aos ?? 0);
  await espera(total);
  if (depois && ator.el.isConnected) ator.pose(depois);
  return total;
}
