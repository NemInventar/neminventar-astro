// Den tyske liste til bestillingen i ni-apps: skabets id → [tysk titel, sidens navn, pris og levering i euro inkl. moms, designets
// tilstand]. Serveren regner selv prisen og afviser ordren, hvis den ikke er lig listen. Køres, når serien, prisen eller momsen ændres.
//   node --experimental-strip-types scripts/spinde-de-eksport.ts <ni-apps-mappe>
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { KURS, MWST, bruttoDe, lieferBruttoDe, slugDe, titelDe } from '../src/lib/standardspinde-de.ts';

const ni = process.argv[2];
if (!ni) { console.error('Brug: node --experimental-strip-types scripts/spinde-de-eksport.ts <ni-apps-mappe>'); process.exit(1); }
const { skabe } = JSON.parse(readFileSync(new URL('../src/data/standardskabe.json', import.meta.url), 'utf8'));
const ud = path.join(ni, 'supabase/functions/designer-ordre/spinde-de.js');
writeFileSync(ud, `// GENERERET af scripts/spinde-de-eksport.ts i neminventar-astro. Ret ikke i hånden.\n// id: [tysk titel, sidens navn, pris i euro inkl. moms, levering i euro inkl. moms, tilstand]\nexport const LISTE_KURS = ${KURS};\nexport const LISTE_MWST = ${MWST};\nexport const SPINDE = {\n${
  skabe.map((s: any) => `  ${JSON.stringify(s.id)}: ${JSON.stringify([titelDe(s), slugDe(s), bruttoDe(s), lieferBruttoDe(s), s.st])},`).join('\n')}\n};\n`);
console.log(`${skabe.length} skabe → ${ud}`);
