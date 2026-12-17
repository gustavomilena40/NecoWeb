// Travessuras em que a própria Neco age: laser, teleporte, fala, gigante.
// Cada uma é async (n, alvo?) com n = a Neco principal (js/casa/moradora.js).

import { aplicar, criar } from "../../../engine/sprite.js";
import { som } from "../../../engine/som.js";
import { feixe } from "../../../engine/fx.js";
import { espera, sorteio, entre } from "../../../engine/rng.js";
import { celular, camada } from "../../../engine/palco.js";
import { marcar, umAlvo } from "../../../core/pagina.js";
import { chuva } from "./invasao.js";

const FALAS = [
  ["Hmm, inútil, inútil!", "inutil"],
  ["Não quero jornal!", "jornal"],
  ["Você também vai ganhar orelhas de gato!", "orelhas"],
  ["Summer Jumbo!?", "summer"],
];

// Queima um elemento: treme e fica chamuscado.
export function queimar(alvo) {
  marcar(alvo, "treme", 600);
  marcar(alvo, "queimado", 2500);
}

// Dois tiros de laser pelo olho, virada pro alvo. Queima `alvo` ou algo na tela.
export async function laser(n, alvo) {
  if (!n.visivel) return chuva(n);
  som("laser");
  n.falarJa("Bíííim!", 2500);
  for (let tiro = 0; tiro < 2; tiro++) {
    const a = alvo ?? umAlvo();
    const r = a?.getBoundingClientRect();
    const x = r && r.left + r.width / 2, y = r && r.top + r.height / 2;
    if (r) n.olharPara(x);
    n.tocar("laser");
    await espera(320);
    const p = n.spr.getBoundingClientRect();
    const angulo = r ? Math.atan2(y - (p.top + p.height / 3), x - (p.left + p.width / 2)) : null;
    feixe(n.spr, n.escala, { virado: n.virado, angulo });
    if (a) setTimeout(() => queimar(a), 150);
    await espera(900);
  }
}

// Três pulos por portais, em lugares sorteados da tela; o último é no chão.
export function teleporte(n) {
  return n.roteiro(async () => {
    for (let pulo = 0; pulo < 3; pulo++) {
      await n.afundar();
      som("teleporte");
      await n.brotar(entre(60, innerWidth - 60), pulo === 2 ? n.piso : entre(160, n.piso));
      n.falarJa(sorteio(["Boa noiteee!", "Achou?", "Aqui, nya!", "Buuu!"]), 1300);
      await espera(1400);
    }
  });
}

export async function fala(n) {
  const [texto, nome] = sorteio(FALAS);
  n.falarJa(texto, 3000);
  n.tocar(sorteio(["hit", "cats", "phone"]));
  som(nome);
  await espera(3000);
}

export async function gigante(n) {
  const g = document.createElement("div");
  g.className = "gigante";
  const esc = celular() ? 6 : 10;
  g.append(criar("idle", esc));
  camada().append(g);
  som("summer");
  await espera(50);
  g.classList.add("sobe");
  n.falarJa("NYA.", 2500);
  await espera(2200);
  aplicar(g.firstChild, "laser", esc, { vezes: 1 });
  await espera(1000);
  g.classList.remove("sobe");
  await espera(900);
  g.remove();
}
