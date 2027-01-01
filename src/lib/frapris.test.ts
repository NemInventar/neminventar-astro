// node --test src/lib/frapris.test.ts
// Fra-prisen er en rigtig pris: modellen findes i designeren, beløbet er regnet af designerens prismodel, og side, beskrivelse,
// strukturerede data, llms.txt og produktsider siger det samme tal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { beloeb, beskrivelse, fraForProdukt, fraForSide, fraForside, fraPris, fyldPriser, lockerVaeg, udenPris } from './frapris.ts';
import { designerLink, tilstandAf, DESIGNER_AF } from './forside.ts';
import { LOCKERPRIS, LOCKERVAEG } from './lockerpriser.ts';

const las = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
type Model = { p: string; st: Record<string, unknown>; n: number; valg: string[]; lille?: { st: Record<string, unknown>; n: number } };
const M = JSON.parse(las('../data/fra-modeller.json')) as { modeller: Record<string, Model>; valg: Record<string, unknown>; sider: Record<string, string>; produkter: Record<string, string>; navne: Record<string, unknown>; lockerpriser: Record<string, unknown> };
const P = JSON.parse(las('../data/fra-priser.json')) as { modeller: Record<string, { ex: number; inkl: number; lille?: unknown; valg: Record<string, number> }>; lockerpriser: Record<string, number> };
const PP = JSON.parse(las('../data/produkt-priser.json')).priser as Record<string, { inkl: number; ex: number }>;

test('hver model har en pris, og hver side og hvert produkt peger på en model, der findes', () => {
  assert.deepEqual(Object.keys(P.modeller).sort(), Object.keys(M.modeller).sort(), 'kør scripts/fra_priser.mjs igen');
  assert.deepEqual(Object.keys(P.lockerpriser).sort(), Object.keys(M.lockerpriser).sort());
  for (const [id, m] of Object.entries(M.modeller)) {
    const p = P.modeller[id];
    assert.equal(p.inkl, Math.round(p.ex * 1.25), id);
    assert.equal(!!p.lille, !!m.lille, id);
    for (const v of Object.keys(p.valg)) assert.ok(M.valg[v], `${id}: tilvalget ${v}`);
  }
  for (const [side, id] of [...Object.entries(M.sider), ...Object.entries(M.produkter)]) assert.ok(M.modeller[id], `${side}: ${id}`);
  for (const side of Object.keys(M.navne)) assert.ok(M.sider[side], side);
});

test('knappen åbner netop den model, prisen er regnet på, på begge sprog', () => {
  for (const [id, m] of Object.entries(M.modeller)) for (const lang of ['da', 'en'] as const) {
    const f = fraPris(id, lang), u = new URL(f.href);
    assert.equal(u.host, 'designer.neminventar.dk');
    assert.equal(u.searchParams.get('p'), m.p, id);
    assert.deepEqual(tilstandAf(f.href), m.st, id);
    assert.ok(Math.abs(f.ex * m.n - P.modeller[id].ex) < 0.01, id);
  }
});

test('sætningen: pris, enhed, moms, antal, træ og lås, så levering og den mindste ordre', () => {
  const f = fraPris('elev');
  assert.match(f.saetning, /^Fra [\d.]+ kr\. pr\. rum ekskl\. moms ved 24 rum .*fyrrekrydsfiner.*nøglelås.*\. Levering og montage kommer oveni\. 3 rum: [\d.]+ kr\. pr\. rum\.$/);
  assert.ok(f.saetning.includes(beloeb(P.modeller.elev.ex / M.modeller.elev.n)));
  for (const id of Object.keys(M.modeller)) for (const lang of ['da', 'en'] as const) {
    const s = fraPris(id, lang).saetning;
    assert.match(s, lang === 'da' ? /ekskl\. moms/ : /excl\. VAT/, id);
    assert.match(s, lang === 'da' ? /Levering og montage kommer oveni\./ : /Delivery and installation are added\./, id);
    assert.doesNotMatch(s, /NaN|undefined|\.\.|  /, id);
  }
});

test('lockere begynder i fyrrekrydsfiner, undtagen på siderne om kompaktlaminat og svømmehaller, hvor der er vand', () => {
  for (const [side, id] of Object.entries(M.sider)) {
    const mat = M.modeller[id].st.mat;
    if (M.modeller[id].p === 'locker') assert.equal(mat, /kompakt|svoemmehal/.test(side) ? 'kompakt' : 'kryds', side);
  }
});

test('produktsiden, Product/Offer og designeren har samme pris og samme model', () => {
  assert.deepEqual(Object.keys(PP).sort(), Object.keys(M.produkter).filter((s) => PP[s]).sort(), 'et produkt med pris mangler sin model');
  for (const slug of Object.keys(PP)) {
    const f = fraForProdukt(slug)!;
    assert.equal(PP[slug].ex, f.ialt, `${slug}: kør scripts/designer_priser.mjs og scripts/fra_priser.mjs igen`);
    assert.equal(PP[slug].inkl, f.ialtInkl, slug);
    assert.equal(M.modeller[M.produkter[slug]].p, DESIGNER_AF[slug], slug);
    assert.ok(designerLink(slug, null), slug);
  }
});

test('beskrivelsen begynder med prisen, og de gemte sætninger om pris falder ud', () => {
  const b = beskrivelse('lockers', 'Lockers på mål til skoler. Fra 9.999 kr. pr. rum. Se prisen i designeren. Svar inden for én arbejdsdag.');
  assert.ok(b.startsWith(fraForSide('lockers')!.kort));
  assert.ok(b.endsWith('Lockers på mål til skoler. Svar inden for én arbejdsdag.'), b);
  assert.equal(beskrivelse('tekoekkener-og-koekkenoer', 'Uændret. Fra 1 kr.'), 'Uændret. Fra 1 kr.');
  assert.equal(udenPris(null), '');
});

test('priskoder i teksterne: samme tal og link som resten af siden, og en ukendt kode stopper buildet', () => {
  const f = fraPris('elev');
  assert.equal(fyldPriser('{{pris:elev}}'), beloeb(f.ex));
  assert.equal(fyldPriser('{{link:elev}}'), f.href);
  assert.equal(fyldPriser('{{pris:pine}}'), beloeb(LOCKERPRIS.pine.dkk));
  assert.equal(fyldPriser('{{ialt:bench24}}', 'en'), beloeb(lockerVaeg('bench24').ialt, 'en'));
  assert.equal(fyldPriser(null), null);
  for (const fejl of ['{{pris:findesikke}}', '{{plus:elev}}', '{{pris:elev.findesikke}}', '{{pirs:elev}}', '{{pris:elev}']) assert.throws(() => fyldPriser(fejl), /priskode/, fejl);
});

test('ingen lockerpris står som et håndtal', () => {
  for (const [id, v] of Object.entries({ ...LOCKERPRIS, ...LOCKERVAEG })) assert.equal(v.dkk, lockerVaeg(id).dkk, id);
  assert.doesNotMatch(las('./lockerpriser.ts'), /dkk: \d/);
  assert.doesNotMatch(las('../pages/llms.txt.ts'), /\d kr\./);
});

test('sidens komponenter: fra-prisen er linjen under det første billede, og tilvalgene står i én tabel', () => {
  const side = las('../components/sider/Landingsside.astro');
  assert.match(side, /\{fra && <FraPrisen fra=\{fra\}/);
  assert.match(side, /<VaelgTil fra=\{fra\}/);
  assert.match(side, /price: fra\.ialt, priceCurrency: 'DKK'/);
  for (const f of ['FraPrisen', 'VaelgTil']) assert.ok(existsSync(new URL(`../components/${f}.astro`, import.meta.url)));
  assert.equal(fraForside('da').length, 3);
});
