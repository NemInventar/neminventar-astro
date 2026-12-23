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
    assert.equal(f.vist, PRIS[e.id].ex, `${e.id}: kør designer_eksempler.py --kun-priser og locker_fra_priser.mjs igen`);
  }
});

test('fra-prisen skifter kun beslagene: samme væg, mål, træ, farve og indretning', () => {
  for (const e of LOCKERS) {
    const rest = (st: Record<string, unknown>) => Object.fromEntries(Object.entries(st).filter(([k]) => !BESLAG.includes(k)));
    assert.deepEqual(rest(FRA.eksempler[e.id].st), rest(e.st), e.id);
  }
});

test('eksemplet med ramme, bronzegreb og elektronisk lås: 6.640 kr. pr. søjle, ikke 11.120', () => {
  const f = FRA.eksempler['ramme-dark-roast-elektronisk'];
  assert.equal(f.vist / 10, 11120);
  assert.ok(f.ex / 10 <= 6640);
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
  assert.match(las('../components/sider/Landingsside.astro'), /annonceFra\(f\.src\)/);
  assert.match(las('../pages/en/lockers.astro'), /eksempelLink\(fraEksempel\(e\)\)/);
});
