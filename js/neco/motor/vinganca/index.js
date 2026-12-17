// Vingança da Neco: quem cutuca demais leva um cerco. Depois dele, ela quer comida (apaziguar).
//   fúria 0: 5 cliques · 1: 4 · 2+: 3. Os últimos cliques antes do limite trazem avisos.
// Com fúria, de vez em quando um caranguejo cruza a tela embaixo: dar pra ela baixa 1 nível.
//
// Plugável: plugarVinganca(neco, { gatilho, aoCutucar }) liga em qualquer Neco (a do header, a apresentadora…)
// e devolve { desligar() }. A plugada por último é a que fica brava e reage. A fúria é uma só por navegador.
// Desligável: vingancaLigada(false) desliga tudo; cutucar vira só a reação normal (aoCutucar).

import { raiz } from "../../../core/ambiente.js";
import { pausado, pausadoPor } from "../../../core/pausa.js";
import { aplicar } from "../../../engine/sprite.js";
import { som } from "../../../engine/som.js";
import { entre, sorteio } from "../../../engine/rng.js";
import { celular } from "../../../engine/palco.js";
import { estado } from "./estado.js";
import { furia, baixarFuria, mostrarFuria } from "./furia.js";
import { apaziguar, apaziguando, pararApaziguar } from "./apaziguar.js";
import { cerco } from "./cerco.js";

export { furia, mostrarFuria };

const JANELA = 5000;
const AVISOS = [
  ["Ei! Para de me cutucar!", "Mais UMA e eu chamo a chefe, nya…"],
  ["De novo?! Você não aprende, nya?", "Já tô discando."],
  ["Você escolheu isso."],
  ["NYA."],
];
let cliques = [];

export async function vinganca(n = estado.neco) {
  pararApaziguar();
  estado.ativa = true;
  const fim = await cerco(n);
  estado.ativa = false;
  if (fim !== "alimentada" && fim !== "cancelado") setTimeout(() => !estado.ativa && !pausadoPor("fora") && apaziguar(n), 2500);
}

// Encerra o que estiver rolando (a Neco foi pra outra aba ou foi desligada).
export function largarVinganca() {
  estado.fugir?.();
  pararApaziguar();
}

// Chamado a cada clique na Neco `n`. Devolve true se a vingança assumiu.
export function cutucada(n = estado.neco) {
  if (!estado.ligada || !n) return false;
  if (estado.ativa) return true;
  const f = furia();
  const limite = Math.max(3, 5 - f);
  const agora = Date.now();
  cliques = cliques.filter((t) => agora - t < JANELA);
  cliques.push(agora);
  const k = cliques.length;
  if (k >= limite) {
    cliques = [];
    vinganca(n);
    return true;
  }
  const avisos = AVISOS[Math.min(f, AVISOS.length - 1)];
  // os avisos ocupam os últimos cliques antes do limite
  const i = k - (limite - avisos.length);
  if (i >= 0 && i < avisos.length) n.falarJa(avisos[i], 2400);
  return false;
}

// Um caranguejo atravessa a tela embaixo. Quem pega dá pra Neco e ela acalma 1 nível.
function oferenda() {
  const neco = estado.neco;
  if (!neco) return;
  const chao = document.createElement("div");
  chao.className = "camada-comida";
  const el = document.createElement("button");
  el.className = "oferta";
  el.setAttribute("aria-label", "Pegar o caranguejo e dar pra Neco");
  const spr = document.createElement("div");
  spr.className = "spr";
  aplicar(spr, "caranguejo", celular() ? 1.5 : 2);
  el.append(spr);
  chao.append(el);
  raiz().append(chao);
  neco.falarJa(sorteio(["Ei… aquilo é um caranguejo?", "CARANGUEJO! Pega pra mim!", "Hmpf… se alguém me desse um caranguejo…"]), 3000);
  const sai = setTimeout(() => chao.remove(), 9000);
  el.addEventListener("click", () => {
    clearTimeout(sai);
    chao.remove();
    som("orelhas");
    baixarFuria();
    neco.tocarPor("comer", 2200);
    neco.falarJa(furia() > 0 ? "Nyam… tô um pouco menos brava." : "Nyaaa~ Tá perdoado, nya!", 3000);
  });
}

// Liga/desliga a vingança inteira (sem argumento, só diz se está ligada).
export function vingancaLigada(v) {
  if (v !== undefined) {
    estado.ligada = !!v;
    if (!v) { pararApaziguar(); cliques = []; }
    mostrarFuria();
  }
  return estado.ligada;
}
export const vingancaAtiva = () => estado.ativa;

// Relógio da fúria e dos caranguejos: um só por página, começa no 1º plug.
let relogio = false;
function ligarRelogio() {
  if (relogio) return;
  relogio = true;
  setInterval(mostrarFuria, 60000);
  const laco = () => {
    if (estado.ligada && furia() > 0 && !estado.ativa && !apaziguando() && !pausado()) oferenda();
    setTimeout(laco, entre(25000, 45000));
  };
  setTimeout(laco, entre(8000, 15000));
}

// Pluga a vingança numa Neco: cliques no `gatilho` (padrão: a caixa dela) contam como cutucadas.
// aoCutucar(): a reação normal a um clique, quando a vingança não assumiu (ex.: "Burakkyua!").
const plugadas = [];
export function plugarVinganca(neco, { gatilho = neco.caixa, aoCutucar = null } = {}) {
  const clique = () => { if (!cutucada(neco)) aoCutucar?.(); };
  gatilho?.addEventListener("click", clique);
  plugadas.push(neco);
  estado.neco = neco;
  mostrarFuria();
  ligarRelogio();
  return {
    neco,
    desligar() {
      gatilho?.removeEventListener("click", clique);
      const k = plugadas.lastIndexOf(neco);
      if (k >= 0) plugadas.splice(k, 1);
      if (neco.repouso !== "idle") { neco.repouso = "idle"; neco.parada(); }
      estado.neco = plugadas.at(-1) ?? null;
      mostrarFuria();
    },
  };
}

// Compatível com o jeito antigo: só a fúria (pose + caranguejos) na Neco, sem gatilho.
export function ligar(neco) { return plugarVinganca(neco, { gatilho: null }); }
