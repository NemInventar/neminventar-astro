// /sitemap.xml = en kopi af /sitemap-index.xml (Milot 28-12-2026: adressen viste "Siden findes ikke").
//
// @astrojs/sitemap skriver sitemap-index.xml, og det er den, robots.txt og Bing kender. Mange værktøjer gætter på
// standardnavnet /sitemap.xml, og GitHub Pages kan ikke omdirigere en fil, så buildet lægger den samme liste dér.
// Den står sidst i astro.config.mjs, så kopien tages, når de andre integrationer er færdige med filerne.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const kopierSitemap = (dist) => fs.copyFile(path.join(dist, 'sitemap-index.xml'), path.join(dist, 'sitemap.xml'));

/** Astro-integration. */
export default function sitemapXml() {
  return {
    name: 'sitemap-xml',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        try {
          await kopierSitemap(fileURLToPath(dir));
          logger.info('sitemap.xml = kopi af sitemap-index.xml');
        } catch (e) {
          // Aldrig et rødt build på grund af kopien: søgemaskinerne bruger sitemap-index.xml.
          logger.warn(`ADVAR sitemap.xml blev ikke lavet (${e?.message ?? e})`);
        }
      },
    },
  };
}
