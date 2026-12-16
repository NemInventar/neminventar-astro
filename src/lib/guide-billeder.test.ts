// Guidernes billeder står i teksten ved det afsnit, de viser (src/lib/guide-billeder.ts), aldrig samlet nederst.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { figGrupper, placerBilleder } from './guide-billeder.ts';

const tekst = [
  'Indledning om pladerne.',
  'Krydsfiner er tynde lag træ.',
  '## Spånplade',
  'Spånplade med melamin er det rigtige til tørre rum.',
  'Billederne herunder er fra en garderobe til børn.',
  '## Stål',
  'Stålskabe holder længe.',
  'En bule kan ikke slibes væk.',
  '## Certificering',
  'FSC og PEFC.',
];
const b = (navn: string, afsnit?: string) => ({ navn, afsnit });
const navne = (m: Map<number, { navn: string }[]>) => Object.fromEntries([...m].map(([i, l]) => [i, l.map((x) => x.navn)]));

test('et billede står efter det afsnit, det peger på, også med andre ord efter de første', () => {
  const m = placerBilleder(tekst, [b('foto1', 'Billederne herunder er fra'), b('foto2', 'Billederne herunder er fra')]);
  assert.deepEqual(navne(m), { 4: ['foto1', 'foto2'] });
});

test('en mellemoverskrift som anker: efter afsnittets første tekstafsnit, med eller uden ##', () => {
  assert.deepEqual(navne(placerBilleder(tekst, [b('bule', '## Stål')])), { 6: ['bule'] });
  assert.deepEqual(navne(placerBilleder(tekst, [b('bule', 'Stål')])), { 6: ['bule'] });
});

test('billeder uden afsnit fordeles over mellemoverskrifterne, sidst i hvert afsnit, i rækkefølge', () => {
  const m = placerBilleder(tekst, [b('a'), b('b'), b('c')]);
  assert.deepEqual(navne(m), { 4: ['a'], 7: ['b'], 9: ['c'] });
});

test('et afsnit, der ikke findes, eller et for kort anker ("3") fordeles som de frie', () => {
  const m = placerBilleder(tekst, [b('x', '3'), b('y', 'Findes ikke på siden')]);
  assert.deepEqual(navne(m), { 4: ['x'], 7: ['y'] });
});

test('alle billeder får en plads i teksten, også på en side uden mellemoverskrifter', () => {
  const kort = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const m = placerBilleder(kort, [b('1'), b('2'), b('3')]);
  assert.equal([...m.values()].flat().length, 3);
  assert.deepEqual(navne(m), { 2: ['1', '2'], 5: ['3'] });
});

test('oversat guide: ankeret findes i den danske tekst og bruges, når afsnittene passer; ellers fordeles billedet', () => {
  const en = tekst.map((p) => p.replace('Billederne herunder er fra en garderobe til børn.', 'The photos below are from a cloakroom.'));
  assert.deepEqual(navne(placerBilleder(en, [b('foto', 'Billederne herunder')], tekst)), { 4: ['foto'] });
  assert.deepEqual(navne(placerBilleder(en.slice(0, -1), [b('foto', 'Billederne herunder')], tekst)), { 4: ['foto'] });
});

test('oversat guide med andre afsnit end den danske: et anker skrevet på sproget bruges', () => {
  const en = ['Intro.', '## Chipboard', 'Chipboard is right in dry rooms.', 'The weakness is the edges.', '## Steel', 'Steel lasts.'];
  assert.deepEqual(navne(placerBilleder(en, [b('foto', 'The weakness is the edges')], tekst)), { 3: ['foto'] });
});

test('tegninger står i deres egen gruppe i fuld bredde, fotos for sig', () => {
  const g = figGrupper([{ kind: 'tegning' }, { kind: 'eksempelfoto' }, { kind: 'eksempelfoto' }, { kind: 'eksempelfoto' }, { kind: 'eksempelfoto' }]);
  assert.deepEqual(g.map((x) => [x.cls, x.figs.length]), [['guide-figs n1 tegn', 1], ['guide-figs n2', 4]]);
  assert.deepEqual(figGrupper([{ kind: 'visualisering' }, { kind: 'tegning' }]).map((x) => x.cls), ['guide-figs n1', 'guide-figs n1 tegn']);
});

test('guidernes skabeloner viser ingen billeder nederst, kun i teksten', () => {
  for (const sti of ['../components/sider/Landingsside.astro', '../components/GuideI18nPage.astro']) {
    const kilde = readFileSync(new URL(sti, import.meta.url), 'utf8');
    const guide = sti.includes('Landingsside') ? kilde.slice(kilde.indexOf('GUIDE: artikel'), kilde.indexOf('EMNE / MÅLGRUPPE')) : kilde;
    assert.match(guide, /placerBilleder|iTeksten/, sti);
    assert.doesNotMatch(guide, /cd-gallery/, `${sti} har stadig galleriet nederst`);
  }
});
