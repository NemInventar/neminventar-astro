"""Tekst-lint for neminventar.dk — fanger det, der ikke hører til på en kundevendt side.

Læser de samme views som sitet (v_web_landing_pages, v_web_cases, v_web_products) og melder:
  FEJL  = må aldrig stå udadtil (Kosovo, interne tabel-/tilbudsord, forbudte navne)
  ADVAR = for specifikt / leverandørsprog (mål i mm, mærkenavne på dele, radier, produktkoder)
Kør: python scripts/lint-web-copy.py        (exit 1 ved FEJL)
Nøglen: SUPABASE_ANON_KEY (eller SUPABASE_SERVICE_ROLE_KEY) i miljøet, ellers --anon-key <nøgle>
(den offentlige anon-nøgle — Claude henter den med Supabase MCP get_publishable_keys).
Efter build: python scripts/lint-web-copy.py --dist dist   FEJL hvis et link i KRAEVEDE_LINKS mangler, ADVAR: et sagsnavn mere end 3 gange
i den synlige tekst på en side (Joachim 05-10-2026, opmærksomhedspunkt: "Mørkhøj skal nævnes, men ikke 28 gange").
3 = projektkortet + én referencelinje + én sætning. Billedtekster og kortmærker skal ikke bære sagsnavnet.

Reglerne: canon_register "Landingssider pr. søgeord" (Joachim 24-09-2026: ingen underligt
specifikke tekster, ingen kontekst der ikke hører til på en kundevendt side).
"""
import json, os, re, sys, urllib.request
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
URL = os.environ.get("SUPABASE_URL", "https://guhbrpektblabndqttgp.supabase.co").rstrip("/")
_arg = sys.argv[sys.argv.index("--anon-key") + 1] if "--anon-key" in sys.argv else None
KEY = _arg or os.environ.get("SUPABASE_ANON_KEY") or os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
DIST = sys.argv[sys.argv.index("--dist") + 1] if "--dist" in sys.argv else None
if not KEY:
    sys.exit("Mangler nøgle: sæt SUPABASE_ANON_KEY eller kør med --anon-key <offentlig anon-nøgle>")

# Sagsnavnets kendeord: første ord, der ikke er en bygningstype ("Daginstitution Vinge" → Vinge).
GENERISK = {"skole", "daginstitution", "skohylder", "til", "idrætshal", "idrætspark"}
MAX_SAGSNAVN = 3

def sagsnavne_i_dist(dist, cases):
    """ADVAR, når et sagsnavn står mere end MAX_SAGSNAVN gange i den synlige tekst på en side.
    Sagens egen side og /projekter/ er undtaget — dér er navnet emnet. Et projektkort (ProjectCard,
    <article class="pcard">) tæller som ÉN omtale, selv om navnet står i både titel og resumé. Elementer med
    aria-hidden="true" tæller ikke (fx tal-stribens kopi, der kun findes for at kunne løbe rundt)."""
    noegler = {}
    for c in cases:
        ord_ = [w for w in re.findall(r"\w+", c["name"]) if w.lower() not in GENERISK]
        if ord_: noegler[c["slug"]] = ord_[0]
    n = 0
    # De engelske projektsider er sagens egen side på engelsk (src/data/engelsk/sager.json: dansk slug → engelsk slug)
    en_sag = {k: v.get("slug") for k, v in json.loads((Path(__file__).resolve().parent.parent / "src/data/engelsk/sager.json").read_text(encoding="utf-8")).items()}
    for f in sorted(Path(dist).rglob("index.html")):
        rel = "/" + f.parent.relative_to(dist).as_posix().strip(".") + "/"
        rel = rel.replace("//", "/")
        html = f.read_text(encoding="utf-8", errors="ignore")
        html = re.sub(r"<script.*?</script>|<style.*?</style>", " ", html, flags=re.S | re.I)
        html = re.sub(r'<(\w+)[^>]*aria-hidden="true"[^>]*>.*?</\1>', " ", html, flags=re.S)
        kort = re.findall(r'<article class="pcard.*?</article>', html, flags=re.S)
        tekst = re.sub(r"<[^>]+>", " ", re.sub(r'<article class="pcard.*?</article>', " ", html, flags=re.S))
        for slug, ord_ in noegler.items():
            if rel in ("/projekter/", f"/projekter/{slug}/", "/en/projects/", f"/en/projects/{en_sag.get(slug)}/"): continue
            k = len(re.findall(rf"\b{re.escape(ord_)}\b", tekst)) + sum(f"projekter/{slug}" in a or f"en/projects/{en_sag.get(slug)}/" in a for a in kort)
            if k > MAX_SAGSNAVN:
                print(f"ADVAR html{rel} · «{ord_}» står {k} gange (højst {MAX_SAGSNAVN} uden for sagens egen side) — "
                      "vis produktet, ikke sagen")
                n += 1
    return n

# Links der skal stå på en bestemt side. FEJL i --dist, hvis de mangler: en omskrivning af siden
# må ikke tabe dem (Joachim 08-11-2026 om /en/ og PR #58: "tjek at det ikke bliver fjernet").
KRAEVEDE_LINKS = {
    "en/index.html": ["/en/lockers/"],  # AI-test 08-11-2026: lockerkøbere i Finland/Norden spørger på engelsk
}

def kraevede_links_i_dist(dist):
    n = 0
    for side, links in KRAEVEDE_LINKS.items():
        f = Path(dist) / side
        html = f.read_text(encoding="utf-8", errors="ignore") if f.exists() else ""
        for link in links:
            if not re.search(rf'href="[^"]*{re.escape(link)}"', html):
                print(f"FEJL html/{side} · mangler link til {link} (KRAEVEDE_LINKS i scripts/lint-web-copy.py)")
                n += 1
    return n

# Den engelske udgave (Joachim 20-11-2026: "lige så fin som vores danske"). Teksten bor i src/data/engelsk/ og
# guides-i18n.en.json. ADVAR, når en dansk side ikke findes på engelsk, og når en engelsk side er oversat fra en ældre dansk
# tekst (Base.astro skriver <meta name="ni-engelsk">, lib/engelsk.ts fingeraftryk). Status og nyt fingeraftryk efter en ny
# oversættelse: python scripts/engelsk_status.py
DATA = Path(__file__).resolve().parent.parent / "src" / "data"
HAANDSKREVET_EN = {"lockers"}  # landingssider med en håndskrevet engelsk side (lib/engelsk.ts HAANDSKREVET_EN)

def _hent(view, cols):
    return json.loads(urllib.request.urlopen(urllib.request.Request(
        f"{URL}/rest/v1/{view}?select={cols}", headers={"apikey": KEY, "Authorization": "Bearer " + KEY}), timeout=60).read())

def engelsk_i_dist(dist):
    n = 0
    for f in sorted(Path(dist).rglob("*.html")):
        m = re.search(r'<meta name="ni-engelsk" content="foraeldet ([^"]+)"', f.read_text(encoding="utf-8", errors="ignore"))
        if m:
            print(f"ADVAR html/{f.relative_to(dist).as_posix()} · den engelske tekst er oversat fra en ældre dansk udgave "
                  f"({m.group(1)}) — oversæt det rettede, og kør scripts/engelsk_status.py --opdater {m.group(1)}")
            n += 1
    land = {x["da_slug"] for x in json.loads((DATA / "engelsk" / "landing.json").read_text(encoding="utf-8"))} | HAANDSKREVET_EN
    guides = {x["da_slug"] for x in json.loads((DATA / "guides-i18n.en.json").read_text(encoding="utf-8"))}
    typer = json.loads((DATA / "engelsk" / "produkter.json").read_text(encoding="utf-8"))
    sager = json.loads((DATA / "engelsk" / "sager.json").read_text(encoding="utf-8"))
    mangler = [f"/{l['slug']}/" for l in _hent("v_web_landing_pages", "slug,kind") if l["slug"] not in (guides if l["kind"] == "guide" else land)]
    mangler += [f"/produkter/{p['slug']}/" for p in _hent("v_web_products", "slug") if not (typer.get(p["slug"]) or {}).get("story")]
    mangler += [f"/projekter/{c['slug']}/" for c in _hent("v_web_cases", "slug") if not (sager.get(c["slug"]) or {}).get("web_story")]
    for m in mangler:
        print(f"ADVAR {m} · findes ikke på engelsk — oversæt den (src/data/engelsk/, se scripts/engelsk_status.py)")
    return n + len(mangler)

if DIST:
    n_fejl = kraevede_links_i_dist(DIST)
    n = sagsnavne_i_dist(DIST, _hent("v_web_cases", "slug,name"))
    n += engelsk_i_dist(DIST)
    print(f"\n{n_fejl} fejl · {n} advarsler (krævede links, sagsnavne og den engelske udgave i {DIST})")
    sys.exit(1 if n_fejl else 0)

FEJL = [
    (r"\bKosovo\b|\bFerizaj\b|Korpus\s+SH", "produktionssted nævnes ikke udadtil — skriv 'egen produktion'"),
    # skill seo, hårde grænser: "JSP Byg aldrig. Halbyg: nej (skriv 'idrætshal')". 21-10-2026 stod begge på sitet via
    # sagernes contractor_label (show_customer_name = true), som tjekket ikke læste — derfor også felterne nedenfor
    (r"\bJSP\s*Byg\b|\bHalbyg\b", "navn, der aldrig må stå på sitet (skill seo) — slå case_web.show_customer_name fra"),
    # Entreprenør- og arkitektnavne samt sagsnavnet "Sundby Idrætspark" må nævnes (Milot 04-10-2026: alle firmanavne
    # må bruges overalt på sitet). Hvilke navne der vises, styres af show_customer_name/show_architect_name i case_web.
    (r"\bT\d{2}\b|\btilbudslinje|\bquote\b|\bBOM\b|\brumkode", "internt tilbudssprog"),
    (r"\bprojekt(?:nummer|nr)\b|\b2[56]\d{3}\b", "internt sagsnummer"),
    (r"\b(?:paa|foer|moede|faerdig|stoerre|aabn)\w*", "translittereret dansk (aa/oe/ae)"),
    # Joachim 08-11-2026 (korrektion fbec29f0): "Lad være med at kalde det en bank … Et eller andet som er dansk".
    # Sidst i listen, fordi QUOTE_RULE peger på FEJL[2].
    (r"(?i)\blocker-?bank\w*", "kald det lockerskab eller lockers, aldrig en bank (Joachim 08-11-2026)"),
    # Marianne 10-11-2026 (Skriveregler.md, Ord og vendinger): træet hedder fyrre- i sammensætninger, og bindestregen
    # viser, at begge er krydsfiner. Joachim 16-11-2026 "fint kør": som FEJL.
    (r"(?i)\bfyr-\s*(?:og|eller)\s+birk|\bfyrkrydsfiner|\bfyrre\s+(?:og|eller)\s+birkekrydsfiner",
     "skriv fyrrekrydsfiner og fyrre- og birkekrydsfiner med bindestreg (Marianne 10-11-2026)"),
]
ADVAR = [
    (r"\d+(?:[,.]\d+)?\s*(?:×|x)\s*\d+|\b\d+(?:[,.]\d+)?\s*mm\b|Ø\s*\d+", "mål i mm — for specifikt til en kundevendt tekst"),
    (r"\bR\d{2}\b", "radius-betegnelse"),
    (r"FunderMax|Forbo|Ecophon|cam-lås|safe-greb|soft-close", "mærke-/beslagsnavn — skriv hvad det gør, ikke hvad det hedder"),
    (r"Oil Plus|PreColou?r|\b2C\b", "Rubio-produktnavn — kun tilladt i overflade-guiden (RUBIO_OK)"),
    (r"\b\d{4}\s+(?:hvid|Olive)\b|\bNCS[- ]?S?\s*\d", "farve-/produktkode"),
    (r"produktionszone", "skolens interne rumbetegnelse"),
    (r"design for disassembly", "engelsk fagjargon"),
    # DGNB må nævnes som noget vi leverer TIL (samme materialevalg og dokumentation som Svanemærket, Joachim 02-10-2026),
    # men inventaret er aldrig selv DGNB-certificeret: DGNB certificerer byggerier.
    (r"(?i)\bDGNB[- ](certificeret|godkendt|mærket)\s+(inventar|produkt|møbel|møbler|skab|skabe)", "DGNB certificerer byggerier, ikke inventar"),
    (r"(?i)\b(unik|førende|banebrydende|i verdensklasse|skræddersyet løsning|passion|innovativ)\w*", "marketing-floskel (brand-tone: ingen superlativer)"),
]

def get(view, cols):
    r = urllib.request.Request(f"{URL}/rest/v1/{view}?select={cols}", headers={"apikey": KEY, "Authorization": "Bearer " + KEY})
    return json.loads(urllib.request.urlopen(r, timeout=60).read())

MM_RULE = ADVAR[0][0]
RUBIO_RULE = ADVAR[3][0]
# Overflade-guiden må nævne og linke Rubio Monocoats produkter (Joachim 02-10-2026: "det er ok vi linker til dem").
RUBIO_OK = {"bejdset-olieret-eller-lakeret"}

def mm_allowed(row, field, item):
    # Guides må forklare pladetykkelser, og et FAQ-svar på et spørgsmål OM tykkelse må give tallet.
    q = item.get("q", "").lower() if isinstance(item, dict) else ""
    return row.get("kind") == "guide" or (field == "faq" and ("tyk" in q or "thick" in q))

def synlig(s):
    """Kun den synlige tekst: [tekst](/adresse) → tekst. Adressen ses ikke på siden, og en slug som
    /reoler-paa-maal må ikke ramme aa-reglen (21-10-2026: links i brødteksten til de sider gav falsk FEJL)."""
    return re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)

def texts(row, fields):
    """Giver (feltnavn, tekst, mm_tilladt) for alle tekstfelter, også inde i jsonb-lister."""
    for f in fields:
        v = row.get(f)
        if isinstance(v, str): yield f, synlig(v), row.get("kind") == "guide"
        elif isinstance(v, list):
            for i, x in enumerate(v):
                if isinstance(x, dict):
                    for k, s in x.items():
                        if isinstance(s, str) and k not in ("src", "kind", "eks"): yield f"{f}[{i}].{k}", synlig(s), mm_allowed(row, f, x)
                elif isinstance(x, str) and f != "keywords": yield f"{f}[{i}]", synlig(x), False

SOURCES = [
    ("side", "v_web_landing_pages", "slug,kind,h1,lead,body,highlights,faq,seo_title,seo_description,images,materiale_tekst",
     ["h1", "lead", "body", "highlights", "faq", "seo_title", "seo_description", "images", "materiale_tekst"]),
    ("case", "v_web_cases", "slug,name,hero_tagline,web_summary,web_story,delivery_label,seo_title,seo_description,gallery,contractor_label,architect_label",
     ["name", "hero_tagline", "web_summary", "web_story", "delivery_label", "seo_title", "seo_description", "gallery", "contractor_label", "architect_label"]),
    ("produkt", "v_web_products", "slug,name,hero_tagline,intro,story,seo_title,seo_description",
     ["name", "hero_tagline", "intro", "story", "seo_title", "seo_description"]),
]

n_err = n_warn = 0
for label, view, cols, fields in SOURCES:
    for row in get(view, cols):
        for field, s, mm_ok in texts(row, fields):
            for rules, level in ((FEJL, "FEJL "), (ADVAR, "ADVAR")):
                for pat, why in rules:
                    if pat == MM_RULE and mm_ok: continue
                    if pat == RUBIO_RULE and label == "side" and row["slug"] in RUBIO_OK: continue
                    for m in re.finditer(pat, s):
                        ctx = s[max(0, m.start() - 35):m.end() + 35].replace("\n", " ")
                        print(f"{level} {label}/{row['slug']} · {field}: «{m.group(0)}» — {why}\n        …{ctx}…")
                        if level == "FEJL ": n_err += 1
                        else: n_warn += 1

# Oversatte guides (src/data/guides-i18n.<lang>.json, Joachim 25-10-2026). Samme regler; "quote" er almindeligt engelsk
# for et tilbud og er kun internt sprog på dansk.
QUOTE_RULE = FEJL[2][0]
I18N_FIELDS = ["h1", "lead", "body", "highlights", "faq", "seo_title", "seo_description", "images"]
for f in sorted((Path(__file__).resolve().parent.parent / "src" / "data").glob("guides-i18n.*.json")):
    lang = f.stem.split(".")[-1]
    for row in json.loads(f.read_text(encoding="utf-8")):
        row = dict(row, kind="guide", images=list(row.get("image_alts", {}).values()))
        for field, s, mm_ok in texts(row, I18N_FIELDS):
            for rules, level in ((FEJL, "FEJL "), (ADVAR, "ADVAR")):
                for pat, why in rules:
                    if pat == MM_RULE and mm_ok: continue
                    if pat == QUOTE_RULE and lang == "en":
                        pat = r"\bT\d{2}\b|\btilbudslinje|\bBOM\b|\brumkode"
                    for m in re.finditer(pat, s):
                        ctx = s[max(0, m.start() - 35):m.end() + 35].replace("\n", " ")
                        print(f"{level} {lang}/{row['slug']} · {field}: «{m.group(0)}» — {why}\n        …{ctx}…")
                        if level == "FEJL ": n_err += 1
                        else: n_warn += 1
# Den engelske udgave af resten af sitet (src/data/engelsk/*.json, 20-11-2026): samme regler som de oversatte guides.
def _engelske_raekker():
    for r in json.loads((DATA / "engelsk" / "landing.json").read_text(encoding="utf-8")):
        yield "en", r["slug"], dict(r, kind="emne", images=list(r.get("image_alts", {}).values())), I18N_FIELDS
    for slug, r in json.loads((DATA / "engelsk" / "produkter.json").read_text(encoding="utf-8")).items():
        yield "en/produkt", slug, dict(r, slug=slug), ["name", "intro", "hero_tagline", "story", "seo_title", "seo_description"]
    for slug, r in json.loads((DATA / "engelsk" / "sager.json").read_text(encoding="utf-8")).items():
        yield "en/sag", slug, dict(r, slug=slug, gallery=list((r.get("image_alts") or {}).values())), \
            ["name", "hero_tagline", "web_summary", "web_story", "delivery_label", "status_label", "seo_title", "seo_description", "gallery"]
    for slug, r in json.loads((DATA / "engelsk" / "eksempler.json").read_text(encoding="utf-8")).items():
        yield "en/eksempel", slug, dict(r, slug=slug), ["titel", "tekst"]
for label, slug, row, fields in _engelske_raekker():
    for field, s, mm_ok in texts(row, fields):
        for rules, level in ((FEJL, "FEJL "), (ADVAR, "ADVAR")):
            for pat, why in rules:
                if pat == MM_RULE and mm_ok: continue
                if pat == RUBIO_RULE and slug in RUBIO_OK: continue
                if pat == QUOTE_RULE:
                    pat = r"\bT\d{2}\b|\btilbudslinje|\bBOM\b|\brumkode"
                for m in re.finditer(pat, s):
                    ctx = s[max(0, m.start() - 35):m.end() + 35].replace("\n", " ")
                    print(f"{level} {label}/{slug} · {field}: «{m.group(0)}» — {why}\n        …{ctx}…")
                    if level == "FEJL ": n_err += 1
                    else: n_warn += 1
print(f"\n{n_err} fejl · {n_warn} advarsler")
sys.exit(1 if n_err else 0)
