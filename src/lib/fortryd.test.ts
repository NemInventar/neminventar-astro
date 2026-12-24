import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEKST, erklaering, fejlI } from './fortryd.ts';

const f = { navn: 'Ida Hansen', aftale: 'NI-A1B2C3D4', email: 'ida@eksempel.dk', del: '' };
const laes = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('meddelelsen er den, kvitteringen gentager (samme eksempler som ni-apps test/fortrydelse.test.mjs)', () => {
  assert.equal(erklaering({ ...f, del: 'det ene af to skabe' }, 'da'), 'Jeg, Ida Hansen, fortryder hermed aftalen: NI-A1B2C3D4. Fortrydelsen gælder kun: det ene af to skabe.');
  assert.equal(erklaering(f, 'de'), 'Hiermit widerrufe ich, Ida Hansen, den Vertrag: NI-A1B2C3D4.');
});
test('knapperne har lovens ord, og hver tekst findes på begge sprog', () => {
  assert.deepEqual([TEKST.da.videre, TEKST.da.bekraeft, TEKST.de.videre, TEKST.de.bekraeft], ['Fortryd aftale', 'Bekræft fortrydelse', 'Vertrag widerrufen', 'Widerruf bestätigen']);
  assert.deepEqual(Object.keys(TEKST.da), Object.keys(TEKST.de));
});
test('felterne: navn, ordre og e-mail skal være der, og intet felt må have et link', () => {
  assert.equal(fejlI(f), null);
  assert.equal(fejlI({ ...f, navn: ' ' }), 'navn');
  assert.equal(fejlI({ ...f, aftale: '' }), 'aftale');
  assert.equal(fejlI({ ...f, email: 'ida@eksempel' }), 'email');
  assert.equal(fejlI({ ...f, del: 'www.x.dk' }), 'del');
});
test('linket står i footeren og i handelsbetingelserne', () => {
  assert.match(laes('components/Footer.astro'), /u\('fortryd'\)\}>Fortryd køb</);
  assert.match(laes('pages/handelsbetingelser.astro'), /fortryd\/`\}>Fortryd køb</);
});
