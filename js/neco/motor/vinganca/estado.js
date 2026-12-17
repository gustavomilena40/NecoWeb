// Estado compartilhado da vingança (uma por página).
export const estado = {
  ativa: false,       // cerco rolando
  fugir: null,        // encerra o cerco na hora (só existe com ele rolando)
  neco: null,         // a Neco plugada por último (a que está na tela: header ou apresentadora)
  ligada: true,       // vingancaLigada(false) desliga tudo (cutucar vira só "Burakkyua!")
};
