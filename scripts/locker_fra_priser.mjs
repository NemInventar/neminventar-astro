// Fra-priserne på lockers (Joachim 23-12-2026: "Vi skal jo ikke skrive max prisen i alle vores designs … lav fra priser i
// stedet for max priser"): hvert locker-eksempel (src/data/designer-eksempler.json) og annoncebillede
// (src/data/landing-forrest.json) regnes med samme væg, mål, træ og farve, men med de enkleste beslag: standardhængsel, fræset
// greb og den billigste af nøglelås og beslag til hængelås. Prisen regnes af designerens EGEN prismodel og gitter (ni-apps).
// Linket på sitet åbner præcis den udgave, så designeren viser den pris, der står på kortet.
//
// Kør igen, når lockergitteret eller eksemplerne ændres:  node scripts/locker_fra_priser.mjs <ni-apps-mappe>
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const rod = path.resolve(import.meta.dirname, '..'), ni = process.argv[2];
if (!ni) { console.error('Brug: node scripts/locker_fra_priser.mjs <ni-apps-mappe>'); process.exit(1); }
const D = path.resolve(ni, 'public/prisbog/designer');
const hent = (f) => import(pathToFileURL(path.join(D, f)).href);
const data = (f) => JSON.parse(readFileSync(path.join(rod, 'src/data', f), 'utf8'));
const P = (await hent('produkter/locker/produkt.js')).default, { lavPris } = await hent('produkter/locker/pris.js'), k = await hent('core/pris.js');
const gitter = JSON.parse(readFileSync(path.join(D, 'prisgitter-locker.json'), 'utf8')), salg = k.salg ?? k.web;
const model = lavPris({ D: gitter, MOMS: k.MOMS, web: salg, salg });
const pris = (st) => {
  const hel = { ...P.standard, ...st }, v = model.vare(P.regler ? P.regler(hel) : hel, { kunde: 'privat' });
  if (!v.ok) throw new Error(`ingen pris: ${JSON.stringify(st)}`);
  return Math.round(v.ex);
};
// Uden låger har rummet ingen beslag at spare på. Ellers den billigste udgave, aldrig dyrere end den viste.
function fra(st) {
  const vist = pris(st);
  const valg = st.laager === 'uden' ? [] : ['haengelaas', 'noegle'].map((laas) => ({ ...st, haengsel: 'standard', greb: 'fraeset', laas }));
  const bedst = valg.map((s) => ({ st: s, ex: pris(s) })).sort((a, b) => a.ex - b.ex)[0];
  return bedst && bedst.ex < vist ? { ex: bedst.ex, vist, st: bedst.st } : { ex: vist, vist, st };
}
const eksempler = Object.fromEntries(data('designer-eksempler.json').filter((e) => e.produkt === 'locker').map((e) => [e.id, fra(e.st)]));
const annoncer = {};
for (const liste of Object.values(data('landing-forrest.json'))) {
  if (!Array.isArray(liste)) continue;
  for (const im of liste) {
    const u = im.pris && im.href ? new URL(im.href) : null;
    if (u?.searchParams.get('p') !== 'locker') continue;
    annoncer[im.src] = fra(JSON.parse(Buffer.from(u.searchParams.get('t'), 'base64url').toString('utf8')));
  }
}
// Sidens første billede (src/data/landing-top.json "foerst"): prisen på netop det skab, billedet viser, uden at skifte beslag.
const foerst = {};
for (const { foerst: f } of Object.values(data('landing-top.json'))) if (f) { const ex = pris(f.st); foerst[f.id] = { ex, vist: ex, st: f.st }; }
writeFileSync(path.join(rod, 'src/data/locker-fra-priser.json'), JSON.stringify({
  gitter: gitter.regnet, note: 'ekskl. moms og levering, hele væggen · vist = prisen på det, billedet viser · st = den udgave, linket åbner (scripts/locker_fra_priser.mjs)',
  eksempler, annoncer, foerst }, null, 1) + '\n');
const n = Object.values(eksempler).filter((x) => x.ex < x.vist).length;
console.log(`${Object.keys(eksempler).length} eksempler (${n} billigere end vist), ${Object.keys(annoncer).length} annoncebilleder, ${Object.keys(foerst).length} første billeder`);
