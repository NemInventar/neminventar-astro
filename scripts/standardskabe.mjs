// Standardskabene (Joachim 23-12-2026: "lav en produktside så vi kan begynde at feature produkter oppe i den der bjælke. Vi
// skal have mange produkter derop"): små skabe med faste mål, hver med sin egen side (/standardskabe/<id>/), pris og foto på
// hvid baggrund, så de kan ligge i Googles produktbjælke. Samme skab fra datafilen er: siden, prisen, fotoet, linket til
// designeren og rækken i Google-filen. Prisen regnes af designerens EGEN prismodel og gitter, aldrig i hånden.
//
//   node scripts/standardskabe.mjs <ni-apps-mappe> [--feed <mappe>]     (feed = Merchant Center-fil, lægges ALDRIG i public/)
// Derefter fotos af nye skabe: python scripts/standardskabe_fotos.py <ni-apps-mappe>
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const rod = path.resolve(import.meta.dirname, '..'), ni = process.argv[2];
if (!ni) { console.error('Brug: node scripts/standardskabe.mjs <ni-apps-mappe> [--feed <mappe>]'); process.exit(1); }
const D = path.resolve(ni, 'public/prisbog/designer');
const hent = (f) => import(pathToFileURL(path.join(D, f)).href);
const P = (await hent('produkter/locker/produkt.js')).default, { lavPris } = await hent('produkter/locker/pris.js'), k = await hent('core/pris.js');
const gitter = JSON.parse(readFileSync(path.join(D, 'prisgitter-locker.json'), 'utf8')), salg = k.salg ?? k.web;
const model = lavPris({ D: gitter, MOMS: k.MOMS, web: salg, salg });

const TYPER = [
  { id: 'garderobeskab', navn: 'Garderobeskab', flertal: 'Garderobeskabe', raekker: 1, h: 180, d: 50, soejler: [1, 2, 3, 4], brug: 'Ét højt rum pr. person til jakke, taske og sko.' },
  { id: 'omklaedningsskab', navn: 'Omklædningsskab', flertal: 'Omklædningsskabe', raekker: 2, h: 90, d: 50, soejler: [1, 2, 3, 4], brug: 'To rum over hinanden, så to personer deles om bredden.' },
  { id: 'personaleskab', navn: 'Personaleskab', flertal: 'Personaleskabe', raekker: 3, h: 60, d: 45, soejler: [1, 2, 3, 4], brug: 'Tre rum over hinanden til taske, trøje og madpakke.' },
  { id: 'elevskab', navn: 'Elevskab', flertal: 'Elevskabe', raekker: 4, h: 45, d: 45, soejler: [1, 2, 3, 4], brug: 'Fire rum over hinanden til bøger, computer og taske.' },
];
const FARVER = [
  { id: 'fyr', kulør: 'natur', navn: 'fyr med klar olie', farve: 'Natur' },
  { id: 'groen', kulør: 'fern', navn: 'fyr med grønne låger', farve: 'Grøn' },
  { id: 'blaa', kulør: 'blaa', navn: 'fyr med blå låger', farve: 'Blå' },
  { id: 'roedbrun', kulør: 'roedbrun', navn: 'fyr med rødbrune låger', farve: 'Rødbrun' },
  { id: 'moerkebrun', kulør: 'dark-roast', navn: 'fyr med mørkebrune låger', farve: 'Mørkebrun' },
  { id: 'hvid', kulør: 'cotton-white', navn: 'fyr med hvide låger', farve: 'Hvid' },
];
const B = 30, T = 1.8, SOKKEL = 11;
const kod = (st) => Buffer.from(JSON.stringify(st), 'utf8').toString('base64url');
const ud = [];
for (const t of TYPER) for (const n of t.soejler) for (const f of FARVER) {
  const st = { soejler: n, raekker: t.raekker, b: B, h: t.h, d: t.d, mat: 'kryds', front: f.id === 'fyr' ? 'som' : 'farve',
    farve: { kryds: 'natur', laage: f.kulør === 'natur' ? 'blaa' : f.kulør }, haengsel: 'standard', greb: 'fraeset', laas: 'noegle' };
  const hel = P.regler({ ...P.standard, ...st });
  for (const [x, v] of Object.entries(st)) if (JSON.stringify(hel[x]) !== JSON.stringify(v) && typeof v !== 'object') throw new Error(`${t.id} ${n}: designeren ændrer ${x}`);
  const v = model.vare(hel, { kunde: 'privat' });
  if (!v.ok) throw new Error(`${t.id} ${n} ${f.id}: ingen pris`);
  const rum = n * t.raekker, ex = Math.round(v.ex);
  ud.push({
    id: `${t.id}-${rum}-rum-${f.id}`, type: t.id, gruppe: `${t.id}-${rum}-rum`, farve: f.farve,
    titel: `${rum === 1 ? t.navn : t.flertal} i træ, ${rum} rum, ${f.navn}`, brug: t.brug,
    rum, soejler: n, raekker: t.raekker, rumB: B, rumH: t.h, maal: { b: Math.round(n * B + T), h: Math.round(t.raekker * t.h + T + SOKKEL), d: t.d },
    ex, inkl: Math.round(ex * k.MOMS), st,
  });
}
writeFileSync(path.join(rod, 'src/data/standardskabe.json'), JSON.stringify({ gitter: gitter.regnet,
  note: 'skrives af scripts/standardskabe.mjs · ret aldrig i hånden · ex/inkl = hele skabet uden levering', typer: TYPER.map(({ id, flertal, brug }) => ({ id, flertal, brug })), skabe: ud }, null, 1) + '\n');
console.log(`${ud.length} skabe · ${Math.min(...ud.map((x) => x.inkl))}-${Math.max(...ud.map((x) => x.inkl))} kr. inkl. moms`);

const i = process.argv.indexOf('--feed');
if (i > 0) {
  const mappe = process.argv[i + 1]; mkdirSync(mappe, { recursive: true });
  const dato = new Date(Date.now() + 80 * 864e5).toISOString().slice(0, 10) + 'T00:00+01:00', SITE = 'https://neminventar.dk';
  const felter = ['id', 'item_group_id', 'title', 'description', 'link', 'image_link', 'availability', 'availability_date', 'price', 'brand', 'mpn', 'identifier_exists', 'condition', 'google_product_category', 'product_type', 'material', 'color', 'size'];
  const rk = ud.map((x) => [`NI-${x.id}`, `NI-${x.gruppe}`, x.titel, `${x.brug} ${x.maal.b} cm bredt, ${x.maal.h} cm højt og ${x.maal.d} cm dybt, i olieret fyrrekrydsfiner med nøglelås og fræset greb.`,
    `${SITE}/standardskabe/${x.id}/`, `${SITE}/billeder/standardskabe/${x.id}.jpg`, 'backorder', dato, `${x.inkl.toFixed(2)} DKK`, 'Nem Inventar', x.id, 'no', 'new', '5938',
    TYPER.find((t) => t.id === x.type).flertal, 'fyrrekrydsfiner', x.farve, `${x.maal.b} x ${x.maal.h} x ${x.maal.d} cm`]);
  writeFileSync(path.join(mappe, 'google-produkter.tsv'), [felter, ...rk].map((r) => r.join('\t')).join('\n') + '\n');
  console.log(`Google-fil: ${rk.length} varer · mangler foto: ${ud.filter((x) => !existsSync(path.join(rod, 'public/billeder/standardskabe', `${x.id}.jpg`))).length}`);
}
export { kod };
