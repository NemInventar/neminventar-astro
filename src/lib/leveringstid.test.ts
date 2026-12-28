import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leveringstid, LOCKER_SIDER } from './leveringstid.ts';

const las = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('leveringstid: lockers har deres egen tid fra godkendt tegning, alt andet står på 8–12 uger fra ordre', () => {
  for (const lang of ['da', 'en'] as const) {
    for (const t of Object.values(leveringstid(lang, true))) assert.match(t, /2–6 (uger|weeks) (fra godkendt tegning|from approved drawings)/);
    for (const t of Object.values(leveringstid(lang))) assert.match(t, /8–12 (uger|weeks)/);
  }
  assert.ok(LOCKER_SIDER.has('lockers')); assert.ok(!LOCKER_SIDER.has('omklaedning')); assert.ok(!LOCKER_SIDER.has('garderobeskab'));
});

test('leveringstid: skabelonen, kontaktblokken og de engelske lockersider læser den samme tekst', () => {
  for (const f of ['../components/sider/Landingsside.astro', '../components/ContactCta.astro', '../pages/en/lockers.astro']) {
    assert.match(las(f), /leveringstid\(/, f); assert.doesNotMatch(las(f), /8–12 (uger|weeks)/, `${f}: skriver tiden selv`);
  }
});
