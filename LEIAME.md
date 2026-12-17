# NecoWeb

A Neco-Arc mora no seu navegador. Extensão Chrome (Manifest V3), sem build e sem dependências.
O motor veio do site do [HV Awards](https://github.com/gustavomilena40/hv-awards) (`public/js/neco/motor`).

## Instalar

**Pelo assistente:** rode `NecoWeb-Instalador.exe` e siga os passos. Ele copia a extensão pra `%LOCALAPPDATA%\NecoWeb`,
sem pedir administrador. Pra tirar: "Aplicativos instalados" no Windows.

**Direto desta pasta** (pra mexer no código):

1. Abra `chrome://extensions` e ligue o **Modo do desenvolvedor**.
2. **Carregar sem compactação** → escolha esta pasta.
3. Recarregue as abas que já estavam abertas.

Mudou algum arquivo: clique em recarregar no cartão da extensão e depois recarregue a aba.
Ela não entra em `chrome://`, na Chrome Web Store nem em PDF (o Chrome não deixa).

## O que ela faz

- É **uma só** no navegador: troca de aba ou de janela e ela vai atrás, por um portal, e aparece no mesmo lugar.
- Anda no chão da tela, sobe em títulos, textos e imagens, acompanha a rolagem e cai se o lugar some.
- Duas personagens, no popup: **Neco-Arc** e **Neco Chaos**. O menu pede cenas, invocações e qualquer animação avulsa.
- Dá pra pegar, arrastar e arremessar. Clicar faz ela reagir. 5 cliques em 5 s chamam o cerco (Esc foge).
- Apronta sozinha, de acordo com o popup: Quieta, Leve (90–200 s), Normal (35–80 s) ou Caos (3–7 s, o ritmo do site).
- Fica quieta enquanto a pessoa digita num campo ou vê algo em tela cheia.

## Partes

| Pasta | O que é |
|---|---|
| `conteudo.js` | Content script: só importa `js/app.js` (no mundo isolado da extensão). |
| `js/app.js` | Uma aba: chegar, ir embora, aplicar as opções, atender o popup. |
| `js/casa/` | O que é da extensão: `moradora.js` (a Neco com corpo e física), `lar.js` (Shadow DOM), `sentidos.js` (o que ela percebe), `config.js` (opções). |
| `js/core/` | `ambiente.js` (URLs e raiz), `memoria.js` (chrome.storage), `pagina.js` (único lugar que mexe na página), `pausa.js`. |
| `js/engine/`, `js/neco/motor/` | O motor: cenas, golpes, travessuras, vingança, galeria. Não sabe que está numa extensão. |
| `js/engine/elenco.js` | O que cada personagem faz: gestos, jeito de andar, e a animação equivalente quando ela não tem a pedida. |
| `css/pagina.css` | O único CSS que entra na página. O resto fica no Shadow DOM. |
| `popup/` | As opções e o menu de cenas. |
| `instalador/` | O assistente de instalação e desinstalação (C#) e o script que monta o exe. |
| `testes/`, `ferramentas/` | Testes num Chrome separado; exportação das animações do NecoBrowser. |

**Como ela sabe em que aba está:** a aba visível grava o próprio id em `casa` no `chrome.storage.local`.
As outras veem a mudança e mandam a Neco embora. Não precisa de service worker.

## Regras pra mexer na página dos outros

- Só por `core/pagina.js` (`marcar`, `pichar`): tem prazo, volta sozinho e a opção "Pode bagunçar a página" desliga.
- Nunca em campos de formulário, nunca mover botão de verdade, nunca segurar a aba ou o histórico.
- Nada do conteúdo da página é guardado nem enviado. A extensão não faz nenhuma chamada de rede pra fora.

## Animações

Vêm do **NecoBrowser**, onde foram conferidas uma a uma. Não editar `assets/neco/aacc`, `chaos`, `itens` nem `sprites.json` à mão.

```powershell
pip install pillow lameenc
python ferramentas/exportar.py    # lê ../NecoBrowser e refaz tudo aqui (não grava nada lá)
python ferramentas/conferir.py    # confere folha por folha e tempo por tempo
```

- Os nomes são os de lá (`walk`, `fire`, `dance2`…). As folhas são as mesmas, byte a byte, menos `fire`, `fire2` e `m_earth`:
  lá o alto é cortado pra caber na faixa de abas; aqui vêm inteiras.
- O efeito (fogo, patinhas, luz) já vem montado no quadro. Só a explosão (`boom`) e o laser que mira (`laser` + `feixe`) são soltos.
- Cada animação traz os sons do jogo no passo certo: `tocar(anim, { sonora: true })`.

## Cena nova

Igual ao motor original: um objeto `{ id, tags, ms, peso, rodar(api) }` em `js/neco/motor/cenas/` e na lista de
`cenas/index.js`. Com a tag `fundo` ou `festa`, ela entra no sorteio sozinha. Pra aparecer no menu do popup,
ponha o id em `CENAS` (`popup/popup.js`). Id de ação não pode repetir id de cena.

## O instalador

```powershell
powershell -ExecutionPolicy Bypass -File instalador\montar.ps1
```

Gera `dist\NecoWeb-Instalador.exe` com a versão do `manifest.json` e a extensão dentro. Usa só o que vem no Windows.
Versão nova: aumente `version` no manifest, monte e mande o exe; quem já tem roda e ele troca os arquivos.

- O Chrome não deixa programa instalar extensão de fora da loja, nem abrir `chrome://extensions`. Por isso os passos à mão.
- A pasta instalada não pode mudar de lugar entre versões: o id da extensão (e as opções dela) sai do caminho.
- O exe não é assinado: o Windows pode avisar "editor desconhecido" (Mais informações → Executar assim mesmo).

## O que mudou em relação ao motor do site

- Fora: `Neco` do header e `Apresentadora` (viraram a Moradora), roubar botão, embaralhar e piscar a tela.
- A cena do **gato gigante** voltou: no site, a ação `gigante` tem o mesmo id e apaga a cena (aqui a ação é `gigantona`).
- As animações não são mais as do site: vêm do NecoBrowser. As do site perdiam quadros repetidos, ignoravam o deslocamento e
  o laço de cada quadro, e tocavam todos no mesmo tempo.
- Fonte dos balões: Patrick Hand no lugar da Gaegu, que não tem acentos.
- Balão perto da borda não corta mais.

## Testes

```powershell
cd testes; npm install
node 1-casa.mjs; node 2-cenas.mjs; node 3-vinganca.mjs; node 4-popup.mjs; node 5-animacoes.mjs
```

Sobem um Chrome sem janela e com perfil temporário; não tocam no seu. `$env:PARTE = "1/2"` roda metade das cenas;
`$env:QUEM = "chaos"` roda com a Neco Chaos.
