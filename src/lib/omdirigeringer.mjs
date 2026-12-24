// Gamle adresser på sitet og siden, de fører til. Bruges to steder: astro.config.mjs laver omdirigeringerne, og
// landingssiderne (sider/Landingsside.astro) skriver den nye adresse i linkene, når en tekst i databasen stadig har den gamle.
// Begge sider af parret med skråstreg først; målet også med skråstreg sidst. Ingen imports: læses også af node --test.
export const OMDIRIGERINGER = {
  '/produkter/vaegbeklaedning-vertikale-traelister': '/produkter/vaegbeklaedning-krydsfiner/',
  '/produkter/skydedoer-massiv-krydsfiner': '/inventar/',
  // typen hedder nu Lockers i krydsfiner
  '/produkter/skohylde-med-locker': '/produkter/lockers-krydsfiner/',
  // typen hedder nu Lockerskab til omklædning
  '/produkter/lockerbank-omklaedning': '/produkter/lockerskab-omklaedning/',
  // Siderne om møbler til private er afpubliceret (landing_web is_web_published = false, kan fortrydes) og peger videre
  // til den nærmeste side for erhverv.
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
};

/** Adressen, linket skal have: en omdirigeret sti skiftes til målet (?… og #… følger med), alt andet er uændret. */
export function direkteSti(href) {
  const m = /^(\/[^?#]*?)\/?([?#].*)?$/.exec(href);
  const til = m && Object.hasOwn(OMDIRIGERINGER, m[1]) ? OMDIRIGERINGER[/** @type {keyof typeof OMDIRIGERINGER} */ (m[1])] : null;
  return til ? til + (m[2] ?? '') : href;
}
