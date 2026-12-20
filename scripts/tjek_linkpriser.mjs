// Pristjek: hvert beløb, der linker til et design i designeren, skal være designerens egen varepris for præcis det design.
// Læser de danske landingssider (v_web_landing_pages) og de engelske oversættelser (src/data/engelsk/landing.json,
// src/data/guides-i18n.*.json), finder hvert [beløb](designerlink), spørger prismotoren (api.neminventar.dk/pris) og
// sammenligner. Vareprisen er varelinjen i motorens svar: uden levering og montage. Et beløb må også være vareprisen delt
// med antal rum eller søjler (pris pr. rum, pr. søjle). På sider i MONTERET står prisen med levering og montage.
//
// Kør:  node scripts/tjek_linkpriser.mjs [--slug a,b] [--json ud.json]     (kræver SUPABASE_URL + SUPABASE_ANON_KEY i .env)
// Exit 1 ved afvigelse. Scriptet retter intet: det viser side, felt, beløb på siden og beløb i designeren.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROD = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://api.neminventar.dk/pris';
// Sider, hvor prisen står monteret (levering, båret ind og montage er med i beløbet).
export const MONTERET = new Set(['lockers-til-hotel-spa-og-fitness']);

const LINK = /\[([^\]]+)\]\((https:\/\/designer\.neminventar\.dk\/designer[^)\s]*)\)/g;
// Beløbet står lige ved valutaen ("9.000 kr.", "DKK 9,000"), så et mål i linkteksten ("210 cm") ikke læses som pris.
const BELOEB = /(?:DKK\s*(\d{1,3}(?:[.,]\d{3})+|\d+))|(?:(\d{1,3}(?:[.,]\d{3})+|\d+)\s*kr)/;

// Alle [tekst](designerlink) i en tekst, med beløbet i linkteksten (null = linket bærer ingen pris).
export function linkPriser(tekst) {
  const ud = [];
  for (const m of String(tekst ?? '').matchAll(LINK)) {
    const b0 = m[1].match(BELOEB), b = b0 ? [b0[0], b0[1] ?? b0[2]] : null;
    const u = new URL(m[2]);
    ud.push({ tekst: m[1], href: m[2], p: u.searchParams.get('p'), t: u.searchParams.get('t'), beloeb: b ? Number(b[1].replace(/[.,]/g, '')) : null });
  }
  return ud;
}

// Hvilke beløb må stå ved linket: vareprisen, og for lockers også pr. rum og pr. søjle. Monteret: motorens monterede total.
export function gyldige(svar, tilstand, monteret) {
  const v = svar.varianter ?? [];
  const vare = v[0]?.linjer?.[0]?.ex;
  const hel = monteret ? v.find((x) => x.trin === 'monteret')?.ex : vare;
  const ud = new Map();
  if (hel == null) return ud;
  ud.set(Math.round(hel), monteret ? 'monteret' : 'varepris');
  const s = Number(tilstand?.soejler ?? 0), r = Number(tilstand?.raekker ?? 0);
  if (svar.produkt === 'locker' && s > 0 && r > 0) {
    ud.set(Math.round(hel / (s * r)), 'pr. rum');
    if (s > 1) ud.set(Math.round(hel / s), 'pr. søjle');
  }
  return ud;
}

const afkod = (t) => { try { return JSON.parse(Buffer.from(t, 'base64url').toString('utf8')); } catch { return null; } };

function env() {
  const f = path.join(ROD, '.env');
  const e = { ...process.env };
  if (existsSync(f)) for (const l of readFileSync(f, 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) e[m[1]] ??= m[2].trim(); }
  return e;
}

async function kilder(kun) {
  const e = env();
  const r = await fetch(`${e.SUPABASE_URL}/rest/v1/v_web_landing_pages?select=slug,lead,body,highlights,faq,seo_description,materiale_tekst`, { headers: { apikey: e.SUPABASE_ANON_KEY, Authorization: `Bearer ${e.SUPABASE_ANON_KEY}` } });
  if (!r.ok) throw new Error(`v_web_landing_pages: HTTP ${r.status}`);
  const ud = [];
  const felter = (sprog, slug, o) => { for (const [k, v] of Object.entries(o ?? {})) if (v != null && !/slug$/.test(k)) ud.push({ sprog, slug, felt: k, tekst: typeof v === 'string' ? v : JSON.stringify(v) }); };
  for (const s of await r.json()) felter('da', s.slug, s);
  const en = JSON.parse(readFileSync(path.join(ROD, 'src/data/engelsk/landing.json'), 'utf8'));
  const liste = (j) => (Array.isArray(j) ? j : Object.entries(j).map(([slug, o]) => ({ slug, ...o })));
  const daSlug = (o) => o.da_slug ?? o.source_slug ?? o.slug;
  for (const o of liste(en)) if (o && typeof o === 'object') felter('en', daSlug(o), o);
  for (const sprog of ['en', 'de']) {
    const f = path.join(ROD, `src/data/guides-i18n.${sprog}.json`);
    if (!existsSync(f)) continue;
    const g = JSON.parse(readFileSync(f, 'utf8'));
    for (const o of liste(g)) if (o && typeof o === 'object') felter(`guide-${sprog}`, daSlug(o), o);
  }
  // Oversættelser af sider, der er taget af nettet, bygges ikke og tjekkes ikke.
  const ude = new Set(ud.filter((k) => k.sprog === 'da').map((k) => k.slug));
  return ud.filter((k) => ude.has(k.slug) && (!kun || kun.has(k.slug)));
}

async function main() {
  const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
  const kun = arg('--slug') ? new Set(arg('--slug').split(',')) : null;
  const cache = new Map();
  const pris = (p, t) => {
    const k = `${p}|${t}`;
    if (!cache.has(k)) cache.set(k, fetch(`${API}?format=json&p=${encodeURIComponent(p)}&t=${encodeURIComponent(t)}`).then((r) => r.json()).catch((x) => ({ ok: false, fejl: String(x) })));
    return cache.get(k);
  };
  const raekker = [];
  for (const k of await kilder(kun)) {
    for (const l of linkPriser(k.tekst)) {
      if (l.beloeb == null || !l.p || !l.t) continue;
      const svar = await pris(l.p, l.t);
      const ok = svar.ok ? gyldige(svar, afkod(l.t), MONTERET.has(k.slug)) : new Map();
      const kantsten = svar.varianter?.[0]?.ex;
      const naermest = [...ok.keys()].sort((a, b) => Math.abs(a - l.beloeb) - Math.abs(b - l.beloeb))[0];
      raekker.push({
        sprog: k.sprog, slug: k.slug, felt: k.felt, paa_siden: l.beloeb, designer: naermest ?? null, enhed: ok.get(naermest) ?? null,
        // fejl "produkt": motoren regner ikke produktet (akustik), så beløbet kan ikke efterprøves her
        status: svar.fejl === 'produkt' ? 'kan ikke tjekkes' : !svar.ok ? 'motoren svarede ikke' : ok.has(l.beloeb) ? 'ok'
          : l.beloeb === kantsten ? 'levering til kantsten er regnet med'
          : naermest && Math.round(naermest * 1.25) === l.beloeb ? 'står inkl. moms' : 'afviger',
        href: l.href,
      });
    }
  }
  const fejl = raekker.filter((r) => r.status !== 'ok' && r.status !== 'kan ikke tjekkes');
  for (const r of raekker) console.log(`${r.status === 'ok' ? 'OK  ' : r.status === 'kan ikke tjekkes' ? '--  ' : 'FEJL'}${r.sprog.padEnd(8)} ${r.slug.padEnd(36)} ${r.felt.padEnd(10)} side ${String(r.paa_siden).padStart(7)} · designer ${String(r.designer).padStart(7)} ${r.enhed ?? ''}${r.status === 'ok' ? '' : ` · ${r.status}`}`);
  console.log(`\n${raekker.length} beløb med link · ${fejl.length} afviger`);
  if (arg('--json')) writeFileSync(arg('--json'), JSON.stringify(raekker, null, 2));
  process.exit(fejl.length ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e); process.exit(2); });
