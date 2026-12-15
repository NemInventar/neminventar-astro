"""Rumbilleder til eksemplerne fra designeren (Joachim 11-12-2026: "jeg vil hellere have flotte renderinger end tegninger fra
designeren"). Kortene "Eksempler fra designeren" (/design-det-selv/ og landingssiderne) viser et AI-rumbillede af præcis den
konfiguration, kortet åbner — ikke designerens 3D i studiet. Billedet laves af designerens egen motor (render-studio Flow E,
plugins/render-studio/scripts/designer_leverance.py --rum): forlægget er 3D'en af konfigurationen, så antal rum, låger og mål
holder. Serveren mærker kundens billede "AI-illustration · kan afvige fra det leverede", men internt gemmer den også en ren
kopi uden mærker (designer-render v22, render_ren.jpg). Sitet bruger kun den rene kopi og sætter selv visualiseringsmærket på
(Joachim 13-12-2026).

Rummet står pr. eksempel i src/data/designer-eksempler.json ("rum") og skal være et af produktets egne rum
(produkt.js rumbillede.rum). Et eksempel med "rum" springes over af scripts/designer_eksempler.py, så studiebilledet aldrig
skriver oven i rumbilledet.

  python scripts/designer_eksempler_rum.py --ud <mappe> [--par 3] [id ...]      1. render til <mappe>/<id>/render.jpg
  (gennemse billederne: konstruktion, antal, materiale og farve mod kortets tekst)
  python scripts/designer_eksempler_rum.py --ud <mappe> --indsaet [id ...]       2. de godkendte ind som 1200 × 800

Kræver ni-apps-klonen (C:/dev/ni-apps) og playwright, som designer_leverance.py.
"""
import base64
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

from ai_maerke import maerk

sys.stdout.reconfigure(encoding="utf-8")
ROD = Path(__file__).resolve().parent.parent
EKS = {e["id"]: e for e in json.loads((ROD / "src" / "data" / "designer-eksempler.json").read_text(encoding="utf-8"))}
UD_SITE = ROD / "public" / "billeder" / "designer-eksempler"
LEV = Path.home() / "NemInventar Aps" / "Projekter neminventar - Documents" / "plugins" / "render-studio" / "scripts" / "designer_leverance.py"


def kod(st):   # samme som designerens permalink (core/permalink.js kod) og src/lib/forside.ts
    return base64.urlsafe_b64encode(json.dumps(st, ensure_ascii=False, separators=(",", ":")).encode("utf-8")).decode().rstrip("=")


def render(ud: Path, e: dict):
    mappe = ud / e["id"]
    if (mappe / "render.jpg").exists():
        return "findes"
    link = f"https://designer.neminventar.dk/?p={e['produkt']}&t={kod(e['st'])}"
    r = subprocess.run([sys.executable, str(LEV), link, "--ud", str(mappe), "--rum", e["rum"], "--ingen-3d"],
                       capture_output=True, text=True, encoding="utf-8", timeout=400)
    return f"ok {e['rum']}" if (mappe / "render.jpg").exists() else f"FEJL rc={r.returncode} {(r.stderr or '')[-300:]}"


def indsaet(ud: Path, e: dict):
    # den rene kopi (designer-render v22, 13-12-2026): uden de indbrændte mærker, for sitet viser selv "Visualisering"-pillen.
    # render.jpg (med "AI-illustration" brændt ind) bruges aldrig på sitet.
    f = ud / e["id"] / "render_ren.jpg"
    if not f.exists():
        return "ingen ren kopi"
    im = Image.open(f).convert("RGB")
    h = round(im.height * 1200 / im.width)
    if h < 800:
        return f"for lavt ({im.size})"
    im = im.resize((1200, h), Image.LANCZOS)
    top = (h - 800) // 2   # lige meget top og bund
    im.crop((0, top, 1200, top + 800)).save(UD_SITE / f"{e['id']}.jpg", "JPEG", quality=84, optimize=True, progressive=True)
    maerk(UD_SITE / f"{e['id']}.jpg")   # IPTC: AI-billede (scripts/ai_maerke.py, krav i Merchant Center fra 31-01-2027)
    return "indsat"


def main():
    a = sys.argv[1:]
    if "--ud" not in a:
        sys.exit(__doc__)
    i = a.index("--ud"); ud = Path(a[i + 1]); del a[i:i + 2]
    par = 3
    if "--par" in a:
        i = a.index("--par"); par = int(a[i + 1]); del a[i:i + 2]
    ind = "--indsaet" in a
    ids = [x for x in a if not x.startswith("--")] or [k for k, e in EKS.items() if e.get("rum")]
    mangler = [x for x in ids if x not in EKS or not EKS[x].get("rum")]
    if mangler:
        sys.exit(f"ukendt eller uden rum i designer-eksempler.json: {mangler}")
    ud.mkdir(parents=True, exist_ok=True)
    fn = indsaet if ind else render
    with ThreadPoolExecutor(1 if ind else par) as ex:
        for x, res in zip(ids, ex.map(lambda k: fn(ud, EKS[k]), ids)):
            print(f"{x:42} {res}", flush=True)


if __name__ == "__main__":
    main()
