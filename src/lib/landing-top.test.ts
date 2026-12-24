// node --test src/lib/landing-top.test.ts
// Boksen i toppen af landingssiderne: "Hurtigt overslag?" skal åbne noget, siden handler om, aldrig designerens startvisning.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const las = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
const TOP = JSON.parse(las('../data/landing-top.json')) as Record<string, { overslag?: string }>;
const EKS = JSON.parse(las('../data/designer-eksempler.json')) as { id: string }[];
const side = las('../components/sider/Landingsside.astro');

test('"overslag" er et eksempel, der findes, en adresse i designeren med et produkt, eller "ingen"', () => {
  const valg = Object.entries(TOP).filter(([, v]) => v.overslag);
  assert.ok(valg.length >= 6);
  for (const [slug, { overslag }] of valg) {
    if (overslag === 'ingen') continue;
    if (overslag!.startsWith('https://')) {
      const u = new URL(overslag!);
      assert.equal(u.host, 'designer.neminventar.dk', slug);
      assert.ok(u.searchParams.get('p'), `${slug}: uden produkt åbner designeren startvisningen`);
    } else assert.ok(EKS.some((e) => e.id === overslag), `${slug}: eksemplet ${overslag} findes ikke`);
  }
});

test('uden eksempel og uden "overslag" går rækken til eksemplerne med pris', () => {
  assert.doesNotMatch(side, /href: DESIGNER_URL\b/);
  assert.match(side, /: \{ href: `\$\{base\}\$\{side\(lang, 'designDetSelv'\)\}`, b: S\.eksempler, s: S\.eksemplerS \};/);
});

test('boksen begynder med vejen til formularen og leveringstiden, og telefonen har knappen i bunden', () => {
  assert.match(side, /<div class="lp-ref">\s*<a class="lp-ref-send" href="#kontaktformular">[\s\S]{0,200}<p class="lp-ref-lev">/);
  assert.match(side, /<MobilKnap href="#kontaktformular"/);
  assert.match(las('../pages/en/lockers.astro'), /<MobilKnap href=\{contact\}/);
});
