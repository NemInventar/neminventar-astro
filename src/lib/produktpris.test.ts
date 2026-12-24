// Produktsiderne (/produkter/*, /en/products/*) viser begge priser. Lockers, som private også kan købe: inkl. moms først
// (Google Shopping kræver den for Danmark). Højskabe og opbevaringsskabe, der kun sælges til erhverv: plus moms først.
// Den anden pris står ved siden af, mindre. Landingssiderne er uændret "plus moms".
// Her: tallene i produkt-priser.json hænger sammen (inkl = ex × 1,25, afrundet til hele kroner som scripts/produkt_priser.py),
// og Typeside.astro skriver inkl-prisen i Product/Offer med valueAddedTaxIncluded: true.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DESIGNER_AF } from './forside.ts';

const priser = JSON.parse(readFileSync(new URL('../data/produkt-priser.json', import.meta.url), 'utf8')).priser as Record<string, { inkl: number; ex: number }>;
const typeside = readFileSync(new URL('../components/sider/Typeside.astro', import.meta.url), 'utf8');

test('inkl. moms = ex. moms × 1,25, afrundet til hele kroner, for alle produkter', () => {
  const rk = Object.entries(priser);
  assert.ok(rk.length > 0);
  for (const [slug, p] of rk) assert.equal(p.inkl, Math.round(p.ex * 1.25), slug);
});

test('Product/Offer bærer inkl-prisen med valueAddedTaxIncluded: true', () => {
  assert.match(typeside, /price: pris\.inkl,/);
  assert.match(typeside, /valueAddedTaxIncluded: true/);
  assert.doesNotMatch(typeside, /price: pris\.ex/);
  assert.doesNotMatch(typeside, /valueAddedTaxIncluded: false/);
});

test('lockers står med prisen inkl. moms først, alle andre med plus moms først; begge priser vises (dansk og engelsk)', () => {
  assert.match(typeside, /const tilPrivate = designerProdukt === 'locker';/);
  assert.match(typeside, /const inklEx: Pris2 \| null = pris && \[\{ kr: kr\(pris\.inkl\), moms: en \? 'incl\. VAT' : 'inkl\. moms' \}, \{ kr: kr\(pris\.ex\), moms: en \? 'plus VAT' : 'plus moms' \}\];/);
  assert.match(typeside, /tilPrivate \? inklEx : \[inklEx\[1\], inklEx\[0\]\]/);
  assert.match(typeside, /\{synligPris!\[0\]\.kr\} kr\.<\/a> \{synligPris!\[0\]\.moms\}<\/b> <span class="pd-ex">\(\{synligPris!\[1\]\.kr\} kr\. \{synligPris!\[1\]\.moms\}\)<\/span>/);
  assert.match(typeside, /DKK \$\{a\.kr\}<\/a> \$\{a\.moms\}<\/b> <span class="pd-ex">\(DKK \$\{b\.kr\} \$\{b\.moms\}\)<\/span>/);
});

test('kun lockers og skabe har en pris, og de fem skabe er dem, der står med plus moms først', () => {
  assert.deepEqual(Object.keys(priser).filter((s) => DESIGNER_AF[s] !== 'locker').sort(),
    ['hoejskab-hpl-laager', 'hoejskab-kompaktlaminat', 'hoejskab-krydsfiner', 'opbevaringsskab-bejdset-krydsfiner', 'opbevaringsskab-laminat-standard']);
});
