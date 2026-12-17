// As opções da Neco (o popup escreve, as abas leem). Ficam na memória em "cfg", só com o que mudou do padrão.

import { ler, gravar } from "../core/memoria.js";

export const PADRAO = {
  ligada: true,
  quem: "aacc",        // a personagem: "aacc" (Neco-Arc) ou "chaos" (Neco Chaos)
  modo: "normal",      // "quieta" (só mora, não apronta) | "leve" | "normal" | "caos"
  mudo: false,
  ganho: 1,            // volume, de 0 a 2
  mexer: true,         // pode tremer, virar e pichar coisas da página (sempre volta ao normal)
  vinganca: true,      // cutucar demais chama o cerco
  galeria: false,      // Necos passando no chão da tela, pra tiro ao alvo
  cartola: false,
  tamanho: 2,          // escala do sprite
  bloqueados: [],      // sites em que ela não entra
};

export const config = () => ({ ...PADRAO, ...ler("cfg", {}) });
export const mudar = (novo) => gravar("cfg", { ...ler("cfg", {}), ...novo });
