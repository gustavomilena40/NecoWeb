// Todo passo de toda animação, das duas personagens: o quadro desenhado é o da tabela, no tempo da tabela.
// Com o NecoBrowser ao lado, confere também que as folhas e a tabela são as de lá (ferramentas/conferir.py).
import { rodar, ok, ate } from "./base.mjs";

await rodar(async (t) => {
  const p = await t.pagina();
  await ate(() => p.neco("i.aqui && i.neco.podePosar"));
  const v = await t.nav.newPage();
  await v.goto(`chrome-extension://${await p.neco("chrome.runtime.id")}/popup/popup.html`);
  for (const quem of ["aacc", "chaos"]) {
    const r = await v.evaluate(async (quem) => {
      const m = await import("/js/engine/sprite.js");
      await m.carregar();
      m.definirPersonagem(quem);
      const el = document.createElement("div");
      el.className = "spr";
      document.body.append(el);
      let passos = 0, n = 0;
      const ruins = [];
      for (const [nome, s] of Object.entries(m.INFO[quem].anims)) {
        n++;
        m.aplicar(el, nome, 2, { vezes: 1 });
        const [a] = el.getAnimations();
        a.pause();
        let tt = 0;
        s.passos.forEach((c, k) => {
          a.currentTime = tt + s.ms[k] / 2;
          tt += s.ms[k];
          passos++;
          const [x, y] = getComputedStyle(el).backgroundPosition.split(" ").map(parseFloat);
          const bom = c < 0 ? x < -90000 : Math.abs(x + (c % s.cols) * (s.w + 2) * 2) < 0.01 && Math.abs(y + Math.floor(c / s.cols) * (s.h + 2) * 2) < 0.01;
          if (!bom) ruins.push(`${nome} passo ${k}`);
        });
        const img = new Image();
        img.src = el.style.backgroundImage.slice(5, -2);
        await img.decode().catch(() => ruins.push(`${nome}: imagem não abre`));
        if (img.width !== s.cols * (s.w + 2) - 2) ruins.push(`${nome}: largura da folha`);
        for (const [, , sons] of s.sons ?? []) for (const x of sons) {
          if (!(await fetch(`/assets/neco/${quem}/sons/${x}.mp3`).catch(() => null))?.ok) ruins.push(`${nome}: falta o som ${x}`);
        }
      }
      el.remove();
      return { passos, ruins, n };
    }, quem);
    ok(`${quem}: ${r.n} animações, ${r.passos} passos`, !r.ruins.length, r.ruins.slice(0, 8).join(", "));
  }
});
