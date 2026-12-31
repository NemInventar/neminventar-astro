import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const D = JSON.parse(readFileSync(new URL('../data/standardskabe.json', import.meta.url), 'utf8'));
const S = D.skabe as { id: string; type: string; gruppe: string; farve: string; titel: string; ex: number; inkl: number; rum: number; soejler: number; raekker: number; st: Record<string, unknown> }[];

test('hvert standardskab har sin egen adresse, titel og sit eget foto', () => {
  assert.equal(new Set(S.map((s) => s.id)).size, S.length);
  assert.equal(new Set(S.map((s) => s.titel)).size, S.length);
  for (const s of S) {
    assert.match(s.id, /^[a-z0-9-]+$/);
    assert.ok(s.id.length <= 47, `${s.id}: Googles id må højst være 50 tegn med NI- foran`);
    assert.ok(existsSync(new URL(`../../public/billeder/standardskabe/${s.id}.jpg`, import.meta.url)), `${s.id}: mangler foto`);
    for (const b of ['', ...(s.farve === 'Natur' ? ['-aaben'] : [])]) assert.ok(existsSync(new URL(`../../public/billeder/standardskabe-rum/${s.id}${b}.webp`, import.meta.url)), `${s.id}${b}: mangler billedet i lokalet (scripts/standardskabe_rum.cjs)`);
  }
});

// "Lockers" skal stå først som et ord for sig selv, ellers viser Google ikke skabene på "lockers". Google klipper en vares titel ved cirka 70
// tegn, og et søgeresultat ved cirka 65. Kun fyrresiderne er i søgeresultatet; de andre farver peger på dem med canonical.
test('titlen begynder med Lockers og er kort nok til Google', () => {
  for (const s of S) {
    assert.match(s.titel, s.rum === 1 ? /^Locker i træ/ : /^Lockers i træ/, s.id);
    assert.ok(s.titel.length <= (s.farve === 'Natur' ? 65 : 70), `${s.titel}: ${s.titel.length} tegn er for langt`);
  }
});

// Et billede lavet med AI skal have mærket i selve filen, ellers afviser Google varen (IPTC DigitalSourceType)
test('de seks billeder i et lokale findes og er mærket som AI', () => {
  const kilde = readFileSync(new URL('./standardskabe.ts', import.meta.url), 'utf8'), ids = [...(kilde.match(/STEMNING = new Set\(\[([^\]]+)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.equal(ids.length, 6);
  for (const id of ids) {
    assert.ok(S.some((s) => s.id === id), `${id}: findes ikke længere`);
    assert.ok(readFileSync(new URL(`../../public/billeder/standardskabe-ai/${id}.jpg`, import.meta.url)).includes('trainedAlgorithmicMedia'), `${id}: mangler AI-mærket`);
  }
});

test('prisen er fra-prisen: standardbeslag, og med moms er 25 % oveni', () => {
  for (const s of S) {
    assert.deepEqual([s.st.haengsel, s.st.greb, s.st.laas, s.st.mat], ['standard', 'fraeset', 'noegle', 'kryds'], s.id);
    assert.equal(s.inkl, Math.round(s.ex * 1.25), s.id);
    assert.equal(s.rum, s.soejler * s.raekker, s.id);
  }
});

test('et større skab koster aldrig mindre, og klar olie er den billigste farve og står først', () => {
  for (const s of S) {
    for (const x of S) if (x.type === s.type && x.farve === s.farve && x.soejler > s.soejler) assert.ok(x.ex > s.ex, `${x.id} < ${s.id}`);
    const g = S.filter((x) => x.gruppe === s.gruppe);
    assert.equal(g[0].farve, 'Natur');
    assert.ok(g[0].ex <= s.ex, s.id);
  }
});

// Udenpåliggende låger dækker korpuskanterne og er lidt større (Milot 27-12-2026), så de vejer mere, og leveringen er nogle kroner dyrere
test('indeliggende låger koster det samme som udenpåliggende, og leveringen er højst 10 kr. billigere', () => {
  const inde = S.filter((s) => s.st.placering === 'inde');
  assert.equal(inde.length, 96);
  for (const s of inde) {
    const ude = S.find((x) => x.id === s.id.replace('-inde-', '-')) as typeof s & { lev: number };
    assert.equal(s.inkl, ude?.inkl, s.id);
    const forskel = ude.lev - (s as typeof ude).lev;
    assert.ok(forskel >= 0 && forskel <= 10, `${s.id} ${forskel}`);
  }
});
