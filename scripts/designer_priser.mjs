// Priserne fra designerens EGEN prismodel, regnet i node uden browser (23-12-2026). Samme tal som scripts/designer_eksempler.py
// --kun-priser, scripts/produkt_priser.py og scripts/locker_beregner_priser.py, der åbner den udgivne designer i en browser.
// Brug denne, når priserne skal følge en ni-apps-mappe, der ikke er udgivet endnu (fx en branch med nye beslagpriser):
//
//   node scripts/designer_priser.mjs <ni-apps-mappe> [--tjek]      (--tjek skriver ikke, men melder hvad der ville ændre sig)
//   node scripts/designer_priser.mjs <ni-apps-mappe> --kun-produkter   (kun produktsiderne)
//   node scripts/fra_priser.mjs <ni-apps-mappe>                    (basismodellerne og tilvalgene, src/data/fra-modeller.json)
//   node scripts/locker_fra_priser.mjs <ni-apps-mappe>             (bagefter: fra-priserne på lockers)
//
// Skriver src/data/designer-eksempler-priser.json, src/data/produkt-priser.json og priserne i src/data/locker-beregner.json.
// Tilstanden renses som i designeren (core/permalink.js rens med katalogets paletter), så prisen er den, linket åbner.
// Lockerberegneren regnes med STANDARDHÆNGSEL (Joachim 23-12-2026: fra-priser, ikke prisen med dyrere beslag).
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const rod = path.resolve(import.meta.dirname, '..'), ni = process.argv[2], TJEK = process.argv.includes('--tjek'), KUN_PRODUKTER = process.argv.includes('--kun-produkter');
if (!ni) { console.error('Brug: node scripts/designer_priser.mjs <ni-apps-mappe> [--tjek]'); process.exit(1); }
const D = path.resolve(ni, 'public/prisbog/designer');
const hent = (f) => import(pathToFileURL(path.join(D, f)).href);
const k = await hent('core/pris.js'), perm = await hent('core/permalink.js'), kat = await hent('core/katalog.js');
const salg = k.salg ?? k.web, modeller = {};
async function model(p) {
  if (modeller[p] !== undefined) return modeller[p];
  const P = (await hent(`produkter/${p}/produkt.js`)).default;
  if (!P.prisModul || P.prisOffentlig === false) return (modeller[p] = null);   // ingen pris offentligt (bænken)
  const m = await hent(`produkter/${p}/pris.js`), G = JSON.parse(readFileSync(path.resolve(D, 'produkter', p, m.GITTER), 'utf8'));
  return (modeller[p] = { P, G, pris: m.lavPris({ D: G, MOMS: k.MOMS, web: salg, salg }) });
}
// → { inkl, ex, gitter, st } eller null. Stopper, hvis designeren retter et valg (så er det ikke den udgave, siden viser).
async function pris(p, raa, hvad) {
  const M = await model(p);
  if (!M) return null;
  const { st, afvist } = perm.rens(M.P, raa, { paletter: kat.PALETTER });
  if (afvist.length) throw new Error(`${hvad}: designeren afviser ${afvist.join(', ')}`);
  for (const [x, v] of Object.entries(raa)) if (typeof v !== 'object' && x in st && String(st[x]) !== String(v)) throw new Error(`${hvad}: designeren retter ${x} fra ${v} til ${st[x]}`);
  const v = M.pris.vare(st, { kunde: 'privat' });
  return v.ok ? { inkl: Math.round(v.inkl), ex: Math.round(v.ex), gitter: M.G.regnet, st } : null;
}
const fil = (f) => path.join(rod, 'src/data', f), laes = (f) => JSON.parse(readFileSync(fil(f), 'utf8'));
const nu = new Date().toISOString().replace(/\.\d+Z$/, '+00:00');
function skriv(f, gammel, ny, tael) {
  const aendret = tael(gammel, ny);
  console.log(`${f}: ${aendret.length} ændret${aendret.length ? ' · ' + aendret.slice(0, 6).join(' · ') + (aendret.length > 6 ? ' …' : '') : ''}`);
  if (!TJEK && aendret.length) writeFileSync(fil(f), JSON.stringify(ny, null, 1) + '\n');
}
const forskel = (a, b) => Object.keys({ ...a, ...b }).filter((x) => a[x]?.ex !== b[x]?.ex || a[x]?.inkl !== b[x]?.inkl).map((x) => `${x} ${a[x]?.ex ?? '–'} → ${b[x]?.ex ?? '–'}`);

// 1) eksemplerne (/design-det-selv/ og emnesiderne): prisen på netop den udgave
if (!KUN_PRODUKTER) {
  const gammel = laes('designer-eksempler-priser.json'), priser = {};
  for (const e of laes('designer-eksempler.json')) {
    const v = await pris(e.produkt, e.st, `eksempel ${e.id}`);
    if (v) priser[e.id] = { inkl: v.inkl, ex: v.ex, gitter: v.gitter };
  }
  skriv('designer-eksempler-priser.json', gammel, { ...gammel, regnet: nu, priser: Object.fromEntries(Object.entries(priser).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) }, (a, b) => forskel(a.priser, b.priser));
}
// 2) produktsiderne: standardudgaven i designeren (samme link som "Åbn designeren", scripts/produkt_links.mjs)
{
  const gammel = laes('produkt-priser.json'), priser = {};
  const links = JSON.parse(execFileSync(process.execPath, [path.join(rod, 'scripts/produkt_links.mjs')], { encoding: 'utf8' }));
  for (const [slug, d] of Object.entries(links)) {
    const raa = perm.afkod(new URL(d.link).searchParams.get('t') ?? '') ?? {};
    // rækker over væggens loft rettes ned af designeren (lockerskab-omklaedning): det er den udgave, linket åbner
    const M = await model(d.produkt);
    if (!M) continue;
    const st = perm.rens(M.P, raa, { paletter: kat.PALETTER }).st, v = M.pris.vare(st, { kunde: 'privat' });
    if (v.ok) priser[slug] = { inkl: Math.round(v.inkl), ex: Math.round(v.ex), gitter: M.G.regnet, link: d.link };
  }
  skriv('produkt-priser.json', gammel, { ...gammel, regnet: nu, priser: Object.fromEntries(Object.entries(priser).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) },
    (a, b) => [...forskel(a.priser, b.priser), ...Object.keys(b.priser).filter((x) => a.priser[x] && a.priser[x].link !== b.priser[x].link && a.priser[x].ex === b.priser[x].ex).map((x) => `${x} (link)`)]);
}
// 3) lockerberegneren: pris pr. rum i en væg på 6 søjler (personale 4) med standardhængsel
if (!KUN_PRODUKTER) {
  const gammel = laes('locker-beregner.json'), priser = {};
  for (const [rum, m] of Object.entries(gammel.rum)) for (const mat of ['kryds', 'birk', 'kompakt']) for (const laas of ['haengelaas', 'noegle', 'kode']) {
    const v = await pris('locker', { soejler: m.soejler, raekker: m.raekker, b: m.b, h: m.h, d: m.d, mat, laas, haengsel: 'standard' }, `beregner ${rum}/${mat}/${laas}`);
    const n = m.soejler * m.raekker;
    priser[`${rum}/${mat}/${laas}`] = { inkl: v.inkl / n, ex: v.ex / n };
  }
  skriv('locker-beregner.json', gammel, { ...gammel, regnet: nu, gitter: (await model('locker')).G.regnet,
    note: 'pris pr. rum i en væg på 6 søjler (personale 4), standardhængsel og fræset greb · privat, inkl./ekskl. moms, ekskl. levering (scripts/designer_priser.mjs)', priser }, (a, b) => forskel(a.priser, b.priser));
}
