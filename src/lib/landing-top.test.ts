// node --test src/lib/landing-top.test.ts
// Boksen i toppen af landingssiderne: "Hurtigt overslag?" skal åbne noget, siden handler om, aldrig designerens startvisning.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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

test('klik på "Få et tilbud" tælles, og prisguiden har knappen i bunden på telefon', () => {
  assert.match(las('../components/MobilKnap.astro'), /<a href=\{href\}[^>]* data-tilbud="/);
  assert.match(las('../layouts/Base.astro'), /closest\('a\[data-tilbud\]'\)[\s\S]{0,80}window\.plausible\('Få et tilbud'/);
  assert.match(side, /daPage\.slug === 'hvad-koster-lockers' && <MobilKnap href=\{kontaktHref\}/);
});
