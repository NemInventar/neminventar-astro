// Prisen på et eksempel fra designeren, som den står på sitet (kort på /design-det-selv/, båndet og hovedbilledet på
// emnesiderne). Lockers står med en FRA-pris (Joachim 23-12-2026: "lav fra priser i stedet for max priser"): samme væg, mål,
// træ og farve som billedet, men med de enkleste beslag (src/data/locker-fra-priser.json, scripts/locker_fra_priser.mjs).
// Linket åbner præcis den udgave (fraEksempel), så designeren viser den pris, der står på kortet. Prisen er pr. søjle, når
// væggens pris går op i antal søjler; ellers (bænke imellem, søjler i hver sin højde, én søjle) er det væggens pris.
// Mobilskabe (små rum under 30 cm, mange over hinanden) står pr. rum: "10.000 kr. pr. søjle" får et skab til 1.000 kr. pr. rum
// til at se dyrt ud, og siderne om mobilskabe regner selv pr. rum (23-12-2026).
// Andre produkter: hele prisen på netop den udgave plus moms og levering (src/data/designer-eksempler-priser.json).
import PRISER from '../data/designer-eksempler-priser.json';
import FRA from '../data/locker-fra-priser.json';

type Lang = 'da' | 'en';
type Fra = { ex: number; vist: number; st: { soejler?: number; raekker?: number; h?: number; top?: string } };
export type EksPris = { foer: string | null; kr: string; efter: string };
const PRIS = PRISER.priser as Record<string, { ex: number } | undefined>;
const FRA_EKS = FRA.eksempler as unknown as Record<string, Fra | undefined>;
const FRA_ANNONCE = FRA.annoncer as unknown as Record<string, Fra | undefined>;
const FOERST = FRA.foerst as unknown as Record<string, Fra | undefined>;

const krAf = (lang: Lang) => {
  const fmt = new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'da-DK', { maximumFractionDigits: 0 });
  return (v: number) => (lang === 'en' ? `DKK ${fmt.format(v)}` : `${fmt.format(v)} kr.`);
};
function fraPris(f: Fra, lang: Lang): EksPris {
  const n = f.st.top !== 'skyline' ? Number(f.st.soejler ?? 0) : 0, en = lang === 'en', kr = krAf(lang);
  // viser billedet dyrere beslag end prisen, siges det
  const beslag = f.ex < f.vist ? (en ? ', with standard fittings' : ', med standardbeslag') : '';
  const prSoejle = n > 1 && f.ex % n === 0;
  const rum = n * Number(f.st.raekker ?? 0), prRum = prSoejle && Number(f.st.h ?? 99) < 30 && rum > 0 && f.ex % rum === 0;
  return {
    foer: en ? 'From' : 'Fra', kr: kr(prRum ? f.ex / rum : prSoejle ? f.ex / n : f.ex),
    efter: (prRum ? (en ? 'per compartment plus VAT' : 'pr. rum plus moms') : prSoejle ? (en ? 'per column plus VAT' : 'pr. søjle plus moms') : (en ? 'plus VAT and delivery' : 'plus moms og levering')) + beslag,
  };
}

export function eksempelPris(id: string, lang: Lang = 'da'): EksPris | null {
  const fra = FRA_EKS[id];
  if (fra) return fraPris(fra, lang);
  const p = PRIS[id];
  if (!p) return null;
  return { foer: null, kr: krAf(lang)(p.ex), efter: lang === 'en' ? 'plus VAT and delivery' : 'plus moms og levering' };
}

const tekst = (p: EksPris) => [p.foer, p.kr, p.efter].filter(Boolean).join(' ');
export const eksempelPrisTekst = (id: string, lang: Lang = 'da') => {
  const p = eksempelPris(id, lang);
  return p ? tekst(p) : undefined;
};

/** Eksemplet, som linket skal åbne det: lockers i den udgave, fra-prisen gælder, andre produkter uændret. */
export const fraEksempel = <E extends { id: string; produkt: string; st: unknown }>(e: E): E => {
  const f = FRA_EKS[e.id];
  return f ? { ...e, st: f.st } : e;
};

const prisOgSt = (f: Fra | undefined, lang: Lang) => (f ? { pris: tekst(fraPris(f, lang)), st: f.st } : null);
/** Et annoncebillede (landing-forrest.json) af en locker: fra-prisen og den udgave, den gælder. null = ikke en locker. */
export const annonceFra = (src: string, lang: Lang = 'da') => prisOgSt(FRA_ANNONCE[src], lang);
/** Sidens første billede (landing-top.json "foerst"): prisen på netop det skab, billedet viser, og skabet, linket åbner. */
export const foerstePris = (id: string, lang: Lang = 'da') => prisOgSt(FOERST[id], lang);
