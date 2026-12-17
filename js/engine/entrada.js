// Entrada: toque/clique normalizados.

// Toque num elemento do jogo: não deixa o toque "vazar" pra quem está embaixo.
export function aoTocar(el, fn) {
  el.addEventListener("pointerdown", (e) => { e.stopPropagation(); fn(e); });
}

// Segue o ponteiro (mouse ou dedo) dentro de `area`. Devolve { x, y, desligar() }.
export function ponteiro(area, { x = innerWidth / 2, y = innerHeight * 0.6 } = {}) {
  const p = { x, y };
  const mover = (e) => { p.x = e.clientX; p.y = e.clientY; };
  area.addEventListener("pointermove", mover);
  area.addEventListener("pointerdown", mover);
  p.desligar = () => {
    area.removeEventListener("pointermove", mover);
    area.removeEventListener("pointerdown", mover);
  };
  return p;
}
