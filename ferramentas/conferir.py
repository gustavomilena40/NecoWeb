"""Confere que as animações daqui são as do NecoBrowser: mesmas folhas (byte a byte), passos, tempos, pés e laços.

uso: python ferramentas/conferir.py [pasta do NecoBrowser]     (só lê)
"""
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True
AQUI = Path(__file__).resolve().parent.parent
NB = Path(sys.argv[1] if len(sys.argv) > 1 else AQUI.parent / "NecoBrowser").resolve()
sys.path.insert(0, str(NB / "tools"))
from necogen.res import ler_res  # noqa: E402

aqui = json.loads((AQUI / "assets/neco/sprites.json").read_text(encoding="utf-8"))
ruins = 0
for pid in ("aacc", "chaos"):
    pre = f"NECO_{pid.upper()}_"
    res = ler_res(NB / f"src/mascot/Neco{pid.upper()}.res")
    n = 0
    for l in res[pre + "INDEX"].decode("utf-8").splitlines():
        if not l or l[0] in "#@":
            continue
        anim, r, cels, w, h, ax, ay, cols, repete, passos, ms, volta = l.split("|")[:12]
        a = aqui[pid]["anims"].get(anim)
        n += 1
        inteira = a and a.get("inteira")  # sem o corte do alto: só o tamanho e a folha mudam
        la = [int(x) for x in (w, h, cols, cels, ax, ay)]
        if not a or (not inteira and la != [a[k] for k in ("w", "h", "cols", "n", "pesX", "pesY")]) or passos != ",".join(map(str, a["passos"])) \
                or ms != ",".join(map(str, a["ms"])) or (repete == "1") != (a["volta"] >= 0) or (int(volta) > 0 and int(volta) != a["volta"]) \
                or (not inteira and (AQUI / f"assets/neco/{pid}/{anim}.png").read_bytes() != res[r]):
            ruins += 1
            print("DIFERENTE", pid, anim)
    print(f"{pid}: {n} animações conferidas")
print("tudo igual ao NecoBrowser" if not ruins else f"{ruins} diferentes")
sys.exit(bool(ruins))
