// <lastmod> i sitemappet: den dag, sidens indhold sidst blev ændret (31-12-2026).
//
// Bing bruger lastmod til at vælge, hvilke sider der hentes igen, og ser bort fra datoen, når alle sider har samme dato
// eller får byggets dato hver gang (blogs.bing.com, februar 2023 og juli 2025). Sitet bygges op til 24 gange om dagen, så
// datoen skal følge indholdet og ikke bygget:
//   1. Hver side i sitemappet får et fingeraftryk af titel, beskrivelse, tekst, alt-tekster og billeder. Topmenu, footer,
//      scripts, klasser og filnavnenes bredde tæller ikke med.
//   2. Aftrykket holdes op mod det forrige i det udgivne sites /sitemap-datoer.json. Samme aftryk beholder sin dato, et nyt får nu.
//   3. Første gang er der intet at holde op mod. Så bruges den dato, siden selv oplyser (dateModified i de strukturerede data),
//      og de øvrige står uden lastmod, til de ændres. En dato, vi ikke kender, skrives ikke.
// Filen lægges på sitet igen med { bygget, sider: { "/lockers/": [aftryk, dato] }, vaek: ["/side/", …] }.
// scripts/indexnow-aendrede.mjs læser den efter udgivelsen og sender de ændrede sider til IndexNow (Bing m.fl.).
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const FIL = 'sitemap-datoer.json';
const UDGIVET = `https://neminventar.dk/${FIL}`;

/** Fingeraftrykket af det, en læser eller en søgemaskine får ud af siden. */
export function fingeraftryk(html) {
  const hoved = [html.match(/<title>([\s\S]*?)<\/title>/)?.[1], html.match(/<meta name="description" content="([^"]*)"/)?.[1]];
  let krop = html.slice(Math.max(0, html.indexOf('<body')));
  const nav = krop.indexOf('</nav>'), fod = krop.lastIndexOf('<footer');
  if (nav > 0) krop = krop.slice(nav + 6, fod > nav ? fod : undefined);
  krop = krop.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
  const billeder = [...krop.matchAll(/<img\b[^>]*>/gi)].map(([t]) => {
    const src = t.match(/\ssrc="([^"?]*)/)?.[1] ?? '', alt = t.match(/\salt="([^"]*)"/)?.[1] ?? '';
    return `${src.match(/-([0-9a-f]{8})-(?:w\d+|x|orig)/)?.[1] ?? path.posix.basename(src)}|${alt}`;
  });
  const tekst = krop.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return createHash('sha1').update(JSON.stringify([hoved, tekst, billeder])).digest('hex').slice(0, 12);
}

/** Datoen for en side: samme aftryk beholder sin dato, et ændret får nu, og uden forrige udgave bruges sidens egen dato. */
export function datoFor(aftryk, forrige, { foerste, egen, nu }) {
  if (forrige) return forrige[0] === aftryk ? forrige[1] ?? null : nu;
  return foerste ? egen ?? null : nu;
}

/** Sætter <lastmod> efter <loc> i hver <url>. datoer: Map adresse → dato eller null. */
export const saetLastmod = (xml, datoer) => xml.replace(/<url><loc>([^<]+)<\/loc>/g, (hel, loc) => {
  const d = datoer.get(loc);
  return d ? `${hel}<lastmod>${d}</lastmod>` : hel;
});

async function hentForrige({ url, kopi, log }) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15_000), cache: 'no-store' });
    if (r.status === 404) return null;   // første gang
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } catch (e) {
    try {
      const j = JSON.parse(await fs.readFile(kopi, 'utf8'));
      log.warn(`sitemap-datoer: kunne ikke hente ${url} (${e?.message ?? e}), bruger kopien fra sidste build`);
      return j;
    } catch { throw new Error(`hverken ${url} (${e?.message ?? e}) eller en kopi`); }
  }
}

export async function datoer({ dist, site, forrige, nu = new Date().toISOString() }) {
  const foerste = !forrige?.sider, sider = {}, adresser = new Map();
  let aendret = 0;
  const filer = (await fs.readdir(dist)).filter((f) => /^sitemap-\d+\.xml$/.test(f));
  for (const f of filer) {
    const xml = await fs.readFile(path.join(dist, f), 'utf8');
    for (const [, loc] of xml.matchAll(/<url><loc>([^<]+)<\/loc>/g)) {
      const sti = decodeURIComponent(new URL(loc, site).pathname);
      let html;
      try { html = await fs.readFile(path.join(dist, ...sti.split('/').filter(Boolean), 'index.html'), 'utf8'); } catch { continue; }
      const aftryk = fingeraftryk(html);
      const egen = Date.parse(html.match(/"dateModified":"([^"]+)"/)?.[1] ?? '');
      const d = datoFor(aftryk, forrige?.sider?.[sti], { foerste, egen: egen ? new Date(egen).toISOString() : null, nu });
      sider[sti] = [aftryk, d];
      adresser.set(loc, d);
      if (d === nu) aendret++;
    }
    await fs.writeFile(path.join(dist, f), saetLastmod(xml, adresser));
  }
  const nyeste = [...adresser.values()].filter(Boolean).sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1);
  if (nyeste) {
    const i = path.join(dist, 'sitemap-index.xml');
    try { await fs.writeFile(i, (await fs.readFile(i, 'utf8')).replace(/(<sitemap><loc>[^<]+<\/loc>)(?!<lastmod>)/g, `$1<lastmod>${nyeste}</lastmod>`)); } catch { /* intet indeks */ }
  }
  const vaek = Object.keys(forrige?.sider ?? {}).filter((s) => !sider[s]);
  await fs.writeFile(path.join(dist, FIL), JSON.stringify({ bygget: nu, sider, vaek }));
  return { sider: Object.keys(sider).length, medDato: [...adresser.values()].filter(Boolean).length, aendret, vaek: vaek.length, foerste };
}

/** Astro-integration. Efter lokaleBilleder() (billedernes endelige navne) og før sitemapXml() (kopien af indekset). */
export default function sitemapDatoer() {
  let root, site;
  return {
    name: 'sitemap-datoer',
    hooks: {
      'astro:config:done': ({ config }) => { root = fileURLToPath(config.root); site = config.site; },
      'astro:build:done': async ({ dir, logger }) => {
        const log = { info: (m) => logger.info(m), warn: (m) => logger.warn(m) };
        const cache = process.env.LOKALE_BILLEDER_CACHE || path.join(root, '.cache', 'lokale-billeder');
        const kopi = path.join(cache, FIL), dist = fileURLToPath(dir);
        try {
          const r = await datoer({ dist, site, forrige: await hentForrige({ url: `${UDGIVET}?v=${Date.now()}`, kopi, log }) });
          await fs.mkdir(cache, { recursive: true });
          await fs.copyFile(path.join(dist, FIL), kopi);
          log.info(`sitemap-datoer: ${r.medDato} af ${r.sider} sider har lastmod, ${r.aendret} ændret i dette build, ${r.vaek} væk${r.foerste ? ' (første gang: kun sidernes egne datoer)' : ''}`);
        } catch (e) {
          // Aldrig et rødt build på grund af en dato: sitemappet er gyldigt uden lastmod.
          log.warn(`ADVAR sitemappet står uden lastmod (${e?.message ?? e})`);
        }
      },
    },
  };
}
