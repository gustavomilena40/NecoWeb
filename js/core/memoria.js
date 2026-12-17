// Memória da Neco: uma só pro navegador inteiro (chrome.storage.local), e não uma por site.
// Leitura síncrona por um cache; carregar() enche o cache e o onChanged mantém todas as abas iguais.
// Fora da extensão (vitrine de teste) cai no localStorage.

const PREFIXO = "neco:";
const cache = {};
const ouvintes = new Set();
const area = globalThis.chrome?.storage?.local ?? null;

export async function carregar() {
  if (area) {
    // escuta ANTES de ler: o que mudar durante a leitura não se perde (e vale mais que o valor lido)
    const novos = new Set();
    chrome.storage.onChanged.addListener((mudou, onde) => {
      if (onde !== "local") return;
      for (const [k, { newValue }] of Object.entries(mudou)) {
        novos.add(k);
        if (newValue === undefined) delete cache[k]; else cache[k] = newValue;
        ouvintes.forEach((fn) => fn(k, newValue));
      }
    });
    for (const [k, v] of Object.entries(await area.get(null))) if (!novos.has(k)) cache[k] = v;
    return;
  }
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith(PREFIXO)) continue;
    try { cache[k.slice(PREFIXO.length)] = JSON.parse(localStorage.getItem(k)); } catch { /* lixo: ignora */ }
  }
}

export const ler = (k, padrao = null) => cache[k] ?? padrao;

export function gravar(k, v) {
  cache[k] = v;
  if (area) {
    // a extensão pode ter sido recarregada com a aba aberta: aí o storage morre, e tudo bem
    try { area.set({ [k]: v }).catch(() => {}); } catch { /* contexto invalidado */ }
    return;
  }
  localStorage.setItem(PREFIXO + k, JSON.stringify(v));
  ouvintes.forEach((fn) => fn(k, v));
}

// fn(chave, valor) a cada mudança, desta aba ou de outra. Devolve a função que desliga.
export function aoMudar(fn) {
  ouvintes.add(fn);
  return () => ouvintes.delete(fn);
}
