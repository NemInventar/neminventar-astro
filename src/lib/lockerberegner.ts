// Lockerberegneren (siderne i LOCKERBEREGNER_SIDER, dansk og engelsk): antal brugere → antal rum, opstilling, prisoverslag og et
// link, der åbner præcis den væg i designeren. Priserne står i src/data/locker-beregner.json (scripts/locker_beregner_priser.py,
// designerens egen prismodel). Væglængden følger designerens bredde() i produkter/locker/produkt.js (formlen er tjekket mod den
// af samme script). Ren logik uden DOM, så den kan testes: node --test src/lib/lockerberegner.test.ts
import { kod } from './forside.ts';
import { designerSprog, type Lang } from './stier.ts';

// Beregneren med "Få overslaget på mail" står på alle sider, hvor beregnerens rumtyper (elev, standard, høj, personale)
// passer (12-12-2026, lead magnet-planen nr. 3), på nær dem med landingssideskabelonen (SKABELON_SIDER i Landingsside.astro).
// Den engelske udgave af samme side har den også (24-12-2026): landingssider i Landingsside.astro, guides i GuideI18nPage.astro.
export const LOCKERBEREGNER_SIDER = new Set([
  'lockers', 'hvad-koster-lockers', 'omklaedningsskabe', 'omklaedning', 'lockers-til-kontor',
  'lockers-til-hotel-spa-og-fitness', 'lockers-til-arkitekter',
]);

export type Rum = 'elev' | 'standard' | 'hoej' | 'personale';
export type Mat = 'kryds' | 'birk' | 'kompakt';
export type Laas = 'haengelaas' | 'noegle' | 'kode';

export interface Valg { brugere: number; rum: Rum; mat: Mat; laas: Laas }
export interface Data {
  rum: Record<Rum, { b: number; h: number; d: number; raekker: number; soejler: number }>;
  vaeg: Record<string, { tyk: number; plade: number; fuge: number }>;
  priser: Record<string, { inkl: number; ex: number }>;
}

// t = dansk, en = engelsk (samme ord som i src/data/engelsk/)
export const RUM_VALG: { v: Rum; t: string; en: string; maal: string }[] = [
  { v: 'elev', t: 'Elevskab', en: 'Pupil locker', maal: '30 × 40 × 40 cm, 3 rækker' },
  { v: 'standard', t: 'Standard', en: 'Standard', maal: '30 × 50 × 45 cm, 2 rækker' },
  { v: 'hoej', t: 'Høj', en: 'Tall', maal: '30 × 90 × 50 cm, 2 rækker' },
  { v: 'personale', t: 'Personale', en: 'Staff locker', maal: '40 × 90 × 50 cm, 2 rækker' },
];
export const MAT_VALG: { v: Mat; t: string; en: string }[] = [
  { v: 'kryds', t: 'Krydsfiner', en: 'Pine plywood' }, { v: 'birk', t: 'Birkefiner', en: 'Birch plywood' },
  { v: 'kompakt', t: 'Kompaktlaminat', en: 'Compact laminate' },
];
export const LAAS_VALG: { v: Laas; t: string; en: string }[] = [
  { v: 'haengelaas', t: 'Hængelås (egen lås)', en: 'Hasp for your own padlock' }, { v: 'noegle', t: 'Nøglelås', en: 'Key lock' },
  { v: 'kode', t: 'Kodelås', en: 'Combination lock' },
  // Elektronisk lås er skjult (Joachim 24-12-2026), også i designeren: prisen regner med 200 kr. i indkøb, billigste fundne koster 844
];

export const navnPaa = (x: { t: string; en: string }, lang: Lang) => (lang === 'en' ? x.en : x.t);
// "30 × 40 × 40 cm" uden rækkerne, som er ens på begge sprog
export const maalAf = (r: { maal: string }) => r.maal.replace(/, [0-9] rækker/, '');

export const STANDARD: Valg = { brugere: 24, rum: 'standard', mat: 'kryds', laas: 'noegle' };
export const MAX_BRUGERE = 5000;

const har = <T extends string>(liste: { v: T }[], v: unknown): v is T => liste.some((x) => x.v === v);

// Valg fra adressen (?brugere=24&rum=elev&mat=kryds&laas=kode): ukendte eller manglende værdier falder tilbage til standarden.
export function laesValg(sp: URLSearchParams | string): Valg {
  const q = typeof sp === 'string' ? new URLSearchParams(sp) : sp;
  const n = Math.floor(Number(q.get('brugere')));
  const rum = q.get('rum'), mat = q.get('mat'), laas = q.get('laas');
  return {
    brugere: Number.isFinite(n) && n >= 1 ? Math.min(n, MAX_BRUGERE) : STANDARD.brugere,
    rum: har(RUM_VALG, rum) ? rum : STANDARD.rum,
    mat: har(MAT_VALG, mat) ? mat : STANDARD.mat,
    laas: har(LAAS_VALG, laas) ? laas : STANDARD.laas,
  };
}
export const skrivValg = (v: Valg) => `brugere=${v.brugere}&rum=${v.rum}&mat=${v.mat}&laas=${v.laas}`;

// Væggens bredde (cm) som designerens bredde(): søjler × rumbredde + elementer × pladetykkelse + (elementer − 1) × fuge.
// Elementerne er så få som muligt, lige store og højst én plade lange.
export function vaegBreddeCm(soejler: number, b: number, v: { tyk: number; plade: number; fuge: number }): number {
  const kmax = Math.max(1, Math.floor((v.plade - v.tyk) / (b / 100) + 1e-9));
  const el = Math.ceil(soejler / kmax);
  return Math.round((soejler * b) / 100 * 100 + el * v.tyk * 100 + (el - 1) * v.fuge * 100);
}

export interface Resultat {
  soejler: number; raekker: number; antalRum: number; elementer: number;
  inkl: number; ex: number; vaegCm: number | null; tilstand: Record<string, unknown>;
}

export function beregn(valg: Valg, data: Data): Resultat | null {
  const m = data.rum[valg.rum];
  const pris = data.priser[`${valg.rum}/${valg.mat}/${valg.laas}`];
  if (!m || !pris) return null;
  const brugere = Math.min(Math.max(1, Math.floor(valg.brugere) || 1), MAX_BRUGERE);
  const soejler = Math.ceil(brugere / m.raekker);
  const antalRum = soejler * m.raekker;
  const v = data.vaeg[`${valg.rum}/${valg.mat}`];
  const kmax = v ? Math.max(1, Math.floor((v.plade - v.tyk) / (m.b / 100) + 1e-9)) : 0;
  return {
    soejler, raekker: m.raekker, antalRum, elementer: v ? Math.ceil(soejler / kmax) : 0,
    inkl: Math.round(pris.inkl * antalRum), ex: Math.round(pris.ex * antalRum),
    vaegCm: v ? vaegBreddeCm(soejler, m.b, v) : null,
    // samme nøgler som i prisberegningen (scripts/locker_beregner_priser.py): det, designeren får at se
    tilstand: { soejler, raekker: m.raekker, b: m.b, h: m.h, d: m.d, mat: valg.mat, laas: valg.laas, haengsel: 'standard' },
  };
}

export const DESIGNER = 'https://designer.neminventar.dk/designer.html';
// På engelsk åbner designeren på engelsk (&lang=en)
export const designerUrl = (tilstand: Record<string, unknown>, lang: Lang = 'da') => designerSprog(`${DESIGNER}?p=locker&t=${kod(tilstand)}`, lang);

// "8 søjler i 3 rækker" · "8 columns and 3 tiers"
export const opstilling = (soejler: number, raekker: number, lang: Lang = 'da') => (lang === 'en'
  ? `${soejler} ${soejler === 1 ? 'column' : 'columns'} and ${raekker} tiers`
  : `${soejler} ${soejler === 1 ? 'søjle' : 'søjler'} i ${raekker} rækker`);

// Overslaget skrives som det udregnede tal, ikke rundet (Joachim 13-10-2026: ingen runde beløb ud af døren).
export const tal = (n: number, lang: Lang = 'da') =>
  new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'da-DK', { maximumFractionDigits: 0 }).format(n);
export const beloeb = (n: number, lang: Lang = 'da') => (lang === 'en' ? `DKK ${tal(n, lang)}` : `${tal(n, lang)} kr.`);
export const vaegTekst = (r: { vaegCm: number; elementer: number }, lang: Lang = 'da') => {
  const cm = tal(Math.round(r.vaegCm / 10) * 10, lang);
  return lang === 'en'
    ? `approx. ${cm} cm${r.elementer > 1 ? `, ${r.elementer} units` : ''}`
    : `ca. ${cm} cm${r.elementer > 1 ? `, ${r.elementer} elementer` : ''}`;
};

// Overslaget som tekst til "Få overslaget på mail" (OverslagPaaMail → contact-form, spor 'beregner', 11-12-2026). Teksten
// står i leadet, i vores mail og i kopien til kunden, så den skal kunne læses alene: valgene, resultatet og prisen som på siden.
// Første linje og prislinjen læses af resumeAf i supabase/functions/contact-form/mail.ts på begge sprog.
export function overslagTekst(valg: Valg, r: Resultat, lang: Lang = 'da'): string {
  const brugere = Math.min(Math.max(1, Math.floor(valg.brugere) || 1), MAX_BRUGERE);
  const rum = RUM_VALG.find((x) => x.v === valg.rum);
  const mat = MAT_VALG.find((x) => x.v === valg.mat);
  const laas = LAAS_VALG.find((x) => x.v === valg.laas);
  const ekstra = r.antalRum - brugere;
  const rumtype = rum ? `${navnPaa(rum, lang)}, ${maalAf(rum)}` : valg.rum;
  const materiale = mat ? navnPaa(mat, lang) : valg.mat;
  const laasen = laas ? navnPaa(laas, lang) : valg.laas;
  const vaeg = r.vaegCm != null ? vaegTekst({ vaegCm: r.vaegCm, elementer: r.elementer }, lang) : null;
  const opst = `${tal(r.antalRum, lang)}, ${opstilling(r.soejler, r.raekker, lang)}`;
  if (lang === 'en') {
    return [
      'Estimate from the locker calculator',
      `Number of users: ${tal(brugere, lang)}`,
      `Locker type: ${rumtype}`,
      `Material: ${materiale}`,
      `Lock: ${laasen}`,
      `Number of lockers: ${opst}${ekstra > 0 ? ` (${tal(ekstra, lang)} extra, so the columns are full)` : ''}`,
      ...(vaeg ? [`Wall: ${vaeg}`] : []),
      `Price estimate: ${beloeb(r.ex, lang)} excl. VAT`,
      'Based on the prices in our designer with standard hinges and a milled finger grip, excluding delivery and installation.',
    ].join('\n');
  }
  return [
    'Overslag fra lockerberegneren',
    `Antal brugere: ${tal(brugere)}`,
    `Rumtype: ${rumtype}`,
    `Materiale: ${materiale}`,
    `Lås: ${laasen}`,
    `Antal rum: ${opst}${ekstra > 0 ? ` (${tal(ekstra)} ekstra, så søjlerne er fyldt)` : ''}`,
    ...(vaeg ? [`Væg: ${vaeg}`] : []),
    `Prisoverslag: ${beloeb(r.ex)} plus moms`,
    'Efter designerens priser med standardhængsel og fræset greb, ekskl. levering og montage.',
  ].join('\n');
}
