// Prisen på eksemplerne fra designeren (lib/eksempelpris.ts): lockers pr. søjle som annoncebillederne, andre produkter og
// lockers med bænke imellem (prisen går ikke op i søjlerne) med væggens pris. Reglen genregnes her af datafilerne.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const data = (f: string) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const EKS = data('designer-eksempler.json') as { id: string; produkt: string; st: { soejler?: number } }[];
const PRIS = data('designer-eksempler-priser.json').priser as Record<string, { ex: number }>;
const kilde = readFileSync(new URL('./eksempelpris.ts', import.meta.url), 'utf8');

test('teksten følger annoncebillederne: "N søjler som disse: X kr. pr. søjle plus moms"', () => {
  assert.match(kilde, /foer: `\$\{n\} søjler som disse:`, kr: kr\(p\.ex \/ n\), efter: 'pr\. søjle plus moms'/);
  assert.match(kilde, /foer: `\$\{n\} columns like these:`, kr: kr\(p\.ex \/ n\), efter: 'per column plus VAT'/);
  // kun når prisen går op i søjlerne, og der er mere end én
  assert.match(kilde, /if \(n > 1 && p\.ex % n === 0\)/);
  assert.match(kilde, /e\?\.produkt === 'locker'/);
});

test('eksemplet med grønne lockers over en skobænk: 17 søjler à 12.840 kr.', () => {
  const e = EKS.find((x) => x.id === 'groenne-laager-skobaenk')!;
  assert.equal(e.st.soejler, 17);
  assert.equal(PRIS[e.id].ex / 17, 12840);
});

test('næsten alle locker-eksempler går op i søjlerne; de få, der ikke gør, har bænke imellem eller søjler i hver sin højde', () => {
  const lockers = EKS.filter((e) => e.produkt === 'locker' && PRIS[e.id]);
  const ikke = lockers.filter((e) => PRIS[e.id].ex % (e.st.soejler ?? 1) !== 0);
  assert.ok(lockers.length - ikke.length >= 50, `${lockers.length - ikke.length} går op`);
  for (const e of ikke) {
    const st = (e as { st: Record<string, unknown> }).st;
    assert.ok((st.baenke && st.baenke !== 'ingen') || st.top === 'skyline', e.id);
  }
});

test('skyline (søjler i hver sin højde): væggens pris, aldrig pr. søjle', () => {
  assert.match(kilde, /e\?\.produkt === 'locker' && st\.top !== 'skyline'/);
  const e = EKS.find((x) => x.id === 'kontor-skyline-birk')!;
  assert.equal((e.st as { top?: string }).top, 'skyline');
  assert.equal(PRIS[e.id].ex, 100320);
});

test('kortene, båndet og hovedbilledet bruger samme pris', () => {
  const k = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
  assert.match(k('../components/DesignerEksempler.astro'), /const p = eksempelPris\(e\.id, lang\)/);
  assert.match(k('../components/sider/Landingsside.astro'), /const prisTekst = \(id: string\) => eksempelPrisTekst\(id, lang\);/);
});
