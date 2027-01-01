// node --test src/lib/landing-top.test.ts
// Boksen i toppen af landingssiderne: "Hurtigt overslag?" skal åbne noget, siden handler om, aldrig designerens startvisning.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

type Ord = { da: string; en: string };
const las = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
const TOP = JSON.parse(las('../data/landing-top.json')) as Record<string, { overslag?: string; fra_ord?: Ord; pris_ord?: Record<string, Ord> }>;
const EKS = JSON.parse(las('../data/designer-eksempler.json')) as { id: string; tekst: string }[];
const side = las('../components/sider/Landingsside.astro');

test('"overslag" er et eksempel, der findes, en adresse i designeren med et produkt, eller "ingen" eller "billedet"', () => {
  const valg = Object.entries(TOP).filter(([, v]) => v.overslag);
  assert.ok(valg.length >= 6);
  for (const [slug, { overslag }] of valg) {
    if (overslag === 'ingen' || overslag === 'billedet') continue;
    if (overslag!.startsWith('https://')) {
      const u = new URL(overslag!);
      assert.equal(u.host, 'designer.neminventar.dk', slug);
      assert.ok(u.searchParams.get('p'), `${slug}: uden produkt åbner designeren startvisningen`);
    } else assert.ok(EKS.some((e) => e.id === overslag), `${slug}: eksemplet ${overslag} findes ikke`);
  }
});

test('lockers og kontorlockere: boksen åbner den locker, hovedbilledet viser, og følger med, når man vælger et andet billede', () => {
  for (const slug of ['lockers', 'lockers-til-kontor']) assert.equal(TOP[slug].overslag, 'billedet', slug);
  assert.match(side, /const overslagEks = foelgBilledet \? EKS\.find\(\(e\) => e\.id === heroEks!\.id\) : eks0/);
  assert.match(side, /id=\{foelgBilledet \? 'lp-overslag' : undefined\}/);
  assert.match(side, /boks\.href = v\.href/);
  // annoncens billeder har deres link i data-href, ikke i data-eks
  assert.match(side, /const v = d\.href \? \{ href: d\.href, eks: 'annoncebillede'/);
});

test('uden eksempel og uden "overslag" går rækken til eksemplerne med pris', () => {
  assert.doesNotMatch(side, /href: DESIGNER_URL\b/);
  assert.match(side, /: \{ href: `\$\{base\}\$\{side\(lang, 'designDetSelv'\)\}`, b: S\.eksempler, s: S\.eksemplerS \};/);
});

test('boksen begynder med vejen til formularen og leveringstiden, og telefonen har knappen i bunden', () => {
  assert.match(side, /<div class="lp-ref">\s*<a class="lp-ref-send" href="#kontaktformular" data-tilbud="boksen">[\s\S]{0,200}<p class="lp-ref-lev">/);
  assert.match(side, /<MobilKnap href="#kontaktformular"/);
  assert.match(las('../pages/en/lockers.astro'), /<MobilKnap href=\{contact\}/);
});

test('emnet først: pris og emnetekst står før eksemplerne, og materialeblokken efter projekterne', () => {
  const emner = side.match(/const EMNE_FOERST = new Set\(\[([^\]]+)\]\)/)![1].match(/[a-z-]+/g)!;
  assert.deepEqual(emner, ['lockers', 'omklaedningsskabe', 'mobilskab']);
  const [pris, tekst, baand] = ['{prisBlok && <Prisafsnit', '{emneFoerst && <div class="lp-emne">', '{baand.length > 1 && ('].map((x) => side.indexOf(x));
  assert.ok(pris > 0 && pris < tekst && tekst < baand);
  assert.match(side, /return skabelon \? \[projekter, materialet, tekst\] : \[tekst, projekter\];/);
  // produktsiderne peger på en af de samme emnesider (lib/forside TYPE_EMNE)
  const typer = [...las('./forside.ts').matchAll(/emne: '([a-z-]+)', da:/g)].map((m) => m[1]);
  assert.ok(typer.length >= 5 && typer.every((t) => emner.includes(t)));
});

test('ordene foran en pris findes på begge sprog, og prisen på kontorlockere siger, hvor mange skabe den dækker', () => {
  const ord = Object.values(TOP).flatMap((v) => [v.fra_ord, ...Object.values(v.pris_ord ?? {})]).filter((x): x is Ord => !!x);
  assert.ok(ord.length >= 2);
  for (const o of ord) assert.ok(o.da && o.en && !/\d+ kr|DKK|:/.test(o.da + o.en), JSON.stringify(o));
  for (const id of Object.values(TOP).flatMap((v) => Object.keys(v.pris_ord ?? {}))) assert.ok(EKS.some((e) => e.id === id), `eksemplet ${id} findes ikke`);
  // samme antal som eksemplets egen tekst: ændres væggen i designeren, skal ordene med
  assert.match(EKS.find((e) => e.id === 'kontor-skyline-birk')!.tekst, /21 skabe .*fem rum er åbne/);
  assert.match(TOP['lockers-til-kontor'].pris_ord!['kontor-skyline-birk'].da, /21 .*fem åbne/);
});

type Foerst = { id: string; src: string; alt: string; alt_en?: string; caption: string; caption_en?: string; pris_ord?: Ord; st: Record<string, unknown> };
type Side = { overslag?: string; behold_top?: boolean; foerst?: Foerst; efter?: string[]; };
const SIDER = Object.entries(TOP as unknown as Record<string, Side>);

test('sidens første billede: prisen er regnet på netop det skab, billedet viser, og knappen åbner det samme', () => {
  const FRA = JSON.parse(las('../data/locker-fra-priser.json')) as { foerst: Record<string, { ex: number; vist: number; st: unknown }> };
  const med = SIDER.filter(([, v]) => v.foerst);
  assert.deepEqual(med.map(([s]) => s).sort(), ['garderobeskab', 'lockers', 'mobilskab', 'omklaedningsskabe']);
  assert.deepEqual(Object.keys(FRA.foerst).sort(), med.map(([, v]) => v.foerst!.id).sort(), 'kør scripts/locker_fra_priser.mjs igen');
  for (const [slug, { foerst: f, overslag }] of med) {
    const p = FRA.foerst[f!.id];
    assert.deepEqual(p.st, f!.st, `${slug}: kør scripts/locker_fra_priser.mjs igen`);
    assert.equal(p.ex, p.vist, slug);
    assert.equal(p.ex % Number(f!.st.soejler), 0, `${slug}: prisen pr. søjle er ikke et helt tal`);
    assert.equal(overslag, 'billedet', `${slug}: boksen skal åbne det samme skab som knappen`);
    assert.ok(f!.alt && f!.caption && f!.pris_ord?.da && !/:|\d+ kr/.test(f!.pris_ord.da), slug);
    if (f!.src.startsWith('/')) assert.ok(existsSync(new URL(`../../public${f!.src}`, import.meta.url)), f!.src);
    assert.ok(f!.src.includes('/quote-renders/') || f!.src.startsWith('/billeder/landing/'), `${slug}: mappen skal stå i AI_LOKALE, så filen bliver mærket`);
  }
  assert.match(las('../integrations/lokale-billeder.mjs'), /const AI_LOKALE = \[[^\]]*'billeder\/landing'/);
  assert.match(side, /if \(im && im === foerstBillede\) return foersteEks\(\);/);
});

test('/lockers/: de grønne først, det lyse lockerskab som nummer to, og et annonceklik skifter ikke billedet', () => {
  const { foerst: f, efter, behold_top } = (TOP as unknown as Record<string, Side>).lockers;
  assert.equal(behold_top, true);
  assert.deepEqual([f!.st.mat, f!.st.placering, (f!.st.farve as { laage: string }).laage, f!.st.greb, f!.st.laas], ['birk', 'mellem', 'fern', 'rund', 'haengelaas']);
  assert.equal(efter![0], 'designer-eksempler/fyr-omklaedning-baenk.jpg');
  assert.equal(new Set(efter).size, efter!.length);
});

test('garderobe- og omklædningsskabe: første billede har engelsk tekst, og annoncens billeder står i rækken, så et annonceklik finder dem', () => {
  const FOR = JSON.parse(las('../data/landing-forrest.json')) as Record<string, { src: string }[]>;
  for (const slug of ['garderobeskab', 'omklaedningsskabe']) {
    const { foerst: f, efter } = (TOP as unknown as Record<string, Side>)[slug];
    assert.ok(f!.alt_en && f!.caption_en && f!.pris_ord!.en, slug);
    assert.equal(efter!.length, 5, `${slug}: rækken har seks billeder`);
    const navn = (s: string) => s.split('/').pop()!.replace('-maerket', '');
    assert.equal(efter!.filter((e) => FOR[slug].some((a) => navn(a.src).endsWith(e))).length, 2, slug);
  }
});

test('klik på "Få et tilbud" tælles, og prisguiden har knappen i bunden på telefon', () => {
  assert.match(las('../components/MobilKnap.astro'), /<a href=\{href\}[^>]* data-tilbud="/);
  assert.match(las('../layouts/Base.astro'), /closest\('a\[data-tilbud\]'\)[\s\S]{0,80}window\.plausible\('Få et tilbud'/);
  assert.match(side, /daPage\.slug === 'hvad-koster-lockers' && <MobilKnap href=\{kontaktHref\}/);
});

test('billeder, der viser en basismodel med ét tilvalg: modellen er sidens egen, tilvalget findes, og billedet står først', () => {
  const M = JSON.parse(las('../data/fra-modeller.json')) as { sider: Record<string, string>; modeller: Record<string, { valg: string[] }> };
  const V = Object.entries(TOP as unknown as Record<string, { forrest?: string[]; vist_model?: Record<string, { model: string; valg: string }> }>);
  const vist = V.flatMap(([s, v]) => Object.entries(v.vist_model ?? {}).map(([fil, x]) => ({ s, fil, ...x })));
  assert.ok(vist.length >= 2);
  for (const x of vist) {
    assert.equal(M.sider[x.s], x.model, x.s);
    assert.ok(M.modeller[x.model]?.valg.includes(x.valg), `${x.s}: ${x.model} med ${x.valg}`);
    assert.ok(V.find(([s]) => s === x.s)![1].forrest?.includes(x.fil), `${x.s}: ${x.fil} er ikke sidens første billede`);
  }
});
