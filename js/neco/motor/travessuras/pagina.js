// Travessuras que bagunçam a página: virar, pichar, terremoto.
// Tudo volta ao normal sozinho e passa por core/pagina.js, que respeita a opção "mexer na página".
// O site do HV Awards tinha mais três (roubar botão, embaralhar e piscar a tela). Ficaram de fora:
// numa página qualquer, mover um botão de verdade causa clique errado, e piscar a tela inteira faz mal.

import { som } from "../../../engine/som.js";
import { espera, sorteio, embaralhar } from "../../../engine/rng.js";
import { alvosNaTela, titulosNaTela, marcar, pichar, mexerNaPagina } from "../../../core/pagina.js";
import { fala } from "./neco.js";

const NOMES_FALSOS = [
  "Neco-Arc esteve aqui", "Quem comeu meu peixe?", "Neco-Arc ganha tudo", "Maior gato do ano",
  "Burakkyua", "Página confiscada pela Neco", "Summer Jumbo 2026",
];

export async function terremoto(n) {
  if (!mexerNaPagina()) return fala(n);
  alvosNaTela({ pontos: 80 }).forEach((a) => marcar(a, "terremoto", 900));
  n.tocar("cheer");
  n.falarJa("TERREMOTO, NYA!", 2000);
  som("clique");
  await espera(900);
}

// Vira de cabeça pra baixo `alvo` ou até 4 coisas na tela.
export async function vira(n, alvo) {
  const alvos = alvo ? [alvo] : alvosNaTela().slice(0, 4);
  if (!alvos.length || !mexerNaPagina()) return fala(n);
  alvos.forEach((a) => marcar(a, "virado", 3000));
  n.falarJa("De cabeça pra baixo é melhor!", 2500);
  await espera(3000);
}

// Picha até 2 títulos na tela.
export async function renomeia(n) {
  const alvos = embaralhar(titulosNaTela()).slice(0, 2);
  if (!alvos.length || !mexerNaPagina()) return fala(n);
  n.falarJa("Corrigi pra você, nya!", 3000);
  await Promise.all(alvos.map((a) => pichar(a, sorteio(NOMES_FALSOS), 3500)));
}
