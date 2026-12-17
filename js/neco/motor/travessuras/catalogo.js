// Travessuras: modo caos. De tempos em tempos uma ação (laser, horda…) ou uma cena do motor
// (fogaréu, boom, gato gigante…) em algo visível da página. Às vezes uma ação leve junto.
// Só roda com nada pausado (core/pausa).

import { pausado } from "../../../core/pausa.js";
import { entre, pesado, chance } from "../../../engine/rng.js";
import { umAlvo } from "../../../core/pagina.js";
import { ACOES, comentarJa, definirNeco, acaoLigada, motorDoSite } from "../acoes.js";

let n = null;
let rodando = false;
let relogio = null;

// Os modos (dá pra mexer nos números daqui de fora: CAOS.caos.cenas = 1).
//   intervalo: segundos entre um sorteio e o próximo · extra: chance de uma ação leve junto
//   cenas: chance de o sorteio ser uma cena do motor em vez de uma ação · maxMs: cenas mais longas ficam de fora
//   soLeves: só as ações leves
export const CAOS = {
  // o ritmo do site do HV Awards: bem agitado
  caos: { intervalo: [3, 7], extra: 0.5, cenas: 0.5, maxMs: Infinity, soLeves: false },
  // o padrão de quem mora no navegador: apronta, mas deixa trabalhar
  normal: { intervalo: [35, 80], extra: 0.2, cenas: 0.5, maxMs: Infinity, soLeves: false },
  // só coisas pequenas, de vez em quando
  leve: { intervalo: [90, 200], extra: 0, cenas: 0.5, maxMs: 3000, soLeves: true },
};
// Tags das cenas que o modo caos solta sozinho.
const TAGS = ["fundo", "festa"];
let modo = "normal";

// "caos", "normal" (padrão) ou "leve". Trocar de modo refaz a contagem do próximo sorteio.
export function setModo(m) {
  const novo = m in CAOS ? m : "normal";
  if (novo === modo) return;
  modo = novo;
  if (n && !rodando) proxima();
}
const cfg = () => CAOS[modo];
const sorteaveis = () => ACOES.filter((a) => a.travessura !== false && (!cfg().soLeves || a.leve) && acaoLigada(a.id));

// Liga/desliga o modo caos inteiro (sem argumento, só diz se está ligado).
let ligado = true;
export function travessurasLigadas(v) { if (v !== undefined) ligado = !!v; return ligado; }

// Comentário de vez em quando, quando a pessoa faz algo.
export function comentar() {
  if (!n || pausado() || !chance(0.3)) return;
  comentarJa(n);
}

// Uma cena do motor em algo visível (ou num lugar qualquer). Não começa se já tem cena rodando.
async function cenaDeFundo() {
  const m = await motorDoSite();
  if (m.ocupado() || pausado()) return false;
  const r = m.sortear(umAlvo(), { tags: TAGS, maxMs: cfg().maxMs });
  if (!r) return false;
  await r.fim;
  return true;
}

// Uma travessura agora (o relógio chama; o popup também pode). Devolve false se não deu pra começar.
export async function aprontarAgora() {
  if (!n || pausado() || rodando || n.ocupada || (await motorDoSite()).ocupado()) return false;
  rodando = true;
  try {
    const c = cfg();
    const fez = chance(c.cenas) && await cenaDeFundo();
    if (!fez && sorteaveis().length && !pausado()) {
      const principal = pesado(sorteaveis()).rodar(n);
      const leves = sorteaveis().filter((a) => a.leve);
      if (!c.soLeves && leves.length && chance(c.extra)) pesado(leves).rodar(n).catch(() => {});
      await principal;
    }
  } catch (e) {
    console.warn("[Neco]", e);
  } finally {
    rodando = false;
  }
  return true;
}

function proxima() {
  clearTimeout(relogio);
  const meu = setTimeout(async () => {
    if (ligado) await aprontarAgora();
    if (relogio === meu) proxima(); // setModo() pode ter refeito a contagem nesse meio tempo
  }, entre(...cfg().intervalo) * 1000);
  relogio = meu;
}

export function iniciar(neco) {
  n = neco;
  definirNeco(n);
  proxima();
}
