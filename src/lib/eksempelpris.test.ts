// Prisen på eksemplerne fra designeren (lib/eksempelpris.ts): lockers med en fra-pris (Joachim 23-12-2026: "lav fra priser i
// stedet for max priser"), andre produkter med prisen på netop den udgave. Reglen genregnes her af datafilerne.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const las = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
const data = (f: string) => JSON.parse(las(`../data/${f}`));
type Fra = { ex: number; vist: number; st: Record<string, unknown> };
const EKS = data('designer-eksempler.json') as { id: string; produkt: string; st: Record<string, unknown> }[];
const PRIS = data('designer-eksempler-priser.json').priser as Record<string, { ex: number }>;
const FRA = data('locker-fra-priser.json') as { eksempler: Record<string, Fra>; annoncer: Record<string, Fra> };
const LOCKERS = EKS.filter((e) => e.produkt === 'locker');
const BESLAG = ['haengsel', 'greb', 'laas'];

test('hvert locker-eksempel har en fra-pris, der aldrig er højere end den viste udgave', () => {
  assert.deepEqual(Object.keys(FRA.eksempler).sort(), LOCKERS.map((e) => e.id).sort());
  for (const e of LOCKERS) {
    const f = FRA.eksempler[e.id];
    assert.ok(f.ex <= f.vist, e.id);
    assert.equal(f.vist, PRIS[e.id].ex, `${e.id}: kør designer_priser.mjs (eller designer_eksempler.py --kun-priser) og locker_fra_priser.mjs igen`);
  }
});

test('fra-prisen skifter kun beslagene: samme væg, mål, træ, farve og indretning', () => {
  for (const e of LOCKERS) {
    const rest = (st: Record<string, unknown>) => Object.fromEntries(Object.entries(st).filter(([k]) => !BESLAG.includes(k)));
    assert.deepEqual(rest(FRA.eksempler[e.id].st), rest(e.st), e.id);
  }
});

// Med beslagpriserne fra 23-12-2026 (ni-apps: beslagene som tillæg) koster de dyreste beslag 1.400 kr. pr. søjle oven i
// fra-prisen på dette eksempel; før var det 4.600 kr. (11.120 mod 6.520).
test('eksemplet med ramme, bronzefarvet greb og kodelås: fra 6.520 kr. pr. søjle, og beslagene lægger højst 1.400 kr. til', () => {
  const f = FRA.eksempler['ramme-dark-roast-elektronisk'];
  assert.equal(f.ex / 10, 6520);
  assert.ok(f.vist / 10 - f.ex / 10 <= 1400, `beslagene lægger ${f.vist / 10 - f.ex / 10} kr. til pr. søjle`);
});

test('fra-udgaven har standardhængsel, fræset greb og nøglelås eller beslag til hængelås', () => {
  for (const e of LOCKERS) {
    const st = FRA.eksempler[e.id].st as { laager?: string; haengsel?: string; greb?: string; laas?: string };
    if (FRA.eksempler[e.id].ex === FRA.eksempler[e.id].vist) continue;   // billedets egen udgave er allerede den billigste
    assert.equal(st.haengsel, 'standard', e.id); assert.equal(st.greb, 'fraeset', e.id);
    assert.ok(st.laas === 'noegle' || st.laas === 'haengelaas', e.id);
  }
});

test('mobilskabe står pr. rum, andre vægge pr. søjle', () => {
  // eksempelpris.ts importerer JSON og kan ikke indlæses af node --test: reglen tjekkes i kilden og på dataene
  const kilde = las('./eksempelpris.ts');
  assert.match(kilde, /Number\(f\.st\.h \?\? 99\) < 30/);
  assert.match(kilde, /'pr\. rum plus moms'/);
  const mobil = LOCKERS.filter((e) => Number(e.st.h) < 30);
  assert.ok(mobil.length >= 4);
  for (const e of mobil) {
    const f = FRA.eksempler[e.id], rum = Number(f.st.soejler) * Number(f.st.raekker);
    assert.equal(f.ex % rum, 0, `${e.id}: prisen pr. rum er ikke et helt tal`);
  }
  assert.equal(FRA.eksempler['mobil-lockers'].ex / 30, 1000);
});

test('hver locker i annoncebillederne har en fra-pris', () => {
  for (const liste of Object.values(data('landing-forrest.json')) as { src: string; pris?: string; href?: string }[][]) {
    if (!Array.isArray(liste)) continue;
    for (const im of liste) if (im.pris && im.href?.includes('p=locker')) assert.ok(FRA.annoncer[im.src], im.src);
  }
});

test('kortene, båndet, hovedbilledet og linkene bruger fra-prisen og dens udgave', () => {
  assert.match(las('../components/DesignerEksempler.astro'), /eksempelLinkDa\(fraEksempel\(e\)\)/);
  assert.match(las('../components/sider/Landingsside.astro'), /eksempelLink\(fraUdgave\(e\)\)/);
  assert.match(las('../components/sider/Landingsside.astro'), /annonceFra\(f\.src, 'da', ENHED\)/);
  assert.match(las('../pages/en/lockers.astro'), /eksempelLink\(fraEksempel\(e\)\)/);
});
