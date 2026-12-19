// node --test scripts/tjek_linkpriser.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { linkPriser, gyldige } from './tjek_linkpriser.mjs';

const L = 'https://designer.neminventar.dk/designer?p=locker&t=abc';
// Motorens svar for mobilskabet med 30 rum og hængelås (19-12-2026): varelinjen og levering til kantsten hver for sig.
const SVAR = { ok: true, produkt: 'locker', varianter: [
  { trin: 'kantsten', ex: 30351, linjer: [{ ex: 30000 }, { ex: 351 }] },
  { trin: 'monteret', ex: 33352, linjer: [{ ex: 30000 }, { ex: 552 }, { ex: 2800 }] },
] };

test('finder beløbet i linkteksten på dansk og engelsk, og springer links uden pris over', () => {
  assert.deepEqual(linkPriser(`koster [30.351 kr.](${L}) plus moms`).map((x) => x.beloeb), [30351]);
  assert.deepEqual(linkPriser(`cost [DKK 3,033 per compartment](${L})`).map((x) => x.beloeb), [3033]);
  assert.deepEqual(linkPriser(`Byg det i [designeren](${L}) og [skabet med 30 rum](${L})`).map((x) => x.beloeb), [null, null]);
});

test('vareprisen er varelinjen: levering til kantsten hører ikke med', () => {
  const ok = gyldige(SVAR, { soejler: 3, raekker: 10 }, false);
  assert.equal(ok.get(30000), 'varepris');
  assert.equal(ok.has(30351), false);
  assert.equal(ok.get(1000), 'pr. rum');
  assert.equal(ok.get(10000), 'pr. søjle');
});

test('en monteret side sammenlignes med motorens monterede total', () => {
  const ok = gyldige(SVAR, { soejler: 3, raekker: 10 }, true);
  assert.equal(ok.get(33352), 'monteret');
  assert.equal(ok.has(30000), false);
});
