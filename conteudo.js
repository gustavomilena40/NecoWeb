// Porta de entrada em cada página. Content script não pode ser módulo ES, então ele só importa o módulo
// de verdade (js/app.js), que roda no mundo isolado da extensão e não enxerga nem mexe no JS da página.
if (document.documentElement instanceof HTMLHtmlElement) {
  import(chrome.runtime.getURL("js/app.js"))
    .then((m) => m.iniciar())
    .catch((e) => console.warn("[NecoWeb] não consegui entrar nesta página:", e));
}
