"""Et billede fra en designforslag-runde (ni-apps /forslag) bliver billedet på et eksempel fra designeren.

Milot 13-12-2026: de billeder, der markeres "Dette skal på hjemmesiden", skal også kunne åbnes og redigeres i designeren.
Er billedet lavet af et design, som allerede er et eksempel (samme "st" i src/data/designer-eksempler.json), så bliver det
billedet på eksemplets kort: /design-det-selv/, landingssidernes "Byg den selv i designeren" og designerens "Se eksempler".

Billedet skaleres og beskæres til 1200 × 800 fra midten, som scripts/designer_eksempler_rum.py gør. Mærkaterne tegnes på i
samme stil som rumbillederne fra serveren: "AI-illustration · kan afvige fra det leverede" nederst til venstre og
"NEM·INVENTAR" nederst til højre. Til sidst IPTC-mærket i filen (scripts/ai_maerke.py).

  python scripts/eksempelbillede_fra_forslag.py <eksempel-id> <billed-url> [<eksempel-id> <billed-url> ...]

Tjek selv før indsættelse, at billedet viser eksemplets konstruktion: antal søjler og rækker, materiale, farver og lås.
"""
import io
import json
import sys
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from ai_maerke import maerk as iptc

sys.stdout.reconfigure(encoding="utf-8")
ROD = Path(__file__).resolve().parent.parent
UD = ROD / "public" / "billeder" / "designer-eksempler"
EKS = {e["id"] for e in json.loads((ROD / "src" / "data" / "designer-eksempler.json").read_text(encoding="utf-8"))}
TILLADT = "https://guhbrpektblabndqttgp.supabase.co/storage/v1/object/public/quote-renders/"
VENSTRE = "AI-illustration · kan afvige fra det leverede"
HOEJRE = "NEM·INVENTAR"
FONT = r"C:\Windows\Fonts\seguisb.ttf"
FONT_FED = r"C:\Windows\Fonts\segoeuib.ttf"
B, H = 1200, 800


def pille(tegn, x, y, hoejde, tekst, font, fra_hoejre=False):
    tl, tt, tr, tb = tegn.textbbox((0, 0), tekst, font=font)
    luft = round(hoejde * 0.55)
    bredde = (tr - tl) + 2 * luft
    x0 = x - bredde if fra_hoejre else x
    tegn.rounded_rectangle((x0, y, x0 + bredde, y + hoejde), radius=hoejde / 2, fill=(246, 243, 238, 238))
    tegn.text((x0 + luft - tl, y + (hoejde - (tb - tt)) / 2 - tt), tekst, font=font, fill=(30, 26, 23, 255))


def lav(eid: str, url: str) -> str:
    if eid not in EKS:
        return f"{eid}: ukendt eksempel"
    if not url.startswith(TILLADT):
        return f"{eid}: kun billeder fra quote-renders"
    with urllib.request.urlopen(url, timeout=60) as svar:
        im = Image.open(io.BytesIO(svar.read())).convert("RGB")
    s = max(B / im.width, H / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x, y = (im.width - B) // 2, (im.height - H) // 2
    im = im.crop((x, y, x + B, y + H))
    tegn = ImageDraw.Draw(im, "RGBA")
    hoejde = round(H * 0.045)
    y = H - round(hoejde * 1.6)
    pille(tegn, round(hoejde * 0.6), y, hoejde, VENSTRE, ImageFont.truetype(FONT, round(hoejde * 0.5)))
    pille(tegn, B - round(hoejde * 0.6), y, hoejde, HOEJRE, ImageFont.truetype(FONT_FED, round(hoejde * 0.5)), fra_hoejre=True)
    fil = UD / f"{eid}.jpg"
    im.save(fil, "JPEG", quality=84, optimize=True, progressive=True)
    return f"{eid}: {iptc(fil)} ({fil.stat().st_size // 1024} KB)"


def main():
    a = sys.argv[1:]
    if not a or len(a) % 2:
        sys.exit(__doc__)
    for eid, url in zip(a[::2], a[1::2]):
        print(lav(eid, url))


if __name__ == "__main__":
    main()
