// Cenas de golpe: Necos que saem de portais em volta do alvo e usam o índice de golpes (motor/golpes.js).
// Cada cena: { id, tags, ms, peso, rodar(m) }. Só chamam m.golpe(ator, id): o golpe toca, solta o efeito,
// fala e grita sozinho. Tag "fundo": entram no caos de fundo do site (travessuras/catalogo.js).

import { marcar } from "../../../core/pagina.js";
import { achar } from "../../../engine/sprite.js";
import { GOLPES } from "../golpes.js";

const tudo = (lista) => Promise.all(lista);
// x dentro da tela, com `margem` px de folga nas bordas
const naTela = (x, margem = 30) => Math.min(innerWidth - margem, Math.max(margem, x));

// Uma Neco de um lado do alvo, virada pra ele. dist = quantos px (do sprite) ela fica do alvo.
function aoLado(m, dist = 20) {
  const { r, esc } = m;
  const d = dist * esc;
  const esq = r.left - d > 30 || r.right + d > innerWidth - 30; // cabe à esquerda (ou não cabe à direita)
  return esq ? { x: naTela(r.left - d), lado: 1 } : { x: naTela(r.right + d), lado: -1 };
}

// Deixa o alvo chamuscado por `ms` (só se for um elemento).
function chamuscar(alvo, ms = 2000) {
  marcar(alvo, "chamuscado", ms);
}

// Fogaréu: a Neco sai de um portal do lado do alvo e cospe fogo nele. O alvo fica chamuscado 2 s.
export const fogareu = {
  id: "fogareu", tags: ["travessura", "fundo", "voto", "card"], ms: 3400, peso: 1.2,
  async rodar(m) {
    const { x, lado } = aoLado(m, 24);
    const a = m.ator({ lado });
    await a.surgir(x, m.r.bottom - 2);
    setTimeout(() => { if (m.vivo()) { chamuscar(m.alvo); m.treme(); } }, 550);
    await m.golpe(a, "chama");
    await a.sumir();
  },
};

// Boom: ela agarra o ar na frente do alvo e… bokaan! A explosão cai em cima dele e ele treme.
export const boom = {
  id: "boom", tags: ["travessura", "fundo", "voto", "card"], ms: 2600, peso: 1.2,
  async rodar(m) {
    const { r, esc } = m;
    const lado = r.cx > innerWidth / 2 ? 1 : -1;
    const a = m.ator({ lado });
    await a.surgir(naTela(r.cx - 43 * esc * lado), r.bottom - 2); // o boom sai 43 px na frente: cai no meio do alvo
    setTimeout(() => m.treme(), 170);
    await m.golpe(a, "boom");
    await a.sumir();
  },
};

// Patadas: rajada de patas no alvo, duas vezes, e ele treme a cada uma.
export const patadas = {
  id: "patadas", tags: ["travessura", "fundo", "card"], ms: 3800,
  async rodar(m) {
    const { x, lado } = aoLado(m, 30);
    const a = m.ator({ lado });
    await a.surgir(x, m.r.bottom - 2);
    m.treme();
    await m.golpe(a, "patadas");
    m.treme();
    await m.golpe(a, "patadas", { falar: false });
    await a.sumir();
  },
};

// Combo: soco → chute → boom, tudo no alvo. Só o boom fala.
export const combo = {
  id: "combo", tags: ["travessura", "fundo"], ms: 4800,
  async rodar(m) {
    const { x, lado } = aoLado(m, 24);
    const a = m.ator({ lado });
    await a.surgir(x, m.r.bottom - 2);
    await m.golpe(a, "soco", { falar: false, depois: null });
    m.treme();
    await m.golpe(a, "chute", { falar: false, depois: null });
    m.treme();
    setTimeout(() => m.treme(), 170);
    await m.golpe(a, "boom");
    await a.sumir();
  },
};

// Pilar: a Neco Archetype: Earth brota no meio do alvo e solta a coluna de luz e chove confete.
export const pilar = {
  id: "pilar", tags: ["travessura", "fundo", "voto", "festa"], ms: 2600,
  async rodar(m) {
    const { r } = m;
    const a = m.ator();
    await a.surgir(naTela(r.cx), r.bottom - 2);
    setTimeout(() => m.confete({ qtd: 24 }), 500);
    await m.golpe(a, "pilar");
    await a.sumir();
  },
};

// Gigante: o gato gigante brota da borda de baixo da tela, perto do alvo, grita e afunda.
export const gigante = {
  id: "gigante", tags: ["travessura", "fundo"], ms: 3000, peso: 0.8,
  async rodar(m) {
    const { r, esc } = m;
    const a = m.ator({ lado: r.cx > innerWidth / 2 ? -1 : 1 });
    const s = achar(GOLPES.gigante.anim);
    const x = naTela(r.cx, 90 * esc);
    const y = innerHeight + (s.pesY - s.h) * esc; // a base do desenho encosta na borda
    a.por(x, y);
    setTimeout(() => m.treme(), 150);
    await m.golpe(a, "gigante", { depois: null });
    await m.espera(500);
    await a.ir(x, y + s.h * esc + 20, { ms: 400, virar: false, easing: "ease-in" });
  },
};

// Duelo: duas Necos, uma de cada lado. Uma fica séria e luta; a outra se defende, e as duas afundam.
export const duelo = {
  id: "duelo", tags: ["travessura", "fundo"], ms: 5000, peso: 0.9,
  async rodar(m) {
    const { r, esc } = m;
    const meio = Math.max(r.width / 2, 40 * esc);
    const e = m.ator({ lado: 1 });
    const d = m.ator({ lado: -1 });
    await tudo([
      e.surgir(naTela(r.cx - meio), r.bottom - 2),
      d.surgir(naTela(r.cx + meio), r.bottom - 2, { som: null }),
    ]);
    await tudo([m.golpe(e, "seria"), m.espera(800).then(() => m.golpe(d, "defesa", { falar: false }))]);
    await tudo([m.golpe(e, "chute", { falar: false }), m.golpe(d, "defesa")]);
    await tudo([e.sumir(), d.sumir()]);
  },
};
