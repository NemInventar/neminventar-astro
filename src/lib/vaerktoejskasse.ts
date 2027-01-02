// Værktøjskassen til arkitekter: det, en arkitekt skal bruge fra skitse til udbud, samlet ét sted. Den står øverst på
// arkitektsiden (Vaerktoejskasse.astro), og et udvalg står i boksen "Til arkitekter" ved hvert produkt (ArkitektPakke.astro).
// Indholdet følger arkitektens mail fra designeren (ni-apps designer-render regler.js, designMailAf): beskrivelsestekst,
// IFC-fil, pris til budgettet, materialeguiden, totaløkonomien, bygherreleverance og mødet. href null = endnu ikke klar:
// rækken vises med "Kommer snart" og uden link. Når et værktøj bliver klar, sættes href, og mærket forsvinder af sig selv.
import { harLandingEn, landingHref } from './engelsk';
import { ARKITEKTARK, designerSprog, side, type Lang } from './stier';

export type Vaerktoej = { id: string; t: string; d: string; href: string | null; dansk?: boolean };
export type Gruppe = { id: string; t: string; rk: Vaerktoej[] };

const DESIGNER = 'https://designer.neminventar.dk/designer';
export const totaloekonomiLink = (p: 'locker' | 'hoejskab' = 'hoejskab') => `https://designer.neminventar.dk/totaloekonomi?p=${p}`;
const EFTERKLANG = 'https://designer.neminventar.dk/efterklang';

type Tekst = { t: string; d: string };
type Raekke = { id: string; da: Tekst; en: Tekst; href: (lang: Lang, base: string) => string | null; kunDansk?: boolean; slug?: string };

// En landingsside eller guide: på engelsk den engelske udgave, ellers den danske (markeret "in Danish")
const lp = (slug: string): Pick<Raekke, 'href'> & { slug: string } => ({ slug, href: (lang, base) => `${base}${landingHref(lang, slug)}` });
const eksternDa = (url: string): Raekke['href'] => () => url;

const GRUPPER: { id: string; da: string; en: string; rk: Raekke[] }[] = [
  {
    id: 'tegn', da: 'Tegn og vis', en: 'Draw and present',
    rk: [
      { id: 'designer', href: (lang) => designerSprog(DESIGNER, lang),
        da: { t: 'Vores 3D-designer', d: 'Tegn lockers, skabe og nicher på mål, og se prisen plus moms, mens du tegner.' },
        en: { t: 'Our 3D designer', d: 'Draw lockers, cabinets and niches to measure, and see the price plus VAT as you draw.' } },
      { id: 'projekter', href: (lang, base) => `${base}${side(lang, 'projekter')}`,
        da: { t: 'Projekter', d: 'Sager, vi har tegnet, bygget og monteret, med fotos fra leverancen.' },
        en: { t: 'Projects', d: 'Projects we have drawn, built and installed, with photos from the delivery.' } },
      { id: 'brochure', href: (_lang, base) => `${base}nem-inventar-brochure.pdf`, kunDansk: true,
        da: { t: 'Brochure', d: 'Hvem vi er, hvad vi laver, og hvordan vi arbejder, samlet i én PDF.' },
        en: { t: 'Brochure', d: 'Who we are, what we make and how we work, in one PDF.' } },
      { id: 'billeder', href: () => null,
        da: { t: 'Billeder i høj opløsning', d: 'Fotos og visualiseringer til jeres præsentationer og konkurrenceforslag.' },
        en: { t: 'High-resolution images', d: 'Photos and visualisations for your presentations and competition entries.' } },
    ],
  },
  {
    id: 'materialer', da: 'Vælg materialer', en: 'Choose materials',
    rk: [
      { id: 'materialevaelger', href: (lang, base) => `${base}${side(lang, 'materialevaelger')}`,
        da: { t: 'Materialevælgeren', d: 'Svar på fire korte spørgsmål, og få et forslag til materiale med begrundelser.' },
        en: { t: 'The material chooser', d: 'Answer four short questions and get a suggested material, with the reasons.' } },
      { id: 'materialeguide', ...lp('krydsfiner-mdf-eller-spaanplade'),
        da: { t: 'Krydsfiner eller MDF? Materialer til inventar', d: 'Hvilket materiale passer hvor, hvad det tåler, og hvad en skade betyder.' },
        en: { t: 'Plywood or MDF? Materials for fitted furniture', d: 'Which material fits where, what it stands up to, and what damage means.' } },
      { id: 'melamin', ...lp('melamin-finer-eller-massivt-trae'),
        da: { t: 'Melamin, finér eller massivt træ', d: 'Hvad de tre overflader holder til, hvordan de ældes, og hvor hver af dem passer bedst.' },
        en: { t: 'Melamine, veneer or solid wood', d: 'What the three surfaces stand up to, how they age, and where each one fits best.' } },
      { id: 'kant', ...lp('spaanplade-med-laminat'),
        da: { t: 'Spånplade med laminat', d: 'Hvad der sker, når kanten får et slag, og hvor pladen er det rigtige valg.' },
        en: { t: 'Melamine-faced chipboard', d: 'What happens when the edge takes a knock, and where the board is the right choice.' } },
      { id: 'overflade', ...lp('bejdset-olieret-eller-lakeret'),
        da: { t: 'Bejdset, olieret eller lakeret', d: 'Overfladen, brugerne rører hver dag, og hvordan den holdes pæn.' },
        en: { t: 'Stained, oiled or lacquered', d: 'The surface people touch every day, and how it is kept looking good.' } },
      { id: 'laminat', ...lp('kompaktlaminat-eller-laminat'),
        da: { t: 'Kompaktlaminat eller laminat', d: 'De hårde overflader til vådrum og lokaler med meget slid.' },
        en: { t: 'Compact laminate or laminate', d: 'The hard surfaces for wet rooms and rooms with heavy wear.' } },
      { id: 'totaloekonomi', href: eksternDa(totaloekonomiLink()), kunDansk: true,
        da: { t: 'Totaløkonomi', d: 'Se, hvad et skab koster pr. brugsår i hvert materiale, når levetiden regnes med.' },
        en: { t: 'Whole-life cost', d: 'See what a cabinet costs per year of use in each material, with the service life included.' } },
      { id: 'farvekort', href: () => null,
        da: { t: 'Farvekort', d: 'Kulørerne på olie, laminat og stof samlet ét sted.' },
        en: { t: 'Colour chart', d: 'The colours for oil, laminate and fabric in one place.' } },
      { id: 'co2', href: () => null,
        da: { t: 'CO2-sammenligning', d: 'Klimaaftrykket for hvert materiale, side om side.' },
        en: { t: 'CO2 comparison', d: 'The climate footprint of each material, side by side.' } },
    ],
  },
  {
    id: 'udbud', da: 'Projektér og udbyd', en: 'Design and tender',
    rk: [
      { id: 'beskrivelse', href: (lang) => designerSprog(ARKITEKTARK, lang),
        da: { t: 'Beskrivelsestekst og IFC-fil', d: 'Tegn i vores 3D-designer, og hent IFC-filen til Revit og ArchiCAD gratis med det samme. Snedkerbeskrivelsen får du som Word-dokument på mail.' },
        en: { t: 'Specification text and IFC file', d: 'Draw in our 3D designer and download the IFC file for Revit and ArchiCAD free of charge, at once. You get the joinery specification as a Word document by email.' } },
      { id: 'lockers-udbud', ...lp('lockers-til-arkitekter'),
        da: { t: 'Lockers i udbud', d: 'Beskrivelsestekst, IFC og pris til budgettet for netop de lockers, du har tegnet.' },
        en: { t: 'Lockers in a tender', d: 'Specification text, IFC and a budget price for the lockers you have drawn.' } },
      { id: 'bygherreleverance', ...lp('bygherreleverance-eller-entreprise'),
        da: { t: 'Bygherreleverance eller entreprise', d: 'Hvad valget betyder for prisen, for ansvaret og for den tekst, du skriver.' },
        en: { t: 'Client supply or main contract', d: 'What the choice means for the price, for responsibility and for the text you write.' } },
      { id: 'forespoergsel', ...lp('forespoergsel-paa-fast-inventar'),
        da: { t: 'Sådan beder I om pris', d: 'Det, der skal med i en forespørgsel, så prisen er regnet og ikke antaget.' },
        en: { t: 'How to ask for a price', d: 'What to include in an enquiry, so the price is calculated rather than assumed.' } },
      { id: 'tegninger', ...lp('vaerkstedstegninger-og-3d-model'),
        da: { t: 'Værkstedstegninger', d: 'Sådan ser tegningerne ud, som I godkender, før vi går i produktion.' },
        en: { t: 'Workshop drawings', d: 'What the drawings you approve before production look like.' } },
      { id: 'efterklang', href: eksternDa(EFTERKLANG), kunDansk: true,
        da: { t: 'Efterklangstid', d: 'Regn ud, hvor meget akustikpaneler dæmper lyden i et lokale.' },
        en: { t: 'Reverberation time', d: 'Work out how much acoustic panels dampen the sound in a room.' } },
    ],
  },
  {
    id: 'miljoe', da: 'Miljø, drift og hjælp', en: 'Environment, care and help',
    rk: [
      { id: 'svanemaerket', ...lp('inventar-til-svanemaerket-byggeri'),
        da: { t: 'Svanemærket og DGNB-byggeri', d: 'Materialer, der kan godkendes, og dokumentationen til materialelog og træregnskab.' },
        en: { t: 'Nordic Swan Ecolabel and DGNB buildings', d: 'Materials that can be approved, and the documentation for the material log and timber accounts.' } },
      { id: 'vedligehold', href: () => null,
        da: { t: 'Vedligeholdsvejledning', d: 'Sådan holdes olie, laminat og beslag pæne år efter år.' },
        en: { t: 'Care guide', d: 'How oil, laminate and fittings are kept looking good year after year.' } },
      { id: 'trae', href: () => null,
        da: { t: 'Hvorfor vi anbefaler træ', d: 'Hvad en træoverflade giver brugerne og bygherren over mange år.' },
        en: { t: 'Why we recommend wood', d: 'What a wooden surface gives the users and the client over many years.' } },
      { id: 'moede', href: (lang, base) => `${base}${side(lang, 'kontakt')}${lang === 'en' ? '' : '/'}?spor=udbud#formular`,
        da: { t: 'Book et møde om dit projekt', d: 'Send tegningerne, så ser vi på inventaret sammen med dig på et kort møde over Teams.' },
        en: { t: 'Book a meeting about your project', d: 'Send the drawings, and we go through the furniture with you in a short meeting on Teams.' } },
    ],
  },
];

// Grupperne på sidens sprog. På engelsk peger en side uden engelsk udgave på den danske (dansk = true).
export function vaerktoejskasse(lang: Lang, base: string): Gruppe[] {
  return GRUPPER.map((g) => ({
    id: g.id,
    t: g[lang],
    rk: g.rk.map((r) => {
      const dansk = lang === 'en' && (r.kunDansk || (r.slug ? !harLandingEn(r.slug) : false));
      return { id: r.id, ...r[lang], href: r.href(lang, base), ...(dansk ? { dansk: true } : {}) };
    }),
  }));
}

// Én række efter id (til boksen ved produkterne)
export const vaerktoej = (lang: Lang, base: string, id: string): Vaerktoej | null =>
  vaerktoejskasse(lang, base).flatMap((g) => g.rk).find((r) => r.id === id) ?? null;
