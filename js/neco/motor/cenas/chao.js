// Cenas de chão: Necos que saem de portais em volta do alvo, conversam, pulam, dançam e afundam de novo.
// Cada cena: { id, tags, ms (duração aproximada), peso, mini?, rodar(m) } — m é a API do motor (index.js).

const tudo = (lista) => Promise.all(lista);

// Uma Neco mini espia de um portal no canto do alvo, comenta e afunda (seleção).
export const espiar = {
  id: "espiar", tags: ["selecao"], ms: 1700, mini: true,
  falas: ["Esse?", "Hmm, boa.", "Certeza, nya?", "Olha só…", "{nome}? Interessante.", "Tô de olho, nya.", "Ooh!"],
  async rodar(m) {
    const { r } = m;
    const a = m.ator({ escala: m.esc * 0.75, lado: -1 });
    await a.surgir(r.right - 14 * m.esc, r.bottom - 4, { som: null });
    m.som("nya", 0.12);
    await a.falar(m.fala(this.falas), 900);
    await a.sumir();
  },
};

// Visita da apresentadora: ela afunda no palco dela, sai do chão do alvo, aponta, carimba e volta.
// ctx.apresentadora = { afundar(), voltar(), pes?() → {x, y} }; sem ela, uma Neco de cartola faz o mesmo.
export const visita = {
  id: "visita", tags: ["voto"], ms: 3600, peso: 1.6,
  falas: ["É você, {nome}!", "{nome}! Aprovado, nya!", "Eu vim pessoalmente, {nome}.", "Ótima escolha. Minha, inclusive."],
  carimbos: ["APROVADO, NYA", "HOMOLOGADO", "VOTO CERTIFICADO", "NYA DE QUALIDADE"],
  async rodar(m) {
    const { r } = m;
    const p = m.ctx.apresentadora;
    let saida = null;
    try {
      if (p) {
        const pes = p.pes?.();
        if (pes) saida = m.portal(pes.x, pes.y, { largura: 70 });
        await p.afundar();
        saida?.fechar();
      }
      const a = m.ator({ cartola: true, lado: 1 });
      await a.surgir(r.left + r.width * 0.3, r.bottom - 2);
      a.tocar("point");
      m.som("vendo");
      await a.falar(m.fala(this.falas), 1200);
      const c = document.createElement("div");
      c.className = "motor-carimbo";
      c.textContent = m.fala(this.carimbos, "visita-carimbo");
      Object.assign(c.style, { left: `${r.cx}px`, top: `${r.cy}px` });
      m.palco.append(c);
      a.tocar("punch");
      m.som("clique");
      m.treme();
      await m.espera(700);
      await a.sumir();
    } finally {
      if (p) {
        if (p.pes) saida = m.portal(p.pes().x, p.pes().y, { largura: 70 });
        await p.voltar();
        saida?.fechar();
      }
    }
  },
};

// Fofoca: duas Necos saem dos lados do alvo, cochicham sobre o escolhido e uma dá um tapa na outra.
export const fofoca = {
  id: "fofoca", tags: ["voto", "travessura", "festa"], ms: 3600, peso: 1.3,
  pergunta: ["{nome}? Sério?", "Viu quem ganhou voto?", "Psiu… {nome}!", "Você votaria em {nome}?"],
  resposta: ["Eu também votaria, nya.", "Shhh, é segredo!", "Já sabia.", "Óbvio, nya.", "Não conta pra ninguém!"],
  async rodar(m) {
    const { r } = m;
    const e = m.ator({ lado: 1 });
    const d = m.ator({ lado: -1 });
    await tudo([e.surgir(r.left + 10, r.bottom - 2, { depois: "sway" }), d.surgir(r.right - 10, r.bottom - 2, { depois: "sway", som: null })]);
    await e.falar(m.fala(this.pergunta, "fofoca"), 1100);
    await d.falar(m.fala(this.resposta, "fofoca-resposta"), 1100);
    e.tocar("catpunch");
    await m.espera(250);
    d.tocar("ouch");
    m.som("clique");
    await m.espera(450);
    await tudo([e.sumir(), d.sumir()]);
  },
};

// Pula-pula: três Necos pequenas saem do chão e pulam pra cima do alvo; a do meio dá um giro.
export const pulapula = {
  id: "pulapula", tags: ["voto", "festa"], ms: 3200,
  async rodar(m) {
    const { r } = m;
    const xs = [0.2, 0.5, 0.8].map((f) => r.left + r.width * f);
    const ns = xs.map((x, i) => m.ator({ escala: m.esc * 0.8, lado: i < 1 ? 1 : -1 }));
    await tudo(ns.map((n, i) => m.espera(i * 140).then(() => n.surgir(xs[i], r.bottom - 2, { som: i ? null : "teleporte" }))));
    await tudo(ns.map((n, i) => m.espera(i * 120).then(() => n.pular({ y: r.top + 6, altura: 50 }))));
    ns.forEach((n) => n.pose("idle"));
    m.som("nyanya");
    await ns[1].falar("Nya-nya-nya!", 600);
    await m.espera(ns[1].tocar("flip", { rapido: 1.6 }));
    await tudo(ns.map((n) => n.pular({ y: r.bottom - 2, altura: 30, ms: 420 })));
    await tudo(ns.map((n) => n.sumir()));
  },
};

// Torcida: quatro Necos brotam do chão embaixo do alvo, comemoram e soltam confete.
export const torcida = {
  id: "torcida", tags: ["voto", "festa"], ms: 3000, peso: 1.2,
  async rodar(m) {
    const { r } = m;
    const n = r.width > 200 ? 4 : 3;
    const ns = Array.from({ length: n }, (_, i) => m.ator({ escala: m.esc * 0.8, lado: i < n / 2 ? 1 : -1 }));
    await tudo(ns.map((a, i) => m.espera(i * 110).then(() =>
      a.surgir(r.left + (r.width * (i + 0.5)) / n, r.bottom - 2, { portal: false, anim: "emerge", som: i ? null : "teleporte", depois: "victory" }))));
    m.som("nyanyanya");
    m.confete({ qtd: 30 });
    await ns[0].falar("Nya, nya, nya!", 1100);
    await tudo(ns.map((a) => a.sumir()));
  },
};

// Dança: duas Necos dançando, uma de cada lado do alvo.
export const danca = {
  id: "danca", tags: ["voto", "festa", "travessura"], ms: 5000,
  async rodar(m) {
    const { r } = m;
    const e = m.ator({ lado: 1 });
    const d = m.ator({ lado: -1 });
    await tudo([e.surgir(r.left + 4, r.bottom - 2, { depois: "dance2" }), d.surgir(r.right - 4, r.bottom - 2, { depois: "dance2", som: null })]);
    m.som("love");
    await m.espera(2900);
    await tudo([e.sumir(), d.sumir()]);
  },
};

// Surpresa: o chão abre no meio do alvo, a Neco sai e pula.
export const saltita = {
  id: "saltita", tags: ["voto", "festa"], ms: 3400,
  falas: ["Surpresa, nya!", "Achou que eu não vinha?", "Cheguei!", "Boa noiteee!"],
  async rodar(m) {
    const { r } = m;
    const a = m.ator();
    const p = m.portal(r.cx, r.bottom - 2, { largura: 34 * m.esc });
    await m.espera(180);
    a.por(r.cx, r.bottom - 2);
    m.som("teleporte");
    await a.tocarAte("diveout");
    await a.tocarAte("jump");
    a.pose("victory");
    await a.falar(m.fala(this.falas), 1000);
    a.portal = p;
    await a.sumir();
  },
};

// Multiplica: uma Neco aparece, grita "multiplica!" e brotam mais quatro em volta do alvo.
export const multiplica = {
  id: "multiplica", tags: ["voto", "festa"], ms: 3200,
  async rodar(m) {
    const { r } = m;
    const chefe = m.ator({ lado: 1 });
    await chefe.surgir(r.cx, r.bottom - 2);
    m.som("multiplica");
    await chefe.falar("Multiplica, multiplica!", 900);
    const lugares = [[r.left, r.bottom], [r.right, r.bottom], [r.left + r.width * 0.25, r.top + 30], [r.right - r.width * 0.25, r.top + 30]];
    const ns = lugares.map(([x], i) => m.ator({ escala: m.esc * 0.75, lado: x < r.cx ? 1 : -1 }));
    await tudo(ns.map((n, i) => m.espera(i * 90).then(() => n.surgir(lugares[i][0], lugares[i][1] - 2, { som: null }))));
    m.som("nyanya");
    await m.espera(600);
    await tudo([chefe, ...ns].map((n) => n.sumir()));
  },
};
