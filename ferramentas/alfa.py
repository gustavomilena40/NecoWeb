import sys
import numpy as np
from PIL import Image
for nome in ("chama", "boom", "pilar"):
    p = f"{sys.argv[1]}/{nome}.png"
    a = np.asarray(Image.open(p).convert("RGBA")).astype(float)
    brilho = a[..., :3].max(axis=2)
    alfa = brilho * a[..., 3] / 255
    cor = np.where(brilho[..., None] > 0, a[..., :3] * 255 / np.maximum(brilho[..., None], 1), 0)
    Image.fromarray(np.dstack([cor, alfa]).round().clip(0, 255).astype("uint8"), "RGBA").save(p, optimize=True)
    print(nome, "alfa médio", round(alfa.mean(), 1))
