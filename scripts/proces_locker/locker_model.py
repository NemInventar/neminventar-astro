# -*- coding: utf-8 -*-
"""
Locker til hjemmesidens "Fra skaerm til byggeplads" (src/components/ProcessSteps.astro, trin 1 og 2).

EN model giver begge medier, saa trinnet "Tegning til godkendelse og stykliste kommer fra samme model" er sandt:
  - 3D-filmen (trin 1): STL pr. del + manifest -> locker_film.py i Blender
  - tegningen (trin 2): A3-ark med forfra, snit A-A, isometri og stykliste (PDF) + udsnit til sitet (JPG, da/en)

Lockeren er en illustration i stil med de perforerede lockere fra leverancen (trin 3 og 4: proeveemnet og laagen).
Alle maal er ANTAGET til formaalet; de er ikke en sags produktionsgrundlag (status FOR REVIEW).

Koer (FreeCAD 1.1.x portable, alt styres med miljoevariabler):
    FreeCADCmd.exe scripts/proces_locker/locker_model.py
    PL_OUT     udmappe (default C:/tmp/proces_locker; kort sti, FCStd fejler over ~250 tegn)
    NI_FREECAD stakken (default <SharePoint>/99. Hjemmesider/Projektportal/scripts/freecad): tegning/ + regler/

Koordinater som regler/lib.py: X = bredde (0 = venstre yderside set forfra), Y = dybde (0 = forkant), Z = hoejde (0 = gulv).
"""
import builtins
import datetime
import json
import math
import os
import sys

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

import struct

import FreeCAD as App
import Part          # Import og MeshPart bruges ikke: Windows' programkontrol blokerer deres DLL'er paa nogle maskiner

_STAK = os.environ.get("NI_FREECAD") or os.path.join(
    os.environ.get("USERPROFILE", ""), "NemInventar Aps", "Projekter neminventar - Documents",
    "99. Hjemmesider", "Projektportal", "scripts", "freecad")
sys.path.insert(0, os.path.join(_STAK, "tegning"))
sys.path.insert(0, os.path.join(_STAK, "regler"))


def _techdraw_shim():
    """TechDraw.project bygget paa OpenCascades HLR i Part, for maskiner hvor TechDraw-DLL'en er blokeret.
    Samme svar som TechDraw: [synlig, synligt omrids, skjult, skjult omrids]; views.py finder selv akserne."""
    import types

    def project(shape, direction):
        d = App.Vector(direction); d.normalize()
        ref = App.Vector(0, 0, 1) if abs(d.z) < 0.9 else App.Vector(1, 0, 0)
        xd = ref.cross(d); xd.normalize()
        algo = Part.HLRBRep.Algo()
        algo.add(shape)
        algo.setProjector(Origin=App.Vector(0, 0, 0), ZDir=d, XDir=xd)
        algo.update()
        algo.hide()
        h = Part.HLRBRep.HLRToShape(algo)
        res = []
        for nm in ("vCompound", "outLineVCompound", "hCompound", "outLineHCompound"):
            s = getattr(h, nm)()
            res.append(s if s is not None else Part.Shape())
        return res
    mod = types.ModuleType("TechDraw")
    mod.project = project
    return mod


try:
    import TechDraw  # noqa: F401
except ImportError:
    sys.modules["TechDraw"] = _techdraw_shim()
    print("[locker] TechDraw blokeret paa denne maskine - projicerer med Part.HLRBRep")
from sheet import Page, FRAME, write_pdf               # noqa: E402
import views                                           # noqa: E402
from lib import box, cyl, Del, Model                   # noqa: E402

V = App.Vector
OUT = os.environ.get("PL_OUT", "C:/tmp/proces_locker")
REF = "WEB.LOCKER.001"

# ----------------------------------------------------------------------------- parametre (mm)
A = "ANTAGET: illustration til hjemmesiden i stil med lockerne fra leverancen (foto 20)"
PARAMETRE = {
    "B": (600, A, "samlet bredde, to fag a 300 c/c"),
    "D": (400, A, "samlet dybde"),
    "H": (1800, A, "samlet hoejde"),
    "T": (18, A, "krydsfiner til korpus og laager"),
    "T_BAG": (12, A, "bagplade"),
    "SOKKEL": (60, A, "sokkelhoejde"),
    "SOKKEL_IND": (40, A, "soklen trukket ind fra forkant"),
    "FUGE": (2, A, "fuge rundt om de indfaeldede laager"),
    "Z_SKOHYLDE": (241, A, "underside af skohylden (to lige store skorum)"),
    "Z_SKABSBUND": (422, A, "underside af skabsbunden; overside 440"),
    "Z_MELLEM": (1262, A, "underside af hylden mellem hoej og lav laage; overside 1280"),
    "Z_HATTE": (1080, A, "underside af hattehylden i det hoeje skab"),
    "HATTE_IND": (20, A, "hattehylden trukket ind bag laagen"),
    "HUL_D": (10, A, "perforering, hul-diameter"),
    "HUL_DELING": (40, A, "perforering, deling begge veje"),
    "HUL_KANT": (30, A, "mindste afstand fra laagekant til hulcentrum"),
    "LAAS_D": (60, A, "kodelaasens husdiameter"),
    "LAAS_HUL": (22, A, "hul i laagen til laasens cylinder"),
    "LAAS_IND": (50, A, "laasens centrum fra laagens lukkekant"),
    "LAAS_FRA_KANT": (90, A, "laasens centrum fra laagekanten mod mellemhylden"),
    "LAAS_FRI": (48, A, "ingen perforering naermere laasens centrum"),
    "HAENGSEL_D": (10, A, "haengslets knop"),
    "HAENGSEL_L": (50, A, "haengslets laengde"),
    "HAENGSEL_FRA_KANT": (70, A, "haengslets centrum fra laagens top/bund"),
}
P = {k: v[0] for k, v in PARAMETRE.items()}

# stykliste-numre: navn (da, en), materiale-noegle
DELE = {
    1: (("Side", "Side panel"), "ply18"),
    2: (("Top og bund", "Top and bottom"), "ply18"),
    3: (("Midtervæg", "Centre divider"), "ply18"),
    4: (("Hylde", "Shelf"), "ply18"),
    5: (("Hattehylde", "Hat shelf"), "ply18"),
    6: (("Sokkel", "Plinth"), "ply18"),
    7: (("Bagplade", "Back panel"), "ply12"),
    8: (("Låge, høj, perforeret", "Door, tall, perforated"), "ply18"),
    9: (("Låge, lav, perforeret", "Door, short, perforated"), "ply18"),
    10: (("Kodelås", "Combination lock"), "beslag"),
    11: (("Hængsel", "Hinge"), "beslag"),
}
MATERIALE = {
    "ply18": ("Krydsfiner 18 mm", "Plywood 18 mm"),
    "ply12": ("Krydsfiner 12 mm", "Plywood 12 mm"),
    "beslag": ("Beslag", "Hardware"),
}


# ----------------------------------------------------------------------------- model
def byg():
    B, D, H, T, F = P["B"], P["D"], P["H"], P["T"], P["FUGE"]
    Dk = D - P["T_BAG"]                         # korpusdybde foran bagpladen
    z_top = H - T
    z_bund = P["SOKKEL"]
    xm0, xm1 = B / 2 - T / 2, B / 2 + T / 2
    Y = V(0, 1, 0)
    Zv = V(0, 0, 1)
    m = Model()

    def add(navn, shape, nr, anim=None, pivot=None):
        mat = DELE[nr][1]
        d = Del(navn, shape, mat, "locker", kind="beslag" if mat == "beslag" else "plade")
        d.nr, d.anim, d.pivot = nr, anim, pivot
        return m.add(d)

    add("side_v", box(0, T, 0, D, 0, H), 1)
    add("side_h", box(B - T, B, 0, D, 0, H), 1)
    add("top", box(T, B - T, 0, Dk, z_top, H), 2)
    add("bund", box(T, B - T, 0, Dk, z_bund, z_bund + T), 2)
    add("midtervaeg", box(xm0, xm1, 0, Dk, z_bund + T, z_top), 3)
    add("sokkel", box(T, B - T, P["SOKKEL_IND"], P["SOKKEL_IND"] + T, 0, z_bund), 6)
    add("bagplade", box(T, B - T, Dk, D, z_bund, H), 7)

    for i, (xa, xb) in enumerate(((T, xm0), (xm1, B - T)), 1):
        for navn, z in (("skohylde", P["Z_SKOHYLDE"]), ("skabsbund", P["Z_SKABSBUND"]), ("mellemhylde", P["Z_MELLEM"])):
            add(f"{navn}_{i}", box(xa, xb, 0, Dk, z, z + T), 4)
        add(f"hattehylde_{i}", box(xa, xb, P["HATTE_IND"], Dk, P["Z_HATTE"], P["Z_HATTE"] + T), 5)

        aabninger = (("n", P["Z_SKABSBUND"] + T, P["Z_MELLEM"], 8),      # hoej laage
                     ("o", P["Z_MELLEM"] + T, z_top, 9))                 # lav laage
        for tag, za, zb, nr in aabninger:
            x0, x1, z0, z1 = xa + F, xb - F, za + F, zb - F
            key = f"laage_{i}{tag}"
            xk, yk = x1 + F / 2, -P["HAENGSEL_D"] / 2          # haengselakse: i fugen, lige foran fronten
            door = add(key, box(x0, x1, 0, T, z0, z1), nr, anim=key, pivot=(xk, yk))
            # kodelaas: ved lukkekanten (venstre), mod mellemhylden - som paa leverancens lockere
            xl = x0 + P["LAAS_IND"]
            zl = z1 - P["LAAS_FRA_KANT"] if tag == "n" else z0 + P["LAAS_FRA_KANT"]
            door.cut(cyl(V(xl, 0, zl), Y, P["LAAS_HUL"] / 2, -1, T + 1), "laashul",
                     rec=dict(op="laashul", c=(xl, 0, zl), d=P["LAAS_HUL"]))
            # perforering: fast deling, centreret, fri af laasen
            w, h, pit = x1 - x0, z1 - z0, P["HUL_DELING"]
            nc = int((w - 2 * P["HUL_KANT"]) // pit) + 1
            nrw = int((h - 2 * P["HUL_KANT"]) // pit) + 1
            cx0 = x0 + (w - (nc - 1) * pit) / 2
            cz0 = z0 + (h - (nrw - 1) * pit) / 2
            huller = []
            for a in range(nc):
                for b in range(nrw):
                    hx, hz = cx0 + a * pit, cz0 + b * pit
                    if math.hypot(hx - xl, hz - zl) < P["LAAS_FRI"]:
                        continue
                    huller.append((hx, hz))
                    door.cut(cyl(V(hx, 0, hz), Y, P["HUL_D"] / 2, -1, T + 1))
            door.recs.append(dict(op="perforering", d=P["HUL_D"], deling=pit, n=len(huller), cols=nc, rows=nrw,
                                  start=(cx0, cz0)))
            door.huller = huller
            door.laas = (xl, zl)
            # laasen (koebt): hus foran laagen + cylinder gennem hullet
            laas = cyl(V(xl, 0, zl), Y, P["LAAS_D"] / 2, -20, 0)
            laas = laas.fuse(cyl(V(xl, 0, zl), Y, 9, -28, -20)).fuse(cyl(V(xl, 0, zl), Y, P["LAAS_HUL"] / 2 - 0.5, 0, T))
            add(f"laas_{i}{tag}", laas.removeSplitter(), 10, anim=key, pivot=(xk, yk))
            for k, zh in enumerate((z0 + P["HAENGSEL_FRA_KANT"], z1 - P["HAENGSEL_FRA_KANT"]), 1):
                add(f"haengsel_{i}{tag}_{k}",
                    cyl(V(xk, yk, zh), Zv, P["HAENGSEL_D"] / 2, -P["HAENGSEL_L"] / 2, P["HAENGSEL_L"] / 2), 11)

    for d in m.parts:
        d.finalize()
    return m


def kontrol(m):
    """Gyldig, eet solid pr. del, ingen overlap mellem delene (beroering er ok)."""
    fejl = []
    for d in m.parts:
        if not d.shape.isValid():
            fejl.append(f"{d.name}: ugyldig")
        if len(d.shape.Solids) != 1:
            fejl.append(f"{d.name}: {len(d.shape.Solids)} solids")
    ps = m.parts
    for i in range(len(ps)):
        for j in range(i + 1, len(ps)):
            a, b = ps[i].shape, ps[j].shape
            if not a.BoundBox.intersect(b.BoundBox):
                continue
            v = a.common(b).Volume
            if v > 1.0:
                fejl.append(f"overlap {ps[i].name} x {ps[j].name}: {v:.0f} mm3")
    return fejl


# ----------------------------------------------------------------------------- stykliste
def stykliste(m, lang):
    li = 0 if lang == "da" else 1
    rows = []
    for nr in sorted(DELE):
        dele = [d for d in m.parts if d.nr == nr]
        if not dele:
            continue
        navn, mat = DELE[nr]
        if mat == "beslag":
            maal = "—"
        else:
            bb = dele[0].shape.BoundBox
            s = sorted([bb.XLength, bb.YLength, bb.ZLength], reverse=True)
            maal = f"{s[0]:.0f} × {s[1]:.0f} × {s[2]:.0f}"
        rows.append([str(nr), navn[li], str(len(dele)), maal, MATERIALE[mat][li]])
    return rows


# ----------------------------------------------------------------------------- tegning
TXT = {
    "da": dict(front="SET FORFRA", snit="SNIT A-A", iso="ISOMETRI", stk="STYKLISTE",
               cols=("Nr.", "Del", "Antal", "Mål (mm)", "Materiale"),
               titel="Locker med skohylde, 2 fag", doctype="Tegning til godkendelse",
               projekt="Eksempel til neminventar.dk", finish="Hårdvoksolie, rødbrun",
               noter=("Låger: perforeret, Ø10 med 40 i deling, fri af låsen.",
                      "Låger indfældet med 2 mm fuge, hængsler i højre side.",
                      "Bagplade 12 mm. Hylder fast; hattehylde trukket ind bag lågen.")),
    "en": dict(front="FRONT", snit="SECTION A-A", iso="ISOMETRIC", stk="PARTS LIST",
               cols=("No.", "Part", "Qty", "Size (mm)", "Material"),
               titel="Locker with shoe shelf, 2 bays", doctype="Approval drawing",
               projekt="Example for neminventar.dk", finish="Hardwax oil, red-brown",
               noter=("Doors: perforated, Ø10 at 40 pitch, clear of the lock.",
                      "Inset doors with a 2 mm gap, hinges on the right.",
                      "Back panel 12 mm. Fixed shelves; hat shelf set back behind the door.")),
}


def fill(page, pts, color="#d6d2ca"):
    page.d.append('<polygon points="' + " ".join(f"{x:.3f},{y:.3f}" for x, y in pts) + f'" fill="{color}"/>')
    page.prim.append(("fill", pts, color))


def snitflader(m, x_cut, fr, vw):
    """Snitfladerne i planet x = x_cut som papirpolygoner."""
    polys = []
    for d in m.parts:
        bb = d.shape.BoundBox
        if not (bb.XMin < x_cut < bb.XMax):
            continue
        for w in d.shape.slice(V(1, 0, 0), x_cut):
            pts = w.discretize(Distance=4)
            polys.append([(vw.X(u), vw.Y(v)) for u, v in (fr.model(p) for p in pts)])
    return polys


def halvdel(m, x_cut):
    big = Part.makeBox(10000, 10000, 10000, V(x_cut, -5000, -5000))
    keep = []
    for d in m.parts:
        bb = d.shape.BoundBox
        if bb.XMin >= x_cut:
            keep.append(d.shape)
        elif bb.XMax > x_cut:
            keep.append(d.shape.common(big))
    return Part.makeCompound(keep)


def projektioner(m):
    """Projicér een gang; begge sprog og begge ark bruger samme kanter."""
    comp = Part.makeCompound([d.shape for d in m.parts])
    x_cut = (P["T"] + P["B"] / 2 - P["T"] / 2) / 2           # midt i venstre fag, mellem to hulsoejler
    t0 = datetime.datetime.now()
    k_front = views.project(comp, (0, 1, 0), (0, 0, 1))
    k_snit = views.project(halvdel(m, x_cut), (1, 0, 0), (0, 0, 1))
    k_iso = views.project(comp, (1, 1, -1), (0, 0, 1))
    print(f"[locker] projektioner: {(datetime.datetime.now() - t0).total_seconds():.0f} s")
    return dict(front=k_front, snit=k_snit, iso=k_iso, x_cut=x_cut,
                fr_front=views.frame((0, 1, 0), (0, 0, 1)), fr_snit=views.frame((1, 0, 0), (0, 0, 1)),
                fr_iso=views.frame((1, 1, -1), (0, 0, 1)))


def tegn_visninger(page, m, pj, lang, S, x0, y0, gap, size, lw, label_size):
    """Forfra + snit A-A med maal. Returnerer (front-view, snit-view, hoejre kant, bund)."""
    t = TXT[lang]
    B, D, H = P["B"], P["D"], P["H"]
    vf = views.View(pj["front"], 1.0 / S, x0, y0)
    xs = x0 + vf.w + gap
    vs = views.View(pj["snit"], 1.0 / S, xs, y0)
    # snitflader foerst (under stregerne)
    for poly in snitflader(m, pj["x_cut"], pj["fr_snit"], vs):
        fill(page, poly)
    vf.draw(page, w_vis=lw, hidden=False)
    vs.draw(page, w_vis=lw, hidden=False)
    ff, fs = pj["fr_front"], pj["fr_snit"]

    def F(x, z):
        u, v = ff.model(V(x, 0, z)); return vf.X(u), vf.Y(v)

    def Sx(y, z):
        u, v = fs.model(V(pj["x_cut"], y, z)); return vs.X(u), vs.Y(v)

    # visningsnavne (over snitpilen)
    y_lab = y0 - 4 - size - 3
    page.text(vf.X((vf.u0 + vf.u1) / 2), y_lab, t["front"], size=label_size, anchor="middle", bold=True)
    page.text(vs.X((vs.u0 + vs.u1) / 2), y_lab, t["snit"], size=label_size, anchor="middle", bold=True)

    # snitlinje A-A paa forfra; pilene ligger mellem visningen og maalene
    xa, _ = F(pj["x_cut"], 0)
    ytop, ybot = F(0, H)[1] - 4, F(0, 0)[1] + 4
    page.line(xa, ytop, xa, ybot, w=lw * 0.8, dash="6 1.5 1 1.5")
    for yy in (ytop, ybot):
        page.line(xa, yy, xa + 7, yy, w=lw * 1.6)
        page.arrow(xa + 7, yy, 0, L=2.6, half=0.8)
        page.text(xa + 9.5, yy + size * 0.35, "A", size=size, bold=True)

    # hoejder: kaede ved forfra (zoner) + samlet hoejde
    zs = [0, P["Z_SKABSBUND"] + P["T"], P["Z_MELLEM"] + P["T"], H]
    xg = F(0, 0)[0]
    for a, b in zip(zs, zs[1:]):
        page.dim_v(F(0, a)[1], F(0, b)[1], xg, xg - 9, f"{b - a:.0f}", size=size)
    page.dim_v(F(0, 0)[1], F(0, H)[1], xg, xg - 9 - size * 2.6, f"{H:.0f}", size=size)
    # bredde under forfra: to fag + samlet (under snitpilen)
    yb = F(0, 0)[1]
    yd = yb + 7 + size * 1.2
    page.dim_h(F(0, 0)[0], F(B / 2, 0)[0], yb, yd, f"{B / 2:.0f}", size=size)
    page.dim_h(F(B / 2, 0)[0], F(B, 0)[0], yb, yd, f"{B / 2:.0f}", size=size)
    page.dim_h(F(0, 0)[0], F(B, 0)[0], yb, yd + size * 2.6, f"{B:.0f}", size=size)
    # dybde under snittet
    page.dim_h(Sx(0, 0)[0], Sx(D, 0)[0], yb, yd, f"{D:.0f}", size=size)
    # skorummene i snittet (hoejre side = forkant)
    xr = Sx(0, 0)[0]
    zs2 = [P["SOKKEL"] + P["T"], P["Z_SKOHYLDE"], P["Z_SKOHYLDE"] + P["T"], P["Z_SKABSBUND"]]
    page.dim_v(Sx(0, zs2[0])[1], Sx(0, zs2[1])[1], xr + 5, xr + 9, f"{zs2[1] - zs2[0]:.0f}", size=size * 0.85)
    page.dim_v(Sx(0, zs2[2])[1], Sx(0, zs2[3])[1], xr + 5, xr + 9, f"{zs2[3] - zs2[2]:.0f}", size=size * 0.85)
    right = max(vs.x0 + vs.w, xr + 9 + size)
    bottom = yd + size * 2.6
    return vf, vs, right, bottom


def ark_pdf(m, pj, lang, rows):
    t = TXT[lang]
    page = Page(); page.frame()
    S = 10
    vf, vs, right, bottom = tegn_visninger(page, m, pj, lang, S, 52.0, 42.0, 34.0, size=3.0, lw=0.25, label_size=3.6)
    page.text(52.0, bottom + 8, f"1:{S}", size=2.8)
    # isometri 1:20 med balloner
    Si = 20
    vi = views.View(pj["iso"], 1.0 / Si, 0, 0)
    vi = views.View(pj["iso"], 1.0 / Si, right + 45, 42.0)
    vi.draw(page, w_vis=0.2, hidden=False)
    page.text(vi.x0 + vi.w / 2, 36.0, t["iso"] + f"  1:{Si}", size=3.6, anchor="middle", bold=True)
    fi = pj["fr_iso"]

    def I(x, y, z):
        u, v = fi.model(V(x, y, z)); return vi.X(u), vi.Y(v)
    B, D, H, T = P["B"], P["D"], P["H"], P["T"]
    pegepunkter = [  # nr, punkt paa delen (synligt i isometrien), side for ballonen
        (1, (0, D * 0.55, H * 0.62), "v"), (2, (B * 0.55, D * 0.5, H), "h"), (3, (B / 2, 0, 1600), "h"),
        (4, (B * 0.25, 0, P["Z_SKOHYLDE"] + T / 2), "v"), (6, (B * 0.7, P["SOKKEL_IND"], 30), "h"),
        (8, (B * 0.32, 0, 700), "v"), (9, (B * 0.82, 0, 1600), "h"),
        (10, (P["T"] + 2 + P["LAAS_IND"], -24, 1170), "v"), (11, (B - T - 1, -5, 1712), "h"),
    ]
    xl, xr = vi.x0 - 12, vi.x0 + vi.w + 12
    for side, bx in (("v", xl), ("h", xr)):
        prev = -1e9
        for nr, p, _ in sorted(((n, I(*p), s) for n, p, s in pegepunkter if s == side), key=lambda r: r[1][1]):
            px, py = p
            by = max(py, prev + 8.5)            # ballonerne maa ikke ligge oven i hinanden
            page.balloon(px, py, bx, by, nr)
            prev = by
    # stykliste over titelfeltet
    cols = list(zip(t["cols"], (10, 52, 13, 45, 40)))
    h_tab = (len(rows) + 2) * 5.5
    page.table(FRAME[0] + FRAME[2] - 160, FRAME[1] + FRAME[3] - 45 - 4 - h_tab, t["stk"], cols, rows, size=2.6)
    page.notes(26.0, FRAME[1] + FRAME[3] - 30, "", list(t["noter"]), size=2.6)
    dato = datetime.date.today().strftime("%d-%m-%Y")
    page.title_block(dict(dept="Nem Inventar", techref="", created_by="Nem Inventar ApS", created_date=dato,
                          approved_by="", doctype=t["doctype"], status="FOR REVIEW", title=t["titel"], dwg_no=REF,
                          rev="A", date=dato, sheet="1/1", project=t["projekt"], material=MATERIALE["ply18"][0 if lang == "da" else 1],
                          scale=f"1:{S}", finish=t["finish"], model="locker_model.py (FreeCAD)"))
    return page


def ark_web(m, pj, lang):
    """Udsnit til sitet: forfra + snit med maal, uden ramme og titelfelt, 4:5."""
    page = Page()
    S = 8
    _, _, right, bottom = tegn_visninger(page, m, pj, lang, S, 52.0, 24.0, 36.0, size=5.6, lw=0.42, label_size=6.2)
    return page, (right, bottom)


# ----------------------------------------------------------------------------- eksport
def skriv_stl(shape, path, tol=0.15):
    """Binaer STL fra OCC-tesselleringen (uden MeshPart)."""
    pts, tris = shape.tessellate(tol)
    with open(path, "wb") as fh:
        fh.write(b"\0" * 80)
        fh.write(struct.pack("<I", len(tris)))
        for a, b, c in tris:
            p, q, r = pts[a], pts[b], pts[c]
            n = (q - p).cross(r - p)
            if n.Length > 0:
                n.normalize()
            fh.write(struct.pack("<12fH", n.x, n.y, n.z, p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z, 0))


def eksport(m):
    os.makedirs(os.path.join(OUT, "stl"), exist_ok=True)
    doc = App.newDocument("Locker")
    manifest = []
    for d in m.parts:
        o = doc.addObject("Part::Feature", d.name)
        o.Shape = d.shape
        o.Label = d.name
        f = os.path.join(OUT, "stl", d.name + ".stl")
        skriv_stl(d.shape, f)
        manifest.append(dict(name=d.name, file=f, nr=d.nr, mat=DELE[d.nr][1], anim=d.anim, pivot=d.pivot))
    Part.makeCompound([d.shape for d in m.parts]).exportStep(os.path.join(OUT, REF + ".step"))
    doc.saveAs(os.path.join(OUT, REF + ".FCStd"))
    bb = Part.makeCompound([d.shape for d in m.parts]).BoundBox
    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as fh:
        json.dump(dict(ref=REF, bbox=[bb.XMin, bb.YMin, bb.ZMin, bb.XMax, bb.YMax, bb.ZMax], dele=manifest),
                  fh, ensure_ascii=False, indent=1)


def main():
    os.makedirs(OUT, exist_ok=True)
    t0 = datetime.datetime.now()
    m = byg()
    fejl = kontrol(m)
    print(f"[locker] dele {len(m.parts)}  huller {sum(len(getattr(d, 'huller', [])) for d in m.parts)}")
    print(f"[check] problemer i alt: {len(fejl)}")
    for f in fejl:
        print("   ", f)
    eksport(m)
    pj = projektioner(m)
    sider = []
    udsnit = {}
    for lang in ("da", "en"):
        rows = stykliste(m, lang)
        sider.append(ark_pdf(m, pj, lang, rows))
        wp, (right, bottom) = ark_web(m, pj, lang)
        # 4:5-udsnit centreret om visningerne (mm paa arket); web_billeder.py skaerer det ud som JPG
        cx = (14.0 + right) / 2
        h = 277.0
        w = h * 4 / 5
        top = 6.0
        if bottom + 3 > top + h:
            print(f"[locker] ADVAR: maalene naar under udsnittet ({bottom:.0f} > {top + h:.0f})")
        write_pdf([wp], os.path.join(OUT, f"web_{lang}.pdf"))
        udsnit[lang] = [cx - w / 2, top, cx + w / 2, top + h]
    write_pdf(sider, os.path.join(OUT, REF + "_tegning.pdf"))
    with open(os.path.join(OUT, "udsnit.json"), "w", encoding="utf-8") as fh:
        json.dump(udsnit, fh)
    with open(os.path.join(OUT, REF + "_kilder.json"), "w", encoding="utf-8") as fh:
        json.dump(dict(ref=REF, parametre={k: dict(vaerdi=v[0], kilde=v[1], hvad=v[2]) for k, v in PARAMETRE.items()},
                       stykliste=stykliste(m, "da"), problemer=fejl), fh, ensure_ascii=False, indent=1)
    print(f"[locker] faerdig paa {(datetime.datetime.now() - t0).total_seconds():.0f} s -> {OUT}")


if not getattr(builtins, "_PROCES_LOCKER_RAN", False):
    builtins._PROCES_LOCKER_RAN = True
    main()
