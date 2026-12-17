// A tela como palco: camada de efeitos por cima de tudo e medidas.

import { raiz } from "../core/ambiente.js";

export const celular = () => innerWidth < 700;

// Camada fixa por cima de tudo, que nunca bloqueia clique (.camada no CSS).
export function camada() {
  let c = raiz().querySelector(":scope > .camada");
  if (!c) { c = document.createElement("div"); c.className = "camada"; raiz().append(c); }
  return c;
}
