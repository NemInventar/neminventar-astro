// Fokuspunkter (src/data/billed-fokus.json): produktet skal kunne ses i udsnittet på projektkort, projektsider og landingssider.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const kilde = (sti: string) => readFileSync(new URL(sti, import.meta.url), 'utf8');
const F = JSON.parse(kilde('../data/billed-fokus.json')).fokus as Record<string, string>;

test('hver nøgle er et filnavn uden sti, og hvert punkt er to procenttal fra 0 til 100', () => {
  for (const [fil, pos] of Object.entries(F)) {
    assert.match(fil, /^[^/?]+\.(png|jpe?g|webp)$/, fil);
    assert.match(pos, /^(100|\d{1,2})% (100|\d{1,2})%$/, fil);
  }
});

test('idrætshallens skohylder ligger nederst i billedet, så udsnittet følger bunden', () => {
  const pos = F['9bbf66ed-64d6-475c-836b-27881626198f_1781212868866.png'];
  assert.ok(parseInt(pos.split(' ')[1]) >= 80, pos);
});

test('kort, projektside og landingsside bruger fokuspunktet, og site.css læser det', () => {
  for (const f of ['../components/ProjectCard.astro', '../components/sider/Sagsside.astro', '../components/sider/Landingsside.astro'])
    assert.match(kilde(f), /style=\{fokusStil\(/, f);
  const css = kilde('../styles/site.css');
  for (const r of ['.pcard .ph img', '.cd-hero img', '.gfig img', '.thumb img'])
    assert.ok(css.split('\n').some((l) => l.startsWith(`${r}{`) && l.includes('object-position:var(--pos,')), r);
});
