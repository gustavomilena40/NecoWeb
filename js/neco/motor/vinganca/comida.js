// Comida da Neco (lata, caranguejo) e a Neco ladra que carrega um caranguejo.
// Usado no cerco (coletar e dar) e no apaziguar depois dele (entregar direto).

import { aplicar } from "../../../engine/sprite.js";
import { som } from "../../../engine/som.js";
import { entre, chance } from "../../../engine/rng.js";
import { celular } from "../../../engine/palco.js";
import { aoTocar } from "../../../engine/entrada.js";

export const escComida = () => (celular() ? 1.5 : 2);
const escItem = (tipo) => (tipo === "lata" ? (celular() ? 3 : 4) : escComida() * 1.1);

// Item no chão/caindo/andando. cls: "caindo" | "de-lado" | "parado" (+ "pra-esquerda").
// aoPegar(el, tipo) decide o que acontece no toque. Some sozinho em 9 s.
export function item(camada, tipo, x, y, cls, aoPegar) {
  const el = document.createElement("div");
  el.className = `comida ${cls}`;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  const s = document.createElement("div");
  s.className = "spr";
  aplicar(s, tipo, escItem(tipo));
  el.append(s);
  aoTocar(el, () => aoPegar(el, tipo));
  camada.append(el);
  setTimeout(() => el.remove(), 9000);
  return el;
}

// Sorteia o que nasce: lata caindo, caranguejo passando de lado ou uma ladra.
// pLata/pCaranguejo: chances acumuladas; yLado: faixa (fração da altura) do caranguejo.
export function nascer(camada, { pLata, pCaranguejo, yLado, aoPegar, ladra: opLadra }) {
  const t = Math.random();
  if (t < pLata) return item(camada, "lata", entre(20, innerWidth - 60), -40, "caindo", aoPegar);
  if (t < pCaranguejo) {
    const c = item(camada, "caranguejo", 0, entre(innerHeight * yLado[0], innerHeight * yLado[1]), "de-lado", aoPegar);
    if (chance(0.5)) c.classList.add("pra-esquerda");
    return c;
  }
  return ladra(camada, opLadra);
}

// Neco ladra atravessando a tela com um caranguejo. 3 toques e ela larga o caranguejo (aoLargar(rect)).
// Se sair da tela com ele, chama aoEscapar().
export function ladra(camada, { y = [0.35, 0.75], dura = 8000, ativo = () => true, tocarSom = () => som("clique"), aoLargar, aoEscapar } = {}) {
  const esc = escComida();
  const el = document.createElement("div");
  el.className = "ladra";
  el.style.top = `${entre(innerHeight * y[0], innerHeight * y[1])}px`;
  if (chance(0.5)) el.classList.add("pra-esquerda");
  el.innerHTML = `<div class="spr carga"></div><div class="spr corpo"></div>`;
  aplicar(el.querySelector(".carga"), "caranguejo", esc * 0.9);
  aplicar(el.querySelector(".corpo"), "ladra", esc);
  let hp = 3;
  aoTocar(el, () => {
    if (!ativo() || hp <= 0) return;
    hp--;
    el.classList.remove("apanhou");
    void el.offsetWidth;
    el.classList.add("apanhou");
    tocarSom();
    if (hp > 0) return;
    const r = el.getBoundingClientRect();
    el.remove();
    aoLargar?.(r);
  });
  camada.append(el);
  setTimeout(() => {
    if (hp > 0 && el.isConnected) aoEscapar?.();
    el.remove();
  }, dura);
  return el;
}
