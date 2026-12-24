"""Fotorealistiske renderinger af standardskabene på hvid baggrund (Joachim 23-12-2026: "vi skal da have renderinger også. Alle
de andre er 'rigtige' skabe"). Skabet bygges i Blender af designerens egne dele, så mål, antal rum, greb og låse er præcis dem,
prisen gælder, og træet er fotos af olieret fyr (designerens fotos/rubio). Det er en 3D-rendering, ikke et AI-billede.

pip install bpy pillow numpy
Kør: python scripts/standardskabe_render.py <ni-apps-mappe> [id ...] [--alle] [--ud <mappe>]   (uden --alle kun de manglende)
"""
import json, math, random, subprocess, sys, tempfile
from pathlib import Path
import bpy, numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
from PIL import Image

ROD = Path(__file__).resolve().parent.parent
a = sys.argv[1:]
if not a: sys.exit(__doc__)
UD = ROD / "public/billeder/standardskabe"
if "--ud" in a: i = a.index("--ud"); UD = Path(a[i + 1]); del a[i:i + 2]
UD.mkdir(parents=True, exist_ok=True)
ids = [x for x in a[1:] if not x.startswith("--")]
NI = Path(a[0]); FOTO = NI / "public/prisbog/designer/fotos/rubio"; TMP = Path(tempfile.mkdtemp())
SKABE = json.loads(subprocess.check_output(["node", str(ROD / "scripts/standardskabe_dele.mjs"), str(NI)]))
SKABE = [s for s in SKABE if (s["id"] in ids if ids else "--alle" in a or not (UD / f"{s['id']}.jpg").exists())]
PX, PRØVER = 1200, 28

# ---- træet: (foto med årerne, farven det skal have, hvor meget af fotoets kontrast der beholdes) ----
TRAE = {"natur": ("natur", "#E3BE8C", 0.9), "cotton-white": ("cotton-white", "#EEDCC4", 0.9), "fern": ("fern", "#445348", 0.75),
        "dark-roast": ("dark-roast", "#6B4E3E", 0.75), "blaa": ("fern", "#3B5F74", 0.5), "roedbrun": ("dark-roast", "#7C3627", 0.5),
        "birk": ("cotton-white", "#E7D3B4", 0.35)}   # birk: bænkens sæde, lysere og roligere årer end fyr
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.clip(v, 0, None) ** (1 / 2.4) - .055)
hexlin = lambda h: lin(np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255)
def gem(arr, navn):
    f = TMP / navn; Image.fromarray((np.clip(srgb(arr), 0, 1) * 255 + .5).astype(np.uint8)).save(f); return str(f)
def traefoto(k):
    foto, h, styrke = TRAE[k]
    im = Image.open(FOTO / f"fyr-{foto}-1000.jpg").convert("RGB"); b, hh = im.size; c = round(b * .03)
    v = lin(np.asarray(im.crop((c, c, b - c, hh - c)), float) / 255)
    # lyset i fotoet jævnes ud (store, bløde forskelle), så pladerne ikke får skygger fra fotostudiet
    m = v.mean((0, 1)); rel = (v / m) ** styrke
    if k in ("blaa", "roedbrun"): rel = np.repeat(rel.mean(2, keepdims=True), 3, 2)
    return gem(rel / rel.mean((0, 1)) * hexlin(h), f"{k}.png")
def kantfoto(k):
    """Krydsfinerens kant: ni lag, skiftevis på langs og på tværs, med tynde limfuger, i lågens farve."""
    rng = np.random.default_rng(4); H, W, n = 180, 1400, 9; ud = np.zeros((H, W, 3)); y0 = 0
    lang, endetrae = hexlin("#E2C093"), hexlin("#B98A5A")
    for i in range(n):
        y1 = round((i + 1) * H / n); korn = rng.normal(0, 1, (y1 - y0, W))
        glat = 60 if i % 2 == 0 else 5
        korn = np.apply_along_axis(lambda r: np.convolve(r, np.ones(glat) / glat, "same"), 1, korn) * math.sqrt(glat)
        ud[y0:y1] = (lang if i % 2 == 0 else endetrae) * (1 + .09 * korn[..., None]); ud[y1 - 2:y1] = hexlin("#7A5636"); y0 = y1
    if k != "natur":
        t = hexlin(TRAE[k][1]); lys = ud.mean(2, keepdims=True); ud = t * (lys / lys.mean()) ** .8
    return gem(ud, f"kant-{k}.png")

def nulstil():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def noder(navn):
    m = bpy.data.materials.new(navn)
    if not m.node_tree: m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links, next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
def traemat(navn, fil, ru, bump):
    m, n, l, b = noder(navn); t = n.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(fil); t.extension = "MIRROR"
    l.new(t.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = ru; b.inputs["Specular IOR Level"].default_value = .32
    bu = n.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = bump; bu.inputs["Distance"].default_value = .0006
    l.new(t.outputs["Color"], bu.inputs["Height"]); l.new(bu.outputs["Normal"], b.inputs["Normal"]); return m
def enkelt(navn, farve, metal, ru):
    m, n, l, b = noder(navn); b.inputs["Base Color"].default_value = (*farve, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = ru; return m

BRED, LANG = .53, 1.35      # et træfoto dækker 53 cm på tværs af årerne og 135 cm langs dem (fotoet spejles, når pladen er større)
def plade(d, flade, kant, rng):
    """En plade med rigtige kanter: de to store flader får årer i pladens retning, de fire smalle krydsfinerkanten."""
    s, p = d["str"], d["pos"]; h = [v / 2 for v in s]; tyk = s.index(min(s)); klods = d["type"] == "sokkel"
    aare = "xyz".index(d.get("aare") or "y"); vend = rng.choice((-1, 1))
    tv = [s[k] for k in range(3) if k != tyk and k != aare]; halv = min(.5, (tv[0] if tv else .5) / 2 / BRED)   # hele pladen inden for ét foto: ingen spejling midt på en låge
    fo = [rng.randrange(4) * 2 + rng.uniform(halv, 1 - halv), rng.uniform(0, 7)]
    v, f, uv, mi = [], [], [], []
    for akse in range(3):
        for side in (-1, 1):
            i, j = [k for k in range(3) if k != akse]; hj = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
            if (side > 0) == (akse == 1): hj = hj[::-1]
            nr = len(v); stor = akse == tyk or klods
            for q in hj:
                c = [0, 0, 0]; c[akse] = side * h[akse]; c[i] = q[0] * h[i]; c[j] = q[1] * h[j]
                v.append((c[0], -c[2], c[1]))
                if stor:
                    g = aare if aare != akse and not klods else (0 if akse != 0 else 2); t = i if g == j else j
                    uv.append((vend * c[t] / BRED + fo[0], c[g] / LANG + fo[1]))
                else:
                    langs = i if j == tyk else j; uv.append((c[langs] / .28 + fo[0], c[tyk] / s[tyk] + .5))
            f.append(tuple(range(nr, nr + 4))); mi.append(0 if stor else 1)
    me = bpy.data.meshes.new(d["id"]); me.from_pydata(v, [], f); me.materials.append(flade); me.materials.append(kant)
    lag = me.uv_layers.new(name="UV"); lag.data.foreach_set("uv", [x for q in f for n in q for x in uv[n]]); me.polygons.foreach_set("material_index", mi)
    o = bpy.data.objects.new(d["id"], me); o.location = (p[0], -p[2], p[1]); bpy.context.collection.objects.link(o)
    w = o.modifiers.new("svejs", "WELD"); w.merge_threshold = 1e-5
    return o
def brudt(o, bred=.0009):
    b = o.modifiers.new("kant", "BEVEL"); b.width = bred; b.segments = 2; b.limit_method = "ANGLE"; b.angle_limit = math.radians(50); b.harden_normals = False
def fraesning(laage, d, mat, huller=None):
    """Grebet: en aflang fræsning gennem lågen med runde ender, 18 x 120 mm — og de borede huller, hvis lågen har dem."""
    b, h = d["str"][0], d["str"][1]; r = b / 2; n = 20
    pr = [(r * math.cos(t), h / 2 - r + r * math.sin(t)) for t in [math.pi * i / n for i in range(n + 1)]]
    pr += [(-x, -y) for x, y in pr]; N = len(pr); v = [(x, y0, z) for y0 in (-.03, .03) for x, z in pr]
    f = [tuple(range(N)), tuple(range(2 * N - 1, N - 1, -1))] + [(i, i + N, (i + 1) % N + N, (i + 1) % N) for i in range(N)]
    dx, dz = laage.location.x - d["pos"][0], laage.location.z - d["pos"][1]; K = 20
    for hx, hz in (huller or {}).get("centre", []):
        n0, rr = len(v), huller["d"] / 2; ring = [(dx + hx + rr * math.cos(2 * math.pi * i / K), dz + hz + rr * math.sin(2 * math.pi * i / K)) for i in range(K)]
        v += [(x, y0, z) for y0 in (-.03, .03) for x, z in ring]
        f += [tuple(range(n0, n0 + K)), tuple(range(n0 + 2 * K - 1, n0 + K - 1, -1))] + [(n0 + i, n0 + i + K, n0 + (i + 1) % K + K, n0 + (i + 1) % K) for i in range(K)]
    me = bpy.data.meshes.new("skaer"); me.from_pydata(v, [], f); me.materials.append(mat); me.uv_layers.new(name="UV")
    o = bpy.data.objects.new("skaer", me); o.location = (d["pos"][0], laage.location.y, d["pos"][1]); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT"); o.hide_render = True; o.hide_viewport = False
    m = laage.modifiers.new("greb", "BOOLEAN"); m.object = o; m.operation = "DIFFERENCE"; m.solver = "EXACT"; m.material_mode = "TRANSFER"; return o
def laas(d, metal, sort):
    x, y, z = d["pos"]; foran = -(z - d["str"][2] / 2)
    def cyl(r, dyb, yy, mat, bev):
        bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=dyb, location=(x, yy, y), rotation=(math.pi / 2, 0, 0))
        o = bpy.context.object; o.data.materials.append(mat); brudt(o, bev)
        for q in o.data.polygons: q.use_smooth = len(q.vertices) == 4
    cyl(.0105, .004, foran - .002, metal, .0008); cyl(.0078, .0056, foran - .0028, metal, .0005)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, foran - .0056, y)); o = bpy.context.object; o.scale = (.0014, .0006, .0078); o.data.materials.append(sort)

def lys(navn, sted, maal, str_, styrke, farve=(1, 1, 1)):
    l = bpy.data.lights.new(navn, "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y = str_; l.energy = styrke; l.color = farve
    o = bpy.data.objects.new(navn, l); o.location = sted; o.rotation_euler = (Vector(maal) - Vector(sted)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o)

FOTOS = {k: (traefoto(k), kantfoto(k)) for k in TRAE}
def stoerrelse(liste):
    """Alle farver af én størrelse: samme scene, årer, lys og skygge — kun lågernes træ skiftes."""
    nulstil(); s0 = liste[0]; rng = random.Random(s0["id"].rsplit("-", 1)[0]); sc = bpy.context.scene
    fl = {k: (traemat(f"flade-{k}", FOTOS[k][0], .5, .25), traemat(f"kant-{k}", FOTOS[k][1], .62, .15), enkelt(f"greb-{k}", hexlin(TRAE[k][1]) * .8, 0, .6)) for k in {"natur", "birk"} | {s["kuloer"] for s in liste}}
    metal, sort = enkelt("metal", (.62, .61, .59), 1, .24), enkelt("sort", (.01, .01, .01), 0, .6)
    laager = {}; alle = []; skaer = []; hul = {d["id"]: d.get("huller") for d in s0["dele"]}
    for d in s0["dele"]:
        if d["type"] in ("plade", "sokkel", "laage"):
            o = plade(d, *fl["birk" if d["materiale"] == "lys" else "natur"][:2], rng); alle.append(o)
            if d["type"] == "laage": laager[d["id"]] = o
    for d in s0["dele"]:
        if d["type"] == "hul": lid = d["id"].replace("greb-", "laage-"); skaer.append(fraesning(laager[lid], d, fl["natur"][2], hul.get(lid)))
        if d["type"] == "laas": laas(d, metal, sort)
    for o in alle: brudt(o)
    ting = [o for o in bpy.context.collection.objects if o.type == "MESH" and o not in skaer]
    bpy.ops.mesh.primitive_plane_add(size=30); gulv = bpy.context.object; gulv.is_shadow_catcher = True
    # ---- lys og kamera som i et produktstudie: stort blødt lys fra venstre, lidt fra højre og oppefra ----
    w = bpy.data.worlds.new("w"); sc.world = w
    if not w.node_tree: w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = .52
    lys("noegle", (-2.6, -3.6, 2.9), (0, 0, .85), (2.6, 2.8), 98, (1, .985, .96)); lys("fyld", (3.8, -1.6, 1.8), (0, 0, 1), (1.8, 2.6), 38); lys("top", (0, -.4, 4.2), (0, 0, 0), (3, 2), 45)
    cam = bpy.data.cameras.new("k"); ko = bpy.data.objects.new("k", cam); bpy.context.collection.objects.link(ko); sc.camera = ko
    v, afst = math.radians(27), 6.2; ko.location = (math.sin(v) * afst, -math.cos(v) * afst, 1.28); ko.rotation_euler = (math.pi / 2, 0, v)   # vandret kamera: lodrette linjer er lodrette
    sc.render.resolution_x = sc.render.resolution_y = PX; cam.lens = 90; bpy.context.view_layer.update()
    pk = [world_to_camera_view(sc, ko, o.matrix_world @ Vector(c)) for o in alle for c in o.bound_box]
    x0, x1, y0, y1 = min(p.x for p in pk), max(p.x for p in pk), min(p.y for p in pk), max(p.y for p in pk)
    z = .88 / max(x1 - x0, y1 - y0); cam.lens *= z; cam.shift_x = ((x0 + x1) / 2 - .5) * z; cam.shift_y = ((y0 + y1) / 2 - .5) * z
    sc.render.engine = "CYCLES"; c = sc.cycles; c.device = "CPU"; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.max_bounces = 6; sc.render.film_transparent = True; sc.render.use_persistent_data = True
    sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; fil = TMP / "r.png"; sc.render.filepath = str(fil)
    def tag(prøver): c.samples = prøver; bpy.ops.render.render(write_still=True); return np.asarray(Image.open(fil), float)
    # skyggen alene (skabet kaster den, men ses ikke): det yderste slør fjernes, og den toner blødt ud mod kanten, så baggrunden er helt hvid
    for o in ting: o.visible_camera = False
    al = np.clip((tag(20)[..., 3] / 255 - .09) / .91, 0, 1); q = np.arange(PX)
    t = np.clip(np.minimum(q, PX - 1 - q) / (PX * .24), 0, 1); kt = t * t * (3 - 2 * t); lod = np.clip((PX - 1 - q) / (PX * .04), 0, 1)
    bund = np.repeat(255 * (1 - al * kt[None, :] * lod[:, None])[..., None], 3, 2)
    for o in ting: o.visible_camera = True
    gulv.visible_camera = False
    # første farve er hele skabet; i de andre skiftes kun lågerne, så kun feltet om dem regnes igen
    lp = [world_to_camera_view(sc, ko, o.matrix_world @ Vector(c)) for o in laager.values() for c in o.bound_box]; hel = None
    for s in liste:
        for o in laager.values(): o.data.materials[0], o.data.materials[1] = fl[s["kuloer"]][:2]
        for o in skaer: o.data.materials[0] = fl[s["kuloer"]][2]
        if hel is not None:
            sc.render.use_border = True; m = 6 / PX
            sc.render.border_min_x, sc.render.border_max_x = max(0, min(p.x for p in lp) - m), min(1, max(p.x for p in lp) + m)
            sc.render.border_min_y, sc.render.border_max_y = max(0, min(p.y for p in lp) - m), min(1, max(p.y for p in lp) + m)
        r = tag(PRØVER); a_ = r[..., 3:] / 255
        if hel is None: hel = r
        else:   # uden for lågernes felt: den første farves billede (kanten ligger på skabets egen fyr, og overgangen udjævnes over 4 px)
            x0b, x1b = round(sc.render.border_min_x * PX), round(sc.render.border_max_x * PX); y0b, y1b = PX - round(sc.render.border_max_y * PX), PX - round(sc.render.border_min_y * PX)
            q = np.arange(PX); vx = np.clip(np.minimum(q - x0b - 1, x1b - 2 - q) / 4, 0, 1); vy = np.clip(np.minimum(q - y0b - 1, y1b - 2 - q) / 4, 0, 1)
            w_ = np.minimum.outer(vy, vx)[..., None]; r = r * w_ + hel * (1 - w_); a_ = r[..., 3:] / 255
        Image.fromarray(np.clip(r[..., :3] * a_ + bund * (1 - a_) + .5, 0, 255).astype(np.uint8)).save(UD / f"{s['id']}.jpg", "JPEG", quality=90, optimize=True, progressive=True)
        print("render", s["id"], flush=True)

grupper = {}
for s in SKABE: grupper.setdefault(s["id"].rsplit("-", 1)[0], []).append(s)
for g in grupper.values(): stoerrelse(g)
print(f"{len(SKABE)} renderinger")
