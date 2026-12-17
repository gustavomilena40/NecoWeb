// Os sentidos: o que a Neco percebe do que a pessoa faz, pra comentar ou pra ficar quieta.
// Ela reage ao GESTO (copiou, rolou rápido, está digitando), nunca ao conteúdo: nada do que está na página,
// no teclado ou na área de transferência é lido, guardado ou enviado.

import { pausar, pausado } from "../core/pausa.js";
import { ler, gravar } from "../core/memoria.js";
import { sorteio, chance } from "../engine/rng.js";

const DIGITANDO_MS = 4000;   // quieta até este tempo depois da última tecla
const FOLGA_MS = 45000;      // entre um comentário e outro
const SAUDADE_MS = 30 * 60 * 1000;

const CAMPO = "input,textarea,select,[contenteditable]:not([contenteditable=false])";

export function ligarSentidos(neco) {
  let ultimo = 0;
  const comentar = (falas, p = 1) => {
    const agora = Date.now();
    if (pausado() || neco.sumida || neco.timerFala || agora - ultimo < FOLGA_MS || !chance(p)) return;
    ultimo = agora;
    neco.falarJa(sorteio(falas), 2800);
  };

  // digitando num campo: nada de travessura na frente de quem está escrevendo
  let tDigita;
  addEventListener("keydown", (e) => {
    const alvo = e.composedPath()[0];
    if (!(alvo instanceof Element) || !alvo.closest(CAMPO)) return;
    pausar("digitando");
    clearTimeout(tDigita);
    tDigita = setTimeout(() => pausar("digitando", false), DIGITANDO_MS);
  }, true);

  document.addEventListener("fullscreenchange", () => pausar("telacheia", !!document.fullscreenElement));

  document.addEventListener("copy", () =>
    comentar(["Copiou, né? Eu vi, nya.", "Ctrl+C, Ctrl+Nya.", "Isso é plágio, nya?"], 0.6), true);

  // rolagem frenética: mais de 6 telas em 1,5 s
  let rolado = 0, yAntes = scrollY, tRola;
  addEventListener("scroll", () => {
    rolado += Math.abs(scrollY - yAntes);
    yAntes = scrollY;
    clearTimeout(tRola);
    tRola = setTimeout(() => { rolado = 0; }, 1500);
    if (rolado < innerHeight * 6) return;
    rolado = 0;
    comentar(["Calma, tô ficando tonta!", "Você nem tá lendo, nya.", "Procurando o quê?"], 0.5);
  }, { passive: true });

  return {
    // chegou nesta aba: de vez em quando ela diz alguma coisa
    chegou() {
      const agora = Date.now();
      const ausente = agora - ler("visto", agora);
      gravar("visto", agora);
      const h = new Date().getHours();
      if (ausente > SAUDADE_MS) neco.falarJa(sorteio(["Voltou! Cadê meu caranguejo?", "Demorou, nya.", "Boa noiteee!"]), 2800);
      else if (h < 5 && chance(0.08)) neco.falarJa(sorteio(["Vai dormir, nya.", "Sabe que horas são?", "Eu sou noturna. E você?"]), 2800);
      else if (chance(0.06)) neco.falarJa(sorteio(["Te segui, nya.", "Outra aba?", "Cheguei!", "Aqui é melhor."]), 2200);
    },
  };
}
