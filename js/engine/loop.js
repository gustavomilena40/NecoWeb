// Laço de jogo: chama tick(dt em segundos, agora em ms) até parar.
// modo "intervalo" (padrão, setInterval de `ms`): roda no Edge headless dos testes, que quase não roda rAF.
// modo "raf": requestAnimationFrame, mais suave no navegador de verdade.
// respeitaPausa: pula o tick enquanto core/pausa estiver pausado (desligado por padrão: a vingança se pausa
// a si mesma pra calar as travessuras e não pode parar o próprio laço).

import { pausado } from "../core/pausa.js";

export function criarLoop(tick, { modo = "intervalo", ms = 30, maxDt = 0.05, respeitaPausa = false } = {}) {
  let antes = performance.now();
  let vivo = true;
  let id;
  const passo = () => {
    if (!vivo) return;
    const agora = performance.now();
    const dt = Math.min(maxDt, (agora - antes) / 1000);
    antes = agora;
    if (!(respeitaPausa && pausado())) {
      if (tick(dt, agora) === false) return parar();
    }
    if (modo === "raf") id = requestAnimationFrame(passo);
  };
  if (modo === "raf") id = requestAnimationFrame(passo);
  else id = setInterval(passo, ms);
  function parar() {
    vivo = false;
    if (modo === "raf") cancelAnimationFrame(id); else clearInterval(id);
  }
  return { parar, get vivo() { return vivo; } };
}
