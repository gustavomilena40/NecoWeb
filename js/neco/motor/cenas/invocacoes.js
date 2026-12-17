// Invocações: ela chama, e o reforço atravessa o chão da tela. São as do NecoBrowser (DefineEvents de
// Neco.Mascot.Char.*.pas), com os mesmos tempos e velocidades (px do sprite, vezes o tamanho).
//
// Cada uma: { id, de ("aacc", "chaos" ou nada = as duas), antes?, chama (a animação dela), aos (ms até o reforço sair),
//   quem: lista de { anim, v (0 = fica no lugar), x (px à frente dela; sem x, vem de fora da tela), atraso, vida, pulo },
//   depois }.

import { achar, duracao } from "../../../engine/sprite.js";
import { entre } from "../../../engine/rng.js";

const fila = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const trem = (chama, aos) => ({ chama, aos, quem: () => fila(3, (i) => ({ anim: "m_fly", v: 150, atraso: i * 300, pulo: 14 })), depois: "cheer" });

const LISTA = [
  { id: "foguetes", de: "aacc", chama: "summon", aos: 180, quem: () => fila(3, (i) => ({ anim: "m_rocket", x: 10, v: 260 + i * 60, atraso: i * 180 })), depois: "salute" },
  { id: "reforco", de: "aacc", chama: "phoneex", aos: 450, quem: () => fila(3 + Math.floor(entre(0, 3)), (i) => ({ anim: "m_run", v: entre(230, 310), atraso: i * 260 })), depois: "point" },
  { id: "voadora", de: "aacc", chama: "callfly", aos: 300, quem: () => [{ anim: "m_fly", x: 0, v: 110, pulo: 16 }], depois: "cheer" },
  { id: "festinha", de: "aacc", chama: "kiai", aos: 200, quem: () => [{ anim: "m_pop", x: 34, vida: 3400 }, { anim: "m_pop", x: 64, atraso: 250, vida: 3200 }], depois: "dance2" },
  { id: "luz", de: "aacc", chama: "phoneex", aos: 450, quem: () => [{ anim: "m_earth", x: 70 }], depois: "hooray" },
  { id: "fantasma", de: "aacc", chama: "phoneex", aos: 450, quem: () => [{ anim: "m_shadow", v: 200 }], depois: "lookback" },
  { id: "trem", de: "aacc", ...trem("summon", 180) },
  { id: "cervo", de: "chaos", chama: "calldeer", aos: 200, quem: () => [{ anim: "m_deer", x: 20, v: 300 }], depois: "grin" },
  { id: "feras", de: "chaos", chama: "adcall", aos: 300, depois: "victory",
    quem: () => [{ anim: "m_horde", v: 240 }, { anim: "m_horde", v: 240, atraso: 500 }, { anim: "m_horde2", v: 180, atraso: 900 }] },
  { id: "chaosona", de: "chaos", chama: "catgen", aos: 300, quem: () => [{ anim: "m_cat", x: 70, vida: 1600 }], depois: "babaan" },
  { id: "trem-chaos", de: "chaos", ...trem("calldeer", 200) },
];

// Um invocado: anda em laço até sair da tela ou, parado, toca uma vez (ou por `vida` ms).
async function invocar(m, { anim, v = 0, x = null, atraso = 0, vida = 0, pulo = 0 }, dela, lado) {
  await m.espera(atraso);
  if (!m.vivo()) return;
  const { esc } = m;
  const s = achar(anim);
  const larg = s.w * esc;
  const a = m.ator({ lado: v ? lado : -lado });
  const de = x === null ? (lado > 0 ? -larg / 2 : innerWidth + larg / 2) : dela + lado * x * esc;
  // bicho grande: a base do desenho encosta no chão
  const y = innerHeight - 4 + (s.fundo ? (s.pesY - s.h) * esc + 4 : 0);
  a.por(de, y);
  if (pulo) {
    const alto = pulo * esc;
    a.corpo.animate([{ translate: "0 0", easing: "ease-out" }, { translate: `0 ${-alto}px`, easing: "ease-in" }, { translate: "0 0" }],
      { duration: duracao(anim), iterations: Infinity });
  }
  if (!v) return m.espera(Math.max(a.tocar(anim, { sonora: true }), vida));
  a.pose(anim, { sonora: true });
  const ate = lado > 0 ? innerWidth + larg : -larg;
  await a.ir(ate, y, { ms: (Math.abs(ate - de) / (v * esc)) * 1000, easing: "linear", virar: false });
}

export const INVOCACOES = LISTA.map((i) => ({
  id: i.id, de: i.de, tags: ["invocacao", "fundo"], ms: 12000, peso: 0.35,
  async rodar(m) {
    const { neco } = m;
    if (!neco?.visivel) return;
    const { x } = neco.pes();
    const lado = x < innerWidth / 2 ? 1 : -1; // pro lado com mais espaço
    neco.olharPara(x + lado);
    const t = neco.tocar(i.chama, { sonora: true });
    await m.espera(i.aos);
    const chegam = Promise.all(i.quem().map((q) => invocar(m, q, x, lado)));
    await m.espera(t - i.aos);
    neco.tocar(i.depois, { sonora: true });
    await chegam;
  },
}));
