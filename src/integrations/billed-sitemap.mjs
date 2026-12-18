// Billed-sitemap (12-12-2026): hver side i sitemap-0.xml får <image:image><image:loc> for sidens indholdsbilleder, så Google
// Billeder finder dem og deres beskrivende filnavne (se lokale-billeder.mjs). Køres efter at siderne er omskrevet til /_b/.
// @astrojs/sitemap kender ikke billederne (de står først i den renderede HTML), så filen rettes her.
//
// Indholdsbillede = <img src="…/_b/…">. Ét pr. kilde-id pr. side: den bredeste variant (srcset-varianter og små
// miniaturer af samme billede tæller ikke dobbelt). Højst 1000 pr. side (Googles grænse).
import { promises as fs } from 'node:fs';
import path from 'node:path';

const MAPPE = '_b';
const MAX_PR_SIDE = 1000;
const IMG_RE = /<img\b[^>]*?\ssrc=(?:"([^"]*)"|'([^']*)')/gi;

/** Billederne på en side: [{ url, bredde }] — ét pr. kilde-id, bredeste variant, i rækkefølgen de står. */
export function billederPaaSide(html, site, base = '/') {
  const rod = new URL(base.endsWith('/') ? base : base + '/', site);
  const pr = new Map(); // kilde-id → { url, bredde }
  for (const m of html.matchAll(IMG_RE)) {
    const src = m[1] ?? m[2];
    let u;
    try { u = new URL(src, rod); } catch { continue; }
    if (u.origin !== rod.origin || !u.pathname.startsWith(`${rod.pathname}${MAPPE}/`)) continue;
    const navn = path.posix.basename(u.pathname);
    const id = navn.match(/-([0-9a-f]{8})-(w\d+|x|orig)(?:-[0-9a-f]{6})?\.[a-z0-9]+$/);
    const nøgle = id ? id[1] : navn;
    const bredde = id?.[2]?.startsWith('w') ? Number(id[2].slice(1)) : 0;
    const g = pr.get(nøgle);
    if (!g || bredde > g.bredde) pr.set(nøgle, { url: u.href, bredde, ext: path.posix.extname(navn) });
  }
  // Den største udgave, siden selv henviser til (18-12-2026): srcset, data-stor og data-lb (klik for stort billede) peger på
  // w1600, mens <img src> er w600. Google Billeder foretrækker store billeder, så sitemappet nævner den bredeste udgave af
  // samme billede i samme format. Kun billeder, der også står som <img> på siden, og kun adresser i sidens egen /_b/.
  const stiRe = new RegExp(`(?:${rod.origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})?${rod.pathname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${MAPPE}/[A-Za-z0-9_.~%-]+-([0-9a-f]{8})-w(\\d+)(?:-[0-9a-f]{6})?(\\.[a-z0-9]+)`, 'g');
  for (const m of html.matchAll(stiRe)) {
    const g = pr.get(m[1]);
    const bredde = Number(m[2]);
    if (!g || m[3] !== g.ext || bredde <= g.bredde) continue;
    // adressen skal stå for sig selv (ikke som del af et andet domænes URL)
    const foer = html.slice(Math.max(0, m.index - 1), m.index);
    if (/[A-Za-z0-9_.~%-]/.test(foer)) continue;
    g.url = new URL(m[0], rod).href; g.bredde = bredde;
  }
  return [...pr.values()].map(({ url, bredde }) => ({ url, bredde }));
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Sætter image:image ind i hver <url> i dist/sitemap-N.xml. Returnerer { filer, sider, billeder }. */
export async function tilfoejBilledSitemap({ dist, site, base = '/' }) {
  const ud = { filer: 0, sider: 0, billeder: 0 };
  let filer;
  try { filer = (await fs.readdir(dist)).filter((f) => /^sitemap-\d+\.xml$/.test(f)); } catch { return ud; }
  const rod = new URL(base.endsWith('/') ? base : base + '/', site);
  for (const fil of filer) {
    const sti = path.join(dist, fil);
    let xml = await fs.readFile(sti, 'utf8');
    if (!xml.includes('xmlns:image=')) xml = xml.replace('<urlset ', '<urlset xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" ');
    const blokke = [...xml.matchAll(/<url>[\s\S]*?<\/url>/g)];
    let ny = '', sidst = 0;
    for (const b of blokke) {
      ny += xml.slice(sidst, b.index);
      sidst = b.index + b[0].length;
      const loc = b[0].match(/<loc>([^<]+)<\/loc>/)?.[1];
      let blok = b[0];
      if (loc) {
        const u = new URL(loc.replace(/&amp;/g, '&'));
        let rel = decodeURIComponent(u.pathname).slice(rod.pathname.length);
        rel = rel.endsWith('/') || rel === '' ? rel + 'index.html' : rel.endsWith('.html') ? rel : rel + '/index.html';
        let html = null;
        try { html = await fs.readFile(path.join(dist, rel), 'utf8'); } catch { /* ingen HTML-side bag adressen */ }
        const bil = html ? billederPaaSide(html, site, base).slice(0, MAX_PR_SIDE) : [];
        if (bil.length) {
          blok = blok.replace('</url>', bil.map((x) => `<image:image><image:loc>${esc(x.url)}</image:loc></image:image>`).join('') + '</url>');
          ud.sider++; ud.billeder += bil.length;
        }
      }
      ny += blok;
    }
    ny += xml.slice(sidst);
    await fs.writeFile(sti, ny);
    ud.filer++;
  }
  return ud;
}
