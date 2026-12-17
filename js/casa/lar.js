// O lar: onde a Neco é desenhada. Um elemento só na página, com tudo dentro de um Shadow DOM, pra o CSS do
// site não estragar a Neco e o CSS da Neco não estragar o site.

import { url } from "../core/ambiente.js";

const FOLHAS = ["casa", "sprite", "motor", "travessuras", "vinganca", "galeria"];
const FONTES = [["Neco Cinzel", "cinzel", "900"], ["Neco Mao", "patrick-hand", "400 700"]];
// Cliques na Neco não são cliques na página (senão fechariam menus, contariam como "clique fora" etc.).
const NAO_VAZA = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick", "auxclick",
  "contextmenu", "touchstart", "touchend"];

export async function criarLar() {
  const casa = document.createElement("neco-web");
  casa.style.cssText = "all: initial !important; position: fixed !important; inset: 0 !important; "
    + "z-index: 2147483647 !important; pointer-events: none !important;";
  const sombra = casa.attachShadow({ mode: "open" });
  const raiz = document.createElement("div");
  raiz.className = "neco-raiz";
  NAO_VAZA.forEach((t) => raiz.addEventListener(t, (e) => e.stopPropagation()));

  const folhas = FOLHAS.map((nome) => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = url(`css/${nome}.css`);
    return l;
  });
  const prontas = folhas.map((l) => new Promise((ok, erro) => {
    l.onload = ok;
    l.onerror = () => erro(new Error(`CSS não carregou: ${l.href}`));
  }));
  sombra.append(...folhas, raiz);
  document.documentElement.append(casa);

  // @font-face não funciona dentro de Shadow DOM: as fontes entram pelo documento, com nome próprio
  for (const [familia, arquivo, weight] of FONTES) {
    document.fonts.add(new FontFace(familia, `url("${url(`assets/fontes/${arquivo}.woff2`)}")`, { weight }));
  }
  await Promise.all(prontas);

  return {
    casa,
    raiz,
    // a página pode ter trocado o documento inteiro (document.write, alguns SPAs)
    garantir() { if (!casa.isConnected) document.documentElement.append(casa); },
    mostrar(sim) { casa.style.setProperty("display", sim ? "block" : "none", "important"); },
  };
}
