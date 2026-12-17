// Cenas no ar: Necos voando de avião ou arremessadas pela tela, passando pelo alvo.

// Avião: uma Neco "buuun" entra por um lado, dá uma volta em torno do alvo e sai pelo outro.
export const aviao = {
  id: "aviao", tags: ["voto", "travessura", "festa"], ms: 2400,
  async rodar(m) {
    const { r } = m;
    const daEsq = r.cx > innerWidth / 2;
    const fora = daEsq ? -80 : innerWidth + 80;
    const saida = daEsq ? innerWidth + 80 : -80;
    const rx = r.width / 2 + 30, ry = r.height / 2 + 20;
    // volta e um quarto em torno do alvo, começando do lado de onde entrou e terminando em cima
    const a0 = daEsq ? Math.PI : 0, dir = daEsq ? 1 : -1;
    const pontos = [[fora, r.cy]];
    for (let k = 0; k <= 12; k++) {
      const ang = a0 + dir * (k / 12) * 2.5 * Math.PI;
      pontos.push([r.cx + Math.cos(ang) * rx, r.cy + Math.sin(ang) * ry]);
    }
    pontos.push([saida, r.cy - ry - 40]);
    const a = m.ator();
    m.som("immelmann");
    const voo = a.voar(pontos, { ms: 2200 });
    m.espera(500).then(() => a.falar("Buuuun!", 900));
    await voo;
  },
};

// Arremessada: uma Neco atravessa a tela girando, bate no alvo ("Hidebu!") e cai.
export const arremessada = {
  id: "arremessada", tags: ["voto", "travessura"], ms: 1600,
  async rodar(m) {
    const { r } = m;
    const daEsq = Math.random() < 0.5;
    const a = m.ator();
    a.por(daEsq ? -60 : innerWidth + 60, r.top - 80);
    await a.voar([[a.x, a.y], [r.cx + (daEsq ? -40 : 40), r.top - 50], [r.cx, r.cy]], { ms: 550, anim: "arremessada" });
    m.som("hidebu");
    m.treme();
    a.tocar("hit");
    a.falar("Hidebu!", 700);
    await m.espera(450);
    await a.ir(r.cx + (daEsq ? 30 : -30), innerHeight + 120, { ms: 600, arco: 40, anim: "arremessada", easing: "ease-in" });
  },
};
