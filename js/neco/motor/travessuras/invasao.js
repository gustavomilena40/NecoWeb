// Travessuras de invasão: Necos e coisas entrando na página (horda, chuva, perseguidora, telefone).

import { criar } from "../../../engine/sprite.js";
import { som } from "../../../engine/som.js";
import { espera, sorteio, entre } from "../../../engine/rng.js";
import { celular, camada } from "../../../engine/palco.js";

const LIGACOES = [
  "A Neco pediu uma pizza no seu nome.",
  "A Neco tá na linha com o Summer Jumbo.",
  "A Neco mandou áudio de 7 minutos no grupo da família.",
  "A Neco ligou pra sua mãe. Ela atendeu.",
  "A Neco assinou 14 newsletters no seu nome.",
];

export async function telefone() {
  const t = document.createElement("div");
  t.className = "toast";
  const texto = document.createElement("span");
  texto.textContent = sorteio(LIGACOES);
  t.append(criar("phone", 1.5), texto);
  camada().append(t);
  await espera(50);
  t.classList.add("visivel");
  await espera(5000);
  t.classList.remove("visivel");
  await espera(400);
  t.remove();
}

export async function horda(n) {
  const qtd = Math.round(entre(5, 9));
  for (let i = 0; i < qtd; i++) {
    const f = document.createElement("div");
    f.className = "filhote";
    f.style.animationDelay = `${i * 0.3 + entre(0, .2)}s`;
    f.style.animationDuration = `${entre(3, 5)}s`;
    f.style.bottom = `${entre(0, 30)}px`;
    f.append(criar(sorteio(["walk", "walk", "cats"]), celular() ? 1 : 1.5, { rapido: 2 }));
    camada().append(f);
    setTimeout(() => f.remove(), 9000);
  }
  n.falarJa("Minhas filhas, nya!", 2500);
  await espera(4000);
}

export async function chuva(n) {
  const c = camada();
  n.falarJa("Chuva de Neco, nya!", 3000);
  som("orelhas");
  for (let i = 0; i < (celular() ? 12 : 22); i++) {
    const w = document.createElement("div");
    w.className = "cai";
    w.style.left = `${entre(-5, 95)}%`;
    w.style.setProperty("--d", `${entre(1.8, 3.6)}s`);
    w.style.setProperty("--r", `${entre(-720, 720)}deg`);
    w.style.animationDelay = `${entre(0, 1.5)}s`;
    w.append(criar(sorteio(["hit", "idle", "dive", "cats"]), entre(1, 2.5)));
    c.append(w);
    setTimeout(() => w.remove(), 6000);
  }
  await espera(5000);
}

export async function persegue(n) {
  if (matchMedia("(hover: none)").matches) return chuva(n);
  const p = document.createElement("div");
  p.className = "perseguidora";
  const spr = criar("walk", 2, { rapido: 1.5 });
  p.append(spr);
  camada().append(p);
  let x = innerWidth / 2, y = innerHeight / 2;
  const mover = (e) => { x = e.clientX; y = e.clientY; };
  addEventListener("pointermove", mover);
  n.falarJa("Vou te pegar, nya!", 3000);
  const fim = Date.now() + 6000;
  let px = -60, py = innerHeight - 100;
  while (Date.now() < fim) {
    px += (x - 30 - px) * 0.25;
    py += (y - 40 - py) * 0.25;
    spr.style.transform = x - 30 < px ? "scaleX(-1)" : "";
    p.style.transform = `translate(${px}px, ${py}px)`;
    await espera(60);
  }
  removeEventListener("pointermove", mover);
  p.remove();
}
