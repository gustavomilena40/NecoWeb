// O botão "Faz aí" de verdade: o popup (aberto como aba, em segundo plano) pede uma cena pra aba ativa.
import { rodar, ok, ate } from "./base.mjs";

await rodar(async (t) => {
  const p = await t.pagina();
  await ate(() => p.neco("i.aqui && i.neco.podePosar"));
  const pop = await t.nav.newPage();
  await pop.goto(`chrome-extension://${await p.neco("chrome.runtime.id")}/popup/popup.html`);
  await p.bringToFront();
  await ate(() => p.neco("i.aqui && i.neco.podePosar"));
  await pop.reload(); // agora a aba ativa é a página
  ok("popup reconhece a aba", await ate(() => pop.evaluate(`document.querySelector("#host").textContent === "127.0.0.1" && !document.querySelector("#fazer").disabled`)));
  const semCena = await pop.evaluate(`[...document.querySelector("#cena").options].map((o) => o.value)`);
  const ids = await p.neco("i.motor.cenas()");
  ok("todo item do menu existe no motor", semCena.every((id) => id === "surpresa" || id.startsWith("anim:") || ids.includes(id)));
  await pop.evaluate(`document.querySelector("#cena").value = "boom"; document.querySelector("#fazer").click()`);
  ok("a cena pedida começa na página", await ate(() => p.neco("i.motor.ocupado()")));
  await ate(() => p.neco("!i.motor.ocupado() && i.neco.podePosar"));
  await pop.evaluate(`document.querySelector("#cena").value = "anim:dance2"; document.querySelector("#fazer").click()`);
  ok("animação avulsa toca", await ate(() => p.neco("i.neco.spr.dataset.anim === 'dance2'")));
  await ate(() => p.neco("i.neco.ocupadaAte < performance.now()"));
  await pop.evaluate(`document.querySelector("#quem").value = "chaos"; document.querySelector("#quem").dispatchEvent(new Event("change"))`);
  ok("troca de personagem muda a página e o menu", await ate(async () => (await p.neco("i.neco.spr.style.backgroundImage.includes('/chaos/')")) && pop.evaluate(`!!document.querySelector("#cena option[value=cervo]") && !document.querySelector("#cena option[value=foguetes]")`)));
  await pop.evaluate(`document.querySelector("#cena").value = "surpresa"; document.querySelector("#fazer").click()`);
  ok("surpresa não dá erro", await pop.evaluate(`new Promise((r) => setTimeout(() => r(document.querySelector("#aviso").hidden), 900))`));
  await pop.evaluate(`document.querySelector("#site").click()`);
  ok("desmarcar o site manda ela embora", await ate(() => p.neco("!i.aqui && i.neco.sumida")));
});
