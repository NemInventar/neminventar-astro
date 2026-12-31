// @ts-check
import { defineConfig, envField } from 'astro/config';

import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import lokaleBilleder from './src/integrations/lokale-billeder.mjs';
import standardskabe from './src/data/standardskabe.json' with { type: 'json' };
import gamleAdresser from './src/integrations/gamle-adresser.mjs';
import sitemapDatoer from './src/integrations/sitemap-datoer.mjs';
import skraastreg from './src/integrations/skraastreg.mjs';
import sitemapXml from './src/integrations/sitemap-xml.mjs';
import { OMDIRIGERINGER } from './src/lib/omdirigeringer.mjs';

// Standardskabenes farvesider har canonical på skabet i klar olie (src/pages/standardskabe/[id].astro), så de står ikke i sitemappet.
const SITE = process.env.SITE_URL || 'https://neminventar.dk';
const FARVESIDER = new Set(standardskabe.skabe.filter((s) => s.farve !== 'Natur')
  .map((s) => new URL(`${process.env.BASE_PATH || '/'}standardskabe/${s.id}/`, SITE).href));

// site + base sættes via env i CI (GitHub Pages projekt-side vs. custom domain).
// Lokalt: base '/', site neminventar.dk.
export default defineConfig({
  site: SITE,
  base: process.env.BASE_PATH || '/',

  // lokaleBilleder: Supabase-billederne hentes ned i dist/_b efter build, så alt kundevendt kommer fra neminventar.dk
  // (firmafiltre vurderer hvert domæne for sig). Se src/integrations/lokale-billeder.mjs.
  // gamleAdresser: js, css og billeder, der har været udgivet, svarer stadig, når et build giver dem et nyt navn.
  // sitemapDatoer: <lastmod> i sitemappet efter sidens indhold, ikke efter buildet.
  // skraastreg: interne links får afsluttende skråstreg, så GitHub Pages ikke skal omdirigere (Search Console 08-10-2026).
  // sitemapXml: /sitemap.xml som kopi af /sitemap-index.xml. Står sidst.
  integrations: [react(), sitemap({ filter: (side) => !FARVESIDER.has(side) && !side.endsWith('/standardskabe/bestil/') && !side.endsWith('/korpus-privatesi/') }), lokaleBilleder(), gamleAdresser(), sitemapDatoer(), skraastreg(), sitemapXml()],

  // Typer, der er taget af sitet (Joachim 06-10-2026: ikke noget vi laver), peger videre til det nærmeste.
  // Listen står i src/lib/omdirigeringer.mjs, så links i landingssidernes tekster også kan gå direkte til den nye side.
  redirects: OMDIRIGERINGER,

  // Build-time secrets. SUPABASE_ANON_KEY er KRÆVET (ingen default => ligger aldrig i koden).
  // Hentes fra .env lokalt (gitignored) og fra GitHub Actions secret i CI.
  env: {
    schema: {
      SUPABASE_URL: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
        default: 'https://guhbrpektblabndqttgp.supabase.co',
      }),
      SUPABASE_ANON_KEY: envField.string({ context: 'server', access: 'secret' }),
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },
});
