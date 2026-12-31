"""Tegner sidens ikoner som PNG og ICO ud fra public/favicon.svg.  python scripts/ikoner.py

Google viser PNG eller ICO ved et søgeresultat og helst over 48 px. SVG står ikke på listen
(developers.google.com/search/docs/appearance/favicon-in-search), og en iPhone kan ikke bruge SVG som ikon på hjemskærmen.
Skriften er Archivo som på siden, så ikonet tegnes med skriften fra den levende side.
"""
import io
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

PUBLIC = Path(__file__).resolve().parent.parent / "public"
svg = (PUBLIC / "favicon.svg").read_text(encoding="utf-8")

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    pg = b.new_page(viewport={"width": 640, "height": 640})
    pg.goto("https://neminventar.dk/", wait_until="load")
    ok = pg.evaluate("document.fonts.load('700 25px Archivo').then(f => f.length > 0)")
    if not ok:
        raise SystemExit("skriften Archivo blev ikke hentet, intet er skrevet")

    def tegn(px, fyldt=False):
        s = svg.replace('rx="14"', 'rx="0"') if fyldt else svg   # iPhone runder selv hjørnerne
        pg.evaluate("([s, px]) => { document.body.innerHTML = `<div id=i style='position:fixed;inset:0 auto auto 0;width:${px}px;height:${px}px;z-index:9999999'>${s}</div>`;"
                    "document.documentElement.style.background = document.body.style.background = 'transparent' }", [s, px])
        return pg.screenshot(clip={"x": 0, "y": 0, "width": px, "height": px}, omit_background=True)

    for px in (48, 96, 192):
        (PUBLIC / f"favicon-{px}.png").write_bytes(tegn(px))
    (PUBLIC / "apple-touch-icon.png").write_bytes(tegn(180, True))
    billeder = [Image.open(io.BytesIO(tegn(px))).convert("RGBA") for px in (48, 32, 16)]
    billeder[0].save(PUBLIC / "favicon.ico", sizes=[(48, 48), (32, 32), (16, 16)], append_images=billeder[1:])
    b.close()
print("skrevet: favicon-48/96/192.png, apple-touch-icon.png, favicon.ico")
