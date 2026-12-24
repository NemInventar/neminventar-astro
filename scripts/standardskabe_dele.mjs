// Delene i hvert standardskab (hver plade, låge, lås og grebsfræsning med mål og plads) fra designerens egen produktfil, til
// renderingen (scripts/standardskabe_render.py). Skriver JSON på stdout: node scripts/standardskabe_dele.mjs <ni-apps-mappe>
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const D = path.resolve(process.argv[2], 'public/prisbog/designer');
const { hulcentre } = await import(pathToFileURL(path.join(D, 'core/perforering.js')).href);
const P = (await import(pathToFileURL(path.resolve(process.argv[2], 'public/prisbog/designer/produkter/locker/produkt.js')).href)).default;
const { skabe } = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../src/data/standardskabe.json'), 'utf8'));
process.stdout.write(JSON.stringify(skabe.map((s) => ({ id: s.id, kuloer: s.st.front === 'farve' ? s.st.farve.laage : 'natur',
  dele: P.dele(P.regler({ ...P.standard, ...s.st })).map(({ id, type, str, pos, materiale, aare, perforering: p }) => ({ id, type, str, pos, materiale, aare,
    ...(p ? { huller: { d: p.d, centre: hulcentre(str[0], str[1], p, pos) } } : {}) })) }))));
