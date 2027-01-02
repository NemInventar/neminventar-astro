// node --test src/lib/materialevalg.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVETID_AAR, MATERIALER, MATTEKST, SPOERGSMAAL, anbefal, billigere, kontaktParametre, type Svar } from './materialevalg.ts';

const alle: Svar[] = [];
for (const levetid of ['under_5', '5_10', '10_20', 'over_20'] as const)
  for (const slid of ['let', 'dagligt', 'haardt'] as const)
    for (const rum of ['toert', 'vask', 'fugt', 'vand'] as const)
      for (const udtryk of ['aegte', 'trae', 'ensfarvet'] as const) alle.push({ levetid, slid, rum, udtryk });
const AEGTE = ['massiv', 'finer_kant', 'finer_kryds', 'finer_fugt', 'finer_mdf', 'krydsfiner'];
// prisfaktoren i guiden "Melamin, finer eller massivt træ"
const FAKTOR: Record<string, number> = { massiv: 12, finer_kant: 8, finer_kryds: 5, finer_fugt: 4, finer_mdf: 3, dekor: 2, melamin: 1 };

test('alle 144 svar giver et materiale med tekst på begge sprog', () => {
  assert.equal(alle.length, 144);
  for (const s of alle) for (const l of ['da', 'en'] as const) assert.ok(MATTEKST[l][anbefal(s)].navn);
});
test('hvert materiale kan blive foreslået', () => {
  assert.deepEqual([...new Set(alle.map(anbefal))].sort(), [...MATERIALER].sort());
});
test('vand giver altid kompaktlaminat, og ingen plade med svag kant kommer i fugt eller får stød', () => {
  for (const s of alle) {
    const m = anbefal(s);
    if (s.rum === 'vand') assert.equal(m, 'kompakt');
    if (s.rum === 'fugt') assert.ok(!['melamin', 'dekor', 'finer_mdf', 'krydsfiner'].includes(m), JSON.stringify(s));
    if (s.slid === 'haardt') assert.ok(!['melamin', 'dekor', 'finer_mdf', 'laminat'].includes(m), JSON.stringify(s));
  }
});
test('over 20 år: kun materialer med et standardtal, der når dertil', () => {
  for (const s of alle.filter((x) => x.levetid === 'over_20')) assert.ok((LEVETID_AAR[anbefal(s)]?.[1] ?? 0) >= 30, JSON.stringify(s));
});
test('ægte træ giver ægte træ uden for rum med vand', () => {
  for (const s of alle.filter((x) => x.udtryk === 'aegte' && x.rum !== 'vand')) assert.ok(AEGTE.includes(anbefal(s)));
});
test('det billigere valg har en lavere prisfaktor', () => {
  for (const s of alle) { const b = billigere(s); if (b) assert.ok(FAKTOR[b] < FAKTOR[anbefal(s)], JSON.stringify(s)); }
});
test('svarene følger med til kontaktformularen', () => {
  for (const s of alle) for (const l of ['da', 'en'] as const) {
    const q = new URLSearchParams(kontaktParametre(s, l).split('#')[0]);
    assert.equal(q.get('levetid'), s.levetid);
    assert.ok(q.get('emne')!.includes(MATTEKST[l][anbefal(s)].navn));
    assert.ok(!q.get('emne')!.includes('undefined'));
  }
  assert.equal(SPOERGSMAAL.da.length, SPOERGSMAAL.en.length);
});
