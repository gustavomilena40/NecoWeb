// A Moradora: a Neco principal da extensão. Tem corpo, anda no chão da tela, sobe nas coisas da página,
// cai, e dá pra pegar e arremessar. Por baixo é um Ator do motor (posicionado pelos PÉS).
// Pro motor ela é "a Neco principal" (n): tocar, tocarPor, golpe, falarJa, repouso, parada, spr, caixa,
// virado, sumida, visivel, e pra cena "visita": pes, afundar, voltar.

import { INFO, duracao } from "../engine/sprite.js";
import { som } from "../engine/som.js";
import { entre, sorteio, chance, pesado } from "../engine/rng.js";
import { criarLoop } from "../engine/loop.js";
import { pausado } from "../core/pausa.js";
import { alvosNaTela } from "../core/pagina.js";
import { Ator } from "../neco/motor/ator.js";
import { GOLPES, golpeLigado, duracaoGolpe, soltarEfeito } from "../neco/motor/golpes.js";

const GRAVIDADE = 2400;   // px/s²
const ARRASTO_MIN = 6;    // px: menos que isso é clique
const TOMBO = 1100;       // px/s: queda mais rápida que isso machuca
const CORRIDA = { anim: "corre", v: 170, peso: 1.5 };
const ANDARES = [
  { anim: "walk", v: 70, peso: 5 },
  CORRIDA,
  { anim: "engatinha", v: 32, peso: 0.7 },
  { anim: "cobra", v: 260, peso: 0.5 },
];
const POSES = [
  { anim: "balanca", vezes: 3, peso: 3 }, { anim: "danca", vezes: 2, peso: 2 }, { anim: "phone", vezes: 7, peso: 1 },
  { anim: "vitoria", vezes: 6, peso: 1 }, { anim: "continencia", vezes: 4, peso: 1 }, { anim: "brava", vezes: 5, peso: 1.5 },
  { anim: "luta", vezes: 2, peso: 1 },
];

export class Moradora {
  // aoClicar(): clicaram nela · aoParar(): parou num lugar (bom momento pra guardar a posição)
  constructor(palco, { escala = 2, cartola = false, aoClicar = () => {}, aoParar = () => {} } = {}) {
    this.ator = new Ator(palco, { escala, cartola, som });
    this.ator.el.classList.add("moradora");
    this.caixa = this.ator.el;
    this.spr = this.ator.spr;
    this.repouso = "idle";
    this.modo = "parada";       // parada | andando | caindo | segurada
    this.plataforma = null;     // elemento da página em que ela está em cima (null = chão da tela)
    this.vx = this.vy = 0;
    this.ocupadaAte = 0;        // tocando uma animação até este instante: não anda
    this.emRoteiro = 0;         // alguém (portal, teleporte) está mexendo nela: a vida própria espera
    this.sumida = true;
    this.emCasa = false;        // está nesta aba? (fora de casa, nenhuma cena consegue trazer ela de volta)
    this.adiar(3000, 5000);
    this.aoClicar = aoClicar;
    this.aoParar = aoParar;
    this.ligarPonteiro();
    this.loop = criarLoop((dt, agora) => this.update(dt, agora), { modo: "raf" });
  }

  // ---- o que o motor espera de uma Neco ----
  get escala() { return this.ator.esc; }
  get virado() { return this.ator.lado < 0; }
  get sumida() { return this._sumida; }
  set sumida(v) { this._sumida = v; this.ator.oculto = v; if (v) this.calar(); }
  get visivel() { return !this.sumida; }
  get ocupada() { return this.modo === "segurada" || this.modo === "caindo" || this.emRoteiro > 0; }
  // Livre pra trocar de animação (no ar, na mão ou num portal quem manda é a situação).
  get podePosar() { return !this.sumida && !this.ocupada; }
  get piso() { return innerHeight - 4; }
  olharPara(x) { this.ator.olharPara(x); }

  parada() {
    clearTimeout(this.timer);
    this.ocupadaAte = 0;
    if (this.podePosar) this.ator.pose(this.modo === "andando" ? this.andar.anim : this.repouso);
  }
  ocupar(ms) {
    clearTimeout(this.timer);
    this.ocupadaAte = performance.now() + ms;
    this.timer = setTimeout(() => this.parada(), ms);
  }
  tocar(anim, { desde = 0 } = {}) {
    const total = duracao(this.ator.anim(anim));
    if (this.podePosar) { this.ator.tocar(anim, { desde }); this.ocupar(total - desde); }
    return total;
  }
  tocarPor(anim, ms) {
    if (this.podePosar) { this.ator.pose(anim); this.ocupar(ms); }
  }
  // Golpe do índice nela mesma, sem sair do lugar. Devolve a duração (ms), ou 0 se não deu.
  golpe(id, { falar = true, som: comSom = true } = {}) {
    const g = GOLPES[id];
    if (!g || !golpeLigado(id) || !INFO?.[g.anim] || !this.podePosar) return 0;
    const total = duracaoGolpe(id);
    this.ator.tocar(g.anim, { vezes: g.vezes ?? 1 });
    this.ocupar(total);
    if (falar && g.fala) this.falarJa(g.fala, Math.max(1200, total));
    if (comSom && g.som) som(g.som);
    if (g.fx) {
      setTimeout(() => { if (!this.sumida) soltarEfeito(this.ator.corpo, g.fx.anim, this.escala, g.fx); }, g.fx.aos ?? 0);
    }
    return total;
  }

  // ---- fala: um balão que acompanha ela ----
  falarJa(texto, ms = 2500) {
    if (this.sumida) return;
    this.calar();
    this.balao = document.createElement("div");
    this.balao.className = "motor-balao";
    this.balao.textContent = texto;
    this.caixa.append(this.balao);
    this.ajustarBalao();
    this.timerFala = setTimeout(() => this.calar(), ms);
  }
  calar() {
    clearTimeout(this.timerFala);
    this.timerFala = null;
    this.balao?.remove();
    this.balao = null;
  }
  // Em cima da cabeça, sem sair pelos lados nem por cima da tela.
  ajustarBalao() {
    const b = this.balao;
    if (!b) return;
    const { x, y } = this.ator;
    const meio = b.offsetWidth / 2 + 6;
    const dx = Math.max(0, meio - x) - Math.max(0, x + meio - innerWidth);
    b.style.translate = `calc(-50% + ${dx}px) 0`;
    b.style.bottom = `${Math.min((this.ator.alto ?? 90) + 8, Math.max(0, y - b.offsetHeight - 6))}px`;
  }

  // ---- portais ----
  pes() { return { x: this.ator.x, y: this.ator.y }; }
  // Enquanto `fn` roda, a vida própria dela (andar, cair, decidir) espera. No fim, se ficou no ar, cai.
  async roteiro(fn) {
    this.emRoteiro++;
    this.modo = "parada";
    this.plataforma = null;
    this.aoChegar = null;
    clearTimeout(this.timer);
    this.ocupadaAte = 0;
    try { return await fn(); } finally {
      this.emRoteiro--;
      if (this.podePosar) {
        if (this.ator.y < this.piso - 2) this.cair(); else this.parada();
      }
    }
  }
  async afundar() {
    if (this.sumida) return;
    return this.roteiro(async () => {
      this.calar();
      await this.ator.sumir();
      this.sumida = true;
    });
  }
  async brotar(x, y, { som: s = null } = {}) {
    if (!this.emCasa) return;
    return this.roteiro(async () => {
      const { lado } = this.ator;
      this._sumida = false;
      await this.ator.surgir(x, y, { som: s, depois: this.repouso });
      this.ator.olhar(lado);
      const { portal } = this.ator;
      this.ator.portal = null;
      portal?.fechar();
    });
  }
  voltar() { return this.brotar(this.ator.x, this.ator.y); }

  // ---- física ----
  cair(vx = 0, vy = 0) {
    clearTimeout(this.timer);
    this.ocupadaAte = 0;
    this.plataforma = null;
    this.aoChegar = null;
    this.modo = "caindo";
    this.vx = vx;
    this.vy = vy;
    this.ator.pose(Math.hypot(vx, vy) > 500 ? "arremessada" : "hit");
  }
  pousar() {
    const tombo = this.vy > TOMBO;
    this.modo = "parada";
    this.vx = this.vy = 0;
    this.parada();
    if (tombo) {
      this.tocar("cai");
      this.falarJa(sorteio(["Gyafun!", "Ai, nya!", "Hidebu!", "Isso vai ter volta."]), 1500);
      som("gyafun");
    }
    this.adiar(1500, 4000);
    this.aoParar();
  }
  adiar(a, b) { this.decidirEm = performance.now() + entre(a, b); }

  update(dt, agora) {
    if (this.sumida || this.emRoteiro || this.modo === "segurada") return;
    const a = this.ator;
    const meia = 16 * this.escala;
    if (this.modo === "caindo") {
      this.vy += GRAVIDADE * dt;
      let x = a.x + this.vx * dt;
      const y = a.y + this.vy * dt;
      if (x < meia || x > innerWidth - meia) {
        this.vx *= -0.55;
        x = Math.min(innerWidth - meia, Math.max(meia, x));
      }
      a.por(x, Math.min(y, this.piso));
      this.ajustarBalao();
      if (y >= this.piso) this.pousar();
      return;
    }
    // em cima de quê? (a plataforma anda junto com a rolagem da página)
    let y = this.piso, min = meia, max = innerWidth - meia;
    if (this.plataforma) {
      const r = this.plataforma.getBoundingClientRect();
      if (!this.plataforma.isConnected || !r.width || r.top < 30 || r.top > this.piso || a.x < r.left - 12 || a.x > r.right + 12) {
        this.falarJa(sorteio(["Nyaaa!", "Ei! Eu tava ali!", "Meu lugar!"]), 1300);
        return this.cair();
      }
      y = r.top;
      min = Math.max(meia, r.left + 4);
      max = Math.min(innerWidth - meia, r.right - 4);
    }
    let { x } = a;
    if (this.modo === "andando" && agora >= this.ocupadaAte) {
      const falta = this.destino - x;
      const passo = this.andar.v * dt;
      if (Math.abs(falta) <= passo || (falta > 0 ? x >= max : x <= min)) this.chegar();
      else x += Math.sign(falta) * passo;
    }
    x = Math.min(Math.max(max, min), Math.max(min, x));
    if (x !== a.x || y !== a.y) { a.por(x, y); this.ajustarBalao(); }
    if (this.modo === "parada" && agora >= this.ocupadaAte && agora >= this.decidirEm && !pausado()) this.decidir(min, max);
  }

  // ---- vida própria ----
  andarAte(x, { andar = null, aoChegar = null } = {}) {
    this.andar = andar ?? pesado(ANDARES);
    this.destino = x;
    this.aoChegar = aoChegar;
    this.modo = "andando";
    this.ator.olharPara(x);
    this.parada();
  }
  chegar() {
    const { aoChegar } = this;
    this.aoChegar = null;
    this.modo = "parada";
    this.parada();
    this.adiar(1500, 6000);
    this.aoParar();
    aoChegar?.();
  }
  decidir(min, max) {
    this.adiar(2500, 8000);
    pesado([
      { peso: 5, fazer: () => this.andarAte(entre(min, max)) },
      { peso: 3, fazer: () => {
        const p = pesado(POSES);
        this.tocarPor(p.anim, duracao(p.anim) * p.vezes);
      } },
      { peso: 2, fazer: () => (this.plataforma ? this.cair(entre(-90, 90), -380) : this.subir()) },
    ]).fazer();
  }
  // Corre até debaixo de algo da página (sorteado, ou `el`) e pula em cima. Devolve false se não achou nada.
  subir(el = this.acharPlataforma()) {
    if (!el || !this.podePosar) return false;
    const r = el.getBoundingClientRect();
    const x = Math.min(innerWidth - 40, Math.max(40, entre(r.left + r.width * 0.2, r.right - r.width * 0.2)));
    this.plataforma = null;
    this.andarAte(x, { andar: CORRIDA, aoChegar: () => this.pularEm(el) });
    return true;
  }
  acharPlataforma() {
    return alvosNaTela({ filtro: (e) => {
      const r = e.getBoundingClientRect();
      return r.width >= 90 && r.top >= 130 && r.top <= this.piso - 60;
    } })[0] ?? null;
  }
  async pularEm(el) {
    const r = el.getBoundingClientRect();
    const { x } = this.ator;
    // a página pode ter rolado enquanto ela corria
    if (!el.isConnected || r.top < 100 || r.top > this.piso || x < r.left || x > r.right) return;
    this.emRoteiro++;
    som("nya", 0.08);
    await this.ator.pular({ x, y: r.top, altura: 50, ms: Math.min(900, 420 + (this.piso - r.top) * 0.6) });
    this.emRoteiro--;
    if (!this.podePosar) return;
    this.plataforma = el;
    this.parada();
    if (chance(0.35)) this.falarJa(sorteio(["Daqui eu vejo tudo, nya.", "Esse lugar é meu.", "Boa vista!", "Subi!"]), 2000);
    this.adiar(3000, 9000);
  }

  // ---- a mão da pessoa: clicar, pegar, arremessar ----
  ligarPonteiro() {
    const s = this.spr;
    let p = null;
    s.addEventListener("pointerdown", (e) => {
      if (e.button || this.emRoteiro || this.sumida) return;
      e.preventDefault();
      s.setPointerCapture(e.pointerId);
      p = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: this.ator.x - e.clientX, dy: this.ator.y - e.clientY, rastro: [] };
    });
    // mousedown é quem tira o foco: sem isto, clicar nela tiraria o cursor do campo em que a pessoa digita
    s.addEventListener("mousedown", (e) => e.preventDefault());
    s.addEventListener("pointermove", (e) => {
      if (!p || e.pointerId !== p.id) return;
      if (this.modo !== "segurada") {
        if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < ARRASTO_MIN || this.emRoteiro || this.sumida) return;
        clearTimeout(this.timer);
        this.ocupadaAte = 0;
        this.aoChegar = null;
        this.plataforma = null;
        this.modo = "segurada";
        this.ator.pose("hit");
        this.caixa.classList.add("na-mao");
        this.falarJa(sorteio(["Me solta, nya!", "Ei!", "Pra onde a gente vai?", "Nyaaa!"]), 1500);
      }
      p.rastro.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
      p.rastro = p.rastro.filter((q) => e.timeStamp - q.t < 90);
      this.ator.por(e.clientX + p.dx, Math.min(this.piso, e.clientY + p.dy));
      this.ajustarBalao();
    });
    const soltar = (e) => {
      if (!p || e.pointerId !== p.id) return;
      const { rastro } = p;
      p = null;
      if (this.modo !== "segurada") {
        if (e.type === "pointerup") this.aoClicar();
        return;
      }
      this.caixa.classList.remove("na-mao");
      // a velocidade dos últimos 90 ms vira o arremesso
      const a = rastro[0], b = rastro.at(-1);
      const dt = e.timeStamp - b.t < 90 ? Math.max(16, b.t - a.t) / 1000 : Infinity;
      const limite = (v) => Math.max(-1800, Math.min(1800, v));
      this.cair(limite((b.x - a.x) / dt), limite((b.y - a.y) / dt));
    };
    s.addEventListener("pointerup", soltar);
    s.addEventListener("pointercancel", soltar);
  }

  // Troca tamanho/cartola na hora.
  vestir({ escala = this.ator.esc, cartola = this.ator.cartola } = {}) {
    if (escala === this.ator.esc && cartola === this.ator.cartola) return;
    this.ator.esc = escala;
    this.ator.cartola = cartola;
    this.parada();
  }
  destruir() {
    this.loop.parar();
    clearTimeout(this.timer);
    this.calar();
    this.ator.remover();
  }
}
