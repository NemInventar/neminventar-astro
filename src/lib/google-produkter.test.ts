// Selve filen tjekkes mod siderne efter hvert build
// (scripts/google-fil-tjek.mjs). Her prøves, at tjekket faktisk finder fejl.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { laes, tjekRaekke, tomProduct } from '../../scripts/google-fil-tjek.mjs';

const dage = (minValue: number, maxValue: number) => ({ minValue, maxValue, unitCode: 'DAY' });
const leveringstid = { handlingTime: dage(14, 42), transitTime: dage(1, 5) };

const r = { id: 'NI-a', title: 'Skab, 32 x 193 cm', description: 'x', link: 'https://x.dk/a/', canonical_link: 'https://x.dk/a/', image_link: 'https://x.dk/1.jpg', additional_image_link: 'https://x.dk/2.webp', availability: 'backorder',
  availability_date: '2027-04-01T12:00+0200', price: '100.00 DKK', shipping: 'DK:::25.50 DKK', brand: 'x', condition: 'new', color: 'Grøn', product_highlight: 'a,b,c,d', 'product_detail(section_name:attribute_name:attribute_value)': 'Mål:Højde:193 cm' };
const ld = { '@type': 'Product', name: 'Skab', sku: 'NI-a', color: 'Grøn', image: ['https://x.dk/1.jpg', 'https://x.dk/2.webp'], offers: { url: 'https://x.dk/a/', price: 100, priceCurrency: 'DKK', availabilityStarts: '2027-04-01', shippingDetails: { shippingRate: { value: 25.5 }, shippingDestination: { addressCountry: 'DK' }, deliveryTime: leveringstid }, hasMerchantReturnPolicy: { returnMethod: 'https://schema.org/ReturnByMail' } } };
const side = (x: object = {}) => `<link rel="canonical" href="https://x.dk/a/"><time datetime="2027-04-01"></time><script type="application/ld+json">${JSON.stringify({ ...ld, ...x })}</script>`;
test('Google-tjekket: en række, der passer, og hver slags fejl', () => {
  assert.deepEqual(tjekRaekke(r, side(), () => true), []);
  assert.deepEqual(tjekRaekke(r, side(), (p: string) => p !== '/2.webp'), ['billedet findes ikke: https://x.dk/2.webp']);
  for (const x of [{ price: '101.00 DKK' }, { price: '100.00 EUR' }, { shipping: 'DE:::25.50 DKK' }, { availability_date: '2027-04-02T12:00+0200' }, { color: 'Blå' }, { title: 'Noget andet' }, { canonical_link: 'https://x.dk/b/' },
    { additional_image_link: '' }, { product_highlight: 'a,b' }, { 'product_detail(section_name:attribute_name:attribute_value)': 'Mål:Højde:19:3' }, { description: '' }]) assert.ok(tjekRaekke({ ...r, ...x }, side(), () => true).length, JSON.stringify(x));
  const o = ld.offers, uden = (x: object) => tjekRaekke(r, side({ offers: { ...o, ...x } }), () => true);
  assert.deepEqual(uden({ hasMerchantReturnPolicy: {} }), ['returnMethod']);
  assert.deepEqual(uden({ shippingDetails: { ...o.shippingDetails, deliveryTime: undefined } }), ['leveringstid handlingTime', 'leveringstid transitTime']);
  assert.deepEqual(uden({ shippingDetails: { ...o.shippingDetails, deliveryTime: { ...leveringstid, transitTime: dage(5, 1) } } }), ['leveringstid transitTime']);
  assert.throws(() => laes('a\tb\n1\t2\t3\n'));
  assert.deepEqual(tomProduct(side()), []);
  assert.deepEqual(tomProduct(side({ offers: undefined })), ['Skab']);
});
