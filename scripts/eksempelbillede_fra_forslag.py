"""Et billede fra en designforslag-runde (ni-apps /forslag) bliver billedet på et eksempel fra designeren.

Milot 13-12-2026: de billeder, der markeres "Dette skal på hjemmesiden", skal også kunne åbnes og redigeres i designeren.
Er billedet lavet af et design, som allerede er et eksempel (samme "st" i src/data/designer-eksempler.json), så bliver det
billedet på eksemplets kort: /design-det-selv/, landingssidernes "Byg den selv i designeren" og designerens "Se eksempler".

Billedet skaleres og beskæres til 1200 × 800 fra midten, som scripts/designer_eksempler_rum.py gør. Der brændes ingen tekst ind:
sitet sætter selv visualiseringsmærket på hvert billede (components/AiMaerke.astro, samme tekst overalt, 15-12-2026). Til sidst
IPTC-mærket i filen (scripts/ai_maerke.py).

  python scripts/eksempelbillede_fra_forslag.py <eksempel-id> <billed-url> [<eksempel-id> <billed-url> ...]

Tjek selv før indsættelse, at billedet viser eksemplets konstruktion: antal søjler og rækker, materiale, farver og lås.
"""
import io
import json
import sys
import urllib.request
from pathlib import Path

from PIL import Image

from ai_maerke import maerk as iptc

sys.stdout.reconfigure(encoding="utf-8")
ROD = Path(__file__).resolve().parent.parent
UD = ROD / "public" / "billeder" / "designer-eksempler"
EKS = {e["id"] for e in json.loads((ROD / "src" / "data" / "designer-eksempler.json").read_text(encoding="utf-8"))}
TILLADT = "https://guhbrpektblabndqttgp.supabase.co/storage/v1/object/public/quote-renders/"
B, H = 1200, 800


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
