// Billeder på eget domæne (07-10-2026).
//
// Firmanetværkenes webfiltre vurderer hvert domæne for sig. Er *.supabase.co "unrated" eller blokeret hos en kunde,
// mangler billederne. Derfor henter buildet hvert Supabase-billede, som sitet bruger, ned i dist/_b/ og skriver
// URL'erne om, så alt kundevendt kommer fra neminventar.dk.
//
// Sådan virker det (efter `astro build`, hook astro:build:done):
//   1. Alle tekstfiler i dist (html, json, xml, txt, js, css) skannes for Supabase storage-URL'er
//      (render/image = transform med width/quality, object = original). Formular-endpointet (functions/v1) røres ikke.
//   2. Hvert billede hentes én gang som ORIGINAL (object-URL'en) og skaleres her med sharp efter URL'ens
//      transform-parametre (width, height, resize, quality), højst SAMTIDIGE ad gangen:
//      - på siden (img, srcset, data-src, CSS) som webp
//      - i <meta> (og:image, twitter:image) og JSON-LD i originalformatet og med absolut URL, for delingstjenester
//        og søgemaskiner, der ikke læser webp
//      Supabase' render/image kaldes ALDRIG herfra (09-11-2026): hver unik original, der går gennem den, tæller
//      i Pro-planens kvote på 100 billedtransformationer pr. måned, og buildet alene brugte ~200.
//   3. Filnavnet er <beskrivelse>-<kilde-id>-<bredde>.<ext>, fx lockers-blaa-olierede-laager-birkekanter-1a2b3c4d-w800.webp
//      (12-12-2026: beskrivelsen er billedets alt-tekst, ellers sidens adresse, så Google Billeder kan læse hvad billedet viser;
//      ASCII, højst 60 tegn, stabilt mellem builds). Kilde-id'et er det samme for alle bredder af ét billede (testen
//      "kortbillede = hovedbillede" bygger på det). De GAMLE navne <originalnavn>-<kilde-id>-<bredde>.<ext> skrives stadig
//      ved siden af: de er indekseret i Google Billeder, og GitHub Pages kan ikke omdirigere en fil — siderne peger kun på de nye.
//      AI-renders (bucket quote-renders) får IPTC DigitalSourceType = trainedAlgorithmicMedia i filen (billed-xmp.mjs);
//      sidens billed-sitemap får de nye navne (billed-sitemap.mjs).
//   4. Cache mellem builds i .cache/lokale-billeder (actions/cache i CI). Hvert billede genvalideres med ETag
//      (Supabase svarer 304), så et udskiftet billede kommer med ved næste build.
//
//   5. Lokale billeder (13-12-2026): fotos i public/ (Mørkhøj, mobilskabet, designerens eksempler …) blev serveret som
//      originaler på op til 730 KB og trak mobilhastigheden ned på annoncesiderne (/mobilskab/: LCP 6,2 s i Lighthouse).
//      cdn() sætter ?w=<bredde> på en lokal sti; her skaleres filen fra dist med de samme regler (webp på siden,
//      originalformat i meta og JSON-LD) til dist/_b/<beskrivelse>-<id>-w<bredde>.<ext>. Originalen bliver liggende på
//      sin gamle adresse. Lokale AI-renders (AI_LOKALE) mærkes også i den skalerede fil; rigtige fotos mærkes aldrig.
//      Cache i .cache/lokale-billeder/lokal efter filens indhold.
//
// Fejler en hentning, peger URL'en på originalen hos Supabase (object, aldrig render/image), og der skrives en
// advarsel. Fejler et lokalt billede, bliver ?w=-adressen stående (originalen vises). Buildet fejler ALDRIG på grund af et billede.
// Slå det hele fra med LOKALE_BILLEDER=0.
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { maerkAi } from './billed-xmp.mjs';
import { tilfoejBilledSitemap } from './billed-sitemap.mjs';

export const MAPPE = '_b';
// Alle Supabase-billeder på sitet ligger i quote-renders = AI-renders (rigtige fotos ligger i public/ og går ikke herigennem).
// Lokale AI-renders i public/ (designer-eksempler, rene kopier, forsidens stills) mærkes i dist.
const AI_BUCKET_RE = /\/storage\/v1\/(?:render\/image|object)\/public\/quote-renders\//;
const AI_LOKALE = ['billeder/designer-eksempler', 'billeder/rene', 'billeder/landing', 'billeder/standardskabe-ai', 'forside'];   // rene: kopier uden indbrændt tekst (src/data/rene-billeder.json) · landing: landingssidernes første billede (landing-top.json)
const SAMTIDIGE = 6;
const TIMEOUT_MS = 30_000;
const FORSOEG = 3; // ved netværks- og serverfejl
const PAUSER_429 = [1000, 3000, 8000, 15000, 30000]; // ventetid før næste forsøg; 429 får alle, andre fejl de to første
const RYD_EFTER_DAGE = 30; // cache-filer, der ikke er brugt i så mange dage, slettes
const TEKSTFILER = new Set(['.html', '.json', '.xml', '.txt', '.js', '.mjs', '.css', '.webmanifest']);

// Supabase storage-URL. Stopper ved anførselstegn, mellemrum, <>, ), backslash og HTML-kodede anførselstegn
// (&quot; i astro-island-props). Formular-endpointet /functions/v1/ matches ikke.
const URL_RE = /https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/(?:render\/image|object)\/public\/(?:(?!&quot;|&#34;|&#39;|&#x27;|&apos;)[^"'\s<>)\\])+/gi;
// Steder, hvor URL'en skal være absolut og i originalformat: <meta …> og JSON-LD.
const ABS_RE = /<meta\b[^>]*>|<script\b[^>]*application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi;

/** Finder Supabase-billed-URL'er i en tekst. Returnerer [{ start, end, raa, url, absolut }]. */
export function findUrler(tekst, ext) {
  const html = ext === '.html';
  const absOmraader = [];
  if (html) for (const m of tekst.matchAll(ABS_RE)) absOmraader.push([m.index, m.index + m[0].length]);
  // Datafiler (varianter.json, sitemap …) læses uden for sitet: absolut URL. Webp er fint for json (læses af ni-apps i en browser).
  const data = ext === '.json' || ext === '.xml' || ext === '.txt' || ext === '.webmanifest';
  const fund = [];
  for (const m of tekst.matchAll(URL_RE)) {
    let raa = m[0].replace(/[.,;:!?]+$/, '');
    const start = m.index;
    const iAbs = absOmraader.some(([a, b]) => start >= a && start < b);
    fund.push({
      start, end: start + raa.length, raa,
      url: raa.replace(/&amp;|&#38;|&#x26;/gi, '&'),
      absolut: iAbs || data,
      format: iAbs || ext === '.xml' || ext === '.txt' ? 'org' : 'web',
    });
  }
  return fund;
}

const sha1 = (s) => createHash('sha1').update(s).digest('hex');

// Lokal billedsti med bredde fra cdn(): /billeder/x.jpg?w=800 (evt. &q=60), relativ eller med sitets domæne foran.
// Supabase' ?width= matches ikke (kræver ?w=). Andre domæner springes over i findLokale.
const LOKAL_RE = /(?:https?:\/\/[a-z0-9.-]+(?::\d+)?)?\/(?:[A-Za-z0-9_.~%-]+\/)*[A-Za-z0-9_.~%-]+\.(?:jpe?g|png|webp)\?w=\d+(?:&(?:amp;|#38;)?q=\d+)?/gi;

/**
 * Finder lokale billedstier med ?w= i en tekst. Returnerer [{ start, end, raa, sti, width, quality, kilde, absolut, format }];
 * sti er relativ til dist (uden base), kilde = 'lokal:<sti>'. Samme regler for absolut/format som findUrler.
 */
export function findLokale(tekst, ext, { site, base = '/' } = {}) {
  const html = ext === '.html';
  const absOmraader = [];
  if (html) for (const m of tekst.matchAll(ABS_RE)) absOmraader.push([m.index, m.index + m[0].length]);
  const data = ext === '.json' || ext === '.xml' || ext === '.txt' || ext === '.webmanifest';
  const rod = base.endsWith('/') ? base : base + '/';
  const vaert = site ? new URL(site).host : null;
  const fund = [];
  for (const m of tekst.matchAll(LOKAL_RE)) {
    const raa = m[0];
    let u;
    try { u = new URL(raa.replace(/&amp;|&#38;/g, '&'), site ?? 'http://lokal.invalid'); } catch { continue; }
    if (/^https?:/i.test(raa) && (!vaert || u.host !== vaert)) continue; // andre domæner røres ikke
    if (!u.pathname.startsWith(rod)) continue;
    let sti;
    try { sti = decodeURIComponent(u.pathname.slice(rod.length)); } catch { continue; }
    if (!sti || sti.split('/').some((d) => d === '..' || d === '.') || sti.startsWith(MAPPE + '/')) continue;
    const width = Number(u.searchParams.get('w'));
    if (!(width > 0)) continue;
    const quality = Math.min(100, Number(u.searchParams.get('q')) || 72);
    const start = m.index;
    const iAbs = absOmraader.some(([a, b]) => start >= a && start < b);
    fund.push({
      start, end: start + raa.length, raa, sti, width, quality, kilde: `lokal:${sti}`,
      absolut: iAbs || data,
      format: iAbs || ext === '.xml' || ext === '.txt' ? 'org' : 'web',
    });
  }
  return fund;
}

/** Filnavn for et skaleret lokalt billede: <beskrivelse>-<id>-w<bredde>[-<q-hash>].<ext>, id fra stien (stabilt). */
export function lokaltFilnavn(sti, width, quality, ext, stem) {
  const id = sha1(`lokal:${sti}`).slice(0, 8);
  const s = stem || beskrivStem(path.posix.basename(sti).replace(/\.[^.]+$/, '')) || 'billede';
  return `${s}-${id}-w${width}${quality === 72 ? '' : '-' + sha1(`quality=${quality}`).slice(0, 6)}.${ext}`;
}

const erAiLokal = (sti) => AI_LOKALE.some((m) => sti.startsWith(m + '/'));
const lokalNoegle = (x) => `${x.format}|${x.sti}|${x.width}|${x.quality}`;

export function slug(s) {
  return s.toLowerCase()
    .replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9_]+/g, '-').replace(/^-+|-+$/g, '').replace(/-{2,}/g, '-');
}

const TYPE_AF_EXT = { webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
const EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/avif': 'avif', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'video/mp4': 'mp4', 'video/webm': 'webm' };

/** Filnavn for et hentet billede: <originalnavn>-<kilde-id>-<variant>.<ext>. */
export function filnavn(url, contentType) {
  const u = new URL(url);
  const p = decodeURIComponent(u.pathname);
  const kilde = p.replace('/render/image/', '/object/');
  const navn = path.posix.basename(p);
  const stem = slug(navn.replace(/\.[^.]+$/, '')).slice(0, 60) || 'billede';
  const id = sha1(u.origin + kilde).slice(0, 8);
  let variant = 'orig';
  if (p.includes('/render/image/')) {
    const q = new URLSearchParams(u.searchParams);
    const w = q.get('width');
    q.delete('width');
    q.sort();
    const rest = q.toString();
    variant = (w ? `w${w}` : 'x') + (rest === 'quality=72&resize=contain' ? '' : '-' + sha1(rest).slice(0, 6));
  }
  const type = (contentType || '').split(';')[0].trim().toLowerCase();
  const ext = EXT[type] || (navn.match(/\.([a-z0-9]{2,5})$/i)?.[1] ?? 'bin').toLowerCase();
  return `${stem}-${id}-${variant}.${ext}`;
}

export const erAiKilde = (url) => AI_BUCKET_RE.test(url);

const ENT = { '&amp;': '&', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' };
const afkod = (s) => s
  .replace(/&(?:amp|quot|#39|apos|lt|gt|nbsp);/g, (m) => ENT[m])
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

/** Alt-teksten på det <img>, som teksten på position start–end ligger i (src, srcset). null uden <img> eller alt. */
export function altVed(tekst, start, end) {
  const a = tekst.lastIndexOf('<', start), b = tekst.indexOf('>', end);
  if (a < 0 || b < 0) return null;
  const tag = tekst.slice(a, b + 1);
  if (!/^<img\b/i.test(tag)) return null;
  const m = tag.match(/\salt=(?:"([^"]*)"|'([^']*)')/i);
  return m ? afkod(m[1] ?? m[2]) : null;
}

/** Filnavnsdelen for en beskrivelse (alt-tekst eller sidenavn): ASCII, bindestreger, højst 60 tegn. '' hvis intet bruges. */
export const beskrivStem = (tekst) => slug(tekst).replace(/_/g, '-').replace(/-{2,}/g, '-').slice(0, 60).replace(/^-+|-+$/g, '');

/** Sidens navn til et filnavn: garderobeskab/index.html → garderobeskab, en/lockers/index.html → en-lockers, index.html → forside. */
export function sideNavn(rel) {
  const p = rel.replace(/\\/g, '/').replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '');
  return p ? p.replace(/\//g, '-') : 'forside';
}

/**
 * Beskrivelser pr. billede (kilde-URL uden parametre). `filer` skal være sorteret (stabile navne mellem builds).
 * Forrang: alt-tekst på en dansk side, alt-tekst på en engelsk/tysk side, sidens navn (dansk), sidens navn (engelsk/tysk).
 * Billeder, der kun står i data (json, xml) uden for en side, får ingen beskrivelse (gammelt navn bruges).
 */
export function beskrivelser(filer) {
  const best = new Map(); // kilde → { rang, stem }
  for (const { rel, tekst, fund, lokal = [] } of filer) {
    if (path.extname(rel).toLowerCase() !== '.html') continue;
    const fremmed = /^(?:en|de)\//.test(rel.replace(/\\/g, '/')) ? 1 : 0;
    for (const x of [...fund, ...lokal]) {
      const kilde = x.kilde ?? kildeAf(x.url);
      const alt = beskrivStem(altVed(tekst, x.start, x.end) ?? '');
      // Lokale billeder uden brugbar alt beholder deres eget filnavn (allerede beskrivende), ikke sidens navn.
      const kandidat = alt.length >= 8 ? { rang: fremmed, stem: alt } : x.sti ? null : { rang: 2 + fremmed, stem: beskrivStem(sideNavn(rel)) };
      if (!kandidat?.stem) continue;
      const g = best.get(kilde);
      if (!g || kandidat.rang < g.rang) best.set(kilde, kandidat);
    }
  }
  return new Map([...best].map(([k, v]) => [k, v.stem]));
}

// ── Låste filnavne (18-12-2026) ──────────────────────────────────────────────────────────────────────────────────────
// Filnavnet laves af alt-teksten, så en rettet alt-tekst gav billedet en ny adresse, og Google Billeder begyndte forfra
// med det. Derfor beholder et billede det navn, det først blev udgivet under: buildet læser sitets eget sitemap
// (forrige udgivelse) og genbruger navnene derfra. `src/data/billed-navne.json` ({ "<kilde-id>": "<navn>" }) går forud og
// bruges til et bevidst navneskift. Kan sitemappet ikke hentes, bruges alt-teksten som før (med en ADVAR).
const LAAS_SITEMAP = 'https://neminventar.dk/sitemap-index.xml';

/** Kilde-id (8 hex) for en kilde: Supabase object-URL eller 'lokal:<sti>'. Samme id som i filnavn() og lokaltFilnavn(). */
export function idAfKilde(kilde) {
  if (kilde.startsWith('lokal:')) return sha1(kilde).slice(0, 8);
  const u = new URL(kilde);
  return sha1(u.origin + decodeURIComponent(u.pathname).replace('/render/image/', '/object/')).slice(0, 8);
}

/** Navnene i et billed-sitemap: Map kilde-id → beskrivelse. Det første navn for et id gælder. */
export function navneFraSitemap(xml, ind = new Map()) {
  for (const m of xml.matchAll(/<image:loc>[^<]*\/_b\/([A-Za-z0-9_.~%-]+?)-([0-9a-f]{8})-(?:w\d+|x|orig)(?:-[0-9a-f]{6})?\.[a-z0-9]+<\/image:loc>/g)) {
    if (!ind.has(m[2])) ind.set(m[2], m[1]);
  }
  return ind;
}

/** Sætter de låste navne ind i beskrivelserne (Map kilde → navn). Billeder uden lås beholder navnet fra alt-teksten. */
export function laasNavne(beskr, laas) {
  if (!laas?.size) return beskr;
  for (const k of beskr.keys()) {
    const s = laas.get(idAfKilde(k));
    if (s) beskr.set(k, s);
  }
  return beskr;
}

/** Henter de låste navne: filen i repoet først, så det udgivne sitemap. Fejler aldrig. */
export async function hentLaas({ root, log = console, sitemap = LAAS_SITEMAP } = {}) {
  const laas = new Map();
  try {
    const fil = JSON.parse(await fs.readFile(path.join(root, 'src', 'data', 'billed-navne.json'), 'utf8'));
    for (const [id, navn] of Object.entries(fil)) if (/^[0-9a-f]{8}$/.test(id) && typeof navn === 'string' && navn) laas.set(id, navn);
  } catch { /* ingen fil: kun sitemappet */ }
  const fraFil = laas.size;
  try {
    const hentTekst = async (u) => {
      const r = await fetch(u, { signal: AbortSignal.timeout(15_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status} ${u}`);
      return r.text();
    };
    const indeks = await hentTekst(sitemap);
    const filer = [...indeks.matchAll(/<loc>([^<]+\.xml)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    for (const f of filer.length ? filer : [sitemap]) navneFraSitemap(f === sitemap ? indeks : await hentTekst(f), laas);
    log.info(`lokale-billeder: ${laas.size} låste filnavne (${fraFil} fra billed-navne.json, resten fra det udgivne sitemap)`);
  } catch (e) {
    log.warn(`lokale-billeder: ADVAR kunne ikke hente det udgivne sitemap (${e?.message ?? e}) — nye navne følger alt-teksten`);
  }
  return laas;
}

/** Det gamle filnavn med en ny beskrivelse: <stem>-<id>-<variant>.<ext> → <ny stem>-<id>-<variant>.<ext>. */
export function medStem(gammelt, stem) {
  const m = gammelt.match(/-([0-9a-f]{8}-(?:w\d+|x|orig)(?:-[0-9a-f]{6})?\.[a-z0-9]+)$/);
  return m && stem ? `${stem}-${m[1]}` : gammelt;
}

/** Originalen bag en Supabase-URL: render/image → object, uden transform-parametre. */
export function kildeAf(url) {
  const u = new URL(url);
  if (!u.pathname.includes('/storage/v1/render/image/')) return url;
  u.pathname = u.pathname.replace('/storage/v1/render/image/', '/storage/v1/object/');
  u.search = '';
  return u.href;
}

/** Transform-parametrene fra en render/image-URL (null for en object-URL). Samme standarder som Supabase. */
export function transformAf(url) {
  const u = new URL(url);
  if (!u.pathname.includes('/storage/v1/render/image/')) return null;
  const q = u.searchParams;
  const tal = (k) => { const n = Number(q.get(k)); return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined; };
  const resize = (q.get('resize') || 'cover').toLowerCase();
  return { width: tal('width'), height: tal('height'), resize, quality: Math.min(100, tal('quality') ?? 80) };
}

const SHARP_FORMATER = new Set(['jpeg', 'png', 'webp', 'avif', 'tiff']);
let sharpModul;
const hentSharp = async () => (sharpModul ??= (await import('sharp')).default);

/**
 * Skalerer en original efter transform-parametrene, som Supabase ville have gjort:
 *   resize=contain → passer inden for boksen (kun width: bredden styrer, højden følger), cover → beskæres i midten,
 *   fill → strækkes. Aldrig større end originalen. EXIF-retningen respekteres.
 * format 'web' → webp, 'org' → originalens format. SVG, GIF og video røres ikke.
 */
export async function skaler(data, type, t, format) {
  const t0 = (type || '').split(';')[0].trim().toLowerCase();
  if (!t || !/^image\/(jpeg|png|webp|avif|tiff)$/.test(t0)) return { data, type };
  const sharp = await hentSharp();
  let img = sharp(data, { failOn: 'none' }).rotate();
  const meta = await img.metadata();
  if (t.width || t.height) {
    // Kun én side + cover: Supabase beholder originalens anden side og beskærer — det er aldrig ønsket på sitet
    // (derfor resize=contain i cdn()); her skaleres proportionalt i det tilfælde.
    const begge = Boolean(t.width && t.height);
    const fit = !begge || t.resize === 'contain' ? 'inside' : t.resize === 'fill' ? 'fill' : 'cover';
    img = img.resize({ width: t.width, height: t.height, fit, position: 'centre', withoutEnlargement: true });
  }
  const ud = format === 'web' ? 'webp' : SHARP_FORMATER.has(meta.format) ? meta.format : 'jpeg';
  const opt = ud === 'png' ? {} : { quality: t.quality };
  const buf = await img.toFormat(ud, opt).toBuffer();
  return { data: buf, type: `image/${ud}` };
}

/** Erstatter fundene i teksten (bagfra, så positionerne holder). */
export function erstat(tekst, fund, nyUrl) {
  let ud = tekst;
  for (const f of [...fund].sort((a, b) => b.start - a.start)) {
    const ny = nyUrl(f);
    if (ny) ud = ud.slice(0, f.start) + ny + ud.slice(f.end);
  }
  return ud;
}

async function* filerI(mappe) {
  for (const e of await fs.readdir(mappe, { withFileTypes: true })) {
    const p = path.join(mappe, e.name);
    if (e.isDirectory()) { if (e.name !== MAPPE) yield* filerI(p); }
    else if (TEKSTFILER.has(path.extname(e.name).toLowerCase())) yield p;
  }
}

const vent = (ms) => new Promise((r) => setTimeout(r, ms));

/** Henter ét billede (originalen). Med etag: 304 → { uaendret: true }. Kaster ved fejl. */
async function hent(url, etag) {
  if (url.includes('/storage/v1/render/image/')) throw new Error('render/image må ikke kaldes fra buildet (kvote)');
  const headers = { 'User-Agent': 'neminventar.dk-build (lokale-billeder)' };
  if (etag) headers['If-None-Match'] = etag;
  let sidste, pause = 0;
  for (let i = 0; i <= PAUSER_429.length; i++) {
    if (i) await vent(pause);
    pause = PAUSER_429[i] ?? 0;
    try {
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (r.status === 304 && etag) return { uaendret: true };
      if (r.ok) {
        const type = r.headers.get('content-type') || '';
        if (!/^(image|video)\//i.test(type)) throw new Error(`uventet indholdstype ${type || '(ingen)'}`);
        const data = Buffer.from(await r.arrayBuffer());
        if (!data.length) throw new Error('tomt svar');
        return { data, type, etag: r.headers.get('etag') };
      }
      sidste = new Error(`HTTP ${r.status}`);
      if (r.status === 429) { // Supabase' transform-grænse: vent (Retry-After hvis den er sat) og prøv igen
        const ra = Number(r.headers.get('retry-after'));
        if (ra > 0) pause = Math.min(60, ra) * 1000;
        continue;
      }
      if (r.status < 500 && r.status !== 408) break; // øvrige 4xx: prøv ikke igen
    } catch (e) {
      sidste = e;
    }
    if (i + 1 >= FORSOEG) break; // netværks- og serverfejl: højst FORSOEG forsøg
  }
  throw sidste;
}

/** Kører opgaver med højst n samtidige. */
async function pulje(opgaver, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, opgaver.length) }, async () => {
    while (i < opgaver.length) { const o = opgaver[i++]; await fn(o); }
  }));
}

export async function lokaliser({ dist, cache, base = '/', site, log = console, laas = null }) {
  const t0 = Date.now();
  const nu = new Date().toISOString();
  const filer = [];
  const jobs = new Map(); // `${format}|${url}` → { url, format, fil? }
  const lokaleJobs = new Map(); // lokalNoegle → { sti, width, quality, format, nyFil? }
  for await (const f of filerI(dist)) {
    const ext = path.extname(f).toLowerCase();
    const tekst = await fs.readFile(f, 'utf8');
    const fund = findUrler(tekst, ext);
    const lokal = findLokale(tekst, ext, { site, base });
    if (!fund.length && !lokal.length) continue;
    filer.push({ f, rel: path.relative(dist, f), tekst, fund, lokal });
    for (const x of fund) {
      const k = `${x.format}|${x.url}`;
      if (!jobs.has(k)) jobs.set(k, { url: x.url, format: x.format });
    }
    for (const x of lokal) {
      const k = lokalNoegle(x);
      if (!lokaleJobs.has(k)) lokaleJobs.set(k, { sti: x.sti, width: x.width, quality: x.quality, format: x.format });
    }
  }
  filer.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0)); // stabile filnavne, uanset readdir-rækkefølgen
  const maerkede = await maerkLokaleAi(dist);
  if (!jobs.size && !lokaleJobs.size) { log.info('lokale-billeder: ingen Supabase-billeder i dist'); return { jobs: 0, lokaleAi: maerkede }; }
  const beskr = laasNavne(beskrivelser(filer), laas);

  const filmappe = path.join(cache, 'filer');
  await fs.mkdir(filmappe, { recursive: true });
  const indeksSti = path.join(cache, 'index.json');
  let indeks = {};
  try { indeks = JSON.parse(await fs.readFile(indeksSti, 'utf8')); } catch { /* ny cache */ }

  const ud = path.join(dist, MAPPE);
  await fs.mkdir(ud, { recursive: true });
  const tal = { hentet: 0, uaendret: 0, cacheUdenTjek: 0, fejl: 0, bytes: 0, aiMaerket: 0 };
  const fejlede = [];

  await pulje([...jobs.entries()], SAMTIDIGE, async ([k, job]) => {
    // v2 = skaleret her fra originalen. Ældre poster (hentet gennem render/image) har den forkerte etag: hent forfra.
    const kendt = indeks[k]?.v === 2 ? indeks[k] : null;
    let harKopi = false;
    if (kendt) { try { await fs.access(path.join(filmappe, kendt.fil)); harKopi = true; } catch { /* filen er væk */ } }
    let fil;
    try {
      const r = await hent(kildeAf(job.url), harKopi ? kendt.etag : null);
      if (r.uaendret) { tal.uaendret++; fil = kendt.fil; }
      else {
        const s = await skaler(r.data, r.type, transformAf(job.url), job.format);
        fil = filnavn(job.url, s.type);
        // Skriv til en midlertidig fil og omdøb: to job kan give samme filnavn (fx webp-original i begge formater)
        const tmp = path.join(filmappe, `${fil}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`);
        await fs.writeFile(tmp, s.data);
        await fs.rename(tmp, path.join(filmappe, fil));
        indeks[k] = { v: 2, fil, etag: r.etag, type: s.type, hentet: nu };
        tal.hentet++;
      }
      indeks[k].brugt = nu;
    } catch (e) {
      if (!harKopi) {
        tal.fejl++;
        fejlede.push(job.url);
        log.warn(`lokale-billeder: ADVAR beholder fjern URL (${e?.message ?? e}): ${job.url}`);
        return;
      }
      // Supabase svarer ikke lige nu: den gemte kopi er bedre end den fjerne URL
      fil = kendt.fil; kendt.brugt = nu; tal.cacheUdenTjek++;
      log.warn(`lokale-billeder: kunne ikke genvalidere, bruger gemt kopi (${e?.message ?? e}): ${job.url}`);
    }
    try {
      // To navne, samme bytes: det beskrivende (siderne peger på det) og det gamle (indekseret i Google Billeder).
      let data = await fs.readFile(path.join(filmappe, fil));
      if (erAiKilde(job.url)) { data = maerkAi(data, TYPE_AF_EXT[path.extname(fil).slice(1).toLowerCase()]); tal.aiMaerket++; }
      const nyFil = medStem(fil, beskr.get(kildeAf(job.url)));
      await fs.writeFile(path.join(ud, fil), data);
      if (nyFil !== fil) await fs.writeFile(path.join(ud, nyFil), data);
      job.nyFil = nyFil;
      job.fil = fil; // først nu må URL'en skrives om
    } catch (e) {
      tal.fejl++;
      fejlede.push(job.url);
      log.warn(`lokale-billeder: ADVAR beholder fjern URL (kopi til dist fejlede: ${e?.message ?? e}): ${job.url}`);
    }
  });

  // Lokale billeder (public/ → dist/<sti>): skaleres fra filen i dist, cache efter indhold + bredde + format.
  const lokalCache = path.join(cache, 'lokal');
  await fs.mkdir(lokalCache, { recursive: true });
  const lokalBrugt = new Set();
  const tl = { jobs: lokaleJobs.size, skaleret: 0, fraCache: 0, fejl: 0, foer: 0, efter: 0 };
  await pulje([...lokaleJobs.values()], SAMTIDIGE, async (job) => {
    try {
      const ext0 = path.extname(job.sti).slice(1).toLowerCase();
      const type0 = TYPE_AF_EXT[ext0];
      if (!type0) throw new Error(`ukendt billedtype .${ext0}`);
      const org = await fs.readFile(path.join(dist, ...job.sti.split('/')));
      const ai = erAiLokal(job.sti);
      const outExt = job.format === 'web' ? 'webp' : ext0 === 'jpeg' ? 'jpg' : ext0;
      const cfil = `${sha1(org)}-w${job.width}-q${job.quality}-${job.format}${ai ? '-ai' : ''}.${outExt}`;
      let data;
      try { data = await fs.readFile(path.join(lokalCache, cfil)); tl.fraCache++; }
      catch {
        const s = await skaler(org, type0, { width: job.width, resize: 'contain', quality: job.quality }, job.format);
        data = ai ? maerkAi(s.data, s.type) : s.data;
        const tmp = path.join(lokalCache, `${cfil}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`);
        await fs.writeFile(tmp, data);
        await fs.rename(tmp, path.join(lokalCache, cfil));
        tl.skaleret++;
      }
      lokalBrugt.add(cfil);
      const nyFil = lokaltFilnavn(job.sti, job.width, job.quality, outExt, beskr.get(`lokal:${job.sti}`));
      await fs.writeFile(path.join(ud, nyFil), data);
      tl.foer += org.length; tl.efter += data.length;
      job.nyFil = nyFil; // først nu må adressen skrives om
    } catch (e) {
      tl.fejl++;
      log.warn(`lokale-billeder: ADVAR lokalt billede beholder ?w=-adressen, originalen vises (${e?.message ?? e}): /${job.sti}`);
    }
  });
  for (const e of await fs.readdir(lokalCache)) if (!lokalBrugt.has(e)) await fs.rm(path.join(lokalCache, e), { force: true });

  // Størrelse af det, der ligger i dist/_b
  for (const e of await fs.readdir(ud)) tal.bytes += (await fs.stat(path.join(ud, e))).size;

  const rod = base.endsWith('/') ? base : base + '/';
  const absRod = site ? new URL(rod, site).href : null;
  let omskrevet = 0, filerRettet = 0;
  for (const { f, tekst, fund, lokal } of filer) {
    const ny = erstat(tekst, [...fund, ...lokal], (x) => {
      if (x.sti) {
        const lj = lokaleJobs.get(lokalNoegle(x));
        if (!lj?.nyFil) return null;
        omskrevet++;
        return (x.absolut && absRod ? absRod : rod) + MAPPE + '/' + lj.nyFil;
      }
      const job = jobs.get(`${x.format}|${x.url}`);
      if (!job?.fil) {
        // Fejlet: originalen hos Supabase frem for render/image, så ingen besøgende bruger af transform-kvoten
        const org = kildeAf(x.url);
        if (org === x.url) return null;
        omskrevet++;
        return org;
      }
      omskrevet++;
      return (x.absolut && absRod ? absRod : rod) + MAPPE + '/' + job.nyFil;
    });
    if (ny !== tekst) { await fs.writeFile(f, ny); filerRettet++; }
  }
  const sitemap = site ? await tilfoejBilledSitemap({ dist, site, base: rod }) : null;

  // Ryd op i cachen: filer, der ikke er brugt i RYD_EFTER_DAGE
  const graense = Date.now() - RYD_EFTER_DAGE * 864e5;
  const iBrug = new Set();
  for (const [k, v] of Object.entries(indeks)) {
    if (!v.brugt || Date.parse(v.brugt) < graense) delete indeks[k];
    else iBrug.add(v.fil);
  }
  for (const e of await fs.readdir(filmappe)) if (!iBrug.has(e)) await fs.rm(path.join(filmappe, e), { force: true });
  await fs.writeFile(indeksSti, JSON.stringify(indeks));

  const sek = ((Date.now() - t0) / 1000).toFixed(1);
  log.info(`lokale-billeder: ${jobs.size} billeder på ${sek}s — ${tal.hentet} hentet, ${tal.uaendret} uændrede (304), ` +
    `${tal.cacheUdenTjek} fra cache uden tjek, ${tal.fejl} fejlede · ${omskrevet} URL'er omskrevet i ${filerRettet} filer · ` +
    `dist/${MAPPE} ${(tal.bytes / 1048576).toFixed(1)} MB (hvert billede under to navne: beskrivende + gammelt)`);
  log.info(`lokale-billeder: ${tal.aiMaerket} filer + ${maerkede} lokale AI-billeder mærket med IPTC DigitalSourceType` +
    (sitemap ? ` · billed-sitemap: ${sitemap.billeder} billeder på ${sitemap.sider} sider i ${sitemap.filer} sitemap-filer` : ''));
  log.info(`lokale-billeder: ${tl.jobs} lokale billedvarianter (public/) — ${tl.skaleret} skaleret, ${tl.fraCache} fra cache, ` +
    `${tl.fejl} fejlede · ${(tl.foer / 1048576).toFixed(1)} MB originaler → ${(tl.efter / 1048576).toFixed(1)} MB`);
  if (fejlede.length) log.warn(`lokale-billeder: ${fejlede.length} billeder bliver hentet fra Supabase (se ADVAR ovenfor)`);
  return { jobs: jobs.size, ...tal, omskrevet, filerRettet, fejlede, lokaleAi: maerkede, sitemap, lokale: tl };
}

/** Mærker lokale AI-renders i dist (public/billeder/designer-eksempler, forside/) — lossless. Returnerer antal filer. */
export async function maerkLokaleAi(dist) {
  let n = 0;
  const gaa = async (mappe) => {
    let poster;
    try { poster = await fs.readdir(mappe, { withFileTypes: true }); } catch { return; }
    for (const e of poster) {
      const p = path.join(mappe, e.name);
      if (e.isDirectory()) { await gaa(p); continue; }
      const type = TYPE_AF_EXT[path.extname(e.name).slice(1).toLowerCase()];
      if (!type) continue;
      const data = await fs.readFile(p);
      const ny = maerkAi(data, type);
      if (ny !== data) { await fs.writeFile(p, ny); n++; }
    }
  };
  for (const m of AI_LOKALE) await gaa(path.join(dist, m));
  return n;
}

/** Astro-integration. */
export default function lokaleBilleder() {
  let root, base = '/', site;
  return {
    name: 'lokale-billeder',
    hooks: {
      'astro:config:done': ({ config }) => {
        root = fileURLToPath(config.root);
        base = config.base || '/';
        site = config.site;
      },
      'astro:build:done': async ({ dir, logger }) => {
        if (process.env.LOKALE_BILLEDER === '0') { logger.info('slået fra (LOKALE_BILLEDER=0)'); return; }
        const log = { info: (m) => logger.info(m), warn: (m) => logger.warn(m) };
        try {
          await lokaliser({
            dist: fileURLToPath(dir),
            cache: process.env.LOKALE_BILLEDER_CACHE || path.join(root, '.cache', 'lokale-billeder'),
            base, site, log,
            laas: process.env.LAAS_BILLEDNAVNE === '0' ? null : await hentLaas({ root, log }),
          });
        } catch (e) {
          // Aldrig et rødt build på grund af billeder: siden virker stadig med Supabase-URL'erne.
          logger.warn(`lokale-billeder: ADVAR sprang over (${e?.stack ?? e}) — billederne hentes fra Supabase`);
        }
      },
    },
  };
}
