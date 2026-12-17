// Cenas de golpe: Necos que saem de portais em volta do alvo e usam o índice de golpes (motor/golpes.js).
// Cada cena: { id, tags, ms, peso, rodar(m) }. Só chamam m.golpe(ator, id): o golpe toca, solta o efeito,
// fala e grita sozinho. Tag "fundo": entram no caos de fundo do site (travessuras/catalogo.js).

import { marcar } from "../../../core/pagina.js";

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
  id: "fogareu", tags: ["travessura", "fundo", "voto", "card"], ms: 2800, peso: 1.2,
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
    await a.surgir(naTela(r.cx - 36 * esc * lado), r.bottom - 2); // o boom sai 36 px na frente: cai no meio do alvo
    setTimeout(() => m.treme(), 480);
    await m.golpe(a, "boom");
    await a.sumir();
  },
};

// Patadas: rajada de patas no alvo, duas vezes, e ele treme a cada uma.
export const patadas = {
  id: "patadas", tags: ["travessura", "fundo", "card"], ms: 2600,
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
  id: "combo", tags: ["travessura", "fundo"], ms: 3500,
  async rodar(m) {
    const { x, lado } = aoLado(m, 24);
    const a = m.ator({ lado });
    await a.surgir(x, m.r.bottom - 2);
    await m.golpe(a, "soco", { falar: false, depois: null });
    m.treme();
    await m.golpe(a, "chute", { falar: false, depois: null });
    m.treme();
    setTimeout(() => m.treme(), 480);
    await m.golpe(a, "boom");
    await a.sumir();
  },
};

// Pilar: a Neco princesa brota no meio do alvo, um pilar de luz desce nela e chove confete.
export const pilar = {
  id: "pilar", tags: ["travessura", "fundo", "voto", "festa"], ms: 2600,
  async rodar(m) {
    const { r } = m;
    const a = m.ator();
    await a.surgir(naTela(r.cx), r.bottom - 2);
    setTimeout(() => m.confete({ qtd: 24 }), 300);
    await m.golpe(a, "pilar");
    await a.sumir();
  },
};

// Gigante: o gato gigante espia pela borda de baixo da tela, perto do alvo; a tela treme e ele volta.
export const gigante = {
  id: "gigante", tags: ["travessura", "fundo"], ms: 3000, peso: 0.8,
  async rodar(m) {
    const { r, esc } = m;
    const a = m.ator({ lado: r.cx > innerWidth / 2 ? -1 : 1 });
    const alto = 190 * esc; // a tira "gigante" tem os pés 27 px abaixo do quadro
    const x = naTela(r.cx, 90 * esc);
    const escondido = innerHeight + 27 * esc + alto;
    a.por(x, escondido);
    a.pose("gigante");
    await a.ir(x, escondido - alto * 0.6, { ms: 450, virar: false, easing: "ease-out" });
    m.treme();
    await m.golpe(a, "gigante", { depois: "gigante" });
    m.treme();
    await m.golpe(a, "gigante", { falar: false, depois: "gigante" });
    await a.ir(x, escondido, { ms: 400, virar: false, easing: "ease-in" });
  },
};

// Duelo: duas Necos, uma de cada lado. Uma fica séria e luta; a outra esquiva, e as duas afundam.
export const duelo = {
  id: "duelo", tags: ["travessura", "fundo"], ms: 3500, peso: 0.9,
  async rodar(m) {
    const { r, esc } = m;
    const meio = Math.max(r.width / 2, 40 * esc);
    const e = m.ator({ lado: 1 });
    const d = m.ator({ lado: -1 });
    await tudo([
      e.surgir(naTela(r.cx - meio), r.bottom - 2),
      d.surgir(naTela(r.cx + meio), r.bottom - 2, { som: null }),
    ]);
    await tudo([m.golpe(e, "seria"), m.espera(800).then(() => m.golpe(d, "esquiva", { falar: false }))]);
    await tudo([m.golpe(e, "chute", { falar: false }), m.golpe(d, "esquiva")]);
    await tudo([e.sumir(), d.sumir()]);
  },
};
