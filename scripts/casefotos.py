"""Fremkalder casefotoene (public/billeder/morkhoj og sundby): retter lodrette linjer op som en ren kameradrejning, hvidbalance,
lys, mætning, støj og skarphed. Intet males til, fjernes eller genereres: alt i billedet er det, kameraet så. Derfor må de
stadig hedde "Foto fra leverancen". Eneste undtagelse: navne på skilte ("skilte" i casefotos.json) bliver til blankt papir.

  python scripts/casefotos.py            alle billeder i scripts/casefotos.json
  python scripts/casefotos.py sundby/08  kun dem, der passer

Originalen læses altid fra git (kilde i casefotos.json), så et billede aldrig fremkaldes oven på sig selv. Nye fotos: læg
originalen i mappen, commit den, skriv den ind i casefotos.json med sin egen "kilde", og kør. Kræver opencv-python og numpy."""
import sys, json, math, os, subprocess
import cv2, numpy as np
from concurrent.futures import ProcessPoolExecutor

ROD = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def laes(kilde, navn):
    raa = subprocess.run(["git", "-C", ROD, "show", f"{kilde}:public/billeder/{navn}"], capture_output=True, check=True).stdout
    return cv2.imdecode(np.frombuffer(raa, np.uint8), cv2.IMREAD_COLOR)

def linjer(g):
    h, w = g.shape; s = 1000 / max(h, w)
    l = cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD).detect(cv2.resize(g, None, fx=s, fy=s))[0]
    return np.zeros((0, 4)) if l is None else l.reshape(-1, 4) / s

def op_ret(im, f=0.76, maks=14):
    """Find de lodrette linjers forsvindingspunkt (RANSAC) og drej kameraet, så lodret er lodret."""
    h, w = im.shape[:2]; F = f * max(w, h); K = np.array([[F, 0, w / 2], [0, F, h / 2], [0, 0, 1.0]]); Ki = np.linalg.inv(K)
    L = linjer(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)); d = L[:, 2:] - L[:, :2]; ln = np.hypot(*d.T)
    v = np.degrees(np.arctan2(np.abs(d[:, 0]), np.abs(d[:, 1])))
    m = (v < 28) & (ln > 0.045 * max(h, w)); L, ln = L[m], ln[m]
    if len(L) < 6: return im, None
    p = np.c_[L[:, :2], np.ones(len(L))] @ Ki.T; q = np.c_[L[:, 2:], np.ones(len(L))] @ Ki.T
    n = np.cross(p, q); n /= np.linalg.norm(n, axis=1, keepdims=True)
    rng = np.random.default_rng(1); bedst = (0, None)
    for _ in range(3000):
        i, j = rng.choice(len(n), 2, replace=False); u = np.cross(n[i], n[j]); nu = np.linalg.norm(u)
        if nu < 1e-6: continue
        u /= nu; u = u if u[1] > 0 else -u
        if math.degrees(math.acos(min(1, u[1]))) > maks * 1.6: continue
        ok = np.abs(n @ u) < 0.010; sc = ln[ok].sum()
        if sc > bedst[0]: bedst = (sc, ok)
    if bedst[1] is None: return im, None
    ok = bedst[1]; _, _, Vt = np.linalg.svd(n[ok] * ln[ok][:, None]); u = Vt[-1]; u = u if u[1] > 0 else -u
    vink = math.degrees(math.acos(min(1, u[1])))
    if vink > maks: a = math.radians(maks) / math.radians(vink); u = (1 - a) * np.array([0, 1, 0]) + a * u; u /= np.linalg.norm(u)
    y = np.array([0, 1.0, 0]); ax = np.cross(u, y); s = np.linalg.norm(ax); c = u @ y
    if s < 1e-6: return im, 0
    ax /= s; A = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); R = np.eye(3) + s * A + (1 - c) * A @ A
    H = K @ R @ Ki; hj = cv2.perspectiveTransform(np.float32([[[0, 0], [w, 0], [w, h], [0, h]]]), H)[0]
    # største udsnit med samme format inde i den drejede firkant
    pol = hj.astype(np.float32); best = None
    for cx in np.linspace(hj[:, 0].min(), hj[:, 0].max(), 41):
        for cy in np.linspace(hj[:, 1].min(), hj[:, 1].max(), 41):
            if cv2.pointPolygonTest(pol, (float(cx), float(cy)), False) < 0: continue
            lo, hi = 0, 1.6
            for _ in range(12):
                mid = (lo + hi) / 2; a, b = w * mid / 2, h * mid / 2
                if all(cv2.pointPolygonTest(pol, (float(cx + sx * a), float(cy + sy * b)), False) >= 0 for sx in (-1, 1) for sy in (-1, 1)): lo = mid
                else: hi = mid
            if best is None or lo > best[0]: best = (lo, cx, cy)
    sk, cx, cy = best; sk *= 0.998; T = np.array([[1 / sk, 0, -(cx - w * sk / 2) / sk], [0, 1 / sk, -(cy - h * sk / 2) / sk], [0, 0, 1]])
    return cv2.warpPerspective(im, T @ H, (w, h), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE), (round(vink, 1), round(sk, 2), int(ok.sum()))

def lin(x): return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
def srgb(x): x = np.clip(x, 0, None); return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)

def hvid(im, styrke, punkt=None):
    x = lin(im.astype(np.float32) / 255); h, w = x.shape[:2]
    if punkt:  # et sted i billedet, vi ved er hvidt eller gråt: [x0,y0,x1,y1] i brøkdele af det rettede billede
        a, b, c, d = punkt; ref = np.median(x[int(b * h):int(d * h), int(a * w):int(c * w)].reshape(-1, 3), 0)
    else:
        Y = x.mean(2); m = (Y > np.percentile(Y, 60)) & (im.max(2) < 250); ref = x[m].mean(0)
    g = ref.mean() / np.maximum(ref, 1e-4); return x * (g ** styrke), np.round(g ** styrke, 2)

def tone(x, median, hl, skygge, kontrast):
    Y = np.clip(x @ np.array([0.0722, 0.7152, 0.2126]), 1e-5, None); P = srgb(Y)
    # blødt lokalt lys: løft de mørke partier uden glorie (guided filter i stor skala)
    r = max(P.shape) // 14; I = P.astype(np.float32); k = (2 * r + 1,) * 2; bl = lambda z: cv2.blur(z, k)
    mI, mII = bl(I), bl(I * I); a = (mII - mI * mI) / (mII - mI * mI + 0.02); base = bl(a) * I + bl(mI - a * mI); det = I - base
    b2 = np.clip(base, 0, 1); b2 = b2 + skygge * b2 * (1 - b2) ** 3 * 2.2
    g = math.log(median) / math.log(np.clip(np.median(b2), .05, .95)); g = np.clip(g, .55, 1.35); b2 = b2 ** g
    b2 = np.where(b2 > 0.72, 0.72 + (1 - 0.72) * np.tanh((b2 - 0.72) / (1 - 0.72) * hl) / np.tanh(hl), b2)
    n = np.clip(b2 + det * kontrast, 0, 1); return x * (lin(n) / Y)[..., None]

def fra_front(im, o):
    """Set lige forfra: de fire hjørner af en flade, vi kender målene på (px i originalen), bliver et rektangel. Stadig kun et nyt kamerasted."""
    (b, h), (x, y), k = o["maal"], o["sted"], o["pxm"]; w, hh = o["laerred"]
    dst = np.float32([[x, y], [x + b * k, y], [x + b * k, y + h * k], [x, y + h * k]])
    return cv2.warpPerspective(im, cv2.getPerspectiveTransform(np.float32(o["hjoerner"]), dst), (w, hh), flags=cv2.INTER_LANCZOS4)

def rolig(im, lys=0.80, wb=0.55, jaevn=0.22, maet=0.96):
    """Rolig fremkaldelse: væggen næsten hvid, træet stadig varmt, hjørnerne løftet lidt, ingen udbrændte flader."""
    u = im.astype(np.float32) / 255; l = lin(u); lab = cv2.cvtColor(u, cv2.COLOR_BGR2Lab)
    v = np.median(l[(lab[..., 0] > 62) & (np.hypot(lab[..., 1], lab[..., 2]) < 12)], 0)
    l = l * (v.mean() / v) ** wb; l *= lys / np.percentile(l.mean(2), 97); l = l / (1 + np.maximum(l - .7, 0) * .9)
    lab = cv2.cvtColor(np.clip(srgb(l), 0, 1).astype(np.float32), cv2.COLOR_BGR2Lab); L = lab[..., 0] / 100
    L = np.clip(L + (.62 - cv2.GaussianBlur(L, (0, 0), 160)) * jaevn, 0, 1)
    L = L + .10 * (L - cv2.GaussianBlur(L, (0, 0), 40)) + .18 * (L - cv2.GaussianBlur(L, (0, 0), 1.3))
    lab[..., 0] = np.clip(L, 0, 1) * 100; lab[..., 1:] *= maet
    return (np.clip(cv2.cvtColor(lab, cv2.COLOR_Lab2BGR), 0, 1) * 255).round().astype(np.uint8)

def lampelys(im, punkt, wb=.42, lys=.80, orange=.42, skygge=.5):
    """Et rum i lampelys: hvidbalance efter et sted på væggen, og stikket tages ud af de lyse, orange flader. Skabene i skygge løftes."""
    l = lin(im.astype(np.float32) / 255); h, w = im.shape[:2]; a, b, c, d = punkt
    v = np.median(l[int(b * h):int(d * h), int(a * w):int(c * w)].reshape(-1, 3), 0); l = l * (v.mean() / v) ** wb
    l *= lys / np.percentile(l.mean(2), 95); l = l / (1 + np.maximum(l - .7, 0) * .9)
    lab = cv2.cvtColor(np.clip(srgb(l), 0, 1).astype(np.float32), cv2.COLOR_BGR2Lab); L = lab[..., 0]
    m = np.clip(1 - np.abs(np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) - 68) / 32, 0, 1) ** .6 * np.clip((L - 48) / 18, 0, 1)
    f = 1 - cv2.GaussianBlur(m.astype(np.float32), (0, 0), 3) * (1 - orange); lab[..., 1] *= f; lab[..., 2] *= f
    L = L / 100; L = L + skygge * L * np.clip(1 - L / .6, 0, 1); L = L + .10 * (L - cv2.GaussianBlur(L, (0, 0), 40)) + .15 * (L - cv2.GaussianBlur(L, (0, 0), 1.2))
    lab[..., 0] = np.clip(L, 0, 1) * 100
    return (np.clip(cv2.cvtColor(lab, cv2.COLOR_Lab2BGR), 0, 1) * 255).round().astype(np.uint8)

def blankt_skilt(y, felt):
    """Navne på børn vises aldrig: skriften på et papirskilt i feltet bliver til skiltets eget papir. felt = [x0,y0,x1,y1] i brøkdele."""
    h, w = y.shape[:2]; a, b, c, d = int(felt[0] * w), int(felt[1] * h), int(felt[2] * w), int(felt[3] * h); u = y[b:d, a:c].astype(np.float32)
    m = ((u[..., 0] > u[..., 2] - 12) & (u.mean(2) > 150)).astype(np.uint8); m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m); m = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8); m = cv2.erode(m, np.ones((3, 3), np.uint8))
    papir = (m > 0) & (u.mean(2) > np.percentile(u.mean(2)[m > 0], 45)); k = papir.astype(np.float32); s = (0, 0)
    fyld = cv2.GaussianBlur(u * k[..., None], s, 12) / np.maximum(cv2.GaussianBlur(k, s, 12), 1e-3)[..., None]
    v = cv2.GaussianBlur(m.astype(np.float32), s, .8)[..., None]; y[b:d, a:c] = np.clip(u * (1 - v) + fyld * v, 0, 255).astype(np.uint8); return y

def gem(y, o, info, g):
    for felt in o.get("skilte", []): y = blankt_skilt(y.copy(), felt)
    if o.get("snit"):
        a, b, c, d = o["snit"]; h, w = y.shape[:2]; y = y[int(b * h):int(d * h), int(a * w):int(c * w)]
    ud = os.path.join(o["ud"], o["navn"]); os.makedirs(os.path.dirname(ud), exist_ok=True)
    cv2.imencode(".jpg", y, [cv2.IMWRITE_JPEG_QUALITY, 88])[1].tofile(ud)
    return o["navn"], info, [float(v) for v in g], round(float(np.median(cv2.cvtColor(y, cv2.COLOR_BGR2GRAY))) / 255, 2), y.shape[:2]

def behandl(o):
    im = laes(o["kilde"], o["navn"]); info = None
    if o.get("lampe"): return gem(lampelys(im, **o["lampe"]), o, "lampelys", [1])
    if o.get("front"): return gem(rolig(fra_front(im, o["front"])), o, "lige forfra", [1])
    if o.get("ret", True): im, info = op_ret(im, maks=o.get("maks", 14))
    if o.get("ro"): return gem(rolig(im), o, info, [1])
    if o.get("stoej", 3): im = cv2.fastNlMeansDenoisingColored(im, None, o.get("stoej", 3), o.get("stoej", 3) + 2, 5, 15)
    x, g = hvid(im, o.get("hvid", 0.6), o.get("punkt"))
    x = tone(x, o.get("median", 0.55), o.get("hl", 1.2), o.get("skygge", 0.35), o.get("kontrast", 1.05))
    y = (np.clip(srgb(x), 0, 1) * 255).astype(np.uint8)
    lab = cv2.cvtColor(y, cv2.COLOR_BGR2LAB).astype(np.float32); lab[..., 1:] = (lab[..., 1:] - 128) * o.get("maet", 1.0) + 128
    L = lab[..., 0]; lab[..., 0] = L + 0.55 * (L - cv2.GaussianBlur(L, (0, 0), 1.2)); y = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
    if o.get("s"):  # blød S-kurve: lidt dybere skygger og klarere lyse flader
        l = lab[..., 0] / 255; lab[..., 0] = 255 * np.clip(l + o["s"] * np.sin((l - 0.5) * 2 * np.pi) / (2 * np.pi) * 1.0, 0, 1); y = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
    if o.get("cyan") is not None:  # dagslysets blå stik på gulv og vægge, i billeder uden blåt inventar
        hsv = cv2.cvtColor(y, cv2.COLOR_BGR2HSV).astype(np.float32); m = np.clip(1 - np.abs(hsv[..., 0] - 98) / 22, 0, 1); m = cv2.GaussianBlur(np.minimum(1, m * 1.6), (0, 0), 5)
        hsv[..., 1] *= 1 - m * (1 - o["cyan"]); y = cv2.cvtColor(np.clip(hsv, 0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR)
    return gem(y, o, info, g)

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8"); ops = json.load(open(os.path.join(ROD, "scripts", "casefotos.json"), encoding="utf-8")); kun = sys.argv[1:]
    job = [{**ops["alle"], **ops["grupper"].get(n.split("/")[0], {}), **o, "navn": n, "ud": os.path.join(ROD, "public", "billeder")}
           for n, o in ops["billeder"].items() if not kun or any(k in n for k in kun)]
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(behandl, job): print(*r)
