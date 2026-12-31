// Filer, der har været udgivet, skal blive ved med at svare (31-12-2026).
//
// GitHub Pages kan ikke omdirigere en fil. Når et build giver en fil et nyt navn, svarer det gamle navn 404 fra samme minut,
// også over for en søgemaskine, der læste siden i går. Bing melder om 60-100 adresser i døgnet med 4xx siden 24-12-2026.
// To slags filer skifter navn:
//   /_astro/  js og css med hash i navnet: et nyt navn, hver gang filen ændres (op til 24 udgivelser på en dag)
//   /_b/      billeder: en ny alt-tekst gav nyt navn indtil 18-12-2026, og en bredde, ingen side bruger mere, bliver ikke skrevet
//
// Efter buildet lægges de tilbage, uden at en side peger på dem:
//   /_astro/  filerne fra de sidste ASTRO_DAGE dages builds, fra cachen (.cache/lokale-billeder, som deploy.yml gemmer)
//   /_b/      gamle navne på et billede, der STADIG er på sitet (samme kilde-id): en kopi af den nærmeste bredde i dag.
//             Er billedet taget af sitet, kommer det ikke tilbage: så er 404 det rigtige svar.
// De gamle navne kommer fra cachen (det, tidligere builds skrev) og fra src/data/gamle-billednavne.json: 1.177 navne fundet
// 31-12-2026 i 20 ældre builds. { "<kilde-id>.<ext>": { "<navn>": ["w800", …] } }
// Slå det fra med GAMLE_ADRESSER=0.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ASTRO_DAGE = 30;
const BILLED_DAGE = 180;
const ASTRO_RE = /\.(?:m?js|css|woff2?)$/;
const BILLED_RE = /^(.+)-([0-9a-f]{8})-((?:w\d+|x|orig)(?:-[0-9a-f]{6})?)\.([a-z0-9]+)$/;

const bredde = (variant) => Number(variant.match(/^w(\d+)/)?.[1] ?? 0);

/** Navnene fra src/data/gamle-billednavne.json som filnavne. */
export const navneFraFil = (fil) => Object.entries(fil).flatMap(([k, stammer]) => {
  const [id, ext] = k.split('.');
  return Object.entries(stammer).flatMap(([stamme, varianter]) => varianter.map((v) => `${stamme}-${id}-${v}.${ext}`));
});

/** Hvilken af dagens filer et gammelt navn skal være en kopi af: samme kilde-id og format, nærmeste bredde. null = billedet er væk. */
export function findKilde(gammelt, idag) {
  const m = gammelt.match(BILLED_RE);
  const kandidater = m && idag.get(`${m[2]}.${m[4]}`);
  if (!kandidater?.length) return null;
  const w = bredde(m[3]);
  return kandidater.reduce((a, b) => (Math.abs(b.w - w) < Math.abs(a.w - w) ? b : a)).fil;
}

const laes = async (mappe) => { try { return await fs.readdir(mappe); } catch { return []; } };

/** Lægger de gamle filer tilbage i dist. Returnerer { astro, billeder }: antal filer lagt tilbage. */
export async function bevarAdresser({ dist, cache, seed = {}, nu = new Date(), log = console }) {
  const ud = { astro: 0, billeder: 0 };
  const iDag = nu.toISOString().slice(0, 10);
  const graense = (dage) => new Date(nu.getTime() - dage * 864e5).toISOString().slice(0, 10);
  const lager = path.join(cache, 'astro');
  await fs.mkdir(lager, { recursive: true });
  const indeksSti = path.join(cache, 'adresser.json');
  let indeks = {};
  try { indeks = JSON.parse(await fs.readFile(indeksSti, 'utf8')); } catch { /* ny cache */ }
  const sidst = { astro: { ...indeks.astro }, b: { ...indeks.b } }; // filnavn → sidste dag, et build selv skrev filen

  // /_astro/: dagens filer gemmes, og de forrige lægges tilbage
  const astro = path.join(dist, '_astro');
  const nyeAstro = new Set((await laes(astro)).filter((f) => ASTRO_RE.test(f)));
  for (const f of nyeAstro) { await fs.copyFile(path.join(astro, f), path.join(lager, f)); sidst.astro[f] = iDag; }
  for (const f of await laes(lager)) {
    if (nyeAstro.has(f)) continue;
    if (sidst.astro[f] >= graense(ASTRO_DAGE)) { await fs.copyFile(path.join(lager, f), path.join(astro, f)); ud.astro++; }
    else { await fs.rm(path.join(lager, f), { force: true }); delete sidst.astro[f]; }
  }
  for (const f of Object.keys(sidst.astro)) if (sidst.astro[f] < graense(ASTRO_DAGE)) delete sidst.astro[f];

  // /_b/: kun navne på billeder, der stadig er på sitet
  const b = path.join(dist, '_b');
  const nyeB = new Set(await laes(b));
  const idag = new Map();
  for (const f of [...nyeB].sort()) {
    const m = f.match(BILLED_RE);
    if (!m) continue;
    const k = `${m[2]}.${m[4]}`;
    if (!idag.has(k)) idag.set(k, []);
    idag.get(k).push({ w: bredde(m[3]), fil: f });
  }
  for (const f of Object.keys(sidst.b)) if (sidst.b[f] < graense(BILLED_DAGE)) delete sidst.b[f];
  for (const f of new Set([...navneFraFil(seed), ...Object.keys(sidst.b)])) {
    if (nyeB.has(f)) continue;
    const kilde = findKilde(f, idag);
    if (kilde) { await fs.copyFile(path.join(b, kilde), path.join(b, f)); ud.billeder++; }
  }
  for (const f of nyeB) if (BILLED_RE.test(f)) sidst.b[f] = iDag;

  await fs.writeFile(indeksSti, JSON.stringify(sidst));
  log.info(`gamle-adresser: ${ud.astro} filer i _astro og ${ud.billeder} billednavne i _b svarer stadig`);
  return ud;
}

/** Astro-integration. Skal stå efter lokaleBilleder(), som skriver dist/_b. */
export default function gamleAdresser() {
  let root;
  return {
    name: 'gamle-adresser',
    hooks: {
      'astro:config:done': ({ config }) => { root = fileURLToPath(config.root); },
      'astro:build:done': async ({ dir, logger }) => {
        if (process.env.GAMLE_ADRESSER === '0') { logger.info('slået fra (GAMLE_ADRESSER=0)'); return; }
        try {
          const seed = JSON.parse(await fs.readFile(path.join(root, 'src', 'data', 'gamle-billednavne.json'), 'utf8'));
          await bevarAdresser({
            dist: fileURLToPath(dir), seed, log: { info: (m) => logger.info(m) },
            cache: process.env.LOKALE_BILLEDER_CACHE || path.join(root, '.cache', 'lokale-billeder'),
          });
        } catch (e) {
          // Aldrig et rødt build på grund af gamle adresser: sidens egne filer er skrevet.
          logger.warn(`ADVAR gamle adresser blev ikke lagt tilbage (${e?.message ?? e})`);
        }
      },
    },
  };
}
