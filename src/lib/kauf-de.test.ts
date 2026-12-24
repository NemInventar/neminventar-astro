import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOM, angebotOrt, fehlerIn, kropAf, svarTekst } from './kauf-de.ts';
import { SITEMAP_UD } from './sitemap-ud.mjs';

const f = { ...TOM, navn: 'Erika Muster', email: 'erika@beispiel.de', telefon: '+49 (0)30 123456', gade: 'Musterstraße 1a', postnr: '01067', by: 'Dresden' };
test('felterne: tysk postnummer med fem cifre, husnummer og AGB', () => {
  assert.equal(fehlerIn(f, true), null);
  assert.equal(fehlerIn(f, false), 'agb');
  for (const [k, v] of [['navn', 'E'], ['email', 'x@y'], ['telefon', '12'], ['gade', 'Musterstraße'], ['postnr', '2400'], ['postnr', '00000'], ['by', ' ']] as const) assert.equal(fehlerIn({ ...f, [k]: v }, true), k, v);
});
test('øer skal have et tilbud, og fejl fra serveren har en tekst', () => {
  assert.equal(angebotOrt('25980'), 'Sylt'); assert.equal(angebotOrt('10115'), null); assert.equal(angebotOrt('259'), null);
  assert.match(svarTekst('lukket'), /Anfrage/); assert.match(svarTekst('ukendt'), /nichts bezahlt/);
  assert.deepEqual(kropAf('a', 1091, f, '').kundeinfo.adresse, { gade: 'Musterstraße 1a', postnr: '01067', by: 'Dresden' });
});
test('sitemappet: farvesiderne og takkesiden er ude, skabet i natur er med', () => {
  const s = 'https://neminventar.dk/de/standardspinde/';
  assert.ok(SITEMAP_UD(`${s}danke/`) && SITEMAP_UD(`${s}sportspind-4-faecher-weiss/`));
  assert.ok(!SITEMAP_UD(s) && !SITEMAP_UD(`${s}sportspind-4-faecher-natur/`));
});
