// Sorteios. Sem seed usa Math.random; criarRng(seed) dá uma sequência reproduzível (runs do modo caos).

export const espera = (ms) => new Promise((r) => setTimeout(r, ms));

function com(aleatorio) {
  return {
    aleatorio,
    entre: (a, b) => a + aleatorio() * (b - a),
    inteiro: (a, b) => a + Math.floor(aleatorio() * (b - a + 1)),
    sorteio: (lista) => lista[Math.floor(aleatorio() * lista.length)],
    chance: (p) => aleatorio() < p,
    // Sorteio com peso: itens com campo `peso` (padrão 1).
    pesado(lista) {
      const total = lista.reduce((s, x) => s + (x.peso ?? 1), 0);
      let r = aleatorio() * total;
      for (const x of lista) if ((r -= x.peso ?? 1) < 0) return x;
      return lista[lista.length - 1];
    },
    embaralhar(lista) {
      const l = [...lista];
      for (let i = l.length - 1; i > 0; i--) {
        const j = Math.floor(aleatorio() * (i + 1));
        [l[i], l[j]] = [l[j], l[i]];
      }
      return l;
    },
  };
}

// mulberry32
export function criarRng(seed) {
  let a = seed >>> 0;
  return com(() => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  });
}

export const { entre, inteiro, sorteio, chance, pesado, embaralhar } = com(Math.random);
