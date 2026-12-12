// Produktsiderne (/produkter/*, /en/products/*) viser prisen inkl. moms først (Google Shopping kræver den for Danmark,
// Joachim 12-12-2026); plus-moms-prisen står ved siden af, mindre. Landingssiderne er uændret "plus moms".
// Her: tallene i produkt-priser.json hænger sammen (inkl = ex × 1,25, afrundet til hele kroner som scripts/produkt_priser.py),
// og Typeside.astro skriver inkl-prisen i Product/Offer med valueAddedTaxIncluded: true.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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

test('den synlige pris er inkl. moms først, plus-moms-prisen mindre ved siden af (dansk og engelsk)', () => {
  assert.match(typeside, /\{kr\(pris\.inkl\)\} kr\.<\/a> inkl\. moms/);
  assert.match(typeside, /<span class="pd-ex">\(\{kr\(pris\.ex\)\} kr\. plus moms\)<\/span>/);
  assert.match(typeside, /DKK \$\{inkl\}<\/a> incl\. VAT/);
  assert.match(typeside, /<span class="pd-ex">\(DKK \$\{ex\} plus VAT\)<\/span>/);
});
