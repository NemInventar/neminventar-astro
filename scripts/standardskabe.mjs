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

// navn = skabets eget navn i ental, sidst i titlen (dét, folk allerede finder siderne på) · slags = valg i designeren oven på standarden (samme liste som
// STANDARDSKABE i ni-apps produkter/locker/produkt.js, testen dér holder dem ens). Rækkefølgen er oversigtens
const HUL = 'Hullerne i lågerne giver luft til tøj og sko.', INDE = 'Lågen sidder inde i rammen, plan med skabets forkant.', SKO = 'Foran står en bænk i birk med åbne rum til sko.';
const TYPER = [
  { id: 'garderobeskab', navn: 'Garderobeskab', flertal: 'Garderobeskabe', slags: { raekker: 1, h: 180, d: 50 }, brug: 'Ét højt rum pr. person.' },
  { id: 'garderobeskab-inde', navn: 'Garderobeskab', flertal: 'Garderobeskabe med indeliggende låger', slags: { raekker: 1, h: 180, d: 50, placering: 'inde' }, brug: `Ét højt rum pr. person. ${INDE}` },
  { id: 'omklaedningsskab', navn: 'Omklædningsskab', flertal: 'Omklædningsskabe', slags: { raekker: 2, h: 90, d: 50 }, brug: 'To rum over hinanden, så to personer deler én søjle.' },
  { id: 'omklaedningsskab-inde', navn: 'Omklædningsskab', flertal: 'Omklædningsskabe med indeliggende låger', slags: { raekker: 2, h: 90, d: 50, placering: 'inde' }, brug: `To rum over hinanden. ${INDE}` },
  { id: 'sportslocker', navn: 'Sportslocker', flertal: 'Sportslockers', slags: { raekker: 2, h: 90, d: 50, huller: 'overalt' }, brug: `To rum over hinanden. ${HUL}` },
  { id: 'sportslocker-inde', navn: 'Sportslocker', flertal: 'Sportslockers med indeliggende låger', slags: { raekker: 2, h: 90, d: 50, huller: 'overalt', placering: 'inde' }, brug: `To rum over hinanden. ${INDE} ${HUL}` },
  { id: 'sportslocker-hoej', navn: 'Høj sportslocker', flertal: 'Høje sportslockers', slags: { raekker: 1, h: 180, d: 50, huller: 'overalt' }, brug: `Ét højt rum pr. person. ${HUL}` },
  { id: 'sportslocker-hoej-inde', navn: 'Høj sportslocker', flertal: 'Høje sportslockers med indeliggende låger', slags: { raekker: 1, h: 180, d: 50, huller: 'overalt', placering: 'inde' }, brug: `Ét højt rum pr. person. ${INDE} ${HUL}` },
  { id: 'sportslocker-lille', navn: 'Lille sportslocker', flertal: 'Små sportslockers', slags: { raekker: 3, h: 60, d: 45, huller: 'overalt' }, brug: `Tre rum over hinanden. ${HUL}` },
  { id: 'sportslocker-baenk', navn: 'Sportslocker med bænk', flertal: 'Sportslockers med bænk', soejler: [2, 3, 4], slags: { raekker: 2, h: 80, d: 50, huller: 'overalt', sokkel: 'baenk' }, brug: `To rum over hinanden. ${HUL} ${SKO}` },
  { id: 'sportslocker-baenk-hoej', navn: 'Høj sportslocker med bænk', flertal: 'Høje sportslockers med bænk', soejler: [2, 3, 4], slags: { raekker: 1, h: 160, d: 50, huller: 'overalt', sokkel: 'baenk' }, brug: `Ét højt rum pr. person. ${HUL} ${SKO}` },
  { id: 'personaleskab', navn: 'Personaleskab', flertal: 'Personaleskabe', slags: { raekker: 3, h: 60, d: 45 }, brug: 'Tre rum over hinanden til taske, trøje og madpakke.' },
  { id: 'elevskab', navn: 'Elevskab', flertal: 'Elevskabe', slags: { raekker: 4, h: 45, d: 45 }, brug: 'Fire rum over hinanden til bøger, computer og taske.' },
  { id: 'skolelocker', navn: 'Skolelocker', flertal: 'Skolelockers med huller', slags: { raekker: 4, h: 45, d: 45, huller: 'top' }, brug: 'Fire rum over hinanden. Hullerne øverst i lågen giver luft i rummet.' },
  { id: 'garderobeskab-bredt', navn: 'Bredt garderobeskab', flertal: 'Brede garderobeskabe', slags: { raekker: 1, h: 180, d: 50, b: 40 }, brug: 'Ét højt rum pr. person, 40 cm bredt, så der er plads til en stor jakke.' },
  { id: 'omklaedningsskab-bredt', navn: 'Bredt omklædningsskab', flertal: 'Brede omklædningsskabe', slags: { raekker: 2, h: 90, d: 50, b: 40 }, brug: 'To rum over hinanden, 40 cm brede, så der er plads til en sportstaske.' },
];
const FARVER = [
  { id: 'fyr', kulør: 'natur', navn: 'fyr', farve: 'Natur', olie: 'Klar olie, så træet ses' },
  { id: 'groen', kulør: 'fern', navn: 'grønne låger', farve: 'Grøn', olie: 'Grøn olie (Fern)' },
  { id: 'blaa', kulør: 'blaa', navn: 'blå låger', farve: 'Blå', olie: 'Blå olie' },
  { id: 'roedbrun', kulør: 'roedbrun', navn: 'rødbrune låger', farve: 'Rødbrun', olie: 'Rødbrun olie' },
  { id: 'moerkebrun', kulør: 'dark-roast', navn: 'mørkebrune låger', farve: 'Mørkebrun', olie: 'Mørkebrun olie (Dark Roast)' },
  { id: 'hvid', kulør: 'cotton-white', navn: 'hvide låger', farve: 'Hvid', olie: 'Hvid olie (Cotton White)' },
];
// Titlen er sidens overskrift og begyndelsen af titlen hos Google (google-produkter.ts lægger målene til). "Lockers" står først som et
// ord for sig selv, for ellers viser Google ikke skabene på "lockers": før 01-01-2027 havde ingen af de 372 ordet alene. Med ét rum
// er det én locker og én låge.
const titel = (t, f, hel, rum) => {
  const en = rum === 1, L = en ? 'Locker' : 'Lockers', navn = t.navn.toLowerCase().replace(' med bænk', '');
  const laager = f.id === 'fyr' ? `${en ? 'låge' : 'låger'} i fyr` : en ? `${f.farve.toLowerCase()} låge` : f.navn;
  if (hel.placering === 'inde') return `${L} i træ, ${rum} rum, indeliggende ${laager}, ${navn}`;
  if (hel.sokkel === 'baenk') return `${L} i træ med bænk, ${rum} rum, ${laager}, ${navn}`;
  return hel.huller === 'ingen' ? `${L} i træ med ${rum} rum, ${laager}, ${navn}` : `${L} i træ, ${rum} rum, ${laager} med huller, ${navn}`;
};
const T = 1.8;
const ud = [];
for (const t of TYPER) for (const n of t.soejler ?? [1, 2, 3, 4]) for (const f of FARVER) {
  const st = { soejler: n, b: 30, ...t.slags, mat: 'kryds', front: f.id === 'fyr' ? 'som' : 'farve',
    farve: { kryds: 'natur', laage: f.kulør === 'natur' ? 'blaa' : f.kulør }, haengsel: 'standard', greb: 'fraeset', laas: 'noegle',
    laasPlads: t.slags.raekker === 1 ? 'midt' : 'naa' };   // låsen i øverste række sad ellers 185 cm over gulvet; samme pris
  const hel = P.regler({ ...P.standard, ...st });
  for (const [x, v] of Object.entries(st)) if (JSON.stringify(hel[x]) !== JSON.stringify(v) && typeof v !== 'object') throw new Error(`${t.id} ${n}: designeren ændrer ${x}`);
  const v = model.vare(hel, { kunde: 'privat' });
  if (!v.ok) throw new Error(`${t.id} ${n} ${f.id}: ingen pris`);
  const { raekker, h, b } = hel, rum = n * raekker, ex = Math.round(v.ex);
  // leveringen til kantstenen, som designerens kurv og Google-filen viser den (inkl. moms, i hele ører)
  const lev = Math.round(model.levering.pris([{ st: hel, antal: 1 }], { kunde: 'privat', form: 'samlet', trin: 'kantsten' }) * k.MOMS * 100) / 100;
  if (!(lev > 0)) throw new Error(`${t.id} ${n}: ingen leveringspris`);
  // udvendige mål: fra delene selv, med sokkel, låge og bænk, uden låsens knap · indvendigt: rummet mellem pladerne
  const dele = P.dele(hel).filter((x) => ['plade', 'laage', 'sokkel'].includes(x.type));
  const mål = (i) => Math.round((Math.max(...dele.map((x) => x.pos[i] + x.str[i] / 2)) - Math.min(...dele.map((x) => x.pos[i] - x.str[i] / 2))) * 100);
  ud.push({
    id: `${t.id}-${rum}-rum-${f.id}`, type: t.id, gruppe: `${t.id}-${rum}-rum`, farve: f.farve, olie: f.olie,
    titel: titel(t, f, hel, rum), brug: t.brug,
    rum, soejler: n, raekker, maal: { b: mål(0), h: mål(1), d: mål(2) }, inde: { b: Math.round(b - T), h: Math.round(h - T) },
    ...(hel.huller !== 'ingen' ? { huller: hel.huller } : {}), ...(hel.sokkel === 'baenk' ? { baenk: true } : {}), ...(hel.placering === 'inde' ? { indeliggende: true } : {}),
    ex, inkl: Math.round(ex * k.MOMS), lev, st,
  });
}
writeFileSync(path.join(rod, 'src/data/standardskabe.json'), JSON.stringify({ gitter: gitter.regnet,
  note: 'skrives af scripts/standardskabe.mjs · ret aldrig i hånden · ex/inkl = hele skabet uden levering', typer: TYPER.map(({ id, flertal, brug }) => ({ id, flertal, brug })), skabe: ud }, null, 1) + '\n');
console.log(`${ud.length} skabe · ${Math.min(...ud.map((x) => x.inkl))}-${Math.max(...ud.map((x) => x.inkl))} kr. inkl. moms`);

