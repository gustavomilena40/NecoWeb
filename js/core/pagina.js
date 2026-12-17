// A página de verdade, onde a Neco mora. Só aqui o motor encosta em elementos que não são dele.
// Regras: nada de campos de formulário, nada permanente, e tudo passa por marcar(), que dá pra desligar
// (mexerNaPagina(false)). Os efeitos são um atributo, data-neco-web="treme virado", com o CSS em css/pagina.css.

import { embaralhar, espera } from "../engine/rng.js";

const ATRIBUTO = "data-neco-web";
const SERVEM = "h1,h2,h3,h4,h5,p,li,img,picture,figure,video,article,blockquote,pre,table,button,[role=heading],[role=img]";
const INTOCAVEIS = "input,textarea,select,iframe,[contenteditable]:not([contenteditable=false])";

let podeMexer = true;
export function mexerNaPagina(v) { if (v !== undefined) podeMexer = !!v; return podeMexer; }

const serve = (el) => {
  if (!el.matches(SERVEM) || el.closest(INTOCAVEIS)) return false;
  const r = el.getBoundingClientRect();
  return r.width >= 50 && r.height >= 16 && r.width <= innerWidth * 0.85 && r.height <= innerHeight * 0.6
    && r.top > 4 && r.bottom < innerHeight - 4;
};

// Coisas visíveis da página, em ordem sorteada. Em vez de medir a página inteira (pode ter milhares de
// elementos), sorteia pontos da tela e vê o que tem embaixo de cada um.
export function alvosNaTela({ pontos = 24, filtro = null } = {}) {
  const achados = new Set();
  for (let i = 0; i < pontos; i++) {
    let el = document.elementFromPoint(Math.random() * innerWidth, Math.random() * innerHeight);
    while (el && !serve(el)) el = el.parentElement;
    if (el && (!filtro || filtro(el))) achados.add(el);
  }
  return embaralhar([...achados]);
}
export const umAlvo = (o) => alvosNaTela(o)[0] ?? null;

// Títulos com só texto dentro (os únicos que a Neco picha).
export const titulosNaTela = () =>
  [...document.querySelectorAll("h1,h2,h3,h4")].slice(0, 200).filter((el) => {
    const t = el.childNodes.length === 1 && el.firstChild.nodeType === Node.TEXT_NODE && el.firstChild.nodeValue.trim();
    return t && t.length <= 80 && serve(el);
  });

// Põe um efeito (css/pagina.css) num elemento por `ms`.
const marcas = new WeakMap(); // el → Map(efeito → timer)
export function marcar(el, efeito, ms) {
  if (!podeMexer || !(el instanceof Element)) return;
  const m = marcas.get(el) ?? new Map();
  marcas.set(el, m);
  clearTimeout(m.get(efeito));
  const escrever = () => (m.size ? el.setAttribute(ATRIBUTO, [...m.keys()].join(" ")) : el.removeAttribute(ATRIBUTO));
  m.set(efeito, setTimeout(() => { m.delete(efeito); escrever(); }, ms));
  escrever();
}

// Troca o texto de um título por `ms` e devolve o original (se a página não mexeu nele nesse meio tempo).
export async function pichar(el, texto, ms) {
  const no = el.firstChild;
  if (!podeMexer || no?.nodeType !== Node.TEXT_NODE) return;
  const original = no.nodeValue;
  no.nodeValue = texto;
  marcar(el, "pichado", ms);
  await espera(ms);
  if (no.nodeValue === texto) no.nodeValue = original;
}
