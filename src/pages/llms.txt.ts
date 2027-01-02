// /llms.txt — kort, maskinlæsbar oversigt til AI-assistenter (ChatGPT, Claude, Perplexity …).
// Genereres ved build fra de samme views som sitet, så den aldrig driver fra indholdet.
import { LOCKERSIDER } from '../lib/lockersider';
import type { APIRoute } from 'astro';
import { getWebLandingPages, getWebCases, getWebProducts } from '../lib/supabase';
import { guidesFor, guidePath } from '../lib/guides-i18n';
import { SKABE, TYPER, kr } from '../lib/standardskabe';
import { fraForSide, fraPris } from '../lib/frapris';
import { landingPaaEngelsk, landingEnSti, sagerPaaEngelsk, harSagEn, sagHref, produkterPaaEngelsk, harTypeEn, typeHref } from '../lib/engelsk';

// Designerens egen llms.txt (ni-apps scripts/designer/llms.mjs, Joachim 27-10-2026): hvordan en AI-assistent skriver et
// læsbart link til kundens eget skab (?p=hoejskab&antal=3&bredde=80&materiale=eg). Teksten bygges af designerens kontrakt
// og hentes her ved build, så der kun findes én udgave. Kan den ikke hentes, står kun linket i "3D-designeren".
const DESIGNER_LLMS = 'https://designer.neminventar.dk/llms.txt';
async function designerSektioner(): Promise<string[]> {
  try {
    const r = await fetch(DESIGNER_LLMS, { signal: AbortSignal.timeout(10000) });
    const t = r.ok ? await r.text() : '';
    const i = t.indexOf('\n## ');
    return t.startsWith('# Nem Inventars designer') && i > 0 ? [...t.slice(i + 1).trimEnd().split('\n'), ''] : [];
  } catch {
    return [];
  }
}

export const GET: APIRoute = async ({ site }) => {
  const base = import.meta.env.BASE_URL;
  const abs = (p: string) => new URL(base + p, site).href;
  const [pages, cases, products, designer] = await Promise.all([getWebLandingPages(), getWebCases(), getWebProducts(), designerSektioner()]);
  const emner = pages.filter((p) => p.kind === 'emne');
  const segmenter = pages.filter((p) => p.kind === 'segment');
  const guides = pages.filter((p) => p.kind === 'guide');
  // Massivt træ (Milot 20-11-2026: "højere op på Google ift. massiv eg, egetræ og valnødstræ"): bænken og skabene kan bygges i
  // massiv eg og massiv valnød (ni-apps #382). Siderne om det linkes her, når de er udgivet i landing_web — før da kun designeren.
  const massivSider = ['massiv-eg-og-valnoed', 'baenk-i-egetrae'].map((s) => pages.find((p) => p.slug === s)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const DESIGNER = 'https://designer.neminventar.dk/designer';
  // Sidens fra-pris med enhed, moms og antal (lib/frapris.ts), den samme som på siden og i designeren
  const medPris = (slug: string, tekst: string, lang: 'da' | 'en' = 'da') => { const f = fraForSide(slug, lang); return f ? `${tekst} ${f.kort}` : tekst; };

  const lines = [
    '# Nem Inventar ApS',
    '',
    '> Dansk snedkerfirma, der leverer fast inventar til byggeri: skoler, daginstitutioner, idrætshaller og erhverv. Vi bygger til mål i krydsfiner, kompaktlaminat (HPL), møbellinoleum og massivt træ i egen produktion, og leverer som fagentreprise til hovedentreprenører og bygherrer i hele Danmark. Garderobeskabe, skabsvægge og lockers kan bygges og prissættes i vores 3D-designer, og skabe kan også bygges i massiv eg og massiv valnød. Vi tager ikke opgaver for private. Kontor: Mågevej 73, st., 2400 København NV. CVR 45085473. Telefon +45 42 42 26 84, tilbud@neminventar.dk.',
    '',
    '## Det laver vi',
    ...emner.map((p) => `- [${p.nav_label}](${abs(p.slug)}): ${medPris(p.slug, p.lead ?? p.seo_description)}`),
    '',
    '## 3D-designeren',
    // Designeren er JavaScript på eget domæne og kan ikke læses af AI-crawlere, så det, den kan, står her i ren tekst (backlog 2c7a8099).
    `- [Design dit garderobeskab](https://designer.neminventar.dk/designer?p=hoejskab): 3D-designer til garderobeskabe og skabsvægge efter mål. Man vælger bredde, højde, dybde, materiale, låger og indretning, og prisen plus moms står i designeren, mens man bygger. Levering, montage og opmåling vælges til. Fra designeren sender man skabet til os og får et tilbud.`,
    `- [Garderobeskab på mål](${abs('garderobeskab')}): Ét skab eller en hel skabsvæg efter mål til personalegarderober, boligbyggeri og institutioner, i finér, krydsfiner, massiv eg, massiv valnød eller kompaktlaminat. Leveret i hele Danmark.`,
    `- [Massiv eg og massiv valnød](${DESIGNER}?p=hoejskab&antal=3&bredde=60&hoejde=210&materiale=egmassiv&indretning=garderobe_skuffer): Garderobeskabe og skabsvægge kan bygges i massiv eg eller massiv valnød, træ hele vejen igennem, i vores egenproduktion. Skufferne er fingertappede i massivt træ, så samlingerne ses på frontens kanter. Massiv eg olieres klart eller i en af syv farver, valnød med klar olie. Eksempler: [tre garderobeskabe i massiv eg med skuffer](${DESIGNER}?p=hoejskab&antal=3&bredde=60&hoejde=210&materiale=egmassiv&indretning=garderobe_skuffer), [garderobeskab i massiv valnød](${DESIGNER}?p=hoejskab&antal=2&bredde=50&materiale=valnoed&indretning=garderobe).`,
    ...massivSider.map((p) => `- [${p.nav_label}](${abs(p.slug)}): ${p.lead ?? p.seo_description}`),
    `- [Link til kundens eget skab](${DESIGNER_LLMS}): Et link kan bære et helt design, fx https://designer.neminventar.dk/designer?p=hoejskab&antal=3&bredde=80&hoejde=240&materiale=eg. Så åbner designeren med netop det skab tegnet og prisen regnet. Navnene og værdierne står i designerens llms.txt.`,
    '',
    ...designer,
    // Lockers (lockers-SEO 08-11-2026): designerens llms.txt dækker kun skabe og bænke, så lockerne står her i ren tekst.
    // ChatGPT svarede på pris pr. locker med stålskabe — derfor står materialet og prisen pr. rum tydeligt (skriveregel: positivt).
    '## Lockers',
    `- [Design lockers](https://designer.neminventar.dk/designer?p=locker): 3D-designer til lockers efter mål til skoler, omklædning, personalerum og kontorer. Man vælger antal rum, rummets bredde, højde og dybde, fyrrekrydsfiner, birkekrydsfiner eller kompaktlaminat, lås (beslag til hængelås, nøglelås eller kodelås), bænke med ryg og hynde og ventilerede låger. Prisen står i designeren plus moms, mens man bygger. Levering, montage og opmåling vælges til.`,
    `- [Hvad koster lockers?](${abs('hvad-koster-lockers')}): Pris pr. rum regnet i designeren, og hvad materiale, lås, rummets størrelse og bænke betyder for prisen.`,
    `- [Lockers](${abs('lockers')}) · [Lockers til kontor](${abs('lockers-til-kontor')}) · [Omklædningsskabe](${abs('omklaedningsskabe')}) · [Mobilskab til skolen](${abs('mobilskab')})`,
    `- Lockerne er i fyrrekrydsfiner, birkekrydsfiner eller kompaktlaminat og bygges på mål i vores egenproduktion. ${fraPris('elev').saetning} [Åbn netop den væg](${fraPris('elev').href}).`,
    '',
    // Standardskabene (24-12-2026): én linje pr. type med rum og fra-pris, så en AI-assistent kan svare på "hvad koster et elevskab"
    '## Standardskabe med fast pris',
    `- [Alle standardskabe](${abs('standardskabe/')}): Skabe i fyrrekrydsfiner i faste mål med nøglelås, i seks farver. Hvert skab har sin egen side med mål, billede og pris. Private kan også købe dem.`,
    ...TYPER.map((t) => {
      const s = SKABE.filter((x) => x.type === t.id), rum = s.map((x) => x.rum), lav = Math.min(...rum), hoej = Math.max(...rum);
      return `- [${t.flertal}](${abs(`standardskabe/#${t.id}`)}): ${lav === hoej ? lav : `${lav} til ${hoej}`} rum, fra ${kr(Math.min(...s.map((x) => x.inkl)))} kr. inkl. moms.`;
    }),
    '',
    '## Målgrupper',
    ...segmenter.map((p) => `- [${p.nav_label}](${abs(p.slug)}): ${medPris(p.slug, p.lead ?? p.seo_description)}`),
    '',
    ...(guides.length ? ['## Guides', ...guides.map((p) => `- [${p.h1}](${abs(p.slug)}): ${p.lead ?? p.seo_description}`), ''] : []),
    '## Projekter',
    ...cases.map((c) => `- [${c.name}](${abs('projekter/' + c.slug)}): ${c.web_summary ?? ''}`),
    '',
    '## Arketyper',
    `- [Alt inventar](${abs('inventar')}): Alle typer i kataloget, grupperet i familier. Hver type kan ses i de kulører, vi har visualiseret.`,
    ...products.map((p) => `- [${p.name}](${abs('produkter/' + p.slug)}): ${p.intro ?? p.short_description ?? ''}`),
    '',
    // Hele sitet findes på engelsk (20-11-2026): samme sider som de danske, oversat i src/data/engelsk/.
    '## English',
    `- [English overview](${abs('en/')}): Nem Inventar ApS is a Danish joinery firm. Fixed furniture made to measure for schools, daycare centres, sports halls, housing and offices, drawn in 3D and built in our own production. The 3D designer opens in English.`,
    `- [Custom plywood lockers](${abs('en/lockers/')}): Lockers made to measure in pine plywood, birch plywood and compact laminate (HPL) for schools, sports halls, swimming halls, staff rooms and offices, by Nem Inventar ApS, a Danish company. Locks: hasp for a padlock, key or code. Prices per compartment excl. VAT from the designer, with an approximate euro amount.`,
    ...emner.flatMap((p) => { const e = landingPaaEngelsk(p); return e ? [`- [${e.nav_label}](${abs(landingEnSti(p.slug)!)}): ${medPris(p.slug, e.lead ?? e.seo_description, 'en')}`] : []; }),
    `- [Design it yourself](${abs('en/design-it-yourself/')}): Examples from the 3D designer with prices. Open one, change size and material, and send it to us.`,
    '',
    '## English: who we build for',
    ...segmenter.flatMap((p) => { const e = landingPaaEngelsk(p); return e ? [`- [${e.nav_label}](${abs(landingEnSti(p.slug)!)}): ${medPris(p.slug, e.lead ?? e.seo_description, 'en')}`] : []; }),
    '',
    '## English: projects',
    `- [All projects](${abs('en/projects/')}): The projects and the architects and contractors we built them with.`,
    ...sagerPaaEngelsk(cases).filter((c) => harSagEn(c.slug)).map((c) => `- [${c.name}](${abs(sagHref('en', c.slug))}): ${c.web_summary ?? ''}`),
    '',
    '## English: product types',
    `- [All types](${abs('en/products/')}): Every type in the catalogue, grouped in families, with the colours we have visualised.`,
    ...produkterPaaEngelsk(products).filter((p) => harTypeEn(p.slug)).map((p) => `- [${p.name}](${abs(typeHref('en', p.slug))}): ${p.intro ?? ''}`),
    `- [About us](${abs('en/about/')}) · [Contact](${abs('en/contact/')}): send drawings, a specification or a bill of quantities to tilbud@neminventar.dk. We reply in English.`,
    '',
    '## Guides in English',
    ...guidesFor('en', pages).map((g) => `- [${g.h1}](${abs(guidePath('en', g.slug))}): ${g.lead ?? g.seo_description}`),
    '',
    '## Deutsch',
    `- [Spind mit Sitzbank für Schulen](${abs('de/')}): Spinde mit Sitzbank und Schuhregal aus Sperrholz nach Maß für Schulen, Sporthallen und Schwimmbäder. Lieferung aus Dänemark, Montage in Deutschland derzeit nicht im Angebot.`,
    ...guidesFor('de', pages).map((g) => `- [${g.h1}](${abs(guidePath('de', g.slug))}): ${g.lead ?? g.seo_description}`),
    '',
    ...[LOCKERSIDER.sv, LOCKERSIDER.nb].flatMap((l) => [
      `## ${l.llms.h}`,
      ...l.sider.map((s) => `- [${s.fod}](${abs(s.sti)}): ${s.tekst}`),
      `- ${l.llms.note}`,
      '',
    ]),
    '## Kontakt',
    `- [Kontakt](${abs('kontakt')}): Send tegninger, snedkerbeskrivelse eller tilbudsliste til tilbud@neminventar.dk.`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
