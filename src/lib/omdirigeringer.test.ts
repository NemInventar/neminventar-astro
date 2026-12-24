// node --test src/lib/omdirigeringer.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OMDIRIGERINGER, direkteSti } from './omdirigeringer.mjs';

test('et link til en omdirigeret side får den nye adresse, med eller uden skråstreg', () => {
  assert.equal(direkteSti('/baenk-i-egetrae'), '/siddenicher-og-baenke/');
  assert.equal(direkteSti('/baenk-i-egetrae/'), '/siddenicher-og-baenke/');
  assert.equal(direkteSti('/overskabe?utm_source=x#top'), '/garderobeskab/?utm_source=x#top');
});

test('alle andre links er uændrede', () => {
  for (const u of ['/lockers', '/', '/kontakt?emne=Lockers', '#kontakt', 'https://designer.neminventar.dk/designer?p=locker', 'mailto:tilbud@neminventar.dk', '/toString']) {
    assert.equal(direkteSti(u), u);
  }
});

test('ingen omdirigering peger på en anden omdirigering', () => {
  for (const [fra, til] of Object.entries(OMDIRIGERINGER)) {
    assert.match(fra, /^\/.*[^/]$/); assert.match(til, /^\/.*\/$/);
    assert.equal(direkteSti(til), til, fra);
  }
});

test('astro.config.mjs og landingssiderne bruger samme liste', () => {
  const las = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
  assert.match(las('../../astro.config.mjs'), /redirects: OMDIRIGERINGER,/);
  assert.match(las('../components/sider/Landingsside.astro'), /direkteSti\(m\[2\]\)/);
});
