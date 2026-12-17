// Cena: um conjunto de entidades atualizadas juntas a cada tick do loop.
//   const cena = criarCena(raiz); cena.add(e); criarLoop((dt, agora) => cena.tick(dt, agora))

export function criarCena(raiz) {
  const ents = new Set();
  return {
    raiz,
    add(e) {
      e.cena = this;
      ents.add(e);
      if (e.el && !e.el.isConnected) raiz.append(e.el);
      return e;
    },
    remover(e) { ents.delete(e); },
    get tamanho() { return ents.size; },
    [Symbol.iterator]: () => ents.values(),
    // update de todas; para no meio se alguma devolver false (ex.: o jogo acabou)
    tick(dt, agora) {
      for (const e of [...ents]) {
        if (!e.vivo) continue;
        if (e.update(dt, agora) === false) return false;
        e.desenhar();
      }
    },
  };
}

// Distância entre dois pontos {x, y}.
export const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
