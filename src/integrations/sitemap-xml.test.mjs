// node --test src/integrations/sitemap-xml.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { kopierSitemap } from './sitemap-xml.mjs';

test('sitemap.xml har samme indhold som sitemap-index.xml', async () => {
  const dist = mkdtempSync(path.join(tmpdir(), 'sitemap-xml-'));
  try {
    const xml = '<?xml version="1.0"?><sitemapindex><sitemap><loc>https://neminventar.dk/sitemap-0.xml</loc></sitemap></sitemapindex>';
    writeFileSync(path.join(dist, 'sitemap-index.xml'), xml);
    await kopierSitemap(dist);
    assert.equal(readFileSync(path.join(dist, 'sitemap.xml'), 'utf8'), xml);
  } finally { rmSync(dist, { recursive: true }); }
});

test('kopien tages til sidst, efter de andre integrationer', () => {
  const config = readFileSync(new URL('../../astro.config.mjs', import.meta.url), 'utf8');
  assert.match(config, /skraastreg\(\), sitemapXml\(\)\],/);
});
