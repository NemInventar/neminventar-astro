// Standardskabene (Joachim 23-12-2026: "lav en produktside så vi kan begynde at feature produkter oppe i den der bjælke. Vi
// skal have mange produkter derop"): små skabe med faste mål, hver med sin egen side (/standardskabe/<id>/), pris og rendering på
// hvid baggrund, så de kan ligge i Googles produktbjælke. Samme skab fra datafilen er: siden, prisen, fotoet, linket til
// designeren og rækken i Google-filen. Prisen regnes af designerens EGEN prismodel og gitter, aldrig i hånden.
//
//   node scripts/standardskabe.mjs <ni-apps-mappe>
// Google-filen (/standardskabe/google-produkter.tsv) laves af sitets eget build fra de samme data.
// Derefter renderinger af nye skabe: python scripts/standardskabe_render.py <ni-apps-mappe>
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const rod = path.resolve(import.meta.dirname, '..'), ni = process.argv[2];
if (!ni) { console.error('Brug: node scripts/standardskabe.mjs <ni-apps-mappe>'); process.exit(1); }
const D = path.resolve(ni, 'public/prisbog/designer');
const hent = (f) => import(pathToFileURL(path.join(D, f)).href);
const P = (await hent('produkter/locker/produkt.js')).default, { lavPris } = await hent('produkter/locker/pris.js'), k = await hent('core/pris.js');
const gitter = JSON.parse(readFileSync(path.join(D, 'prisgitter-locker.json'), 'utf8')), salg = k.salg ?? k.web;
const model = lavPris({ D: gitter, MOMS: k.MOMS, web: salg, salg });

const TYPER = [
  { id: 'garderobeskab', navn: 'Garderobeskab', flertal: 'Garderobeskabe', raekker: 1, h: 180, d: 50, soejler: [1, 2, 3, 4], brug: 'Ét højt rum pr. person.' },
  { id: 'omklaedningsskab', navn: 'Omklædningsskab', flertal: 'Omklædningsskabe', raekker: 2, h: 90, d: 50, soejler: [1, 2, 3, 4], brug: 'To rum over hinanden, så to personer deler én søjle.' },
  { id: 'personaleskab', navn: 'Personaleskab', flertal: 'Personaleskabe', raekker: 3, h: 60, d: 45, soejler: [1, 2, 3, 4], brug: 'Tre rum over hinanden til taske, trøje og madpakke.' },
  { id: 'elevskab', navn: 'Elevskab', flertal: 'Elevskabe', raekker: 4, h: 45, d: 45, soejler: [1, 2, 3, 4], brug: 'Fire rum over hinanden til bøger, computer og taske.' },
];
const FARVER = [
  { id: 'fyr', kulør: 'natur', navn: 'fyr', farve: 'Natur', olie: 'Klar olie, så træet ses' },
  { id: 'groen', kulør: 'fern', navn: 'grønne låger', farve: 'Grøn', olie: 'Grøn olie (Fern)' },
  { id: 'blaa', kulør: 'blaa', navn: 'blå låger', farve: 'Blå', olie: 'Blå olie' },
  { id: 'roedbrun', kulør: 'roedbrun', navn: 'rødbrune låger', farve: 'Rødbrun', olie: 'Rødbrun olie' },
  { id: 'moerkebrun', kulør: 'dark-roast', navn: 'mørkebrune låger', farve: 'Mørkebrun', olie: 'Mørkebrun olie (Dark Roast)' },
  { id: 'hvid', kulør: 'cotton-white', navn: 'hvide låger', farve: 'Hvid', olie: 'Hvid olie (Cotton White)' },
];
// udvendige mål: gavlen i enden, toppen og soklen lægges til, og lågen (18 mm) ligger foran skabet · indvendigt: rummet mellem pladerne
const B = 30, T = 1.8, SOKKEL = 11;
const ud = [];
for (const t of TYPER) for (const n of t.soejler) for (const f of FARVER) {
  const st = { soejler: n, raekker: t.raekker, b: B, h: t.h, d: t.d, mat: 'kryds', front: f.id === 'fyr' ? 'som' : 'farve',
    farve: { kryds: 'natur', laage: f.kulør === 'natur' ? 'blaa' : f.kulør }, haengsel: 'standard', greb: 'fraeset', laas: 'noegle',
    laasPlads: t.raekker === 1 ? 'midt' : 'naa' };   // låsen i øverste række sad ellers 185 cm over gulvet; samme pris
  const hel = P.regler({ ...P.standard, ...st });
  for (const [x, v] of Object.entries(st)) if (JSON.stringify(hel[x]) !== JSON.stringify(v) && typeof v !== 'object') throw new Error(`${t.id} ${n}: designeren ændrer ${x}`);
  const v = model.vare(hel, { kunde: 'privat' });
  if (!v.ok) throw new Error(`${t.id} ${n} ${f.id}: ingen pris`);
  const rum = n * t.raekker, ex = Math.round(v.ex);
  // leveringen til kantstenen, som designerens kurv og Google-filen viser den (inkl. moms, i hele ører)
  const lev = Math.round(model.levering.pris([{ st: hel, antal: 1 }], { kunde: 'privat', form: 'samlet', trin: 'kantsten' }) * k.MOMS * 100) / 100;
  if (!(lev > 0)) throw new Error(`${t.id} ${n}: ingen leveringspris`);
  ud.push({
    id: `${t.id}-${rum}-rum-${f.id}`, type: t.id, gruppe: `${t.id}-${rum}-rum`, farve: f.farve, olie: f.olie,
    titel: `${t.navn} i træ med ${rum} rum, ${f.navn}`, brug: t.brug,
    rum, soejler: n, raekker: t.raekker, rumB: B, rumH: t.h, maal: { b: Math.round(n * B + T), h: Math.round(t.raekker * t.h + T + SOKKEL), d: Math.round(t.d + T) }, inde: { b: Math.round(B - T), h: Math.round(t.h - T) },
    ex, inkl: Math.round(ex * k.MOMS), lev, st,
  });
}
writeFileSync(path.join(rod, 'src/data/standardskabe.json'), JSON.stringify({ gitter: gitter.regnet,
  note: 'skrives af scripts/standardskabe.mjs · ret aldrig i hånden · ex/inkl = hele skabet uden levering', typer: TYPER.map(({ id, flertal, brug }) => ({ id, flertal, brug })), skabe: ud }, null, 1) + '\n');
console.log(`${ud.length} skabe · ${Math.min(...ud.map((x) => x.inkl))}-${Math.max(...ud.map((x) => x.inkl))} kr. inkl. moms`);

