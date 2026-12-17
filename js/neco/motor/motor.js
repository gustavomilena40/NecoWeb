// O núcleo do motor da Neco: o registro de cenas e o palco onde elas acontecem.
// Cenas: Necos que surgem por portais, voam, pulam e conversam em volta de qualquer coisa da página.
// Acoplável em qualquer tela: não sabe nada de votação, card ou categoria (ver LEIAME.md).
//
//   const m = await criarMotor({ pausado: () => false });
//   m.sortear(document.querySelector("h1"), { tags: ["festa"] });   // uma cena sorteada
//   m.rodar("fofoca", elemento, { nome: "Fulano" });                 // uma cena pelo id
//
// Regras: uma cena grande por vez (e uma "mini" por vez), não repete a última, toda cena tem tempo máximo
// e o palco dela é apagado no fim (mesmo com erro). parar() limpa tudo na hora (troca de tela).

import { raiz as raizDaNeco } from "../../core/ambiente.js";
import { marcar } from "../../core/pagina.js";
import { carregar, personagem } from "../../engine/sprite.js";
import { som as somPadrao } from "../../engine/som.js";
import { espera, sorteio, pesado } from "../../engine/rng.js";
import { confete } from "../../engine/fx.js";
import { celular } from "../../engine/palco.js";
import { Ator } from "./ator.js";
import { abrirPortal } from "./portal.js";
import { retangulo, nomeDe } from "./alvo.js";
import { CENAS } from "./cenas/index.js";
import { golpe } from "./golpes.js";

const FOLGA_MS = 1500;

export async function criarMotor({
  raiz = raizDaNeco(),
  escala = () => (celular() ? 1.5 : 2),
  pausado = () => false,
  som = somPadrao,
  falas = {},
  neco = () => null, // a Neco principal da página (personagem.js), pras cenas que usam ela (ações antigas)
} = {}) {
  await carregar();
  const camada = document.createElement("div");
  camada.className = "motor";
  raiz.append(camada);

  const cenas = new Map(CENAS.map((c) => [c.id, c]));
  const desligadas = new Set(); // ligar(id, false): a cena some do sorteio e rodar() recusa
  const rodando = { grande: null, mini: null };
  let ultima = null;
  let geracao = 0;

  // cena com `de` é só de uma personagem
  const cabe = (c) => !c.de || c.de === personagem();

  function rodar(id, alvo, ctx = {}) {
    const cena = cenas.get(id);
    if (!cena || desligadas.has(id) || !cabe(cena) || pausado()) return null;
    const slot = cena.mini ? "mini" : "grande";
    if (rodando[slot]) return null;

    const palco = document.createElement("div");
    palco.className = "motor-cena";
    palco.dataset.cena = id;
    camada.append(palco);
    const minha = geracao;
    const vivo = () => minha === geracao && palco.isConnected;
    const r = retangulo(alvo);
    const esc = escala();
    const nome = ctx.nome ?? nomeDe(alvo);
    const atores = [];
    const api = {
      r, esc, nome, alvo, ctx, palco, vivo, neco: neco(),
      // uma Neco nova neste palco
      ator: (o = {}) => { const a = new Ator(palco, { escala: esc, som: api.som, ...o }); atores.push(a); return a; },
      portal: (x, y, o) => abrirPortal(palco, x, y, o),
      som: (s, v) => { if (vivo()) som(s, v); },
      espera,
      golpe: (ator, id, o) => (vivo() ? golpe(ator, id, o) : Promise.resolve(0)),
      confete: (o) => { if (vivo()) confete({ x: r.cx, y: r.cy }, o); },
      // treme o alvo (se for um elemento)
      treme: () => {
        marcar(alvo, "treme", 450);
      },
      // fala sorteada: as do motor (opção falas[id]) ou as da cena; "{nome}" vira o nome do alvo
      fala: (lista, chave = id) => {
        const t = sorteio(falas[chave] ?? lista);
        return t.replaceAll("{nome}", nome || "esse aí");
      },
    };

    ultima = id;
    const fim = (async () => {
      try {
        await Promise.race([Promise.resolve().then(() => cena.rodar(api)), espera((cena.ms ?? 3000) + FOLGA_MS)]);
      } catch (e) {
        console.warn("[motor da Neco]", id, e);
      } finally {
        atores.forEach((a) => a.remover());
        palco.remove();
        if (rodando[slot]?.palco === palco) rodando[slot] = null;
      }
    })();
    rodando[slot] = { id, palco, fim };
    return { id, fim };
  }

  const lista = ({ tags = [], exceto = [], maxMs = Infinity } = {}) =>
    [...cenas.values()].filter((c) =>
      (!tags.length || tags.some((t) => c.tags?.includes(t))) && !exceto.includes(c.id) && (c.ms ?? 3000) <= maxMs
      && !desligadas.has(c.id) && cabe(c));

  return {
    camada,
    escala,
    // registra uma cena nova (ou troca uma com o mesmo id)
    registrar(cena) { cenas.set(cena.id, cena); },
    cenas: (filtro) => lista(filtro).map((c) => c.id),
    // liga/desliga uma cena (ou todas com uma tag: ligar({ tag: "acao" }, false))
    ligar(id, sim = true) {
      const ids = typeof id === "string" ? [id] : [...cenas.values()].filter((c) => c.tags?.includes(id.tag)).map((c) => c.id);
      ids.forEach((x) => (sim ? desligadas.delete(x) : desligadas.add(x)));
    },
    ligada: (id) => cenas.has(id) && !desligadas.has(id),
    ocupado: (mini = false) => !!rodando[mini ? "mini" : "grande"],
    rodar,
    // sorteia (com peso) entre as cenas com alguma das `tags`, sem repetir a última
    sortear(alvo, { tags, exceto = [], maxMs, ctx } = {}) {
      let opcoes = lista({ tags, exceto: [...exceto, ultima], maxMs });
      if (!opcoes.length) opcoes = lista({ tags, exceto, maxMs });
      if (!opcoes.length) return null;
      return rodar(pesado(opcoes).id, alvo, ctx);
    },
    // apaga tudo agora (as cenas em andamento terminam sozinhas, sem palco)
    parar() {
      geracao++;
      camada.replaceChildren();
      rodando.grande = rodando.mini = null;
    },
    destruir() { this.parar(); camada.remove(); },
  };
}

export { Ator, abrirPortal, retangulo };
