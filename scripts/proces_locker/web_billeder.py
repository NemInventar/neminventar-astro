# -*- coding: utf-8 -*-
"""
Tegningen til sitet: skaerer 4:5-udsnittet ud af web_<lang>.pdf (fra locker_model.py) og gemmer JPG.
Laver ogsaa kontrol-PNG af A3-arkene. Koeres med systemets Python (pypdfium2 + Pillow):

    python scripts/proces_locker/web_billeder.py [udmappe]      (default C:/tmp/proces_locker)
"""
import json
import os
import sys

import pypdfium2 as pdfium
from PIL import Image

OUT = sys.argv[1] if len(sys.argv) > 1 else "C:/tmp/proces_locker"
REF = "WEB.LOCKER.001"
MM = 72.0 / 25.4                       # PDF-punkter pr. mm


def side_png(pdf, i, dpi):
    doc = pdfium.PdfDocument(pdf)
    img = doc[i].render(scale=dpi / 72.0).to_pil().convert("RGB")
    doc.close()
    return img


def main():
    udsnit = json.load(open(os.path.join(OUT, "udsnit.json"), encoding="utf-8"))
    dpi = 300
    k = dpi / 25.4
    for lang, (x0, y0, x1, y1) in udsnit.items():
        im = side_png(os.path.join(OUT, f"web_{lang}.pdf"), 0, dpi)
        crop = im.crop((round(x0 * k), round(y0 * k), round(x1 * k), round(y1 * k))).resize((1200, 1500), Image.LANCZOS)
        f = os.path.join(OUT, f"tegning-locker-{lang}.jpg")
        crop.save(f, quality=86, optimize=True, progressive=True)
        print(f"[web] {f}  {os.path.getsize(f) // 1024} KB")
    for i, lang in enumerate(("da", "en")):
        f = os.path.join(OUT, f"{REF}_{lang}_ark.png")
        side_png(os.path.join(OUT, REF + "_tegning.pdf"), i, 130).save(f)
        print(f"[ark] {f}")
    plakat = os.path.join(OUT, "locker_3d_frame1.png")         # fra locker_film.py final
    if os.path.exists(plakat):
        f = os.path.join(OUT, "locker_3d.jpg")
        Image.open(plakat).convert("RGB").save(f, quality=85, optimize=True, progressive=True)
        print(f"[plakat] {f}  {os.path.getsize(f) // 1024} KB")


main()
