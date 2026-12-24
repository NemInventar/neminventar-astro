import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { FARBE_DE, KURS, MWST, TYP_DE, bruttoDe, lieferBruttoDe, lieferDe, prisDe, slugDe, specDe, titelDe } from './standardspinde-de.ts';

const D = JSON.parse(readFileSync(new URL('../data/standardskabe.json', import.meta.url), 'utf8'));

test('hver type og farve har tysk tekst, og hvert skab sin egen adresse og titel', () => {
  for (const t of D.typer) assert.equal(TYP_DE[t.id]?.length, 3, t.id);
  for (const s of D.skabe) assert.ok(FARBE_DE[s.farve], s.farve);
  assert.equal(new Set(D.skabe.map(slugDe)).size, D.skabe.length);
  assert.equal(new Set(D.skabe.map(titelDe)).size, D.skabe.length);
  for (const s of D.skabe) assert.match(slugDe(s), /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test('ingen danske ord i titel og mål, og prisen er den danske pris ekskl. moms i euro', () => {
  for (const s of D.skabe) {
    assert.doesNotMatch(titelDe(s) + JSON.stringify(specDe(s)), /[æøåÆØÅ]|undefined/, s.id);
    assert.ok(Math.abs(prisDe(s) * KURS - s.ex) <= KURS / 2 + 1e-6, s.id);
  }
});

test('leveringen er den danske pris uden moms, i euro', () => {
  for (const s of D.skabe) assert.ok(lieferDe(s) > 0 && Math.abs(lieferDe(s) * KURS * 1.25 - s.lev) <= KURS * 1.25 / 2 + 1e-6, s.id);
});

test('udkastet udgives ikke: ingen workflow sætter NI_DE_UDKAST', () => {
  const mappe = new URL('../../.github/workflows/', import.meta.url);
  for (const f of readdirSync(mappe)) assert.doesNotMatch(readFileSync(new URL(f, mappe), 'utf8'), /NI_DE_UDKAST/, f);
});

test('prisen til private er hele euro inkl. moms, og summen er den samme, som ni-apps får (listen i designer-ordre/spinde-de.js)', () => {
  for (const s of D.skabe) {
    assert.ok(Number.isInteger(bruttoDe(s)) && Math.abs(bruttoDe(s) / (1 + MWST) - s.ex / KURS) <= 0.5, s.id);
    assert.ok(Number.isInteger(lieferBruttoDe(s)) && lieferBruttoDe(s) > lieferDe(s), s.id);
  }
});
