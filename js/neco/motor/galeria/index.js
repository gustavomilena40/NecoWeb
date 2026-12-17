// Galeria de tiro ao alvo: qualquer elemento vira alvo; acertou → reação de dano, boom, voz, "+10",
// ela sai voando, combo (acertos em até 2 s: ×2, ×3…) e um HUD pequeno no canto com o recorde.
//   const g = criarGaleria({ pausado });
//   g.alvo(el, { ator, aoAcertar })   // ator (motor/ator.js) opcional: com ele a galeria faz a reação e tira o el
//   g.ligar(false) · g.ligada() · g.pontos · g.destruir()
//   tapeteVivo(document.querySelector(".tapete"))   // passantes clicáveis num tapete (usa galeriaPadrao())
//
// O toque NUNCA vaza pra quem está embaixo: pointerdown para aqui (stopPropagation + preventDefault, que
// também evita foco/seleção), o tiro conta no pointerup com < 10 px de movimento (rolar a tela não atira)
// e o click seguinte é engolido na captura por ~400 ms.
// Peça do Motor da Neco: plugável e desligável, sem saber de votação. Depende da engine e do core/pausa.

import { raiz } from "../../../core/ambiente.js";
import { ler, gravar } from "../../../core/memoria.js";
import { pausado as pausadoCore } from "../../../core/pausa.js";
import { som as tocarSom, liberarSom } from "../../../engine/som.js";
import { carregar } from "../../../engine/sprite.js";
import { entre, sorteio } from "../../../engine/rng.js";
import { GOLPES, listarGolpes, soltarEfeito } from "../golpes.js";
import { ligarDesfile } from "./passante.js";

export { Passante, ligarDesfile, ANDARES, POSES } from "./passante.js";

const MOVE_MAX = 10;   // px: mais que isso é arrasto/rolagem, não tiro
const ENGOLE_MS = 400; // ms engolindo o click depois do tiro

// --- engolir o click que vem depois do toque (um só pra todas as galerias) ---
let engoleAte = 0;
const engole = (e) => {
  if (performance.now() > engoleAte) return;
  e.stopImmediatePropagation();
  e.stopPropagation();
  e.preventDefault();
};
let engolindo = false;
function engolirClique() {
  engoleAte = performance.now() + ENGOLE_MS;
  if (engolindo) return;
  engolindo = true;
  addEventListener("click", engole, true);
  addEventListener("dblclick", engole, true);
  const tirar = () => {
    if (performance.now() < engoleAte) return void setTimeout(tirar, 60);
    removeEventListener("click", engole, true);
    removeEventListener("dblclick", engole, true);
    engolindo = false;
  };
  setTimeout(tirar, ENGOLE_MS + 20);
}

export function criarGaleria({
  pausado = pausadoCore,
  recordeChave = "galeria-recorde",
  valor = 10,
  comboMs = 2000,
  som = tocarSom,
} = {}) {
  let ligada = true;
  let pontos = 0, combo = 0, ultimo = 0;
  let recorde = +ler(recordeChave, 0);
  const alvos = new Map(); // el → desligar()
  let hud = null, fx = null;

  function mostrarHud() {
    if (!hud) {
      hud = document.createElement("div");
      hud.className = "galeria-hud";
      hud.setAttribute("aria-hidden", "true");
      raiz().append(hud);
    }
    hud.hidden = !ligada;
    hud.innerHTML = `🎯 <b>${pontos}</b> · recorde ${recorde}`;
    hud.classList.remove("pulsa");
    void hud.offsetWidth;
    hud.classList.add("pulsa");
  }

  function flutuar(x, y, texto, combo) {
    if (!fx) {
      fx = document.createElement("div");
      fx.className = "galeria-fx";
      fx.setAttribute("aria-hidden", "true");
      raiz().append(fx);
    }
    const s = document.createElement("span");
    s.className = `galeria-mais${combo > 1 ? " combo" : ""}`;
    s.textContent = texto;
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    fx.append(s);
    s.animate([
      { translate: "-50% -50%", opacity: 1, scale: 0.6 },
      { translate: "-50% -110%", opacity: 1, scale: 1.15, offset: 0.25 },
      { translate: "-50% -260%", opacity: 0, scale: 1 },
    ], { duration: 900, easing: "ease-out", fill: "forwards" }).finished.then(() => s.remove(), () => s.remove());
  }

  // Reação padrão num Ator: dano sorteado + boom + voz, e sai voando girando.
  function derrubar(ator) {
    const id = sorteio(listarGolpes(["dano"]));
    const g = id && GOLPES[id];
    const t = g ? ator.tocar(g.anim, { vezes: 1 }) : 0;
    som(g?.som ?? "hidebu", 0.1); // tiro ao alvo: mais baixo, os acertos vêm em sequência
    soltarEfeito(ator.corpo, "boom", ator.esc * 0.35, { em: [0, -10] });
    const { x, y } = ator;
    setTimeout(() => {
      if (!ator.el.isConnected) return;
      const vx = entre(-200, 200);
      ator.corpo.animate([{ rotate: "0deg" }, { rotate: `${vx < 0 ? -540 : 540}deg` }], { duration: 700, easing: "ease-in", fill: "forwards" });
      ator.el.animate([
        { translate: `${x}px ${y}px`, opacity: 1 },
        { translate: `${x + vx}px ${y - 260}px`, opacity: 0 },
      ], { duration: 700, easing: "ease-in", fill: "forwards" })
        .finished.then(() => ator.el.remove(), () => ator.el.remove());
    }, Math.min(t, 420));
  }

  function acertar(el, ator, aoAcertar, e) {
    const agora = performance.now();
    combo = agora - ultimo <= comboMs ? combo + 1 : 1;
    ultimo = agora;
    const ganho = valor * combo;
    pontos += ganho;
    if (pontos > recorde) {
      recorde = pontos;
      gravar(recordeChave, recorde);
    }
    flutuar(e.clientX, e.clientY, combo > 1 ? `+${ganho} ×${combo}` : `+${ganho}`, combo);
    mostrarHud();
    el.classList.remove("galeria-alvo", "galeria-mira");
    el.classList.add("galeria-acertado");
    alvos.get(el)?.();
    aoAcertar?.({ ganho, combo, pontos });
    if (ator) derrubar(ator);
  }

  // Faz de `el` um alvo. Devolve a função que tira o alvo (o el fica).
  function alvo(el, { ator = null, aoAcertar = null } = {}) {
    for (const k of alvos.keys()) if (!k.isConnected) alvos.get(k)();
    let ini = null;
    const pode = () => ligada && !pausado() && !el.classList.contains("galeria-acertado");
    const soltar = () => { ini = null; el.classList.remove("galeria-mira"); };
    const down = (e) => {
      if (!pode() || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.stopPropagation();
      e.preventDefault(); // sem foco, sem seleção, sem mousedown de compatibilidade
      liberarSom();
      ini = { id: e.pointerId, x: e.clientX, y: e.clientY, longe: false };
      try { e.target.setPointerCapture(e.pointerId); } catch { /* ok */ }
      el.classList.add("galeria-mira"); // o passante para e não some enquanto o dedo está nele
    };
    const move = (e) => {
      if (ini && e.pointerId === ini.id && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) >= MOVE_MAX) ini.longe = true;
    };
    const up = (e) => {
      if (!ini || e.pointerId !== ini.id) return;
      e.stopPropagation();
      e.preventDefault();
      const tiro = !ini.longe && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) < MOVE_MAX;
      soltar();
      engolirClique(); // o click desse toque não chega em ninguém
      if (tiro && pode()) acertar(el, ator, aoAcertar, e);
    };
    const cancel = (e) => { if (ini && e.pointerId === ini.id) soltar(); };
    const clique = (e) => { e.stopPropagation(); e.preventDefault(); };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("click", clique);
    el.classList.toggle("galeria-alvo", ligada);
    const tirar = () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", cancel);
      el.removeEventListener("click", clique);
      el.classList.remove("galeria-alvo", "galeria-mira");
      alvos.delete(el);
    };
    alvos.set(el, tirar);
    return tirar;
  }

  return {
    alvo,
    derrubar,
    ligar(sim = true) {
      ligada = !!sim;
      for (const el of alvos.keys()) el.classList.toggle("galeria-alvo", ligada);
      if (hud) hud.hidden = !ligada;
    },
    ligada: () => ligada,
    get pontos() { return pontos; },
    get recorde() { return recorde; },
    get combo() { return combo; },
    zerar() { pontos = 0; combo = 0; ultimo = 0; if (hud) { hud.remove(); hud = null; } },
    // Tira todos os alvos, o HUD e os textos (desligar e destruir são o mesmo).
    destruir() {
      for (const tirar of [...alvos.values()]) tirar();
      hud?.remove(); fx?.remove();
      hud = fx = null;
      ligada = false;
    },
    desligar() { this.destruir(); },
  };
}

// Uma galeria só pro site (header + votação somam no mesmo placar).
let padrao = null;
export const galeriaPadrao = () => (padrao ??= criarGaleria());

// Passantes clicáveis num tapete (elemento posicionado, overflow hidden). Idempotente por elemento.
// Devolve { parar }.
const tapetes = new WeakMap();
export function tapeteVivo(el, galeria = galeriaPadrao(), opcoes = {}) {
  if (!el) return null;
  if (tapetes.has(el)) return tapetes.get(el);
  carregar().catch(() => {});
  const d = ligarDesfile(el, {
    galeria, max: 3, intervalo: () => [2, 5], primeira: 1,
    y: (h) => h - 12, esc: () => 2, pose: 0.35,
    ...opcoes,
  });
  const api = { parar() { d.parar(); tapetes.delete(el); } };
  tapetes.set(el, api);
  return api;
}
