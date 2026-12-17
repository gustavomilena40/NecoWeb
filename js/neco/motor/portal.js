// Portal no chão: uma elipse girando (roxo/dourado) de onde as Necos saem e onde afundam.
// Só DOM + CSS (.motor-portal em css/neco/motor.css).

import { espera } from "../../engine/rng.js";

export function abrirPortal(palco, x, y, { largura = 70 } = {}) {
  const el = document.createElement("div");
  el.className = "motor-portal";
  el.innerHTML = "<i></i>";
  Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${largura}px`, height: `${largura}px` });
  palco.prepend(el); // atrás das Necos
  requestAnimationFrame(() => el.classList.add("aberto"));
  let fechado = false;
  return {
    el,
    async fechar() {
      if (fechado) return;
      fechado = true;
      el.classList.remove("aberto");
      await espera(260);
      el.remove();
    },
  };
}
