// node --test src/integrations/sitemap-datoer.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { datoer, fingeraftryk } from './sitemap-datoer.mjs';
import { aendrede } from '../../scripts/indexnow-aendrede.mjs';

const side = ({ tekst = 'Lockers i træ', menu = 'Menu', bredde = 800, id = '0a1b2c3d', alt = 'Skab', js = 'a', ld = '' } = {}) =>
  `<html><head><title>T</title><meta name="description" content="D"><script type="application/ld+json">{${ld}}</script></head>` +
  `<body><nav>${menu}</nav><p class="x${js}">${tekst}</p><img src="/_b/skab-${id}-w${bredde}.webp" alt="${alt}"><script>${js}</script><footer>${menu}</footer></body></html>`;

test('aftrykket følger indholdet, ikke menuen, scripts og billedets bredde', () => {
  const a = fingeraftryk(side());
  assert.equal(fingeraftryk(side({ menu: 'Ny menu' })), a);
  assert.equal(fingeraftryk(side({ js: 'b' })), a);
  assert.equal(fingeraftryk(side({ bredde: 1600 })), a);
  assert.notEqual(fingeraftryk(side({ tekst: 'Andet' })), a);
  assert.notEqual(fingeraftryk(side({ id: 'ffffffff' })), a);
  assert.notEqual(fingeraftryk(side({ alt: 'Rødt skab' })), a);
});

test('tre builds: ukendt dato skrives ikke, en ændret side får nu, en fjernet side meldes', async () => {
  const rod = mkdtempSync(path.join(tmpdir(), 'datoer-')), site = 'https://neminventar.dk';
  const byg = (sider) => {
    rmSync(rod, { recursive: true, force: true });
    for (const [sti, html] of Object.entries(sider)) { mkdirSync(path.join(rod, sti), { recursive: true }); writeFileSync(path.join(rod, sti, 'index.html'), html); }
    writeFileSync(path.join(rod, 'sitemap-0.xml'), `<urlset>${Object.keys(sider).map((s) => `<url><loc>${site}${s}</loc><image:image/></url>`).join('')}</urlset>`);
    writeFileSync(path.join(rod, 'sitemap-index.xml'), `<sitemapindex><sitemap><loc>${site}/sitemap-0.xml</loc></sitemap></sitemapindex>`);
  };
  const xml = (f = 'sitemap-0.xml') => readFileSync(path.join(rod, f), 'utf8');
  const json = () => JSON.parse(xml('sitemap-datoer.json'));
  try {
    const egen = '"dateModified":"2026-12-25T10:00:00.02171+00:00"';
    byg({ '/': side(), '/lockers/': side({ ld: egen }), '/gammel/': side() });
    await datoer({ dist: rod, site, forrige: null, nu: '2027-01-01T08:00:00Z' });
    assert.equal((xml().match(/<lastmod>/g) || []).length, 1);
    assert.match(xml(), /lockers\/<\/loc><lastmod>2026-12-25T10:00:00.021Z<\/lastmod><image/);
    assert.match(xml('sitemap-index.xml'), /sitemap-0\.xml<\/loc><lastmod>2026-12-25T10:00:00.021Z</);
    assert.deepEqual(aendrede(json()), [], 'første gang sendes intet');

    let forrige = json();
    byg({ '/': side({ tekst: 'Ny tekst' }), '/lockers/': side({ ld: egen, menu: 'Ny menu' }), '/ny/': side() });
    await datoer({ dist: rod, site, forrige, nu: '2027-01-02T08:00:00Z' });
    assert.match(xml(), /dk\/<\/loc><lastmod>2027-01-02T08:00:00Z</);
    assert.match(xml(), /lockers\/<\/loc><lastmod>2026-12-25T10:00:00.021Z</);
    assert.deepEqual(aendrede(json()).sort(), [`${site}/`, `${site}/gammel/`, `${site}/ny/`]);

    forrige = json();
    await datoer({ dist: rod, site, forrige, nu: '2027-01-03T08:00:00Z' });
    assert.deepEqual(aendrede(json()), [], 'samme indhold: ingen ny dato');
  } finally { rmSync(rod, { recursive: true, force: true }); }
});
