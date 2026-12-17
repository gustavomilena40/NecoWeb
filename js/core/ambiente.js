// Ambiente: o único lugar que sabe ONDE o motor está rodando. O motor não conhece extensão nem site.
//   url(caminho)  → endereço de um arquivo do motor (na extensão, chrome-extension://…)
//   raiz()        → onde tudo da Neco é desenhado (na extensão, dentro de um Shadow DOM; sem configurar, o body)
// Quem monta a página chama configurar({ url, raiz }) antes de usar o motor.

let resolver = (caminho) => caminho;
let raizAtual = null;

export function configurar({ url, raiz } = {}) {
  if (url) resolver = url;
  if (raiz) raizAtual = raiz;
}
export const url = (caminho) => resolver(caminho);
export const raiz = () => raizAtual ?? document.body;
