// node --test src/lib/forside-lockers.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOCKER_DESIGNS, LOCKER_PLAN, LOCKER_START, lockerDesign } from './forside-lockers.ts';

const DESIGNS = LOCKER_DESIGNS.map((d) => lockerDesign(d.id, d.maal));

test('lockerne på forsiden: alle designs er eksempler, i fyrrekrydsfiner og inden for forsidens knapper', () => {
  assert.ok(DESIGNS.length >= 5);
  const noegler = Object.keys(DESIGNS[0]).sort();
  for (const st of DESIGNS) {
    assert.equal(st.mat, 'kryds');
    assert.ok(st.soejler <= 10 && st.raekker <= 3, 'antal søjler og rum som knapperne på forsiden');
    assert.ok(st.soejler * st.b <= 330, 'væggen fylder feltet, også på telefon');
    assert.deepEqual(Object.keys(st).sort(), noegler, 'hvert design sætter alle valg, så intet hænger ved fra det forrige');
  }
  assert.equal(new Set(DESIGNS.map((s) => JSON.stringify([s.farve, s.laagefarver, s.sokkel, s.baenke]))).size, DESIGNS.length, 'to designs ligner ikke hinanden');
  assert.throws(() => lockerDesign('findes-ikke'), /findes ikke/);
});

test('lockerne på forsiden: fremvisningen viser alle designs, slutter i startdesignet og varer under halvandet minut', () => {
  const saet = LOCKER_PLAN.trin.flatMap((t) => (t.saet ? [t.saet] : []));
  assert.equal(saet.length, DESIGNS.length);
  for (const st of DESIGNS) assert.ok(saet.some((x) => JSON.stringify(x) === JSON.stringify(st)));
  assert.deepEqual(saet.at(-1), LOCKER_START);
  const ms = LOCKER_PLAN.trin.reduce((a, t) => a + t.vent, 0) * LOCKER_PLAN.runder + LOCKER_PLAN.pause * (LOCKER_PLAN.runder - 1);
  assert.ok(ms < 90000, `${ms} ms`);
  // lågerne lukkes, før væggen bygges om, og kameraet ender på hele væggen
  let aaben = false, kig = false;
  for (const t of LOCKER_PLAN.trin) { if (t.saet && aaben) assert.equal(t.lukke, true); if (t.lukke) aaben = false; if (t.aabne) aaben = true; if ('kig' in t) kig = !!t.kig; }
  assert.equal(aaben || kig, false);
});
