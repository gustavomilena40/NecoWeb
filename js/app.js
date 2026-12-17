// Uma aba da extensão. A Neco é UMA SÓ pro navegador inteiro: a aba que a pessoa está olhando grava o próprio
// id em "casa" na memória, e todas as outras, ao ver que a casa mudou, mandam ela embora por um portal.
// Não precisa de service worker: a memória (chrome.storage) já avisa todo mundo.

import { configurar } from "./core/ambiente.js";
import * as memoria from "./core/memoria.js";
import { pausar, pausadoPor } from "./core/pausa.js";
import { mexerNaPagina, umAlvo } from "./core/pagina.js";
import { carregar as carregarSprites, definirPersonagem, personagem, achar } from "./engine/sprite.js";
import { som, setMudo, setGanho } from "./engine/som.js";
import { espera } from "./engine/rng.js";
import { criarLar } from "./casa/lar.js";
import { Moradora } from "./casa/moradora.js";
import { ligarSentidos } from "./casa/sentidos.js";
import { config } from "./casa/config.js";
import { motorDoSite, iniciarTravessuras, setModo, travessurasLigadas, aprontarAgora, plugarVinganca, cutucada,
  vingancaLigada, vingancaAtiva, largarVinganca, reagirAoClique, furia, mostrarFuria, galeriaPadrao, ligarDesfile,
} from "./neco/motor/index.js";

const EU = crypto.randomUUID();
let lar = null, neco = null, motor = null, sentidos = null, desfile = null, tapete = null;
let aqui = false; // a Neco está nesta aba

const extensaoViva = () => !!globalThis.chrome?.runtime?.id;
const bloqueado = (cfg) => cfg.bloqueados.includes(location.hostname);
const deveEstarAqui = () => {
  const cfg = config();
  return extensaoViva() && cfg.ligada && !bloqueado(cfg) && !document.hidden && memoria.ler("casa") === EU;
};

// ---- montar (só na primeira vez que ela vem pra esta aba) ----
async function montar() {
  if (lar) return lar.garantir();
  const [novo] = await Promise.all([criarLar(), carregarSprites()]);
  lar = novo;
  configurar({ raiz: lar.raiz });
  tapete = document.createElement("div");
  tapete.className = "tapete";
  const casa = document.createElement("div");
  casa.className = "casa";
  lar.raiz.append(tapete, casa);

  neco = new Moradora(casa, {
    aoClicar: () => {
      if (cutucada(neco) || reagirAoClique(neco)) return;
      neco.tocar("ouch", { sonora: true });
      if (!neco.timerFala) neco.falarJa("Burakkyua!");
      som("clique");
    },
    aoParar: guardarLugar,
  });
  plugarVinganca(neco, { gatilho: null }); // o clique vem do aoClicar (arrastar não é cutucar)
  sentidos = ligarSentidos(neco);
  iniciarTravessuras(neco);
  motor = await motorDoSite();
  aplicarConfig();
}

const guardarLugar = () => { if (aqui) memoria.gravar("lugar", neco.pes().x / innerWidth); };

function aplicarConfig() {
  const cfg = config();
  if (!neco) return;
  setMudo(cfg.mudo);
  setGanho(cfg.ganho);
  mexerNaPagina(cfg.mexer);
  travessurasLigadas(cfg.modo !== "quieta");
  setModo(cfg.modo);
  if (vingancaLigada() !== cfg.vinganca) vingancaLigada(cfg.vinganca);
  const outra = cfg.quem !== personagem();
  definirPersonagem(cfg.quem);
  if (outra) mostrarFuria(); // a pose brava é de cada uma
  neco.vestir({ escala: cfg.tamanho, cartola: cfg.cartola, outra });
  if (cfg.galeria && !desfile) {
    galeriaPadrao().ligar(true);
    desfile = ligarDesfile(tapete, {
      galeria: galeriaPadrao(), max: 3, intervalo: () => [4, 10], primeira: 1,
      y: (h) => h - 4, esc: () => config().tamanho, pose: 0.35,
      pausado: () => ["fora", "vinganca", "telacheia"].some(pausadoPor),
    });
  } else if (!cfg.galeria && desfile) {
    desfile.parar();
    desfile = null;
    galeriaPadrao().ligar(false);
  }
}

// ---- chegar e ir embora ----
async function chegar() {
  await montar();
  if (!deveEstarAqui()) return; // trocaram de aba enquanto carregava
  aqui = true;
  aplicarConfig();
  mostrarFuria();
  lar.mostrar(true);
  pausar("fora", false);
  neco.emCasa = true;
  const x = Math.min(innerWidth - 40, Math.max(40, memoria.ler("lugar", 0.85) * innerWidth));
  await neco.brotar(x, neco.piso);
  if (aqui && !neco.sumida) sentidos.chegou();
}

async function irEmbora() {
  guardarLugar();
  aqui = false;
  pausar("fora");
  neco.emCasa = false;
  largarVinganca();
  motor.parar();
  memoria.gravar("visto", Date.now());
  // se a aba ainda está à vista (outra janela em foco, ou desligaram no popup), dá pra ver ela indo
  if (!document.hidden) await Promise.race([neco.afundar(), espera(1500)]);
  neco.sumida = true;
  if (!deveEstarAqui()) lar.mostrar(false);
}

// Um passo de cada vez: se a pessoa troca de aba no meio de uma chegada, resolve em ordem.
let avaliando = null;
function avaliar() {
  avaliando ??= (async () => {
    await null; // sem isto, quando não há nada a fazer, o finally roda antes da atribuição e trava tudo
    try {
      while (deveEstarAqui() !== aqui) await (aqui ? irEmbora() : chegar());
    } catch (e) {
      console.warn("[NecoWeb]", e);
    } finally {
      avaliando = null;
    }
  })();
  return avaliando;
}

// "Vem pra cá": esta aba vira a casa dela.
function chamar() {
  if (document.hidden || !extensaoViva()) return avaliar();
  if (memoria.ler("casa") !== EU) memoria.gravar("casa", EU);
  return avaliar();
}

// ---- pedidos do popup ----
// Uma animação avulsa, com os sons. As que fazem laço (andar, dormir) tocam por 3 s.
function mostrarAnimacao(anim) {
  const s = achar(anim);
  if (!s || !neco.podePosar || motor.ocupado()) return false;
  neco.ocupadaAte = 0;
  if (s.volta < 0 || s.total > 2500) neco.tocar(anim, { sonora: true });
  else neco.tocarPor(anim, 3000);
  return true;
}
async function atender(pedido) {
  if (pedido.tipo === "cena") {
    await chamar();
    if (!aqui) return { ok: false };
    if (pedido.id === "surpresa") return { ok: await Promise.race([aprontarAgora(), espera(300).then(() => true)]) };
    if (pedido.id.startsWith("anim:")) return { ok: mostrarAnimacao(pedido.id.slice(5)) };
    return { ok: !!motor.rodar(pedido.id, umAlvo(), { apresentadora: neco }) };
  }
  return { host: location.hostname, aqui };
}

export async function iniciar() {
  configurar({ url: (caminho) => chrome.runtime.getURL(caminho) });
  await memoria.carregar();
  pausar("fora");

  memoria.aoMudar((chave) => {
    if (chave === "cfg") aplicarConfig();
    if (chave === "cfg" || chave === "casa") avaliar();
    if (aqui && (chave === "furia" || chave === "furia-t") && !vingancaAtiva()) mostrarFuria();
  });
  chrome.runtime.onMessage.addListener((pedido, _de, responder) => {
    atender(pedido).then(responder, () => responder({ ok: false }));
    return true;
  });
  document.addEventListener("visibilitychange", chamar);
  addEventListener("focus", chamar);
  addEventListener("pageshow", chamar);
  // a extensão foi recarregada ou removida com a aba aberta: esta Neco não manda mais em nada, então sai
  const ronda = setInterval(() => {
    if (extensaoViva()) return void (aqui && lar.garantir());
    clearInterval(ronda);
    lar?.casa.remove();
  }, 5000);
  return chamar();
}

// pros testes (mundo isolado da extensão; a página não enxerga)
export const interno = { get neco() { return neco; }, get motor() { return motor; }, get aqui() { return aqui; }, furia, umAlvo };
