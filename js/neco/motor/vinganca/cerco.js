// O cerco: a Neco liga pra chefe e um exército cerca a pessoa. Esc (ou o botão Fugir) sai na hora.
// Na extensão ele NUNCA segura a aba (nada de beforeunload nem de mexer no histórico): a página é dos outros.
// Termina por vitória (derrotar META), desculpa, fuga, K.O. (pede desculpa no fim), cansou (90 s) ou
// alimentada (zerar a fome dando comida). Alimentada baixa a fúria; os outros sobem.
//   extra = min(fúria+1, 4): a primeira vez já vem forte, com a chefe atirando o laser de verdade.

import { raiz as raizDaNeco } from "../../../core/ambiente.js";
import { pausar, pausadoPor } from "../../../core/pausa.js";
import { aplicar, duracao } from "../../../engine/sprite.js";
import { som } from "../../../engine/som.js";
import { feixe, olhoDe } from "../../../engine/fx.js";
import { espera, entre, sorteio, chance } from "../../../engine/rng.js";
import { celular } from "../../../engine/palco.js";
import { criarLoop } from "../../../engine/loop.js";
import { criarCena } from "../../../engine/cena.js";
import { Entidade } from "../../../engine/entidade.js";
import { aoTocar, ponteiro } from "../../../engine/entrada.js";
import { estado } from "./estado.js";
import { furia, subirFuria, baixarFuria } from "./furia.js";
import { item, nascer as nascerComida } from "./comida.js";

const DURACAO_MAX = 90000;
const NOMES = ["A CHEFE CHEGOU", "ELA TÁ MUITO BRAVA", "MODO NECO CAOS", "FIM DO MUNDO, NYA", "NECOPOCALIPSE"];

// Neco soldado: anda até o ponteiro e, colada nele, bate a cada 1 s.
class Soldado extends Entidade {
  constructor(jogo, raivosa) {
    const el = document.createElement("div");
    el.className = "soldado";
    const spr = document.createElement("div");
    spr.className = "spr";
    el.append(spr);
    const lado = Math.floor(Math.random() * 4);
    super({
      el, spr,
      x: lado === 0 ? -60 : lado === 1 ? innerWidth + 20 : entre(0, innerWidth),
      y: lado === 2 ? -80 : lado === 3 ? innerHeight + 20 : entre(0, innerHeight),
    });
    this.jogo = jogo;
    this.vel = entre(70, 130) * jogo.VEL * (raivosa ? 1.6 : 1) * (1 + jogo.mortas / 40);
    this.estado = "anda";
    this.passo = this.vel > 170 ? "run" : "walk"; // rápida demais pra andar: corre
    aplicar(spr, this.passo, jogo.esc);
    this.ultimoGolpe = 0;
    aoTocar(el, () => jogo.derrubar(this));
  }
  update(dt, agora) {
    const { alvo, esc } = this.jogo;
    const c = this.centro(0.6);
    const dx = alvo.x - c.x, dy = alvo.y - c.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 26) {
      if (this.estado === "ataca") { this.estado = "anda"; aplicar(this.spr, this.passo, esc); }
      this.x += (dx / dist) * this.vel * dt;
      this.y += (dy / dist) * this.vel * dt;
    } else {
      if (this.estado !== "ataca") { this.estado = "ataca"; aplicar(this.spr, "shubaba", esc); }
      if (agora - this.ultimoGolpe > 1000) {
        this.ultimoGolpe = agora;
        this.jogo.somCurto("laser");
        this.jogo.dano(this.jogo.DANO);
        if (this.jogo.fim) return false;
      }
    }
    this.spr.style.transform = dx < 0 ? "scaleX(-1)" : "";
  }
}

export async function cerco(n) {
  const f = furia();                   // nível desta vingança
  const extra = Math.min(f + 1, 4);    // a primeira já vem forte
  const META = 30 + 10 * extra;
  const MAX_TELA = 26 + 6 * extra;
  const RITMO = (celular() ? 650 : 480) * Math.pow(0.85, extra);
  const DESCULPAS = Math.min(9, f >= 1 ? 3 * f : 1);

  pausar("vinganca");
  raizDaNeco().classList.add("cercado");

  // 1. ela pega o celular
  n.tocar("phone");
  n.falarJa(sorteio([
    ["Alô, chefe? Tem um engraçadinho aqui."],
    ["Alô, chefe? É aquele de novo."],
    ["Alô? Liberou geral. Sem piedade."],
    ["…"],
    ["NYAAAAAAA!"],
  ][Math.min(f, 4)]), 2600);
  som("jornal");
  await espera(1500);
  n.tocar("phone");
  await espera(1100);
  // trocaram de aba enquanto ela discava: deixa pra lá
  if (pausadoPor("fora")) {
    raizDaNeco().classList.remove("cercado");
    pausar("vinganca", false);
    return "cancelado";
  }

  // 2. o cerco
  const raiz = document.createElement("div");
  raiz.className = `cerco furia-cerco-${extra}`;
  raiz.innerHTML = `
    <div class="cerco-hud">
      <strong>⚠ ${NOMES[Math.min(f, NOMES.length - 1)]} ⚠</strong>
      <span class="cerco-dica">${f ? `Fúria nível ${f + 1} · ` : ""}Toca nas Necos e na chefe pra se defender!</span>
      <div class="vida"><span></span></div>
      <span class="placar-cerco">0 / ${META} derrotadas</span>
      <div class="fome"><span></span></div>
      <span class="fome-txt">Fome da Neco · dá comida pra ela se acalmar</span>
      <div class="bolsa"><span class="inv">🦀 0 · 🥫 0</span><button class="dar" disabled>🍽 Dar comida</button></div>
    </div>
    <div class="cerco-grito"></div>
    <button class="desculpa" hidden></button>
    <button class="fugir">Fugir (Esc)</button>`;
  raizDaNeco().append(raiz);
  const $ = (s) => raiz.querySelector(s);
  const barra = $(".vida span");
  const placar = $(".placar-cerco");
  const grito = $(".cerco-grito");
  const desculpa = $(".desculpa");

  const gritar = (t, ms = 1400) => {
    grito.textContent = t;
    grito.classList.remove("on");
    void grito.offsetWidth;
    grito.classList.add("on");
    setTimeout(() => grito.classList.remove("on"), ms);
  };

  const cena = criarCena(raiz);
  let ultimoSom = 0;
  const jogo = {
    extra, esc: celular() ? 1.5 : 2,
    VEL: 1 + 0.25 * extra,
    DANO: 2 + extra * 0.5,
    alvo: ponteiro(raiz),
    vida: 100, mortas: 0, fim: null,
    somCurto(nome) { if (Date.now() - ultimoSom > 350) { ultimoSom = Date.now(); som(nome); } },
    dano(qtd) {
      if (jogo.fim) return;
      jogo.vida = Math.max(0, jogo.vida - qtd);
      barra.style.width = `${jogo.vida}%`;
      raiz.classList.remove("dano");
      void raiz.offsetWidth;
      raiz.classList.add("dano");
      if (jogo.vida === 0) acabar("ko");
    },
    derrubar(s) {
      if (s.estado === "morta" || jogo.fim) return;
      s.estado = "morta";
      s.morrer();
      aplicar(s.spr, "ouch", jogo.esc, { vezes: 1 });
      s.el.classList.add("voando");
      s.el.style.setProperty("--vx", `${entre(-200, 200)}px`);
      setTimeout(() => s.el.remove(), 700);
      jogo.mortas++;
      placar.textContent = `${jogo.mortas} / ${META} derrotadas`;
      jogo.somCurto("clique");
      if (jogo.mortas % 8 === 0) gritar(sorteio(["Burakkyua!", "Ai, nya!", "Chama reforço!", "Ela é forte!"]));
      if (jogo.mortas >= META) acabar("vitoria");
    },
  };
  const { alvo } = jogo;

  function nasce(raivosa = false) {
    if (jogo.fim || cena.tamanho >= MAX_TELA) return;
    cena.add(new Soldado(jogo, raivosa));
  }

  // sempre dá pra sair: Esc ou o botão. Fugir conta como não ter feito as pazes (a fúria sobe).
  const fugir = $(".fugir");
  let sair;
  const saiu = new Promise((r) => (sair = r));
  const escapar = () => { sair(); acabar("fugiu"); };
  const noEsc = (e) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopImmediatePropagation();
    escapar();
  };
  addEventListener("keydown", noEsc, true);
  estado.fugir = escapar;
  fugir.addEventListener("pointerdown", (e) => e.stopPropagation());
  fugir.addEventListener("click", escapar);

  // a chefe: Neco gigante que atira o laser no ponteiro; 6+extra toques derrubam
  let chefe = null;
  {
    const el = document.createElement("div");
    el.className = "chefe";
    el.innerHTML = `<div class="spr"></div><div class="chefe-vida"><span></span></div>`;
    raiz.append(el);
    const spr = el.firstChild;
    const escChefe = celular() ? 4 : 6;
    aplicar(spr, "idle", escChefe);
    chefe = { el, spr, vida: 6 + extra, max: 6 + extra, escChefe, ultimo: performance.now() + 1500 };
    aoTocar(el, () => {
      if (jogo.fim || !chefe || chefe.vida <= 0) return;
      chefe.vida--;
      el.querySelector(".chefe-vida span").style.width = `${(chefe.vida / chefe.max) * 100}%`;
      aplicar(spr, "ouch", escChefe, { vezes: 1 });
      setTimeout(() => chefe && aplicar(spr, "idle", escChefe), 250);
      jogo.somCurto("clique");
      if (chefe.vida <= 0) {
        gritar("CHEFE CAIU!");
        el.classList.add("chefe-caiu");
        setTimeout(() => el.remove(), 900);
        chefe = null;
      }
    });
  }

  function tiroDaChefe(agora) {
    if (!chefe || agora - chefe.ultimo < Math.max(1600, 3200 - extra * 300)) return;
    chefe.ultimo = agora;
    const c = chefe;
    aplicar(c.spr, "laser", c.escChefe, { vezes: 1 });
    setTimeout(() => {
      if (jogo.fim || chefe !== c) return;
      if (c.spr.dataset.anim !== "laser") return; // levou um toque antes de atirar
      const olho = olhoDe(c.spr, c.escChefe, true);
      feixe(c.spr, c.escChefe, { virado: true, angulo: Math.atan2(alvo.y - olho.y, alvo.x - olho.x) });
      jogo.somCurto("laser");
      setTimeout(() => jogo.dano(5 + extra), 200);
    }, 320);
    setTimeout(() => chefe === c && aplicar(c.spr, "idle", c.escChefe), duracao("laser"));
  }

  // comida: latas caem, caranguejos passam de lado, a Neco ladra carrega um caranguejo
  const FOME = 100 + 15 * extra;
  let fome = FOME;
  let crabs = 0, latas = 0;
  const fomeBarra = $(".fome span");
  const inv = $(".inv");
  const dar = $(".dar");
  const bolsa = () => { inv.textContent = `🦀 ${crabs} · 🥫 ${latas}`; dar.disabled = !(crabs || latas); };
  const coletar = (el, tipo) => {
    if (jogo.fim || el.classList.contains("coletado")) return;
    el.classList.add("coletado");
    setTimeout(() => el.remove(), 400);
    if (tipo === "lata") latas++; else crabs++;
    bolsa();
    jogo.somCurto("clique");
  };
  const ladra = {
    y: [0.35, 0.75], dura: 8000,
    ativo: () => !jogo.fim,
    tocarSom: () => jogo.somCurto("clique"),
    aoLargar: (r) => {
      gritar("LARGOU!", 900);
      item(raiz, "caranguejo", r.left, r.top + r.height / 3, "parado", coletar);
    },
  };
  function nasceComida() {
    if (jogo.fim) return;
    nascerComida(raiz, { pLata: 0.45, pCaranguejo: 0.72, yLado: [0.45, 0.85], aoPegar: coletar, ladra });
  }

  function comer() {
    if (chefe) {
      aplicar(chefe.spr, "crab", chefe.escChefe);
      chefe.ultimo = performance.now() + 2500;
      setTimeout(() => chefe && aplicar(chefe.spr, "idle", chefe.escChefe), 1800);
    } else {
      const c = document.createElement("div");
      c.className = "comilona";
      const s = document.createElement("div");
      s.className = "spr";
      aplicar(s, "crab", celular() ? 3 : 4);
      c.append(s);
      raiz.append(c);
      setTimeout(() => c.remove(), 1800);
    }
  }

  let pausaAte = 0;
  dar.addEventListener("pointerdown", (e) => e.stopPropagation());
  dar.addEventListener("click", () => {
    if (jogo.fim || !(crabs || latas)) return;
    const valor = crabs * 50 + latas * 20;
    const tinhaCaranguejo = crabs > 0;
    crabs = latas = 0;
    bolsa();
    comer();
    som("orelhas");
    fome = Math.max(0, fome - valor);
    jogo.vida = Math.min(100, jogo.vida + 15);
    barra.style.width = `${jogo.vida}%`;
    pausaAte = performance.now() + 1500;   // o exército para pra olhar a comida
    fomeBarra.style.width = `${(fome / FOME) * 100}%`;
    gritar(tinhaCaranguejo ? "NYAM NYAM!" : "nyam.", 1000);
    n.falarJa(tinhaCaranguejo ? "CARANGUEJO! Nyaaa~" : "Ração? Sério? …nyam.", 1800);
    if (fome === 0) acabar("alimentada");
  });

  // laço de movimento e ataque
  const loop = criarLoop((dt, agora) => {
    if (jogo.fim) return false;
    if (agora < pausaAte) return;
    if (cena.tick(dt, agora) === false) return false;
    tiroDaChefe(agora);
  });

  gritar(f >= 3 ? "SEM PIEDADE!" : f >= 1 ? "ELA VOLTOU!" : "A CHEFE CHEGOU!");
  som("summer");
  const ritmo = setInterval(() => { nasce(); if (chance(0.3 + extra * 0.1)) nasce(); }, RITMO);
  for (let i = 0; i < 6 + extra * 3; i++) nasce();
  const ritmoComida = setInterval(nasceComida, celular() ? 2200 : 1900);
  setTimeout(nasceComida, 800);
  setTimeout(nasceComida, 1600);

  // desculpa: em fúria 2+ tem que pedir várias vezes, e o botão foge
  let pedidos = 0;
  const textoDesculpa = () => (DESCULPAS > 1 ? `Desculpa, Neco 🙏 (${pedidos}/${DESCULPAS})` : "Desculpa, Neco 🙏");
  desculpa.textContent = textoDesculpa();
  let resolverDesculpa;
  const desculpou = new Promise((r) => (resolverDesculpa = r));
  desculpa.addEventListener("pointerdown", (e) => e.stopPropagation());
  desculpa.addEventListener("click", () => {
    pedidos++;
    if (pedidos < DESCULPAS) {
      desculpa.textContent = textoDesculpa();
      desculpa.style.left = `${entre(20, 80)}%`;
      desculpa.style.bottom = `${entre(4, 55)}%`;
      n.falarJa(sorteio(["Não ouvi.", "Mais alto!", "Com sentimento, nya.", "De joelhos.", "Hmm… não."]), 1500);
      gritar(sorteio(["NÃO OUVI!", "DE NOVO!", "MAIS ALTO!"]), 900);
      return;
    }
    resolverDesculpa();
    if (!jogo.fim) acabar("desculpa");
  });
  setTimeout(() => { if (!jogo.fim) desculpa.hidden = false; }, 9000 + extra * 3000);
  const limite = setTimeout(() => acabar("cansou"), DURACAO_MAX);

  // 3. fim
  let resolver;
  const terminou = new Promise((r) => (resolver = r));
  async function acabar(motivo) {
    if (jogo.fim) return;
    jogo.fim = motivo;
    loop.parar();
    clearInterval(ritmo);
    clearInterval(ritmoComida);
    clearTimeout(limite);

    if (motivo === "ko") {
      som("vencedor");
      gritar("K.O.!", 2500);
      raiz.classList.add("nocaute");
      n.falarJa("Winning! Agora pede desculpa.", 4000);
      desculpa.hidden = false;
      for (const s of cena) { s.estado = "ataca"; aplicar(s.spr, "victory", jogo.esc); }
      await Promise.race([desculpou, saiu]);
      jogo.fim = "desculpa";
    }

    const fim = jogo.fim;
    if (fim === "alimentada") baixarFuria(); else subirFuria();
    const frase = {
      alimentada: "Nyaaa~ Barriga cheia. Tá perdoado, nya.",
      vitoria: f >= 1 ? "Isso não acaba aqui, nya." : "Tá bom, tá bom! Você venceu… dessa vez, nya.",
      desculpa: f >= 1 ? "Perdoado. Mas eu não esqueço." : "Hmpf. Tá perdoado… por enquanto.",
      fugiu: "Fugiu, é? Eu sei onde você navega, nya.",
      cansou: "Cansei. Mas tô de olho, nya.",
    }[fim] ?? "Hmpf.";
    gritar(fim === "vitoria" ? "VITÓRIA!" : fim === "alimentada" ? "ALIMENTADA!" : "Hmpf…", 2000);
    n.falarJa(frase, 4000);
    for (const s of cena) {
      aplicar(s.spr, "divein", jogo.esc, { vezes: 1 });
      s.el.classList.add("sumindo");
    }
    som("teleporte");
    await espera(1200);
    alvo.desligar();
    removeEventListener("keydown", noEsc, true);
    estado.fugir = null;
    raiz.remove();
    raizDaNeco().classList.remove("cercado");
    pausar("vinganca", false);
    resolver(fim);
  }
  return terminou;
}
