"""Merchant Center feed (forslag) fra designerens eksempler. Læser kun, publicerer intet.

Kilde: neminventar-astro/src/data/designer-eksempler.json (+ -priser.json, regnet af scripts/designer_eksempler.py).
Udvalg: lockers og mobilskabe i fyrrekrydsfiner (st.mat == 'kryds'). Kompaktlaminat aldrig (ingen kompaktlaminat i annoncer,
Annoncer/LÆS MIG.md). Birk kun med --med-birk (Joachim 12-12-2026: "vi vil hellere sælge fyr end birk").
Ud: feed-forslag.tsv (Merchant Centers tabulatorformat) + feed-forslag.html (gennemsyn med billeder og fejl pr. vare).

Kør: python scripts/merchant_feed.py --ud <mappe> [--med-birk]   (lægges ikke i public/: produktannoncerne venter, Joachim 13-12-2026)
"""
import argparse, csv, datetime as dt, html, json, pathlib, base64, sys
from ai_maerke import har_maerke

sys.stdout.reconfigure(encoding="utf-8")
ASTRO = pathlib.Path(__file__).resolve().parent.parent
EKS_FIL = ASTRO / "src/data/designer-eksempler.json"
PRIS_FIL = ASTRO / "src/data/designer-eksempler-priser.json"
BILLED_DIR = ASTRO / "public/billeder/designer-eksempler"
SITE = "https://neminventar.dk"
DESIGNER = "https://designer.neminventar.dk/designer.html"   # = DESIGNER_URL i src/lib/forside.ts
KATEGORI = "5938"   # Furniture > Cabinets & Storage > Storage Cabinets & Lockers (Googles taksonomi, tjekket 13-12-2026)
LEVERING_DAGE = 80  # 60-80 dage fra vundet til levering (00_Faelles/om-virksomheden.md), øvre grænse
PRIS_MAX_ALDER = 14 # dage, før priserne bør regnes igen (designer_eksempler.py --kun-priser)

RUM = {"skolegang": "Skole og institution", "kontor": "Kontor og personale", "omklaedning": "Omklædning og idræt",
       "vaadrum": "Svømmehal og vådrum"}
MAT = {"kryds": "fyrrekrydsfiner", "birk": "birkekrydsfiner"}


def kod(st):
    """Samme permalink-kodning som kod() i src/lib/forside.ts: JSON → UTF-8 → base64url uden =."""
    s = json.dumps(st, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return base64.b64encode(s).decode("ascii").replace("+", "-").replace("/", "_").rstrip("=")


def jpeg_maal(p):
    """(bredde, højde) fra JPEG'ens SOF-markør, uden billedbibliotek."""
    b = p.read_bytes()
    i = 2
    while i < len(b) - 9:
        if b[i] != 0xFF:
            i += 1
            continue
        m = b[i + 1]
        if m in (0xC0, 0xC1, 0xC2, 0xC3):
            return int.from_bytes(b[i + 7:i + 9], "big"), int.from_bytes(b[i + 5:i + 7], "big")
        i += 2 + int.from_bytes(b[i + 2:i + 4], "big")
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--med-birk", action="store_true")
    ap.add_argument("--ud", required=True)
    a = ap.parse_args()
    ud = pathlib.Path(a.ud)
    ud.mkdir(parents=True, exist_ok=True)

    eks = json.loads(EKS_FIL.read_text(encoding="utf-8"))
    pris_data = json.loads(PRIS_FIL.read_text(encoding="utf-8"))
    priser = pris_data["priser"]
    regnet = dt.datetime.fromisoformat(pris_data["regnet"])
    alder = (dt.datetime.now(dt.timezone.utc) - regnet).days
    mats = {"kryds"} | ({"birk"} if a.med_birk else set())
    tilgaengelig = (dt.date.today() + dt.timedelta(days=LEVERING_DAGE)).isoformat() + "T00:00+01:00"

    raekker, fravalg = [], []
    for e in eks:
        if e["produkt"] != "locker":
            continue
        mat = e["st"].get("mat")
        if mat not in mats:
            fravalg.append((e["id"], f"materiale {mat}" + (" (aldrig i annoncer)" if mat == "kompakt" else "")))
            continue
        p = priser.get(e["id"])
        if not p or not p.get("inkl"):
            fravalg.append((e["id"], "ingen pris i designeren"))
            continue
        mobil = "mobil" in e["id"]
        titel = e["titel"] if MAT[mat].split("e")[0] in e["titel"].lower() or "krydsfiner" in e["titel"].lower() \
            else f'{e["titel"]} · {MAT[mat]}'
        beskr = (f'{e["tekst"]} Bygget på mål i {MAT[mat]} af Nem Inventar. Prisen gælder netop denne konfiguration, '
                 f'inkl. moms og ekskl. levering. Mål, rum, låger og farver kan ændres i designeren.')
        billede = BILLED_DIR / f'{e["id"]}.jpg'
        fejl = []
        if not billede.exists():
            fejl.append("billede mangler")
        else:
            m = jpeg_maal(billede)
            if not m or min(m) < 500:
                fejl.append(f"billede for lille {m}")
            raw = billede.read_bytes()
            if not har_maerke(raw):
                fejl.append("AI-billede uden IPTC DigitalSourceType (krav fra 31-01-2027)")
        link = f'{DESIGNER}?p={e["produkt"]}&t={kod(e["st"])}'
        if len(titel) > 150:
            fejl.append("titel over 150 tegn")
        if len(beskr) > 5000:
            fejl.append("beskrivelse over 5000 tegn")
        if len(link) > 2000:
            fejl.append("link over 2000 tegn")
        ex = p["ex"]
        raekker.append({
            "id": f'NI-{e["id"]}',
            "title": titel,
            "description": beskr,
            "link": link,
            "image_link": f'{SITE}/billeder/designer-eksempler/{e["id"]}.jpg',
            "availability": "backorder",
            "availability_date": tilgaengelig,
            "price": f'{p["inkl"]:.2f} DKK',
            "brand": "Nem Inventar",
            "mpn": e["id"],
            "identifier_exists": "no",
            "condition": "new",
            "google_product_category": KATEGORI,
            "product_type": f'{"Mobilskabe" if mobil else "Lockers"} > {RUM.get(e.get("rum"), "Andet")}',
            "material": MAT[mat],
            "custom_label_0": e.get("rum") or "",
            "custom_label_1": "under 50k" if ex < 50000 else ("50-100k" if ex <= 100000 else "over 100k"),
            "custom_label_2": "mobilskab" if mobil else "locker",
            "_fejl": fejl, "_ex": ex,
        })

    felter = [k for k in raekker[0] if not k.startswith("_")] if raekker else []
    with open(ud / "feed-forslag.tsv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, delimiter="\t", lineterminator="\n")
        w.writerow(felter)
        for r in raekker:
            w.writerow([str(r[k]).replace("\t", " ").replace("\n", " ") for k in felter])

    # Gennemsyn: én række pr. vare, fejl i egen kolonne, fravalg nederst (et meldt fravalg er en oplysning)
    kr = lambda x: f"{x:,.0f}".replace(",", ".")
    rk = "".join(
        f'<tr><td>{i}</td><td><img src="{html.escape(r["image_link"])}" width="150"></td><td><b>{html.escape(r["title"])}</b>'
        f'<br><small>{html.escape(r["description"])}</small></td><td class="t">{kr(float(r["price"].split()[0]))}</td>'
        f'<td class="t">{kr(r["_ex"])}</td><td>{html.escape(r["product_type"])}</td>'
        f'<td>{"<br>".join(html.escape(x) for x in r["_fejl"]) or "OK"}</td><td><a href="{html.escape(r["link"])}">designer</a></td></tr>'
        for i, r in enumerate(raekker, 1))
    fv = "".join(f"<tr><td>{html.escape(i)}</td><td>{html.escape(g)}</td></tr>" for i, g in fravalg)
    sum_inkl = sum(float(r["price"].split()[0]) for r in raekker)
    side = f"""<!doctype html><meta charset="utf-8"><title>Merchant Center feed — forslag</title>
<style>body{{font:14px system-ui;margin:24px;color:#222}}table{{border-collapse:collapse;width:100%}}td,th{{border-bottom:1px solid #ddd;padding:6px;vertical-align:top;text-align:left}}.t{{text-align:right;white-space:nowrap}}small{{color:#666}}</style>
<h1>Merchant Center feed — forslag (ikke sendt)</h1>
<p>{len(raekker)} varer · priser regnet {regnet:%d-%m-%Y} ({alder} dage gamle{" — regn igen" if alder > PRIS_MAX_ALDER else ""}) ·
kategori {KATEGORI} · backorder til {tilgaengelig[:10]} · kilde: designer-eksempler.json</p>
<table><tr><th>Nr</th><th>Billede</th><th>Titel og beskrivelse</th><th class="t">Inkl. moms</th><th class="t">Ex moms</th><th>Produkttype</th><th>Fejl</th><th>Link</th></tr>
{rk}<tr><td></td><td></td><td><b>I alt</b></td><td class="t"><b>{kr(sum_inkl)}</b></td><td class="t"><b>{kr(sum(r["_ex"] for r in raekker))}</b></td><td></td><td></td><td></td></tr></table>
<h2>Ikke med ({len(fravalg)})</h2><table><tr><th>Eksempel</th><th>Grund</th></tr>{fv}</table>"""
    (ud / "feed-forslag.html").write_text(side, encoding="utf-8")

    n_fejl = sum(1 for r in raekker if r["_fejl"])
    print(f"varer {len(raekker)} · med fejl {n_fejl} · ikke med {len(fravalg)} · priser {alder} dage gamle")
    typer = {}
    for r in raekker:
        for x in r["_fejl"]:
            typer[x] = typer.get(x, 0) + 1
    for x, n in sorted(typer.items(), key=lambda t: -t[1]):
        print(f"  {n:3} × {x}")
    print(ud / "feed-forslag.tsv")


if __name__ == "__main__":
    main()
