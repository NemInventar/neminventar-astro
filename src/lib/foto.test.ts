import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { erLeverancefoto, udenFotos, produktUdenFotos } from './foto.ts';

const rod = new URL('../', import.meta.url);

test('fotos fra leverancer sorteres fra, og visualiseringer, tegninger og guidens skadefotos bliver', () => {
  const ud = udenFotos([
    { src: '/billeder/morkhoj/20.jpg', kind: 'foto' },
    { src: '/billeder/sundby/08.jpg', kind: 'visualisering' }, // forkert mærket: mappen afgør det
    { src: '/billeder/designer-eksempler/lockers.jpg', kind: 'visualisering' },
    { src: '/billeder/materialer/lak.png', kind: 'tegning' },
    { src: '/billeder/laminat-paa-spaanplade/hjoerne.jpg', kind: 'eksempelfoto' },
  ]);
  assert.deepEqual(ud.map((b) => b.kind), ['visualisering', 'tegning', 'eksempelfoto']);
  assert.ok(erLeverancefoto('https://neminventar.dk/billeder/morkhoj/33.jpg'));
  assert.ok(!erLeverancefoto(null));
  assert.deepEqual(udenFotos(null), []);
});

test('et produkt mister sine fotos, men beholder kuløren og et hovedbillede', () => {
  const foto = '/billeder/mobil-lockers/mobil-lockers-krydsfiner-foto.jpg';
  const p = produktUdenFotos({ primary_image: foto, images: [foto, 'https://x/blaa.jpg'],
    images_meta: [{ url: foto, color: 'natur' }, { url: '/billeder/mobil-lockers/mobil-lockers-laase-og-rum.jpg', color: null }, { url: 'https://x/blaa.jpg', color: 'blaa' }] });
  const vis = '/billeder/designer-eksempler/mobil-lockers.jpg';
  assert.equal(p.primary_image, vis);
  assert.deepEqual(p.images_meta, [{ url: vis, color: 'natur' }, { url: 'https://x/blaa.jpg', color: 'blaa' }]);
  assert.ok(existsSync(new URL(`../public${vis}`, rod)), 'erstatningen findes');
  const q = produktUdenFotos({ primary_image: 'https://neminventar.dk/billeder/morkhoj/33.jpg', images: [], images_meta: [{ url: 'https://x/natur.jpg', color: 'natur' }] });
  assert.equal(q.primary_image, 'https://x/natur.jpg');
});

test('ingen side, komponent eller datafil peger selv på et foto fra en leverance', () => {
  const filer = ['pages/', 'components/'].flatMap((m) => readdirSync(new URL(m, rod), { recursive: true }).map((f) => m + String(f).replace(/\\/g, '/')))
    .filter((f) => /\.(astro|tsx?|mjs)$/.test(f));
  assert.ok(filer.length > 40);
  // Datafiler med billeder til siderne. Sagernes egne (sager.json) må gerne have fotos.
  filer.push(...readdirSync(new URL('data/', rod), { recursive: true }).map((f) => 'data/' + String(f).replace(/\\/g, '/'))
    .filter((f) => f.endsWith('.json') && !f.endsWith('/sager.json')));
  for (const f of filer) {
    const s = readFileSync(new URL(f, rod), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(s, /billeder\/(?:morkhoj|sundby|mobil-lockers)\/|morkhoj\(/, f);
  }
});
