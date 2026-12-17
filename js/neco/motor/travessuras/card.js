// Reações a um elemento da página: carimbo, mergulho, mordida, gatinhos, ligação.
// Cada uma é async (n, alvo?) com n = a Neco principal. Sem alvo, usa algo visível na tela.
// O efeito fica na camada fixa por cima (engine/palco), na posição do alvo, e nunca bloqueia clique.

import { criar, duracao } from "../../../engine/sprite.js";
import { som } from "../../../engine/som.js";
import { espera, sorteio, entre } from "../../../engine/rng.js";
import { camada } from "../../../engine/palco.js";
import { marcar, umAlvo } from "../../../core/pagina.js";
import { nomeDe as nomeDoAlvo } from "../alvo.js";
import { fala } from "./neco.js";

const CARIMBOS = ["APROVADO, NYA", "HOMOLOGADO", "AUDITADO PELA NECO", "SITE CERTIFICADO", "NYA DE QUALIDADE"];
const LIGACOES = [
  "Alô, ${nome}? Tá todo mundo te vendo, nya.",
  "${nome}, é a Neco. Te achei na internet.",
  "Alô? ${nome}? Caiu a ligação. Inútil!",
  "${nome}, me deve um peixe agora, nya.",
  "${nome} não atende. Mandei áudio.",
];

const alvoOu = (alvo) => alvo ?? umAlvo();
const nomeDe = (alvo) => nomeDoAlvo(alvo) || "internet";

// Elemento posicionado sobre o retângulo do alvo, na camada de efeitos.
function sobre(alvo, cls) {
  const r = alvo.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = `sobre-card ${cls}`;
  Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  camada().append(el);
  return el;
}

// Carimbo "APROVADO, NYA" batendo no card.
export async function carimbo(n, alvo) {
  const a = alvoOu(alvo);
  if (!a) return fala(n);
  const el = sobre(a, "carimbo-area");
  el.innerHTML = `<span class="carimbo">${sorteio(CARIMBOS)}</span>`;
  el.firstChild.style.rotate = `${entre(-18, -6)}deg`;
  n.tocar("punch");
  n.falarJa("Carimbado!", 2000);
  som("clique");
  marcar(a, "treme", 500);
  await espera(1800);
  el.classList.add("some");
  await espera(400);
  el.remove();
}

// Uma Neco mini mergulha no card e sai.
export async function mergulho(n, alvo) {
  const a = alvoOu(alvo);
  if (!a) return fala(n);
  const el = sobre(a, "centro");
  const spr = criar("dive", 1.5, { vezes: 1 });
  el.append(spr);
  som("teleporte");
  n.falarJa("Tchibum!", 1800);
  await espera(duracao("dive") * 0.5);
  marcar(a, "treme", 500);
  await espera(duracao("dive") * 0.5 + 150);
  el.remove();
}

// A Neco "come" o card por um instante e devolve.
export async function mordida(n, alvo) {
  const a = alvoOu(alvo);
  if (!a) return fala(n);
  const el = sobre(a, "lado");
  el.append(criar("crab", 1.5));
  n.falarJa("Nhac!", 1500);
  marcar(a, "comido", 1400);
  await espera(1400);
  n.falarJa("Tá, devolvo. Tinha gosto de pixel.", 2200);
  await espera(500);
  el.remove();
}

// Chuva de gatinhos em volta do card.
export async function gatinhos(n, alvo) {
  const a = alvoOu(alvo);
  if (!a) return fala(n);
  const el = sobre(a, "centro");
  for (let i = 0; i < 6; i++) {
    const g = document.createElement("div");
    g.className = "gatinho";
    const ang = (i / 6) * Math.PI * 2 + entre(-0.3, 0.3);
    const raio = entre(60, 110);
    g.style.setProperty("--dx", `${Math.cos(ang) * raio}px`);
    g.style.setProperty("--dy", `${Math.sin(ang) * raio}px`);
    g.style.animationDelay = `${i * 60}ms`;
    g.append(criar("cheer", 1));
    el.append(g);
  }
  n.tocar("cheer");
  n.falarJa("Gatinhos de apoio, nya!", 2200);
  som("orelhas");
  await espera(1900);
  el.remove();
}

// A Neco liga pro escolhido.
export async function ligacao(n, alvo) {
  const a = alvoOu(alvo);
  if (!a) return fala(n);
  const el = sobre(a, "lado");
  const texto = sorteio(LIGACOES).replace("${nome}", nomeDe(a));
  const balao = document.createElement("span");
  balao.className = "mini-balao";
  balao.textContent = texto;
  el.append(balao);
  el.append(criar("phone", 1.5));
  n.tocar("phone");
  await espera(2600);
  el.classList.add("some");
  await espera(400);
  el.remove();
}
