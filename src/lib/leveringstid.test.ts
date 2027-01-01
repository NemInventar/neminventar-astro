import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leveringstid, LOCKER_SIDER, STANDARDSKABE_UGER, standardskabeTid } from './leveringstid.ts';

const las = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('leveringstid: lockers har deres egen tid fra godkendt tegning, alt andet står på 8–12 uger fra ordre', () => {
  for (const lang of ['da', 'en'] as const) {
    for (const t of Object.values(leveringstid(lang, true))) assert.match(t, /2–6 (uger|weeks) (fra godkendt tegning|from approved drawings)/);
    for (const t of Object.values(leveringstid(lang))) assert.match(t, /8–12 (uger|weeks)/);
  }
  assert.ok(LOCKER_SIDER.has('lockers')); assert.ok(!LOCKER_SIDER.has('omklaedning')); assert.ok(!LOCKER_SIDER.has('garderobeskab'));
});

test('leveringstid: standardskabene siger 2–6 uger som de andre lockers, og datoen og Google-filen regnes af det samme tal', () => {
  const uger = `${STANDARDSKABE_UGER.min}–${STANDARDSKABE_UGER.max} uger`;
  assert.equal(standardskabeTid, `typisk på ${uger}`);
  for (const t of Object.values(leveringstid('da', true))) assert.ok(t.includes(uger), t);
  const kilde = las('./standardskabe.ts');
  assert.match(kilde, /BYGGES_DAGE = \{ min: STANDARDSKABE_UGER\.min \* 7, max: STANDARDSKABE_UGER\.max \* 7 \}/);
  assert.match(kilde, /AFSENDES = new Date\(Date\.now\(\) \+ BYGGES_DAGE\.max \* 864e5\)/);
  for (const f of ['[id].astro', 'index.astro', 'bestil/index.astro']) assert.match(las(`../pages/standardskabe/${f}`), /bygges på bestilling[^.]*\{standardskabeTid\}/i, f);
  for (const f of ['[id].astro', 'index.astro']) assert.match(las(`../pages/standardskabe/${f}`), /<ContactCta [^>]*lockers \/>/, `${f}: kontaktblokken skal ikke skrive 8–12 uger`);
});

test('leveringstid: skabelonen, kontaktblokken og de engelske lockersider læser den samme tekst', () => {
  for (const f of ['../components/sider/Landingsside.astro', '../components/ContactCta.astro', '../pages/en/lockers.astro']) {
    assert.match(las(f), /leveringstid\(/, f); assert.doesNotMatch(las(f), /8–12 (uger|weeks)/, `${f}: skriver tiden selv`);
  }
});
