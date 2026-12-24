// @ts-check
import { defineConfig, envField } from 'astro/config';

import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import lokaleBilleder from './src/integrations/lokale-billeder.mjs';
import standardskabe from './src/data/standardskabe.json' with { type: 'json' };
import skraastreg from './src/integrations/skraastreg.mjs';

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
  // skraastreg: interne links får afsluttende skråstreg, så GitHub Pages ikke skal omdirigere (Search Console 08-10-2026).
  integrations: [react(), sitemap({ filter: (side) => !FARVESIDER.has(side) }), lokaleBilleder(), skraastreg()],

  // Typer, der er taget af sitet (Joachim 06-10-2026: ikke noget vi laver), peger videre til det nærmeste.
  redirects: {
    '/produkter/vaegbeklaedning-vertikale-traelister': '/produkter/vaegbeklaedning-krydsfiner/',
    '/produkter/skydedoer-massiv-krydsfiner': '/inventar/',
    // Joachim 07-10-2026: "det er bare lockers" — typen hedder nu Lockers i krydsfiner
    '/produkter/skohylde-med-locker': '/produkter/lockers-krydsfiner/',
    // Joachim 08-11-2026: "Lad være med at kalde det en bank" — typen hedder nu Lockerskab til omklædning
    '/produkter/lockerbank-omklaedning': '/produkter/lockerskab-omklaedning/',
    // Joachim 11-12-2026: "Bare luk for private. Det er aftalen." Siderne til private er afpubliceret
    // (landing_web is_web_published = false, kan fortrydes) og peger videre til den nærmeste side for erhverv.
    '/opbevaringsbaenk': '/siddenicher-og-baenke/',
    '/baenk-i-egetrae': '/siddenicher-og-baenke/',
    '/skohylde-og-skoreol': '/skohylder/',
    '/garderobeskabe-efter-maal-koebenhavn': '/inventar-til-boligbyggeri/',
    '/hvad-koster-et-garderobeskab': '/garderobeskab/',
    '/overskabe': '/garderobeskab/',
    '/en/storage-bench': '/en/seating-niches-and-benches/',
    '/en/shoe-storage': '/en/shoe-racks/',
    '/en/fitted-wardrobes-copenhagen': '/en/furniture-for-housing/',
    '/en/overhead-cabinets': '/en/wardrobes/',
    '/en/guides/fitted-wardrobe-cost': '/en/wardrobes/',
    '/de/ratgeber/einbauschrank-kosten': '/de/ratgeber/',
  },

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
