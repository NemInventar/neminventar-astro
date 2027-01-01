// Forsidens udvalg (forside v3, 05-10-2026). Kun HVILKE og I HVILKEN RÆKKEFØLGE står her — tekster, billeder og tal
// kommer fra Supabase-views (v_web_products, v_web_cases, v_web_landing_pages, v_web_colors).
// Spec: docs/superpowers/specs/2026-10-05-ny-forside-design.md · mockup: mockups/forside-v3.html.
// Ingen Astro-imports: testes med node --test (src/lib/forside.test.ts).

// Den offentlige designer (D3a-lite + D3b, live 05-10-2026). Links: ?p=<produkt>&t=<base64url(JSON-tilstand)>, og
// &hent=ifc henter IFC-filen ved start (ni-apps core/permalink.js). Designeren renser selv tilstanden mod sine valg,
// så en kulør, den ikke har, falder tilbage til standarden. Eget domæne fra 07-10-2026 (firmafiltre blokerer *.pages.dev).
export const DESIGNER_URL: string | null = 'https://designer.neminventar.dk/designer.html';
// Designerens indlejring på forsiden (ni-apps indlejr2.js → indlejr.v2.js: API v1 med designerens lys, træ og rum; v1.js svarer stadig). Hentes fra sidens første øjeblik
// (modulepreload i HeroPaths), så 3D'en er fremme under 1 sekund (Milot 23-10-2026).
export const INDLEJR_URL = 'https://designer.neminventar.dk/indlejr.v2.js';

// Typer, designeren kan åbne (produkt-id i designeren).
export const DESIGNER_AF: Record<string, 'locker' | 'hoejskab'> = {
  'garderobeskab-perforerede-lager': 'locker',
  'lockers-krydsfiner': 'locker',
  'lockerskab-ventilerede-laager': 'locker',
  'lockerskab-omklaedning': 'locker',
  'mobil-lockers-krydsfiner': 'locker',
  'lockers-med-baenke': 'locker',
  'hoejskab-krydsfiner': 'hoejskab',
  'opbevaringsskab-bejdset-krydsfiner': 'hoejskab',
  'opbevaringsskab-laminat-standard': 'hoejskab',
  'hoejskab-hpl-laager': 'hoejskab',
  'hoejskab-kompaktlaminat': 'hoejskab',
  'hoejskab-aaben-reol': 'hoejskab',
};

// Typen (og den valgte kulør) som tilstand i designeren. Farvede låger på klar korpus = front 'farve' + farve.laage.
const laager = (k?: string) => (k && k !== 'natur' ? { mat: 'kryds', front: 'farve', farve: { kryds: 'natur', laage: k } } : { mat: 'kryds', farve: { kryds: 'natur' } });
// Uden kulør er det basismodellen i src/data/fra-modeller.json ("produkter"), så siden, designeren og priserne siger det samme
// (src/lib/frapris.test.ts holder dem sammen).
const TILSTAND: Record<string, (kuloer?: string) => Record<string, unknown>> = {
  'hoejskab-krydsfiner': laager,
  // hele skabet bejdset: det er det, siden viser og sælger
  'opbevaringsskab-bejdset-krydsfiner': (k) => ({ mat: 'kryds', farve: { kryds: k && k !== 'natur' ? k : 'fern' } }),
  'opbevaringsskab-laminat-standard': () => ({ mat: 'kryds', front: 'laminat' }),
  'hoejskab-hpl-laager': () => ({ mat: 'kryds', front: 'laminat' }),
  'hoejskab-kompaktlaminat': () => ({ mat: 'kompakt', b: 40, h: 190, d: 50 }),
  'hoejskab-aaben-reol': (k) => ({ mat: 'kryds', farve: { kryds: k ?? 'natur' }, t: 'aaben', b: 60, h: 210, d: 40, inde: 'hylder' }),
  // Lockertyperne (Joachim 07-10-2026: mindst fire forskellige): samme locker i designeren, antal rækker efter typen
  'garderobeskab-perforerede-lager': (k) => ({ mat: 'kryds', farve: { kryds: k ?? 'natur' }, huller: 'overalt' }),
  'lockers-krydsfiner': (k) => ({ mat: 'kryds', farve: { kryds: k ?? 'natur' }, raekker: 2 }),
  'lockerskab-ventilerede-laager': (k) => ({ mat: 'kryds', farve: { kryds: k ?? 'natur' }, raekker: 1, h: 180, d: 50, huller: 'overalt' }),
  'lockerskab-omklaedning': (k) => ({ mat: 'kryds', farve: { kryds: k ?? 'natur' }, raekker: 5, h: 35, d: 40, laas: 'haengelaas' }),
  // Mobil-lockers (Sundby-modellen, 08-10-2026): 3 × 10 små rum, uden sokkel, hængelås — som designerens valg siden 1e074a6
  'mobil-lockers-krydsfiner': (k) => ({ mat: 'kryds', farve: { kryds: k ?? 'natur' }, soejler: 3, raekker: 10, b: 26, h: 16, d: 28, sokkel: 'uden', laas: 'haengelaas' }),
  // Lockers med bænke (Joachim 30-10-2026, designer-render dff490cf): 3 elementer à 3 × 2 rum og en bænk med ryg efter
  // hvert — kuløren farver lågerne, korpus og bænke er klar olie (som renderne). Standardhængsel, så prisen på produktsiden
  // er fra-prisen (Joachim 23-12-2026)
  'lockers-med-baenke': (k) => ({ ...laager(k), soejler: 9, raekker: 2, b: 30, h: 40, d: 45, haengsel: 'standard', laas: 'noegle', baenke: 'efter', blok: 3, bl: 100, hynde: 'uden' }),
};
export const kod = (st: unknown) => {
  let s = '';
  for (const b of new TextEncoder().encode(JSON.stringify(st))) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
// Den modsatte vej: tilstanden i et link til designeren (?t=). null, når linket ikke har en.
export function tilstandAf(href: string): Record<string, unknown> | null {
  try {
    const t = new URL(href).searchParams.get('t');
    if (!t) return null;
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
  } catch { return null; }
}
// Link til designeren med et eksempels konfiguration (src/data/designer-eksempler.json).
export const eksempelLink = (e: { produkt: string; st: unknown }) => `${DESIGNER_URL}?p=${e.produkt}&t=${kod(e.st)}`;
// Link til designeren for en type, evt. i en kulør og med IFC-download. null, hvis designeren ikke har typen.
export function designerLink(slug: string, kuloer?: string, hent?: 'ifc' | 'dxf'): string | null {
  const p = DESIGNER_AF[slug];
  if (!DESIGNER_URL || !p) return null;
  const t = TILSTAND[slug];
  return `${DESIGNER_URL}?p=${p}${t ? `&t=${kod(t(kuloer))}` : ''}${hent ? `&hent=${hent}` : ''}`;
}

// Katalog-panelet i toppen: seks typer, et tværsnit. kuloer = hvilken render der vises (images_meta.color).
export const KATALOG_TOP: { slug: string; kuloer?: string; foto?: string }[] = [
  { slug: 'garderobeskab-perforerede-lager' },
  { slug: 'hoejskab-krydsfiner', kuloer: 'natur' },
  { slug: 'opbevaringsskab-bejdset-krydsfiner', kuloer: 'roedbrun' },
  { slug: 'garderobeskab-laager-siddeniche', kuloer: 'fern' },
  { slug: 'omklaedningsbaenk-integreret-knagerakke', kuloer: 'charcoal' },
  { slug: 'koekkenvaeg-bejdset-krydsfiner', kuloer: 'blaa' },
];

// Inspiration: syv varianter. w = bredde i 12-kolonne-gitteret (8 = liggende render, 4 = kvadrat).
// Fliserne viser typens navn og kuløren — det samme, som man lander på (Fable 06-10: ingen egne titler).
export const INSPIRATION: { slug: string; kuloer: string; w: 8 | 4 }[] = [
  { slug: 'hoejskab-krydsfiner', kuloer: 'blaa', w: 8 },
  { slug: 'opbevaringsskab-bejdset-krydsfiner', kuloer: 'roedbrun', w: 4 },
  { slug: 'garderobeskab-laager-siddeniche', kuloer: 'fern', w: 4 },
  { slug: 'vaegbeklaedning-krydsfiner', kuloer: 'charcoal', w: 8 },
  { slug: 'lockers-krydsfiner', kuloer: 'roedbrun', w: 4 },
  { slug: 'koekkenvaeg-bejdset-krydsfiner', kuloer: 'blaa', w: 4 },
  { slug: 'garderobereol-siddenicher', kuloer: 'blaa', w: 4 },
];

// "Det laver vi": én slags link pr. række (Fable 06-10-2026: rækken blandede materialer, produkter, arbejdsform og
// certificering). Emnesiderne (kind 'emne') deles her. Et nyt emne lander under Inventar, til det står i en af listerne.
// massiv-eg-og-valnoed (Milot 20-11-2026, PR seo-massiv-eg): siden om massiv eg og valnød står her, før rækken er i
// landing_web, så den lander under materialerne den dag, den udgives.
export const EMNE_MATERIALER = ['krydsfiner-inventar', 'akustikvaegge-perforeret-krydsfiner', 'kompaktlaminat', 'rustfri-staal-bordplader', 'massiv-eg-og-valnoed'];
export const EMNE_ARBEJDSFORM = ['vaerkstedstegninger-og-3d-model', 'inventar-til-svanemaerket-byggeri'];
export function emneGruppe(slug: string): 'inventar' | 'materialer' | 'arbejdsform' {
  return EMNE_MATERIALER.includes(slug) ? 'materialer' : EMNE_ARBEJDSFORM.includes(slug) ? 'arbejdsform' : 'inventar';
}

// Emnesiden bag en lockertype (25-12-2026): Google viste produktsiden på "lockers" (nr. 28) og ikke /lockers/. Produktsiden
// har derfor emnesiden i brødkrummen og et link under overskriften. Nøglen er typens slug, værdien landingssidens danske slug.
export const TYPE_EMNE: Record<string, { emne: string; da: [string, string]; en: [string, string] }> = {
  'lockers-krydsfiner': { emne: 'lockers', da: ['Lockers', 'Se priser, mål og låse på vores lockers'], en: ['Lockers', 'See prices, sizes and locks for our lockers'] },
  'lockers-med-baenke': { emne: 'lockers', da: ['Lockers', 'Se priser, mål og låse på vores lockers'], en: ['Lockers', 'See prices, sizes and locks for our lockers'] },
  'lockerskab-omklaedning': { emne: 'omklaedningsskabe', da: ['Omklædningsskabe', 'Se priser, mål og låse på vores omklædningsskabe'], en: ['Changing room lockers', 'See prices, sizes and locks for our changing room lockers'] },
  'lockerskab-ventilerede-laager': { emne: 'omklaedningsskabe', da: ['Omklædningsskabe', 'Se priser, mål og låse på vores omklædningsskabe'], en: ['Changing room lockers', 'See prices, sizes and locks for our changing room lockers'] },
  'mobil-lockers-krydsfiner': { emne: 'mobilskab', da: ['Mobilskabe', 'Se pris, mål og låse på vores mobilskabe til skoler'], en: ['Phone lockers', 'See the price, sizes and locks for our phone lockers for schools'] },
};

// Bevisbjælken: ét tal fra hver af fire forskellige sager.
export const BEVIS_SAGER = ['morkhoj-skole', 'bolholmen-stenlose', 'idraetspark-koebenhavn', 'daginstitution-vinge'];
// Projekter-afsnittet: sager af forskellig art (skole · boliger · idræt · skole). Her nævnes Mørkhøj ved navn. Den fjerde er
// Hou Skole (Milot 23-12-2026: på en bred skærm har rækken fire pladser, og den sidste stod tom). På skærme med tre pladser
// i rækken er den skjult (.projekter-udvalg i Forside.astro), så der aldrig står ét kort alene på en ny linje.
export const PROJEKTER = ['morkhoj-skole', 'bolholmen-stenlose', 'idraetspark-koebenhavn', 'hou-skole'];

type MedBilleder = { primary_image: string | null; images_meta: { url: string; color: string | null }[] | null };
export function billedeAf(p: MedBilleder, kuloer?: string): string {
  const hit = kuloer ? (p.images_meta ?? []).find((m) => m.color === kuloer) : undefined;
  return hit?.url ?? p.primary_image ?? '';
}

// "342 lockers · 342 skohylder" → { b: '342', t: 'lockers' }. Første led med et tal; ellers null.
export function bevis(c: { delivery_label: string | null }): { b: string; t: string } | null {
  for (const led of (c.delivery_label ?? '').split(' · ')) {
    const m = led.trim().match(/^((?:ca\.\s*)?[\d.,]+(?:\s*m²|\s*m\b)?)\s+(.+)$/);
    if (m) return { b: m[1], t: m[2] };
  }
  return null;
}
