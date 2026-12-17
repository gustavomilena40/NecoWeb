// Base dos testes: sobe um Chrome próprio (perfil temporário, sem janela) com a extensão carregada e um
// servidor local com uma página de CSP rígida. Nunca usa o perfil do Chrome da pessoa.
import http from "node:http";
import { existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
export const EXTENSAO = process.env.EXTENSAO ?? fileURLToPath(new URL("..", import.meta.url));
if (!existsSync(`${EXTENSAO}/manifest.json`)) throw new Error("Não achei o manifest.json da extensão");

const paragrafo = "Um texto comum de página, com palavras suficientes para ocupar algumas linhas e servir de alvo. ".repeat(3);
const PAGINA = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Teste</title><style>
  * { box-sizing: content-box } div { border: 3px dotted green } .spr, .motor, .casa { display: none !important }
  body { font: 18px Georgia; margin: 0 auto; max-width: 800px; background: #f4f1ea }</style></head><body>
  <h1>Jornal de Teste</h1><p>${paragrafo}</p><input id="campo" placeholder="campo"><button id="b">Comprar</button>
  ${Array.from({ length: 12 }, (_, i) => `<h2>Notícia ${i + 1}</h2><p>${paragrafo}</p>`).join("")}
  <script nonce="x">window.cliques = 0; document.addEventListener("click", () => window.cliques++);</script></body></html>`;
const CSP = "default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-x'";

mkdirSync("fotos", { recursive: true });

export async function abrir() {
  const servidor = http.createServer((q, r) => {
    r.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-security-policy": CSP });
    r.end(PAGINA);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}/`;
  const nav = await puppeteer.launch({
    executablePath: CHROME, headless: true, pipe: true, enableExtensions: [EXTENSAO],
    args: ["--mute-audio", "--no-first-run", "--window-size=1200,800"], defaultViewport: { width: 1200, height: 800 },
  });
  const erros = [];
  return {
    nav, base, erros,
    async pagina(caminho = "") {
      const p = await nav.newPage();
      p.on("console", (m) => { if (["error", "warn"].includes(m.type())) erros.push(m.text()); });
      p.on("pageerror", (e) => erros.push(String(e)));
      const cdp = await p.createCDPSession();
      const mundos = [];
      cdp.on("Runtime.executionContextCreated", ({ context }) => { if (context.origin.startsWith("chrome-extension://")) mundos.push(context.id); });
      cdp.on("Runtime.executionContextsCleared", () => { mundos.length = 0; });
      await cdp.send("Runtime.enable");
      await p.bringToFront();
      await p.goto(base + caminho);
      // avalia no mundo isolado da extensão; `i` = interno do js/app.js
      p.neco = async (expr) => {
        const r = await cdp.send("Runtime.evaluate", {
          contextId: mundos.at(-1), awaitPromise: true, returnByValue: true,
          expression: `(async () => { const { interno: i } = await import(chrome.runtime.getURL("js/app.js")); return (${expr}); })()`,
        });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      };
      return p;
    },
    async fechar() { await nav.close(); servidor.close(); },
  };
}

export const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
export async function ate(fn, ms = 6000) {
  const fim = Date.now() + ms;
  for (;;) {
    try { const v = await fn(); if (v) return v; } catch (e) { if (Date.now() > fim) throw e; }
    if (Date.now() > fim) return false;
    await dormir(80);
  }
}
let falhas = 0;
export const ok = (nome, v, extra = "") => { if (!v) falhas++; console.log(`${v ? "ok   " : "FALHA"} ${nome}${extra !== "" ? ` (${extra})` : ""}`); };
export async function rodar(fn) {
  const t = await abrir();
  try { await fn(t); } catch (e) { ok("sem exceção", false, e.stack); } finally {
    ok("console limpo", !t.erros.length, t.erros.slice(0, 4).join(" | "));
    await t.fechar();
  }
  process.exit(falhas ? 1 : 0);
}
