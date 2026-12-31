// node --test src/integrations/gamle-adresser.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { bevarAdresser, findKilde, navneFraFil } from './gamle-adresser.mjs';

const tavs = { info() {} };
const build = (rod, filer) => {
  const dist = path.join(rod, 'dist');
  rmSync(dist, { recursive: true, force: true });
  for (const m of ['_astro', '_b']) mkdirSync(path.join(dist, m), { recursive: true });
  for (const [f, t] of Object.entries(filer)) writeFileSync(path.join(dist, f), t);
  return dist;
};

test('et gammelt navn bliver en kopi af samme billede i den nærmeste bredde', () => {
  const idag = new Map([['0a1b2c3d.webp', [{ w: 240, fil: 'ny-0a1b2c3d-w240.webp' }, { w: 1600, fil: 'ny-0a1b2c3d-w1600.webp' }]]]);
  assert.equal(findKilde('gammel-0a1b2c3d-w1200.webp', idag), 'ny-0a1b2c3d-w1600.webp');
  assert.equal(findKilde('gammel-0a1b2c3d-w400.webp', idag), 'ny-0a1b2c3d-w240.webp');
  assert.equal(findKilde('gammel-0a1b2c3d-w400.jpg', idag), null, 'andet format');
  assert.equal(findKilde('gammel-ffffffff-w400.webp', idag), null, 'billedet er taget af sitet');
});

test('to builds: det gamle js og det gamle billednavn svarer stadig, et fjernet billede kommer ikke tilbage', async () => {
  const rod = mkdtempSync(path.join(tmpdir(), 'gamle-'));
  const cache = path.join(rod, 'cache');
  try {
    let dist = build(rod, { '_astro/Base.AAA.css': 'gammel', '_b/skab-0a1b2c3d-w800.webp': 'skab', '_b/navneskilt-eeeeeeee-w800.webp': 'væk' });
    await bevarAdresser({ dist, cache, nu: new Date('2027-01-01T08:00:00Z'), log: tavs });
    dist = build(rod, { '_astro/Base.BBB.css': 'ny', '_b/roedt-skab-0a1b2c3d-w800.webp': 'skab 2' });
    const r = await bevarAdresser({ dist, cache, nu: new Date('2027-01-02T08:00:00Z'), log: tavs });
    assert.deepEqual(r, { astro: 1, billeder: 1 });
    assert.equal(readFileSync(path.join(dist, '_astro/Base.AAA.css'), 'utf8'), 'gammel');
    assert.equal(readFileSync(path.join(dist, '_b/skab-0a1b2c3d-w800.webp'), 'utf8'), 'skab 2', 'dagens billede under det gamle navn');
    assert.ok(!existsSync(path.join(dist, '_b/navneskilt-eeeeeeee-w800.webp')));
    // efter 30 dage er det gamle js væk igen, også fra cachen
    dist = build(rod, { '_astro/Base.BBB.css': 'ny' });
    assert.equal((await bevarAdresser({ dist, cache, nu: new Date('2027-02-15T08:00:00Z'), log: tavs })).astro, 0);
    assert.ok(!existsSync(path.join(cache, 'astro/Base.AAA.css')));
  } finally { rmSync(rod, { recursive: true }); }
});

test('listen over gamle navne giver gyldige filnavne', () => {
  const navne = navneFraFil(JSON.parse(readFileSync(new URL('../data/gamle-billednavne.json', import.meta.url), 'utf8')));
  assert.ok(navne.length > 1000);
  for (const n of navne) assert.match(n, /^[A-Za-z0-9_.~%-]+-[0-9a-f]{8}-(?:w\d+|x|orig)(?:-[0-9a-f]{6})?\.(?:webp|jpg|png)$/);
});

test('rækkefølgen i astro.config.mjs: efter billederne, før sitemappets kopi', () => {
  const config = readFileSync(new URL('../../astro.config.mjs', import.meta.url), 'utf8');
  assert.match(config, /lokaleBilleder\(\), gamleAdresser\(\), sitemapDatoer\(\), skraastreg\(\), sitemapXml\(\)/);
});
