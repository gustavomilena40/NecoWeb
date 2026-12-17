// Motor da Neco: a porta única de tudo que é Neco na extensão (e em qualquer outra página).
//   - a Neco principal não mora aqui: é a Moradora (js/casa/moradora.js), que o motor recebe pronta
//   - travessuras: o modo caos (uma ação ou cena "fundo" por vez) e as ações (laser, horda, chuva, carimbo…)
//   - vingança: cutucar a Neco demais vira o cerco
//   - cenas: Necos saindo de portais em volta de um alvo (fofoca, visita, avião…), via criarMotor()
//   - golpes: o índice do que ela sabe fazer (golpe(ator, "chama"), neco.golpe("soco")) e o clique (reagirAoClique)
// Tudo o que é ação também é cena do motor (tag "acao"). Ver LEIAME.md.

export { criarMotor, Ator, abrirPortal, retangulo } from "./motor.js";
export { CENAS } from "./cenas/index.js";
export { ACOES, acao, reagir, reacoesDeVoto, comentarJa, motorDoSite, cenaDeAcao, ligarAcao, acaoLigada,
  reagirAoClique, CLIQUE } from "./acoes.js";
export { iniciar as iniciarTravessuras, setModo, comentar, travessurasLigadas, aprontarAgora, CAOS } from "./travessuras/catalogo.js";
export { cutucada, ligar as ligarFuria, plugarVinganca, largarVinganca, furia, mostrarFuria, vingancaLigada, vingancaAtiva } from "./vinganca/index.js";
export { GOLPES, golpe, listarGolpes, ligarGolpe, golpeLigado, duracaoGolpe, soltarEfeito } from "./golpes.js";
export { criarGaleria, galeriaPadrao, tapeteVivo, ligarDesfile, Passante, ANDARES, POSES } from "./galeria/index.js";
