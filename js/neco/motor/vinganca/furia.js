// Fúria da Neco: nível 0–5 salvo na memória (furia, furia-t), um só pro navegador, baixando 1 nível a cada 20 min.
// Com fúria, a Neco fica na pose brava (elenco.js) e a raiz dela ganha .brava e .furia-N.

import { raiz } from "../../../core/ambiente.js";
import { ler, gravar as lembrar } from "../../../core/memoria.js";
import { personagem } from "../../../engine/sprite.js";
import { ELENCO } from "../../../engine/elenco.js";
import { estado } from "./estado.js";

const DECAI_MS = 20 * 60 * 1000;
export const MAX_FURIA = 5;

export function furia() {
  const n = +ler("furia", 0);
  const t = +ler("furia-t", 0);
  const baixou = Math.floor((Date.now() - t) / DECAI_MS);
  return Math.max(0, n - baixou);
}
function gravar(n) {
  lembrar("furia", n);
  lembrar("furia-t", Date.now());
  mostrarFuria();
}
export const subirFuria = () => gravar(Math.min(MAX_FURIA, furia() + 1));
export const baixarFuria = () => gravar(Math.max(0, furia() - 1));

export function mostrarFuria() {
  const n = estado.ligada ? furia() : 0;
  for (let i = 1; i <= MAX_FURIA; i++) raiz().classList.toggle(`furia-${i}`, n === i);
  raiz().classList.toggle("brava", n > 0);
  const neco = estado.neco;
  if (neco) {
    const pose = n > 0 ? ELENCO[personagem()].brava : "idle";
    if (neco.repouso !== pose) { neco.repouso = pose; neco.parada(); }
  }
}
