// Depois do ataque, a Neco quer comida. Caranguejos, ração e Necos ladras aparecem pela página.
// Cada comida entregue baixa a raiva; ladra que escapa com o caranguejo sobe. Raiva zerada = fúria -1.

import { raiz } from "../../../core/ambiente.js";
import { pausar, pausadoPor } from "../../../core/pausa.js";
import { aplicar } from "../../../engine/sprite.js";
import { som } from "../../../engine/som.js";
import { sorteio } from "../../../engine/rng.js";
import { celular } from "../../../engine/palco.js";
import { furia, baixarFuria } from "./furia.js";
import { item, nascer, escComida } from "./comida.js";

let parar = null;
export const apaziguando = () => !!parar;
export function pararApaziguar() { parar?.(); parar = null; }

export function apaziguar(neco) {
  pararApaziguar();
  const MAX = 60 + 20 * furia();
  let raiva = MAX;
  pausar("apaziguar");
  const camada = document.createElement("div");
  camada.className = "camada-comida";
  const hud = document.createElement("div");
  hud.className = "raiva-hud";
  hud.innerHTML = `<strong>😾 Raiva da Neco</strong><div class="raiva"><span></span></div><small>Pega caranguejo e ração pra ela!</small>`;
  raiz().append(camada, hud);
  const barra = hud.querySelector(".raiva span");
  const atualiza = () => { barra.style.width = `${(raiva / MAX) * 100}%`; };
  neco.falarJa(sorteio(["Agora eu quero COMIDA. Muita comida.", "Hmpf. Me traz caranguejo e a gente conversa.", "Tô com fome E brava. Resolve."]), 4000);

  // a comida voa até a Neco
  function entregar(el, tipo) {
    const r = el.getBoundingClientRect();
    el.remove();
    const n = neco.spr.getBoundingClientRect();
    const voa = document.createElement("div");
    voa.className = "voa-comida";
    voa.style.left = `${r.left}px`;
    voa.style.top = `${r.top}px`;
    const s = document.createElement("div");
    s.className = "spr";
    aplicar(s, tipo, tipo === "lata" ? 3 : escComida());
    voa.append(s);
    raiz().append(voa);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      voa.style.translate = `${n.left + n.width / 2 - r.left}px ${n.top + n.height / 2 - r.top}px`;
      voa.style.scale = ".4";
    }));
    setTimeout(() => {
      voa.remove();
      raiva = Math.max(0, raiva - (tipo === "lata" ? 10 : 25));
      atualiza();
      neco.tocarPor("comer", 1500);
      som("orelhas");
      neco.falarJa(raiva === 0 ? "Nyaaa~" : tipo === "lata" ? sorteio(["Ração? …nyam.", "Só isso?", "Mais!"]) : sorteio(["CARANGUEJO! Nyam!", "Isso, nya!", "Mais um!"]), 1500);
      if (raiva === 0) terminar(true);
    }, 520);
  }

  const ladra = {
    y: [0.3, 0.75], dura: 7000,
    aoLargar: (r) => item(camada, "caranguejo", r.left, r.top + r.height / 3, "parado", entregar),
    aoEscapar: () => {
      raiva = Math.min(MAX, raiva + 8);
      atualiza();
      neco.falarJa("A LADRA LEVOU MEU CARANGUEJO! Grrr…", 2200);
    },
  };
  function nasce() {
    if (document.hidden || pausadoPor("fora") || pausadoPor("telacheia")) return;
    nascer(camada, { pLata: 0.35, pCaranguejo: 0.65, yLado: [0.35, 0.85], aoPegar: entregar, ladra });
  }
  const ritmo = setInterval(nasce, celular() ? 2600 : 2200);
  setTimeout(nasce, 600);
  const limite = setTimeout(() => terminar(false), 180000);

  function limpar() {
    clearInterval(ritmo);
    clearTimeout(limite);
    camada.remove();
    hud.remove();
    pausar("apaziguar", false);
  }
  function terminar(ok) {
    limpar();
    parar = null;
    if (ok) {
      baixarFuria();
      neco.tocarPor("comer", 2200);
      neco.falarJa(furia() > 0 ? "Barriga cheia… tô menos brava. Só um pouco." : "Nyaaa~ Barriga cheia. Tá perdoado, nya!", 4000);
    } else {
      neco.falarJa("Cansei de esperar comida. Continuo brava, hmpf.", 3500);
    }
  }
  parar = limpar;
}
