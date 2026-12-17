"""Traz as animações do NecoBrowser pra cá. Lá elas foram conferidas uma a uma: o NecoBrowser é a verdade.

uso: python ferramentas/exportar.py [pasta do NecoBrowser]     (padrão: ../NecoBrowser, ao lado desta)
     precisa de Pillow; com lameenc (pip install lameenc) refaz também os sons em mp3

Só LÊ o NecoBrowser:
  src/mascot/Neco<ID>.res            as folhas (copiadas byte a byte), os passos, tempos, laços e sons
  src/mascot/Neco.Mascot.Char.*.pas  o nome e a seção de cada animação
  Sprites/mbaacc                     só pros EXTRAS (o que o navegador não usa solto), com o mesmo gerador

Grava assets/neco/<personagem>/*.png, sons/*.mp3 e assets/neco/sprites.json:
  { personagem: { nome, anims: { anim: { w, h, cols, n, pesX, pesY, passos, ms, volta, fundo?, sons?, rotulo?, secao?, chapeu?, inteira? } } } }
  passos  célula de cada passo (-1 = vazio)      ms     duração de cada passo
  volta   passo pra onde o laço volta, ou -1     fundo  > 0: grande demais pra caber perto dela
  sons    [[passo, "V" (voz: sorteia uma) ou "E" (efeito), [arquivos]]]
  inteira o navegador usa esta cortada em cima (fogo, luz); aqui ela vem inteira
  chapeu  [x, y] da cartola em cada célula (0 = sem cartola)
"""
import importlib
import io
import json
import os
import re
import shutil
import sys
import wave
from array import array
from pathlib import Path

sys.dont_write_bytecode = True  # nada de __pycache__ no projeto dos outros
from PIL import Image

AQUI = Path(__file__).resolve().parent.parent
NB = Path(sys.argv[1] if len(sys.argv) > 1 else AQUI.parent / "NecoBrowser").resolve()
SAIDA = AQUI / "assets" / "neco"
sys.path.insert(0, str(NB / "tools"))
os.chdir(NB)
from necogen.fontes.mbaacc import FonteMBAACC  # noqa: E402
from necogen.res import folha, ler_res, png, recorte  # noqa: E402

try:
    import lameenc
except ImportError:
    lameenc = None

PERSONAGENS = {"aacc": ("AACC", "animacoes.json", "laser"), "chaos": ("Chaos", "animacoes_nechaos.json", "laser_chaos")}
ANCORA = (129, 222)

# O que só a NecoWeb usa: nome: (sequência do jogo, opções do gerador do NecoBrowser)
EXTRAS = {
    "aacc": {
        "laser": (90, {}),                            # o corpo do laser sem o feixe (aqui ele mira)
        "buun": (705, {"vezes": 2}),                  # aviãozinho: a mesma receita da Chaos
    },
    "chaos": {"laser": (90, {})},
    "itens": {  # servem pras duas
        "boom": (102, {"quadros": list(range(14))}),  # a explosão (do 15 em diante é ruído)
        "caranguejo": (725, {}), "lata": (445, {"quadros": [0, 1, 2, 3], "ms": 100}),
    },
}

# Em que animações ela usa a cartola (em pé, com a cabeça inteira à vista).
COM_CARTOLA = set("""idle walk run hop entrance ouch ouch2 guard point punch kick shubaba phone laser dive divein diveout
  sink emerge dance2 victory sway pose jump kiai charge salute lookback taunt cheer crab loaf nap callfly phoneex summon
  catpunch grab grin fight glare babaan buun rampage""".split())
SEM_CARTOLA = {("chaos", "grab"), ("chaos", "kick")}  # o bicho tapa a cabeça
CABELO = {  # o cabelo acha a cabeça mesmo com os braços pra cima
    "aacc": lambda r, g, b: r > 170 and 110 < g < 235 and b < 150 and r - b > 70,
    "chaos": lambda r, g, b: abs(r - g) < 45 and b > r - 10 and 40 < r + g + b < 420,
}


class SemSom:
    def nome(self, _):
        return ""


def cabecas(cels, cabelo):
    """Onde vai a cartola em cada célula: (x do meio, y do topo do cabelo), ou 0 se a cabeça não está inteira."""
    out = []
    for c in cels:
        px, (w, h) = c.load(), c.size
        mapa = {(x, y) for y in range(h) for x in range(w) if px[x, y][3] > 200 and cabelo(*px[x, y][:3])}
        maior = set()
        while mapa:  # a maior mancha de cabelo (mão e perna ficam de fora)
            pilha, mancha = [mapa.pop()], set()
            while pilha:
                x, y = pilha.pop()
                mancha.add((x, y))
                for v in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1), (x + 1, y + 1), (x - 1, y - 1), (x + 1, y - 1), (x - 1, y + 1)):
                    if v in mapa:
                        mapa.remove(v)
                        pilha.append(v)
            if len(mancha) > len(maior):
                maior = mancha
        xs = [x for x, _ in maior]
        if len(maior) < 90 or max(xs) - min(xs) < 14:
            out.append(0)
            continue
        topo = min(y for _, y in maior)
        # o meio do cabelo um pouco abaixo das orelhas
        faixa = [x for x, y in maior if topo + 5 <= y <= topo + 13]
        out.append([round((min(faixa) + max(faixa)) / 2), topo])
    return out


def celulas(im, n, w, h, cols):
    return [im.crop(((i % cols) * (w + 2), (i // cols) * (h + 2), (i % cols) * (w + 2) + w, (i // cols) * (h + 2) + h)) for i in range(n)]


def mp3(dados, destino):
    w = wave.open(io.BytesIO(dados))
    som = w.readframes(w.getnframes())
    if w.getsampwidth() == 1:  # 8 bits sem sinal -> 16 bits
        som = array("h", ((b - 128) * 256 for b in som)).tobytes()
    e = lameenc.Encoder()
    e.set_bit_rate(64)
    e.set_in_sample_rate(w.getframerate())
    e.set_channels(w.getnchannels())
    e.silence()
    destino.write_bytes(bytes(e.encode(som) + e.flush()))


def extra(fonte, pasta, nome, seq, op):
    ims, passos, ms, volta, _, _, (ax, ay) = fonte.anim(seq, op, SemSom())
    l, t, r, b = recorte(ims)
    cels = [i.crop((l, t, r, b)) for i in ims]
    fo, cols = folha(cels)
    (pasta / f"{nome}.png").write_bytes(png(fo))
    return {"w": r - l, "h": b - t, "cols": cols, "n": len(cels), "pesX": ax - l, "pesY": ay - t,
            "passos": passos, "ms": ms, "volta": volta}, cels


def feixe(pasta, laser):
    """O feixe do laser sozinho, com a origem no olho, pra poder girar até o alvo."""
    base = Path("Sprites") / "mbaacc"
    j = json.loads((base / laser / "laser.json").read_text(encoding="utf-8"))
    fonte = FonteMBAACC(str(base), "animacoes.json", ANCORA)
    ims = [fonte.imagem(q) for q in j["quadros"]]
    l, t, r, b = recorte(ims)
    fo, cols = folha([i.crop((l, t, r, b)) for i in ims])
    (pasta / "feixe.png").write_bytes(png(fo))
    ox, oy = j["olhos"]
    return {"w": r - l, "h": b - t, "cols": cols, "n": len(ims), "pesX": ox - l, "pesY": oy - t,
            "passos": list(range(len(ims))), "ms": [q["ms"] for q in j["quadros"]], "volta": -1,
            "olho": [ox - ANCORA[0], oy - ANCORA[1]]}


def personagem(pid, unidade, arq, laser):
    pasta = SAIDA / pid
    (pasta / "sons").mkdir(parents=True, exist_ok=True)
    pre = f"NECO_{pid.upper()}_"
    res = ler_res(f"src/mascot/Neco{pid.upper()}.res")
    linhas = [l.split("|") for l in res[pre + "INDEX"].decode("utf-8").splitlines() if l and l[0] != "#"]
    pas = Path(f"src/mascot/Neco.Mascot.Char.{unidade}.pas").read_text(encoding="utf-8-sig")
    rotulos = {a: (b, c) for a, b, c in re.findall(r"\('(\w+)', '([^']+)', '([^']+)'\)", pas)}
    nome = next(l[2] for l in linhas if l[0] == "@personagem")
    info, sons = {}, set()
    fonte = FonteMBAACC("Sprites/mbaacc", arq, ANCORA)
    receitas = importlib.import_module(f"necogen.personagens.{pid}").ANIMS
    for l in linhas:
        if l[0].startswith("@"):
            continue
        anim, r, n, w, h, ax, ay, cols, repete, passos, ms, volta, fundo, txt = l
        (pasta / f"{anim}.png").write_bytes(res[r])
        d = {"w": int(w), "h": int(h), "cols": int(cols), "n": int(n), "pesX": int(ax), "pesY": int(ay),
             "passos": [int(x) for x in passos.split(",")], "ms": [int(x) for x in ms.split(",")],
             # igual ao TNecoPlayer: laço sem destino volta pro começo
             "volta": max(0, int(volta)) if repete == "1" else -1}
        if fundo != "0":
            d["fundo"] = int(fundo)
        if txt:
            d["sons"] = []
            for s in txt.split(";"):
                p, tipo, nomes = s.split(":")
                nomes = [x.removeprefix(pre) for x in nomes.split("/")]
                sons.update(nomes)
                d["sons"].append([int(p), tipo, nomes])
        if anim in rotulos:
            d["rotulo"], d["secao"] = rotulos[anim]
        if receitas[anim][0] == "seq" and "teto" in receitas[anim][2]:
            # o navegador corta o alto do fogo e da luz, que a faixa de abas esconderia. Na página apareceria um corte
            # reto: a mesma receita, sem o corte. Os passos e os tempos têm que sair iguais.
            _, seq, op = receitas[anim]
            inteira, _ = extra(fonte, pasta, anim, seq, {k: v for k, v in op.items() if k != "teto"})
            assert inteira["passos"] == d["passos"] and inteira["ms"] == d["ms"], anim
            d.update({k: inteira[k] for k in ("w", "h", "cols", "n", "pesX", "pesY")}, inteira=True)
        if anim in COM_CARTOLA and (pid, anim) not in SEM_CARTOLA:
            im = Image.open(io.BytesIO(res[r])).convert("RGBA")
            d["chapeu"] = cabecas(celulas(im, d["n"], d["w"], d["h"], d["cols"]), CABELO[pid])
        info[anim] = d
    for anim, (seq, op) in EXTRAS[pid].items():
        info[anim], cels = extra(fonte, pasta, anim, seq, op)
        if anim in COM_CARTOLA:
            info[anim]["chapeu"] = cabecas(cels, CABELO[pid])
    info["feixe"] = feixe(pasta, laser)
    if lameenc:
        for s in sons:
            mp3(res[pre + s], pasta / "sons" / f"{s}.mp3")
    print(f"{pid}: {len(info)} animações, {len(sons)} sons")
    return {"nome": nome, "anims": info}


def main():
    for pid in (*PERSONAGENS, "itens"):
        shutil.rmtree(SAIDA / pid, ignore_errors=True) if lameenc else None
        (SAIDA / pid).mkdir(parents=True, exist_ok=True)
    tudo = {pid: personagem(pid, *d) for pid, d in PERSONAGENS.items()}
    fonte = FonteMBAACC("Sprites/mbaacc", "animacoes.json", ANCORA)
    tudo["itens"] = {"nome": "itens", "anims": {a: extra(fonte, SAIDA / "itens", a, *d)[0] for a, d in EXTRAS["itens"].items()}}
    (SAIDA / "sprites.json").write_text(json.dumps(tudo, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("pronto:", sum(p.stat().st_size for p in SAIDA.rglob("*") if p.is_file()) // 1024, "KB")


if __name__ == "__main__":
    main()
