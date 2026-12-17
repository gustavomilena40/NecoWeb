// Cada cena e ação do motor roda até o fim, sem erro, e a página volta ao que era. PARTE=1/3 roda um terço; QUEM=chaos, com a Neco Chaos.
import { rodar, ok, ate, dormir } from "./base.mjs";

const [parte, de] = (process.env.PARTE ?? "1/1").split("/").map(Number);
await rodar(async (t) => {
  const quem = process.env.QUEM ?? "aacc";
  const p = await t.pagina();
  await p.neco(`chrome.storage.local.set({ cfg: { quem: "${quem}", modo: "quieta" } }).then(() => 1)`);
  await ate(() => p.neco(`i.aqui && i.neco.podePosar && i.neco.spr.style.backgroundImage.includes("/${quem}/")`));
  await p.neco("(i.neco.adiar = () => { i.neco.decidirEm = Infinity; }, i.neco.adiar(), 1)");
  const antes = await p.evaluate("document.body.innerHTML");
  const ids = await p.neco("i.motor.cenas()");
  if (parte === 1) ok("cenas e ações registradas", ids.length === (quem === "aacc" ? 40 : 37), ids.length);
  for (const id of ids.filter((_, k) => k % de === parte - 1)) {
    await ate(() => p.neco("i.neco.podePosar"));
    const inicio = Date.now();
    const foto = dormir(1000).then(() => p.screenshot({ path: `fotos/cena-${quem}-${id}.png` }));
    const ms = await p.neco(`(async () => { const r = i.motor.rodar(${JSON.stringify(id)}, i.umAlvo(), { apresentadora: i.neco }); if (!r) return 0; await r.fim; return 1; })()`);
    await foto;
    ok(id, ms && (await p.neco("i.aqui && i.neco.visivel")), `${Date.now() - inicio} ms`);
  }
  ok("a página volta ao que era", await ate(async () => (await p.evaluate("document.body.innerHTML")) === antes, 4000));
  ok("nada sobra no palco", await p.neco("i.motor.camada.children.length === 0"));
});
