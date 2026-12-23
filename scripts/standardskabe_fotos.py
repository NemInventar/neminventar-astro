"""Produktfotos på hvid baggrund til /standardskabe/ (src/data/standardskabe.json): hvert skab åbnes i designeren fra en lokal
ni-apps-mappe, scenen tegnes på hvidt uden knapper, og billedet beskæres til et kvadrat med luft omkring (1200 x 1200).
Billederne er designerens egen 3D-tegning af præcis det skab, prisen gælder, ikke AI-billeder.

Kør: python scripts/standardskabe_fotos.py <ni-apps-mappe> [id ...] [--alle]   (uden --alle laves kun de manglende)
"""
import base64, functools, http.server, io, json, sys, threading
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter
from playwright.sync_api import sync_playwright

ROD = Path(__file__).resolve().parent.parent
arg = [a for a in sys.argv[1:] if not a.startswith("--")]
if not arg: sys.exit(__doc__)
UD = ROD / "public" / "billeder" / "standardskabe"; UD.mkdir(parents=True, exist_ok=True)
SKABE = [s for s in json.loads((ROD / "src/data/standardskabe.json").read_text(encoding="utf-8"))["skabe"]
         if (s["id"] in arg[1:] if arg[1:] else "--alle" in sys.argv or not (UD / f"{s['id']}.jpg").exists())]
class Stille(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Stille, directory=str(Path(arg[0]) / "public")))
threading.Thread(target=srv.serve_forever, daemon=True).start()
HVID = """(() => { const c = document.querySelector('#canvasWrap');
  document.querySelectorAll('body *').forEach((e) => { if (!e.contains(c) && !c.contains(e)) e.style.visibility = 'hidden'; });
  for (let e = c; e; e = e.parentElement) { e.style.setProperty('background', '#fff', 'important'); }
  const s = document.createElement('style'); s.textContent = '*::before,*::after{display:none!important}'; document.head.append(s); })()"""
fejl = 0
with sync_playwright() as p:
    br = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    ctx = br.new_context(viewport={"width": 1640, "height": 1100}, device_scale_factor=1.5)
    ctx.route("**/api/event", lambda r: r.abort())
    ctx.add_init_script("try { sessionStorage.setItem('rb-klar', '1') } catch (e) {}")
    for s in SKABE:
        t = base64.urlsafe_b64encode(json.dumps(s["st"], separators=(",", ":")).encode()).decode().rstrip("=")
        pg = ctx.new_page()
        pg.goto(f"http://127.0.0.1:{srv.server_port}/prisbog/designer/designer.html?p=locker&t={t}", wait_until="load")
        pg.wait_for_selector("body.ready", timeout=90000); pg.wait_for_timeout(2500)
        st = pg.evaluate("window.designer.tilstand")
        if any(st.get(k) != v for k, v in s["st"].items() if not isinstance(v, dict)):
            fejl += 1; print("FEJL", s["id"], "designeren tog ikke imod skabet"); pg.close(); continue
        pg.evaluate(HVID); pg.wait_for_timeout(300)
        im = Image.open(io.BytesIO(pg.screenshot(clip=pg.locator("#canvasWrap").bounding_box(), timeout=120000))).convert("RGB")
        # skabet er træ og farve, skyggen er grå: forskellen mellem kanalerne finder skabet, så det står midt i billedet
        r, g, b = im.split(); lys = ImageChops.lighter(ImageChops.lighter(r, g), b); mrk = ImageChops.darker(ImageChops.darker(r, g), b)
        maske = ImageChops.subtract(lys, mrk).point(lambda v: 255 if v > 18 else 0).filter(ImageFilter.MinFilter(5))
        x0, y0, x1, y1 = maske.getbbox()
        side = round(max(x1 - x0, y1 - y0) * 1.1); kv = Image.new("RGB", (side, side), "#fff")
        # rent hvidt gulv, og skyggen toner ud før kanten i stedet for at blive skåret over
        im = im.point(lambda v: min(255, round(v * 255 / 247)))
        kant = min(im.width, (x0 + x1) // 2 + side // 2); ton = Image.new("L", im.size, 0); bred = max(1, kant - x1)
        ton.paste(Image.linear_gradient("L").rotate(90).resize((bred, im.height)), (x1, 0))
        if kant < im.width: ton.paste(255, (kant, 0, im.width, im.height))
        im.paste("#fff", (0, 0), ton)
        cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
        kv.paste(im.crop((max(0, cx - side // 2), max(0, cy - side // 2), min(im.width, cx + side // 2), min(im.height, cy + side // 2))),
                 (max(0, side // 2 - cx), max(0, side // 2 - cy)))
        kv.resize((1200, 1200), Image.LANCZOS).save(UD / f"{s['id']}.jpg", "JPEG", quality=86, optimize=True, progressive=True)
        pg.close()
    br.close()
print(f"{len(SKABE) - fejl} fotos, {fejl} fejl"); sys.exit(1 if fejl else 0)
