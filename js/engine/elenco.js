// O elenco: o que cada personagem faz. Os nomes são os das animações do NecoBrowser (e os pesos também:
// vêm dos DefineActs/DefineEvents de Neco.Mascot.Char.AACC.pas e Neco.Mascot.Char.Chaos.pas).

// O motor pede as animações pelo nome da Neco-Arc. O que outra personagem não tem vira isto aqui.
export const TROCA = {
  chaos: {
    phone: "idle", phoneex: "calldeer", summon: "calldeer", callfly: "calldeer", crab: "grin", loaf: "rampage", loaf2: "rampage",
    point: "glare", salute: "babaan", kiai: "fight", lookback: "babaan", taunt: "grin", hooray: "cheer", turn: "pose",
    dance: "buun", dance2: "buun", emerge: "diveout", sink: "divein", popup: "diveout", slide: "run", dash: "run",
    catpunch: "jab", fire2: "croc", roll: "low", stretcher: "sulk",
    m_run: "run", m_rocket: "m_fly", m_pop: "cheer", m_giant: "m_cat", m_earth: "m_cat", m_shadow: "m_horde", shadow: "m_horde2",
  },
};

// velocidades em px do sprite por segundo (multiplica pelo tamanho): é o passo do NecoBrowser, sem patinar
export const VELOCIDADE = { walk: 60, run: 260, slide: 170 };

export const ELENCO = {
  aacc: {
    andares: [["walk", 9], ["run", 3], ["slide", 1.5]],
    gestos: [["flip", 6], ["dance", 5], ["turn", 4], ["dance2", 5], ["shubaba", 5], ["loaf", 5], ["loaf2", 2], ["sway", 4], ["pose", 4],
      ["crab", 4], ["phone", 4], ["point", 3], ["victory", 3], ["kiai", 3], ["salute", 4], ["lookback", 4], ["jump", 4], ["cheer", 3], ["taunt", 3]],
    cochilo: "nap",
    ar: { anim: "blown", trecho: [0, 8] },   // rodopiando
    pouso: { anim: "blown", trecho: [8, 16] }, // bate no chão e fica
    brava: "loaf",
  },
  chaos: {
    andares: [["walk", 9], ["run", 3]],
    gestos: [["shubaba", 5], ["buun", 5], ["rampage", 4], ["sway", 4], ["pose", 4], ["grin", 4], ["cheer", 4], ["fight", 3],
      ["flip", 4], ["babaan", 3], ["glare", 3], ["victory", 3], ["jump", 3]],
    cochilo: "lazy",
    ar: { anim: "tumble", trecho: [1, 12] },
    pouso: { anim: "blown", trecho: [3, 9] },
    brava: "rampage",
  },
};
