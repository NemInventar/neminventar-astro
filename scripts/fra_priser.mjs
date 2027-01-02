// Fra-priserne: basismodellen på hver emne- og produktside, regnet af 3D-designerens egen prismodel. Modellerne og siderne står i
// src/data/fra-modeller.json uden et eneste beløb; her regnes de til src/data/fra-priser.json. Siderne, beskrivelserne, llms.txt
// og de engelske, svenske og norske lockersider læser alle den fil, og linket åbner præcis den model, prisen gælder.
//
//   node scripts/fra_priser.mjs <ni-apps-mappe> [--tjek]     (--tjek skriver ikke; slutter med 1, hvis noget ville ændre sig)
//
// Kør den sammen med scripts/designer_priser.mjs, når designerens priser ændres. Vil designeren rette et mål eller et valg i
// en basismodel, stopper scriptet: så kan den besøgende ikke åbne den model til den pris.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const rod = path.resolve(import.meta.dirname, '..'), ni = process.argv[2], TJEK = process.argv.includes('--tjek');
if (!ni) { console.error('Brug: node scripts/fra_priser.mjs <ni-apps-mappe> [--tjek]'); process.exit(1); }
const D = path.resolve(ni, 'public/prisbog/designer');
const hent = (f) => import(pathToFileURL(path.join(D, f)).href);
const k = await hent('core/pris.js'), perm = await hent('core/permalink.js'), kat = await hent('core/katalog.js');
const salg = k.salg ?? k.web, kendte = {};
async function model(p) {
  if (kendte[p]) return kendte[p];
  const P = (await hent(`produkter/${p}/produkt.js`)).default;
  if (!P.prisModul || P.prisOffentlig === false) throw new Error(`${p}: designeren viser ingen pris`);
  const m = await hent(`produkter/${p}/pris.js`), G = JSON.parse(readFileSync(path.resolve(D, 'produkter', p, m.GITTER), 'utf8'));
  return (kendte[p] = { P, G, pris: m.lavPris({ D: G, MOMS: k.MOMS, web: salg, salg }) });
}
// → { ex, inkl } eller null, når designeren retter et valg (tilvalget kan ikke kombineres med modellen)
async function regn(p, raa) {
  const M = await model(p), { st, afvist } = perm.rens(M.P, raa, { paletter: kat.PALETTER });
  const rettet = Object.entries(raa).filter(([x, v]) => typeof v !== 'object' && x in st && String(st[x]) !== String(v)).map(([x]) => x);
  if (afvist.length || rettet.length) return { fejl: [...afvist, ...rettet].join(', ') };
  const v = M.pris.vare(st, { kunde: 'privat' });
  return v.ok ? { ex: Math.round(v.ex), inkl: Math.round(v.inkl) } : { fejl: 'ingen pris' };
}
const skal = async (p, raa, hvad) => { const v = await regn(p, raa); if (v.fejl) throw new Error(`${hvad}: ${v.fejl}`); return v; };
const fil = (f) => path.join(rod, 'src/data', f);
const DEF = JSON.parse(readFileSync(fil('fra-modeller.json'), 'utf8'));

const modeller = {}, gitter = {};
for (const [id, m] of Object.entries(DEF.modeller)) {
  const v = await skal(m.p, m.st, id);
  const lille = m.lille && await skal(m.p, { ...m.st, ...m.lille.st }, `${id}, lille ordre`);
  const valg = {};
  for (const x of m.valg) {
    if (!DEF.valg[x]) throw new Error(`${id}: tilvalget ${x} findes ikke`);
    const t = await regn(m.p, { ...m.st, ...DEF.valg[x].st });
    if (!t.fejl) valg[x] = t.ex - v.ex;
  }
  modeller[id] = { ...v, ...(lille && { lille }), valg };
  gitter[m.p] = (await model(m.p)).G.regnet;
}
const lockerpriser = {};
for (const [id, m] of Object.entries(DEF.lockerpriser)) lockerpriser[id] = (await skal(m.p ?? 'locker', m.st, id)).ex;

const gammel = existsSync(fil('fra-priser.json')) ? JSON.parse(readFileSync(fil('fra-priser.json'), 'utf8')) : {};
const tal = (x) => JSON.stringify([x.gitter, x.modeller, x.lockerpriser]);
const ny = { note: 'ekskl. og inkl. moms for hele modellen, uden levering og montage · valg = tillæg for hele modellen, ekskl. moms (scripts/fra_priser.mjs)', gitter, modeller, lockerpriser };
const ens = tal(gammel) === tal(ny);
console.log(ens ? 'fra-priser.json: uændret' : 'fra-priser.json: ændret');
for (const [id, v] of Object.entries(modeller)) if (gammel.modeller?.[id]?.ex !== v.ex) console.log(`  ${id}: ${gammel.modeller?.[id]?.ex ?? '–'} → ${v.ex}`);
for (const [id, v] of Object.entries(lockerpriser)) if (gammel.lockerpriser?.[id] !== v) console.log(`  lockerpriser.${id}: ${gammel.lockerpriser?.[id] ?? '–'} → ${v}`);
if (!TJEK && !ens) writeFileSync(fil('fra-priser.json'), JSON.stringify(ny, null, 1) + '\n');
if (TJEK && !ens) process.exit(1);
