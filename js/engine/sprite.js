// Sprites: toca as animações do jogo do mesmo jeito que o NecoBrowser (Neco.Mascot.Anim.pas).
// Cada animação é uma folha de células em grade (2 px de vão) e uma lista de PASSOS: a célula de cada passo e
// quanto ele dura. Uma célula pode aparecer várias vezes, e o laço pode voltar pro meio (a corrida tem uma largada).
// Tudo vem do assets/neco/sprites.json, gerado por ferramentas/exportar.py. Não mexer nos números à mão.

import { url } from "../core/ambiente.js";
import { TROCA } from "./elenco.js";
import { som } from "./som.js";

const VAO = 2;
const CARTOLA = { w: 18, h: 13, afunda: 4 }; // px do sprite; a aba entra um pouco no cabelo

export let INFO = null; // { aacc: { nome, anims }, chaos: {…}, itens: {…} }
let quem = "aacc";

export async function carregar() {
  if (INFO) return INFO;
  const dados = await (await fetch(url("assets/neco/sprites.json"))).json();
  for (const [id, p] of Object.entries(dados)) {
    for (const [nome, a] of Object.entries(p.anims)) Object.assign(a, { nome, de: id, total: soma(a.ms) });
  }
  return (INFO ??= dados);
}

// Quem é a Neco: "aacc" (Neco-Arc) ou "chaos" (Neco Chaos). Vale pra todas as Necos da página.
export const personagem = () => quem;
export function definirPersonagem(id) { quem = INFO && !INFO[id]?.anims.idle ? "aacc" : id; }

// A animação com esse nome na personagem de agora. A que ela não tem vira a equivalente (elenco.js).
export function achar(anim) {
  const a = INFO?.[quem]?.anims;
  return a?.[anim] ?? a?.[TROCA[quem]?.[anim]] ?? INFO?.itens.anims[anim] ?? null;
}

const soma = (l) => l.reduce((a, b) => a + b, 0);
// Duração (ms) de `vezes` passadas (a partir da segunda, só o trecho do laço).
export function duracao(anim, vezes = 1) {
  const s = achar(anim);
  return s ? s.total + (vezes - 1) * soma(s.ms.slice(Math.max(0, s.volta))) : 0;
}

// Um quadro-chave por passo, cada um parado até o próximo (steps(1)).
function quadros(s, ini, fim, valor) {
  const total = soma(s.ms.slice(ini, fim));
  const out = [];
  let t = 0;
  for (let i = ini; i < fim; i++) {
    out.push({ ...valor(s.passos[i]), offset: t / total, easing: "steps(1, end)" });
    t += s.ms[i];
  }
  out.push({ ...valor(s.passos[fim - 1]), offset: 1 });
  return out;
}

// Toca do passo `ini` ao `fim`, `vezes` passadas; a partir da segunda, só do passo `volta` em diante.
function animar(el, s, valor, { ini, fim, vezes, desde, rapido }) {
  const volta = Math.max(ini, s.volta);
  const t1 = soma(s.ms.slice(ini, fim)) / rapido;
  const sem = vezes === "infinite";
  const inteira = volta === ini;
  el.animate(quadros(s, ini, fim, valor), {
    duration: t1, delay: -desde, iterations: inteira ? (sem ? Infinity : vezes) : 1, fill: "forwards",
  });
  if (!inteira && (sem || vezes > 1)) {
    el.animate(quadros(s, volta, fim, valor), {
      duration: soma(s.ms.slice(volta, fim)) / rapido, delay: t1 - desde, iterations: sem ? Infinity : vezes - 1, fill: "forwards",
    });
  }
}

function parar(el) {
  el.getAnimations().forEach((a) => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); });
  el.relogiosDeSom?.forEach(clearTimeout);
  el.relogiosDeSom = [];
}

// Os sons do jogo, no passo em que o jogo toca. "V": sorteia uma das vozes; "E": efeito.
function sonorizar(el, s, { desde, rapido }) {
  for (const [passo, , nomes] of s.sons ?? []) {
    const t = (soma(s.ms.slice(0, passo)) - desde) / rapido;
    if (t < 0) continue;
    const nome = nomes[Math.floor(Math.random() * nomes.length)];
    el.relogiosDeSom.push(setTimeout(() => { if (el.isConnected) som(`${s.de}/sons/${nome}`, 0.24); }, t));
  }
}

// Põe a animação `anim` num elemento .spr. Devolve a duração (ms) do que vai tocar (uma passada, se infinita).
//   vezes    "infinite" ou quantas passadas (no fim, fica no último quadro)
//   desde    começa no meio (ms) · rapido: multiplica a velocidade · trecho: [ini, fim] toca só esses passos
//   cartola  com a cartola na cabeça · sonora: toca os sons do jogo junto
export function aplicar(el, anim, esc, { vezes = "infinite", desde = 0, rapido = 1, trecho = null, cartola = false, sonora = false } = {}) {
  const s = achar(anim);
  if (!s) return 0;
  const [ini, fim] = trecho ?? [0, s.passos.length];
  parar(el);
  el.dataset.anim = anim;
  const linhas = Math.ceil(s.n / s.cols);
  Object.assign(el.style, {
    width: `${s.w * esc}px`, height: `${s.h * esc}px`,
    backgroundImage: `url("${url(`assets/neco/${s.de}/${s.nome}.png`)}")`,
    backgroundSize: `${(s.cols * (s.w + VAO) - VAO) * esc}px ${(linhas * (s.h + VAO) - VAO) * esc}px`,
    // pixel inteiro: nítido. Escala quebrada: suaviza, senão uns pixels saem mais gordos que outros.
    imageRendering: Number.isInteger(esc * devicePixelRatio) ? "pixelated" : "auto",
  });
  const op = { ini, fim, vezes, desde: desde / rapido, rapido };
  animar(el, s, (c) => ({
    backgroundPosition: c < 0 ? "-99999px 0" : `${-(c % s.cols) * (s.w + VAO) * esc}px ${-Math.floor(c / s.cols) * (s.h + VAO) * esc}px`,
  }), op);
  vestirCartola(el, s, esc, cartola, op);
  if (sonora) sonorizar(el, s, { desde, rapido });
  return trecho ? soma(s.ms.slice(ini, fim)) / rapido : duracao(anim, vezes === "infinite" ? 1 : vezes) / rapido;
}

// A cartola é um filho do .spr que segue a cabeça, célula por célula.
function vestirCartola(el, s, esc, usa, op) {
  let c = el.querySelector(":scope > .chapeu");
  if (!usa || !s.chapeu) return void c?.remove();
  if (!c) {
    c = document.createElement("i");
    c.className = "chapeu";
    c.style.backgroundImage = `url("${url("assets/neco/cartola.png")}")`;
    el.append(c);
  }
  parar(c);
  c.style.width = `${CARTOLA.w * esc}px`;
  c.style.height = `${CARTOLA.h * esc}px`;
  animar(c, s, (k) => {
    const p = s.chapeu[k];
    return { translate: p ? `${(p[0] - CARTOLA.w / 2) * esc}px ${(p[1] + CARTOLA.afunda - CARTOLA.h) * esc}px` : "-99999px 0" };
  }, op);
}

// Cria um div .spr já tocando `anim`.
export function criar(anim, esc, opts) {
  const el = document.createElement("div");
  el.className = "spr";
  aplicar(el, anim, esc, opts);
  return el;
}
