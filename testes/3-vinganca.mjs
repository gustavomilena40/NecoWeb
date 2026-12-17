// Vingança: 5 cutucadas chamam o cerco, Esc foge, a fúria sobe e vale pras outras abas, comida acalma; galeria e popup.
import { rodar, ok, ate, dormir } from "./base.mjs";

await rodar(async (t) => {
  const p = await t.pagina();
  await ate(() => p.neco("i.aqui && i.neco.podePosar"));
  await p.neco("(i.neco.adiar = () => { i.neco.decidirEm = Infinity; }, i.neco.adiar(), 1)");
  const raiz = "document.querySelector('neco-web').shadowRoot.querySelector('.neco-raiz')";
  for (let k = 0; k < 5; k++) {
    const [x, y] = await p.neco("(() => { const r = i.neco.toque.getBoundingClientRect(); return [r.x + r.width / 2, r.bottom - 25]; })()");
    await p.mouse.click(x, y); await dormir(250);
  }
  ok("5 cutucadas chamam o cerco", await ate(() => p.neco(`!!${raiz}.querySelector(".cerco")`)));
  await dormir(3500);
  await p.screenshot({ path: "fotos/cerco.png" });
  ok("tem soldados e chefe", await p.neco(`${raiz}.querySelectorAll(".soldado").length > 3 && !!${raiz}.querySelector(".chefe")`));
  const hist = await p.evaluate("history.length");
  await p.keyboard.press("Escape");
  ok("Esc foge", await ate(() => p.neco(`!${raiz}.querySelector(".cerco")`)));
  ok("não mexe no histórico", (await p.evaluate("history.length")) === hist && hist <= 2, hist);
  ok("fúria sobe e ela fica brava", await ate(() => p.neco(`i.furia() === 1 && i.neco.repouso === "loaf"`)));
  ok("pede comida", await ate(() => p.neco(`!!${raiz}.querySelector(".raiva-hud")`)));
  ok("a comida aparece", await ate(() => p.neco(`!!${raiz}.querySelector(".camada-comida .comida, .camada-comida .ladra")`)));
  await p.screenshot({ path: "fotos/comida.png" });

  const q = await t.pagina("outra");
  ok("a fúria vale na outra aba", await ate(() => q.neco(`i.aqui && i.furia() === 1 && i.neco.repouso === "loaf"`)));
  ok("o pedido de comida não fica pra trás", await ate(() => p.neco(`!${raiz}.querySelector(".raiva-hud")`)));

  // trocar de aba no meio do cerco encerra ele
  await q.neco("(i.neco.aoClicar(), i.neco.aoClicar(), i.neco.aoClicar(), i.neco.aoClicar(), 1)");
  ok("cerco na segunda aba", await ate(() => q.neco(`!!${raiz}.querySelector(".cerco")`)));
  await p.bringToFront();
  ok("trocar de aba encerra o cerco", await ate(() => q.neco(`!${raiz}.querySelector(".cerco") && i.neco.sumida`)));
  ok("e ela aparece na aba nova", await ate(() => p.neco("i.aqui && i.neco.podePosar")));

  // galeria
  await p.neco("chrome.storage.local.set({ cfg: { galeria: true, vinganca: false } }).then(() => 1)");
  ok("sem vingança ela para de ficar brava", await ate(() => p.neco(`i.neco.repouso === "idle"`)));
  ok("passante aparece", await ate(() => p.neco(`!!${raiz}.querySelector(".passante")`)));
  const acertou = await ate(async () => {
    const r = await p.neco(`(() => { const e = ${raiz}.querySelector(".galeria-alvo .spr"); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    if (!r || r[0] < 20 || r[0] > 1180) return false;
    await p.mouse.click(...r);
    return p.neco(`!!${raiz}.querySelector(".galeria-hud")`);
  }, 12000);
  ok("tiro ao alvo pontua", acertou);
  ok("recorde guardado", await ate(() => p.neco(`chrome.storage.local.get("galeria-recorde").then((r) => r["galeria-recorde"] >= 10)`)));

  // popup aberto como aba, só pra ver e testar as opções
  const id = await p.neco("chrome.runtime.id");
  const pop = await t.nav.newPage();
  const errosPop = [];
  pop.on("pageerror", (e) => errosPop.push(String(e)));
  await pop.setViewport({ width: 310, height: 560 });
  await pop.goto(`chrome-extension://${id}/popup/popup.html`);
  ok("popup monta", await ate(() => pop.evaluate(`document.querySelector("[name=modo]:checked")?.value === "normal"`)), errosPop.join());
  await pop.screenshot({ path: "fotos/popup.png" });
  await pop.evaluate(`document.querySelector("[name=modo][value=quieta]").click()`);
  ok("popup grava a opção", await ate(() => p.neco(`chrome.storage.local.get("cfg").then((r) => r.cfg.modo === "quieta" && r.cfg.galeria === true)`)));
});
