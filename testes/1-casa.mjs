// Ela chega, segue a aba, volta no mesmo lugar, dá pra pegar e arremessar, sobe nas coisas, respeita quem digita.
import { rodar, ok, ate, dormir } from "./base.mjs";

await rodar(async (t) => {
  const a = await t.pagina("a");
  ok("chega na página (CSP rígida)", await ate(() => a.neco("i.aqui && i.neco.podePosar")));
  await a.screenshot({ path: "fotos/casa.png" });
  ok("sprite e CSS carregados, sem vazar o CSS da página", await a.neco(`(() => { const s = getComputedStyle(i.neco.spr);
    const c = getComputedStyle(i.neco.caixa); return s.display === "block" && s.backgroundImage.includes("chrome-extension") && i.neco.spr.getAnimations().length > 0 && c.borderTopWidth === "0px"; })()`));
  ok("imagem do sprite abre", await a.neco(`new Promise((r) => { const m = new Image(); m.onload = () => r(m.width > 0); m.onerror = () => r(false); m.src = getComputedStyle(i.neco.spr).backgroundImage.slice(5, -2); })`));
  ok("fontes abrem", await a.neco(`document.fonts.load('900 20px "Neco Cinzel"').then((f) => f.length === 1)`));

  // pegar e arremessar
  await a.neco("(i.neco.adiar(60000, 60000), i.neco.modo = 'parada', i.neco.parada(), 1)");
  const meio = () => a.neco("(() => { const r = i.neco.toque.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()");
  let [x, y] = await meio();
  await a.mouse.move(x, y); await a.mouse.down();
  await a.mouse.move(x - 100, y - 200, { steps: 6 });
  ok("fica na mão", (await a.neco("i.neco.modo")) === "segurada");
  await a.mouse.move(x - 300, y - 400, { steps: 4 }); await a.mouse.up();
  ok("cai quando solta", (await a.neco("i.neco.modo")) === "caindo");
  ok("pousa no chão", await ate(() => a.neco("i.neco.modo === 'parada' && i.neco.pes().y === innerHeight - 4")));
  ok("arrastar não conta como clique na página", (await a.evaluate("window.cliques")) === 0);

  // clique nela não vaza nem rouba o foco; clique do lado passa
  await ate(() => a.neco("performance.now() > i.neco.ocupadaAte"));
  await a.focus("#campo");
  [x, y] = await meio();
  await a.mouse.click(x, y);
  ok("clique faz ela reagir", await a.neco("!!i.neco.balao || i.neco.ocupadaAte > performance.now()"));
  ok("clique nela não chega na página", (await a.evaluate("window.cliques")) === 0);
  ok("clique nela não tira o foco do campo", (await a.evaluate("document.activeElement.id")) === "campo");
  await a.click("#b");
  ok("a página continua clicável", (await a.evaluate("window.cliques")) === 1);

  // golpe largo (o laser passa de mil pixels) não tapa a página
  await ate(() => a.neco("performance.now() > i.neco.ocupadaAte"));
  await a.neco("(i.neco.tocar('beam'), 1)");
  ok("golpe largo não tapa a página", await a.neco("i.neco.spr.getBoundingClientRect().width > 1000 && document.elementFromPoint(i.neco.pes().x + (i.neco.virado ? -200 : 200), innerHeight - 60)?.localName !== 'neco-web'"));

  // digitando
  await a.type("#campo", "oi");
  ok("digitando: cena não começa", (await a.neco("i.motor.rodar('boom', null)")) === null);

  // plataforma
  await ate(() => a.neco("i.neco.podePosar"));
  ok("acha onde subir", await a.neco("i.neco.subir([...document.querySelectorAll('p')].find((e) => e.getBoundingClientRect().top > 250))"));
  ok("sobe na página", await ate(() => a.neco("!!i.neco.plataforma"), 9000));
  await a.screenshot({ path: "fotos/plataforma.png" });
  const y1 = await a.neco("i.neco.pes().y");
  await a.evaluate("scrollBy(0, 60)"); await dormir(200);
  ok("acompanha a rolagem", Math.abs((await a.neco("i.neco.pes().y")) - (y1 - 60)) < 2);
  await a.evaluate("scrollTo(0, 3000)");
  ok("cai se a plataforma some", await ate(() => a.neco("i.neco.plataforma === null && i.neco.pes().y === innerHeight - 4")));

  // segue a aba
  await a.neco("(i.neco.ator.por(300, i.neco.piso), i.neco.aoParar(), 1)");
  const b = await t.pagina("b");
  ok("segue pra aba nova", await ate(() => b.neco("i.aqui && i.neco.visivel")));
  ok("sai da aba antiga", await ate(() => a.neco("!i.aqui && i.neco.sumida")));
  const xb = await b.neco("i.neco.pes().x");
  ok("chega no mesmo lugar", Math.abs(xb - 300) < 5, xb);
  await a.bringToFront();
  ok("volta quando a pessoa volta", await ate(() => a.neco("i.aqui && i.neco.visivel")));
  ok("uma só no navegador", await ate(() => b.neco("!i.aqui && i.neco.sumida")));
  // troca-troca rápido de abas
  for (let k = 0; k < 6; k++) { await (k % 2 ? a : b).bringToFront(); await dormir(90); }
  ok("troca rápida: termina só na aba certa", await ate(async () => (await a.neco("i.aqui && i.neco.podePosar")) && (await b.neco("!i.aqui && i.neco.sumida"))));
  // desligar e ligar, bloquear site
  const cfg = (o) => a.neco(`chrome.storage.local.set({ cfg: ${JSON.stringify(o)} }).then(() => 1)`);
  await cfg({ ligada: false });
  ok("desliga", await ate(() => a.neco("!i.aqui && i.neco.sumida")));
  await cfg({ ligada: true, cartola: true, tamanho: 3 });
  ok("religa, de cartola e maior", await ate(() => a.neco("i.aqui && i.neco.podePosar && !!i.neco.spr.querySelector('.chapeu') && i.neco.escala === 3")));
  await cfg({ quem: "chaos" });
  ok("troca pra Neco Chaos na hora", await ate(() => a.neco("i.neco.spr.style.backgroundImage.includes('/chaos/')")));
  await cfg({ bloqueados: ["127.0.0.1"] });
  ok("site bloqueado", await ate(() => a.neco("!i.aqui && i.neco.sumida")));
  await a.reload();
  await dormir(500);
  ok("bloqueada: nem monta nada na página", (await a.$("neco-web")) === null);
});
