// Fælles regler for, hvordan katalog og projekter vises på sitet (forside, produkt-, projekt- og landingssider).
// Ét sted, så familier, tal og foto-mærker er ens overalt. Indholdet kommer stadig fra Supabase-views.
import type { WebCase, WebColor, WebProduct } from './supabase';
import { varianterAf } from './varianter';
import RENE from '../data/rene-billeder.json';
import FOKUS from '../data/billed-fokus.json';

// ---------- Familier (kataloget grupperes i seks) ----------
export const FAM: Record<string, string> = {
  garderober: 'Garderober og lockers',
  skabe: 'Højskabe og opbevaring',
  nicher: 'Nicher og bænke',
  koekken: 'Tekøkkener',
  omklaedning: 'Omklædning og vådrum',
  vaegge: 'Vægge, døre og akustik',
};
export const FAM_EN: Record<string, string> = {
  garderober: 'Wardrobes and lockers',
  skabe: 'Tall cabinets and storage',
  nicher: 'Niches and benches',
  koekken: 'Kitchenettes',
  omklaedning: 'Changing rooms and wet rooms',
  vaegge: 'Walls, doors and acoustics',
};
export const famNavn = (f: string, lang: 'da' | 'en' = 'da') => (lang === 'en' ? FAM_EN[f] : FAM[f]);
export const FAM_ORDER = Object.keys(FAM);
export const famOf = (p: WebProduct): string =>
  /^(garderobe|skohylde)/.test(p.slug) ? 'garderober'
  : /^(opbevaringsskab|hoejskab)/.test(p.slug) ? 'skabe'
  : p.category === 'baenk' ? 'nicher'
  : p.category === 'koekken' ? 'koekken'
  : p.category === 'omklaedning' ? 'omklaedning'
  : p.category === 'lockers' ? 'garderober'
  : 'vaegge';

// ---------- Fotos fra leverancen ----------
// Et foto er noget, vi selv har lagt i public/ (eller det ligger på vores eget domæne). Alt andet er renders.
export const isPhoto = (src: string | null | undefined): boolean => !!src && (src.startsWith('/') || src.includes('neminventar.dk/'));
export const morkhoj = (file: string) => `/billeder/morkhoj/${file}`;
// Sagen, fotografens fotos kommer fra. Navnet slås op i cases, så det følger case_web.
export const PHOTO_PROJECT_SLUG = 'morkhoj-skole';
export const photoProjectName = (cases: WebCase[]) => cases.find((c) => c.slug === PHOTO_PROJECT_SLUG)?.name ?? 'leverancen';
// Arketyper, hvor et foto viser netop den type. Garderobeskabene har allerede fotoet som hero i product_web;
// de tre andre skal samme vej (product_web.hero_image_id), så listen her kan forsvinde.
export const PHOTO: Record<string, { file: string; pos: string }> = {
  'garderobeskab-perforerede-lager': { file: '33_lockere-roede-ved-doer-til-klasserum.jpg', pos: '40% 55%' },
  'hoejskab-krydsfiner': { file: '32_hoejskabe-blaa-og-siddeplads-ved-vindue.jpg', pos: '40% 45%' },
  'opbevaringsskab-bejdset-krydsfiner': { file: '27_hoejskab-blaa-krydsfiner-og-siddepladser.jpg', pos: '50% 50%' },
  'koekkenvaeg-bejdset-krydsfiner': { file: '24_tekoekken-blaa-fronter-staalbordplade.jpg', pos: '40% 55%' },
};
export const productImage = (p: WebProduct) => {
  const o = PHOTO[p.slug];
  const img = o ? morkhoj(o.file) : (p.primary_image ?? '');
  return { img, pos: o?.pos ?? '50% 60%', foto: isPhoto(img) };
};
// Kortets billede = det billede, typesiden åbner på: første variant, ellers typens eget billede (fotoet, hvis der er et).
// Et kort fører til det, det viser (Fable 06-10-2026). Fotoet fra leverancen står på typesiden for sig.
export const typeBillede = (p: WebProduct, colors: WebColor[]) => {
  const v = varianterAf(p, colors)[0];
  return v ? { img: v.img, pos: '50% 60%', foto: isPhoto(v.img) } : productImage(p);   // en variant kan være et foto (mobil-lockers)
};
// Uden sagsnavn (Joachim 05-10-2026: vis produktet, ikke sagen — navnet står på projektkortet).
export const fotoTag = (foto: boolean, lang: 'da' | 'en' = 'da') =>
  lang === 'en' ? (foto ? 'Photo from the delivery' : AI_TITEL.en) : foto ? 'Foto fra leverancen' : AI_TITEL.da;

// ---------- Tal fra leverancen ----------
// "342 lockers" → 342 + lockers; "ca. 300 m² akustik" → "ca. 300 m²" + akustik. Ingen match → null.
export const splitTal = (s: string) => {
  const m = s.trim().match(/^((?:ca\.\s*|approx\.\s*)?[\d.,]+(?:\s*m²|\s*m\b)?)\s+(.+)$/);
  return m ? { b: m[1], t: m[2] } : null;
};
export const leverance = (c?: WebCase | null) => (c?.delivery_label ?? '').split(' · ').map((s) => s.trim()).filter(Boolean);
// korte mærkater til talgitre (leverancens fulde ord står i teksten)
const SHORT: Record<string, string> = {
  'bejdsede sideafskærmninger': 'sideafskærmninger', 'polstrede nicher og siddemøbler': 'nicher og siddemøbler',
  'stained side screens': 'side screens', 'upholstered niches and seats': 'niches and seats',
};
export const tal = (c?: WebCase | null) =>
  leverance(c).map(splitTal).filter((x): x is { b: string; t: string } => !!x).map((x) => ({ b: x.b, t: SHORT[x.t] ?? x.t }));

// ---------- Datarækker på et projekt ----------
// Pladsholderen "Hovedentreprenør" (uden tilladelse til navn) vises ikke som en oplysning.
// lang 'en': den engelske forsides projektkort (værdierne kommer på engelsk fra lib/engelsk.ts).
export const caseMeta = (c: WebCase, lang: 'da' | 'en' = 'da') => [
  { k: lang === 'en' ? 'Delivery' : 'Leverance', v: c.delivery_label },
  ...(c.contractor_label && c.contractor_label !== 'Hovedentreprenør' ? [{ k: lang === 'en' ? 'Contractor' : 'Entreprenør', v: c.contractor_label }] : []),
  ...(c.architect_label ? [{ k: lang === 'en' ? 'Architect' : 'Arkitekt', v: c.architect_label }] : []),
  { k: 'Status', v: c.status_label },
].filter((m): m is { k: string; v: string } => !!m.v);

export const imgLabel = (kind: string, lang: 'da' | 'en' = 'da') =>
  lang === 'en'
    ? kind === 'foto' ? 'Photo from the delivery' : kind === 'eksempelfoto' ? 'Photo' : kind === 'tegning' ? 'Drawing' : kind === 'video' ? 'Video' : AI_TITEL.en
    : kind === 'foto' ? 'Foto fra leverancen' : kind === 'eksempelfoto' ? 'Foto' : kind === 'tegning' ? 'Tegning' : kind === 'video' ? 'Video' : AI_TITEL.da;

// ---------- Visualiseringsmærket ----------
// Alle visualiseringer er AI-renders. EU's AI-forordning art. 50(4) (gælder fra 2. august 2026) kræver en synlig, tydelig og
// tilgængelig oplysning ved første møde med billedet — ikke en stor boks. Mærket er en lille pille i billedets hjørne
// (components/AiMaerke.astro, .ai-mark i site.css) med den samme tekst på alle visualiseringer: hovedbillede, miniaturer,
// eksempler, kort og lysboks (besluttet 15-12-2026, context_log f7d60e2b). aria-label, title og lysboksens tekst er den samme.
// Er billedet for smalt til hele teksten, viser pillen kun første ord (AI_KORT) og på de mindste "AI" (Base.astro måler);
// aria-label og title har altid hele teksten. Billedfilen bærer desuden IPTC DigitalSourceType (integrations/billed-xmp.mjs).
// Fotos, tegninger og video får ikke mærket. Ingen tekst brændt ind i billederne: indbrændte kopier erstattes af rene (RENE).
export const AI_MAERKE = {
  da: 'Visualisering · kan afvige fra det leverede',
  en: 'Visualisation · may differ from what is delivered',
  de: 'Visualisierung · kann vom Gelieferten abweichen',
  sv: 'Visualisering · kan avvika från det levererade',
  nb: 'Visualisering · kan avvike fra det leverte',
} as const;
export const AI_TITEL = AI_MAERKE;
export const AI_KORT = { da: 'Visualisering', en: 'Visualisation', de: 'Visualisierung', sv: 'Visualisering', nb: 'Visualisering' } as const;
export const erAi = (kind: string | null | undefined) => !['foto', 'eksempelfoto', 'tegning', 'video'].includes(kind ?? '');
// Et billede med tekst brændt ind (designerens -maerket-filer) vises som sin rene kopi (src/data/rene-billeder.json), så der kun
// står ét mærke på billedet, og det er sitets eget med den fælles tekst.
const RENE_KORT = RENE.rene as Record<string, string>;
export const renKopi = <T extends { src: string }>(im: T): T => (RENE_KORT[im.src] ? { ...im, src: RENE_KORT[im.src] } : im);

// Fokuspunktet for et billede, der ellers beskæres, så produktet forsvinder (src/data/billed-fokus.json). Bruges som
// style={fokusStil(src)}; uden en linje i filen kommer der ingen style, og stedets eget udsnit i site.css gælder.
const FOKUS_KORT = FOKUS.fokus as Record<string, string>;
export const fokus = (src: string | null | undefined): string | undefined => FOKUS_KORT[(src ?? '').split('?')[0].split('/').pop() ?? ''];
export const fokusStil = (src: string | null | undefined) => { const pos = fokus(src); return pos ? `--pos:${pos}` : undefined; };

// ---------- Partnere på tværs af sager: arkitekter og entreprenører ----------
// Navn og link kommer kun med, når sagen tillader det (show_customer_name / show_architect_name i case_web);
// sager med skjult navn samles i "unnamed", så siden kan vise dem som "Rolle · Sag" uden firmanavn.
export type Partner = { name: string; url: string | null; cases: WebCase[] };
export const partnersOf = (cases: WebCase[]) => {
  const grp = (pick: (c: WebCase) => { name: string | null; url: string | null; has: boolean }) => {
    const named = new Map<string, Partner>();
    const unnamed: WebCase[] = [];
    for (const c of cases) {
      const p = pick(c);
      if (!p.has) continue;
      if (!p.name) { unnamed.push(c); continue; }
      const e = named.get(p.name) ?? { name: p.name, url: p.url, cases: [] };
      e.cases.push(c);
      if (!e.url && p.url) e.url = p.url;
      named.set(p.name, e);
    }
    return { named: [...named.values()].sort((a, b) => b.cases.length - a.cases.length || a.name.localeCompare(b.name, 'da')), unnamed };
  };
  return {
    architects: grp((c) => ({ name: c.architect_label, url: c.architect_url, has: c.has_architect })),
    contractors: grp((c) => ({
      name: c.contractor_label && c.contractor_label !== 'Hovedentreprenør' ? c.contractor_label : null,
      url: c.contractor_url, has: c.has_contractor,
    })),
  };
};
