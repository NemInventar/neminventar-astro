// node --test src/lib/soejle.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { soejleTekst } from './soejle.ts';
import { kod, tilstandAf } from './forside.ts';

test('antal rum, mål, låger, bænk og lås følger den viste væg', () => {
  assert.equal(soejleTekst({ raekker: 3, b: 30, h: 40, laas: 'haengelaas' }), 'En søjle er 3 rum på 30 × 40 cm over hinanden, med låger og beslag til hængelås. Uden levering og montage.');
  assert.equal(soejleTekst({ raekker: 5, sokkel: 'baenk', laas: 'noegle' }), 'En søjle er 5 rum over hinanden, med låger, bænk og nøglelås. Uden levering og montage.');
  assert.equal(soejleTekst({ raekker: 1, b: 50, h: 80, baenke: 'ingen' }), 'En søjle er ét rum på 50 × 80 cm med låge og nøglelås. Uden levering og montage.');
  assert.equal(soejleTekst({ raekker: 1, b: 30, h: 100, laager: 'uden', sokkel: 'baenk' }), 'En søjle er ét åbent rum på 30 × 100 cm med bænk. Uden levering og montage.');
  assert.equal(soejleTekst({ raekker: 2, laager: 'uden' }), 'En søjle er 2 åbne rum over hinanden. Uden levering og montage.');
  assert.equal(soejleTekst({ raekker: 2, b: 30, h: 80, baenke: 'efter' }, 'en'), 'A column is 2 compartments of 30 × 80 cm on top of each other, with doors, a bench and key locks. Excl. delivery and installation.');
  assert.equal(soejleTekst({ raekker: 1, b: 50, h: 80, laas: 'haengelaas' }, 'en'), 'A column is one compartment of 50 × 80 cm with a door and a hasp for a padlock. Excl. delivery and installation.');
});

test('under et billede står hverken antal eller mål', () => {
  assert.equal(soejleTekst({ raekker: 4, b: 30, h: 40, sokkel: 'baenk', laas: 'haengelaas' }, 'da', false), 'En søjle er rummene over hinanden, med låger, bænk og beslag til hængelås. Uden levering og montage.');
  assert.equal(soejleTekst({ raekker: 1, b: 40, h: 180 }, 'en', false), 'A column is one compartment with a door and a key lock. Excl. delivery and installation.');
});

test('ingen tekst uden et antal rum', () => {
  assert.equal(soejleTekst(null), null);
  assert.equal(soejleTekst({}), null);
});

test('tilstanden læses tilbage fra linket til designeren', () => {
  const st = { soejler: 8, raekker: 3, mat: 'kryds', farve: { kryds: 'roedbrun' } };
  assert.deepEqual(tilstandAf(`https://designer.neminventar.dk/designer.html?p=locker&t=${kod(st)}&lang=en`), st);
  assert.equal(tilstandAf('https://designer.neminventar.dk/designer.html?p=locker'), null);
  assert.equal(tilstandAf('/kontakt/?emne=Lockers'), null);
  assert.equal(tilstandAf('https://designer.neminventar.dk/designer.html?t=%%%'), null);
});

test('hver væg med fra-pris får en forklaring', () => {
  const fra = JSON.parse(readFileSync(new URL('../data/locker-fra-priser.json', import.meta.url), 'utf8')) as { eksempler: Record<string, { st: object }>; annoncer: Record<string, { st: object }> };
  for (const [id, f] of [...Object.entries(fra.eksempler), ...Object.entries(fra.annoncer)]) {
    for (const lang of ['da', 'en'] as const) assert.ok(soejleTekst(f.st, lang), `${id} ${lang}`);
  }
});
