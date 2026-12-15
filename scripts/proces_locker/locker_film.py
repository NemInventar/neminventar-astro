# -*- coding: utf-8 -*-
"""
3D-film af lockeren til hjemmesidens trin 1 ("Tegnet i 3D"). Laeser STL-delene og manifest.json fra locker_model.py,
saa filmen viser praecis den model, tegningen er trukket ud af.

    blender -b -noaudio --python scripts/proces_locker/locker_film.py -- <udmappe> [stills|final]

  stills : PNG af fire frames til kontrol (hurtig)
  final  : locker_3d.mp4 (720 x 900, 4:5 som kortet, 8 s, looper soemloest) + locker_3d_frame1.png (plakaten)

Kameraet svinger roligt foran lockeren, og den hoeje laage i venstre fag aabner og lukker, saa hattehylden ses.
"""
import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "C:/tmp/proces_locker"
MODE = argv[1] if len(argv) > 1 else "stills"
MAN = json.load(open(os.path.join(OUT, "manifest.json"), encoding="utf-8"))
MM = 0.001
FPS, SEK = 24, 8
N = FPS * SEK                                  # 192 frames; frame N+1 = frame 1, saa loopet er soemloest
AABEN = "laage_1n"                             # laagen der aabner

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def srgb(r, g, b):
    f = lambda c: (c / 255.0) / 12.92 if c / 255.0 <= 0.04045 else ((c / 255.0 + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), 1.0)


# ----------------------------------------------------------------------------- materialer
def mat_trae(akse):
    """Roedbrun olieret krydsfiner. Aarerne foelger delens lange retning (baand langs 'akse')."""
    m = bpy.data.materials.new(f"Trae_{akse}")
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = akse
    wave.inputs["Scale"].default_value = 14.0
    wave.inputs["Distortion"].default_value = 3.0
    wave.inputs["Detail"].default_value = 2.0
    wave.inputs["Detail Scale"].default_value = 1.0
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 18.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = srgb(130, 45, 48)          # roedbrun olie, lys aare (laagen paa foto 35)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = srgb(108, 36, 40)          # moerk aare, svag kontrast som olieret krydsfiner
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "FLOAT"
    mix.inputs[0].default_value = 0.35
    nt.links.new(tc.outputs["Object"], wave.inputs["Vector"])
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(wave.outputs["Fac"], mix.inputs[2])
    nt.links.new(noise.outputs["Fac"], mix.inputs[3])
    nt.links.new(mix.outputs[0], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.62
    return m


def mat_flad(navn, rgb, rough, metal=0.0):
    m = bpy.data.materials.new(navn)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


TRAE = {a: mat_trae(a) for a in ("X", "Y", "Z")}
LAAS = mat_flad("Kodelaas", srgb(28, 28, 30), 0.38)
STAAL = mat_flad("Haengsel", srgb(200, 198, 192), 0.32, 1.0)
BAGGRUND = srgb(226, 222, 214)

# ----------------------------------------------------------------------------- dele
obj = {}
for d in MAN["dele"]:
    bpy.ops.wm.stl_import(filepath=d["file"], global_scale=MM)
    o = bpy.context.selected_objects[0]
    o.name = d["name"]
    if any(abs(s - 1.0) > 1e-9 for s in o.scale):      # importen kan saette skalaen paa objektet: brug meter i meshen
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for p in o.data.polygons:
        p.use_smooth = False
    if d["mat"] == "beslag":
        o.data.materials.append(LAAS if d["name"].startswith("laas") else STAAL)
        if d["name"].startswith("haengsel"):
            for p in o.data.polygons:
                p.use_smooth = True
    else:
        bb = [Vector(v) for v in o.bound_box]
        ext = [max(v[i] for v in bb) - min(v[i] for v in bb) for i in range(3)]
        tyk = ext.index(min(ext))
        rest = [i for i in range(3) if i != tyk]
        lang = max(rest, key=lambda i: ext[i])
        tvaers = [i for i in rest if i != lang][0]          # aarerne loeber langs 'lang', baandene skifter langs 'tvaers'
        o.data.materials.append(TRAE["XYZ"[tvaers]])
    obj[d["name"]] = (o, d)

# laagen + dens laas haenger paa et omdrejningspunkt i haengselaksen
piv = next(d["pivot"] for o, d in obj.values() if d["anim"] == AABEN)
hinge = bpy.data.objects.new("Haengselakse", None)
scene.collection.objects.link(hinge)
hinge.location = (piv[0] * MM, piv[1] * MM, 0)
for o, d in obj.values():
    if d["anim"] == AABEN:
        o.parent = hinge
        o.matrix_parent_inverse = Matrix.Translation(-hinge.location)   # delene ligger i verdenskoordinater


def ease(t):
    return t * t * (3 - 2 * t)


def laage_vinkel(f):
    """Grader. Lukket 0-1,5 s, aabner til 1,5-2,9 s, aaben til 5,0 s, lukker til 6,4 s."""
    t = (f - 1) / FPS
    if t < 1.5:
        return 0.0
    if t < 2.9:
        return 100.0 * ease((t - 1.5) / 1.4)
    if t < 5.0:
        return 100.0
    if t < 6.4:
        return 100.0 * (1 - ease((t - 5.0) / 1.4))
    return 0.0


for f in range(1, N + 2):
    hinge.rotation_euler = (0, 0, math.radians(laage_vinkel(f)))
    hinge.keyframe_insert("rotation_euler", index=2, frame=f)

# ----------------------------------------------------------------------------- gulv, lys, verden
bx0, by0, bz0, bx1, by1, bz1 = [v * MM for v in MAN["bbox"]]
cx, cy, cz = (bx0 + bx1) / 2, (by0 + by1) / 2, (bz1) * 0.48
# cyklorama: gulv der bukker op i en bagvaeg, saa der ingen horisont er
prof = [(y, 0.0) for y in (-6.0, -2.0, 0.0, by1 + 0.5)]
rc, y0c = 0.9, by1 + 0.5
prof += [(y0c + rc * math.sin(a), rc - rc * math.cos(a)) for a in [math.pi / 2 * i / 12 for i in range(1, 13)]]
prof += [(y0c + rc, 6.0)]
mesh = bpy.data.meshes.new("Cyklorama")
W2 = 9.0
verts = [(cx + sx, y, z) for (y, z) in prof for sx in (-W2, W2)]
faces = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)]
mesh.from_pydata(verts, [], faces)
mesh.update()
gulv = bpy.data.objects.new("Cyklorama", mesh)
scene.collection.objects.link(gulv)
for p in mesh.polygons:
    p.use_smooth = True
gm = mat_flad("Gulv", BAGGRUND, 0.95)
gb = gm.node_tree.nodes["Principled BSDF"]
gb.inputs["Emission Color"].default_value = BAGGRUND           # svag egenlys: jaevn baggrund, skyggen bliver
gb.inputs["Emission Strength"].default_value = 0.35
gulv.data.materials.append(gm)

world = bpy.data.worlds.new("Studie")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = BAGGRUND
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.4


def lys(navn, loc, energi, stoerrelse, mål):
    l = bpy.data.lights.new(navn, "AREA")
    l.energy = energi
    l.size = stoerrelse
    o = bpy.data.objects.new(navn, l)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(mål) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


tgt = (cx, cy, cz)
lys("Hoved", (cx - 2.2, cy - 2.6, 2.9), 260, 1.1, tgt)
lys("Fyld", (cx + 2.6, cy - 1.8, 1.6), 80, 2.5, tgt)
lys("Top", (cx, cy + 0.4, 3.4), 70, 1.5, tgt)

# ----------------------------------------------------------------------------- kamera
cam_data = bpy.data.cameras.new("Kamera")
cam_data.lens = 50
cam = bpy.data.objects.new("Kamera", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
R, HOEJDE = 3.7, 1.35
PHI0, A = -18.0, 34.0
for f in range(1, N + 2):
    phi = math.radians(PHI0 + A * math.sin(2 * math.pi * (f - 1) / N))
    cam.location = (cx + R * math.sin(phi), cy - R * math.cos(phi), HOEJDE)
    cam.rotation_euler = (Vector(tgt) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.keyframe_insert("location", frame=f)
    cam.keyframe_insert("rotation_euler", frame=f)
for o in (cam, hinge):
    if o.animation_data and o.animation_data.action:
        for fc in getattr(o.animation_data.action, "fcurves", []):
            for k in fc.keyframe_points:
                k.interpolation = "LINEAR"

# ----------------------------------------------------------------------------- render
for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
    try:
        scene.render.engine = eng
        break
    except TypeError:
        continue
ee = scene.eevee
if hasattr(ee, "taa_render_samples"):
    ee.taa_render_samples = 32
for attr, val in (("use_raytracing", True), ("use_shadows", True), ("use_gtao", True), ("shadow_ray_count", 2)):
    if hasattr(ee, attr):
        setattr(ee, attr, val)
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.view_settings.exposure = 0.0
r = scene.render
r.resolution_x, r.resolution_y, r.resolution_percentage = 720, 900, 100
r.fps = FPS
scene.frame_start, scene.frame_end = 1, N
# tynde konturer: det skal ligne en model, ikke et foto
r.use_freestyle = True
r.line_thickness_mode = "ABSOLUTE"
r.line_thickness = 0.9
vl = scene.view_layers[0]
ls = vl.freestyle_settings.linesets[0] if vl.freestyle_settings.linesets else vl.freestyle_settings.linesets.new("Linjer")
ls.select_by_visibility = True
ls.select_silhouette = True
ls.select_border = True
ls.select_crease = True
if ls.linestyle is None:
    ls.linestyle = bpy.data.linestyles.new("Linjestil")
ls.linestyle.color = (0.16, 0.06, 0.06)
ls.linestyle.alpha = 0.7
ls.linestyle.thickness = 0.9
# cykloramaen faar ingen streger (kun lockeren er tegnet)
ls.select_by_collection = True
ls.collection_negation = "EXCLUSIVE"
bag = bpy.data.collections.new("Studie")
scene.collection.children.link(bag)
scene.collection.objects.unlink(gulv)
bag.objects.link(gulv)
ls.collection = bag

if MODE == "stills":
    r.image_settings.file_format = "PNG"
    for f in (1, 30, 70, 110, 150):
        scene.frame_set(f)
        r.filepath = os.path.join(OUT, f"film_still_{f:03d}.png")
        bpy.ops.render.render(write_still=True)
else:
    scene.frame_set(1)
    r.image_settings.file_format = "PNG"
    r.filepath = os.path.join(OUT, "locker_3d_frame1.png")
    bpy.ops.render.render(write_still=True)
    r.image_settings.file_format = "FFMPEG"
    r.ffmpeg.format = "MPEG4"
    r.ffmpeg.codec = "H264"
    r.ffmpeg.constant_rate_factor = "MEDIUM"
    r.ffmpeg.ffmpeg_preset = "GOOD"
    r.ffmpeg.gopsize = 24
    r.ffmpeg.audio_codec = "NONE"
    r.filepath = os.path.join(OUT, "locker_3d.mp4")
    bpy.ops.render.render(animation=True)
print("[film] faerdig", MODE, OUT)
