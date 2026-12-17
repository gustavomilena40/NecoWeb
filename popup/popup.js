// O popup: lê e escreve as opções (js/casa/config.js) e pede cenas pra aba aberta.

import { configurar } from "../js/core/ambiente.js";
import * as memoria from "../js/core/memoria.js";
import { carregar, aplicar, definirPersonagem, INFO } from "../js/engine/sprite.js";
import { ELENCO } from "../js/engine/elenco.js";
import { config, mudar } from "../js/casa/config.js";
import { furia } from "../js/neco/motor/vinganca/furia.js";

// id da cena ou ação do motor → nome no menu
const CENAS = {
  surpresa: "Surpresa", laser: "Laser", boom: "Bokaan!", fogareu: "Fogaréu", gigante: "Gato gigante", combo: "Combo",
  patadas: "Patadas", duelo: "Duelo", pilar: "Princesa", fofoca: "Fofoca", danca: "Dança", aviao: "Avião",
  torcida: "Torcida", multiplica: "Multiplica!", visita: "Inspeção", horda: "Horda", chuva: "Chuva de Neco",
  teleporte: "Teleporte", persegue: "Perseguir o mouse", terremoto: "Terremoto", vira: "Virar tudo",
  renomeia: "Pichar títulos", carimbo: "Carimbo", mordida: "Mordida", gigantona: "Neco gigante", saltita: "Surpresa do chão", pulapula: "Pula-pula", arremessada: "Arremessada",
};
// só de uma personagem
const INVOCA = {
  aacc: { foguetes: "Necos-foguete", reforco: "Reforço correndo", voadora: "Gato voador", festinha: "Festa", luz: "Coluna de luz", fantasma: "Pano-fantasma", trem: "Trem de Necos" },
  chaos: { cervo: "O cervo", feras: "Desfile das feras", chaosona: "Chaos gigante", "trem-chaos": "Trem de Chaos" },
};
const HUMORES = ["De boa.", "Emburrada.", "Brava.", "Muito brava.", "Furiosa.", "Necopocalipse."];

configurar({ url: (c) => chrome.runtime.getURL(c) });
const $ = (s) => document.querySelector(s);
await Promise.all([memoria.carregar(), carregar()]);

const [aba] = await chrome.tabs.query({ active: true, currentWindow: true });
const pedir = (m) => chrome.tabs.sendMessage(aba.id, m).catch(() => null);
// sem resposta: página do próprio Chrome, loja de extensões, ou aba aberta antes de instalar
const estado = aba ? await pedir({ tipo: "estado" }) : null;

for (const id of Object.keys(ELENCO)) $("#quem").add(new Option(INFO[id].nome, id));

// O menu depende da personagem: as cenas, o que ela invoca e todas as animações dela, por seção.
let menuDe = null;
function montarMenu(quem) {
  if (menuDe === quem) return;
  menuDe = quem;
  const antes = $("#cena").value;
  const grupo = (titulo, itens) => {
    const g = document.createElement("optgroup");
    g.label = titulo;
    g.append(...itens.map(([id, nome]) => new Option(nome, id)));
    return g;
  };
  const secoes = {};
  for (const a of Object.values(INFO[quem].anims)) {
    if (a.rotulo) (secoes[a.secao] ??= []).push([`anim:${a.nome}`, a.rotulo[0].toUpperCase() + a.rotulo.slice(1)]);
  }
  $("#cena").replaceChildren(
    grupo("Cenas", Object.entries(CENAS)), grupo("Invocações", Object.entries(INVOCA[quem])),
    ...Object.entries(secoes).map(([s, itens]) => grupo(`Animação · ${s}`, itens)));
  if ([...$("#cena").options].some((o) => o.value === antes)) $("#cena").value = antes;
}
if (!estado) {
  $("#aviso").hidden = false;
  $("#aviso").textContent = "Ela não está nesta aba. Se for um site comum, recarregue a página. Nas páginas do próprio Chrome ela não pode entrar.";
}
$("#linha-site").hidden = !estado?.host;
$("#host").textContent = estado?.host ?? "";

function mostrar() {
  const cfg = config();
  const n = furia();
  const quem = ELENCO[cfg.quem] ? cfg.quem : "aacc";
  const trocou = menuDe !== quem;
  definirPersonagem(quem);
  montarMenu(quem);
  $("#quem").value = quem;
  $("h1").textContent = INFO[quem].nome;
  document.body.classList.toggle("desligada", !cfg.ligada);
  document.querySelectorAll("[data-cfg]").forEach((c) => { c.checked = cfg[c.dataset.cfg]; });
  document.querySelectorAll("[name=modo]").forEach((r) => { r.checked = r.value === cfg.modo; });
  $("#ganho").value = cfg.mudo ? 0 : cfg.ganho;
  $("#tamanho").value = cfg.tamanho;
  $("#site").checked = !cfg.bloqueados.includes(estado?.host);
  $("#humor").textContent = cfg.ligada ? HUMORES[cfg.vinganca ? n : 0] : "Dormindo.";
  const recorde = memoria.ler("galeria-recorde", 0);
  $("#recorde").textContent = `Necos passam no chão da tela.${recorde ? ` Recorde: ${recorde}.` : ""}`;
  $("#fazer").disabled = $("#cena").disabled = !estado || !cfg.ligada || !$("#site").checked;
  const pose = cfg.ligada && cfg.vinganca && n ? ELENCO[quem].brava : "idle";
  if (trocou || $("#neco").dataset.anim !== pose || !!$("#neco .chapeu") !== cfg.cartola) aplicar($("#neco"), pose, 2, { cartola: cfg.cartola });
}

document.querySelectorAll("[data-cfg]").forEach((c) => c.addEventListener("change", () => mudar({ [c.dataset.cfg]: c.checked })));
document.querySelectorAll("[name=modo]").forEach((r) => r.addEventListener("change", () => mudar({ modo: r.value })));
$("#ganho").addEventListener("change", (e) => mudar({ ganho: +e.target.value, mudo: +e.target.value === 0 }));
$("#quem").addEventListener("change", (e) => mudar({ quem: e.target.value }));
$("#tamanho").addEventListener("change", (e) => mudar({ tamanho: +e.target.value }));
$("#site").addEventListener("change", (e) => {
  const outros = config().bloqueados.filter((h) => h !== estado.host);
  mudar({ bloqueados: e.target.checked ? outros : [...outros, estado.host] });
});
$("#fazer").addEventListener("click", async () => {
  const r = await pedir({ tipo: "cena", id: $("#cena").value });
  if (r?.ok) return;
  $("#aviso").hidden = false;
  $("#aviso").textContent = "Agora não deu: ela está ocupada. Tenta de novo em alguns segundos.";
});

memoria.aoMudar(mostrar);
mostrar();
