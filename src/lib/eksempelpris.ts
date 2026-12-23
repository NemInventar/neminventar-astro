// Prisen på et eksempel fra designeren, som den står på sitet (kort på /design-det-selv/, båndet og hovedbilledet på
// emnesiderne). Lockers står pr. søjle som annoncebillederne ("17 søjler som disse: 12.840 kr. pr. søjle plus moms",
// Annoncer/lav_forrest.py, 15-12-2026), fordi prisen pr. søjle svinger mindre end væggens. Alle søjler i et eksempel er ens,
// så væggens pris går op i antal søjler. Går den ikke op (bænke imellem søjlerne er egne linjer i prisen), har søjlerne hver
// sin højde (skyline, 23-12-2026), eller er der kun én søjle, står væggens pris. Andre produkter: hele prisen plus moms og levering. Beløbet er designerens privatpris ekskl.
// moms (src/data/designer-eksempler-priser.json, scripts/designer_eksempler.py).
import EKS from '../data/designer-eksempler.json';
import PRISER from '../data/designer-eksempler-priser.json';

type Lang = 'da' | 'en';
export type EksPris = { foer: string | null; kr: string; efter: string };
const PRIS = PRISER.priser as Record<string, { ex: number } | undefined>;

export function eksempelPris(id: string, lang: Lang = 'da'): EksPris | null {
  const p = PRIS[id];
  if (!p) return null;
  const e = EKS.find((x) => x.id === id);
  const st = (e?.st ?? {}) as { soejler?: number; top?: string };
  const n = e?.produkt === 'locker' && st.top !== 'skyline' ? Number(st.soejler ?? 0) : 0;
  const fmt = new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'da-DK', { maximumFractionDigits: 0 });
  const kr = (v: number) => (lang === 'en' ? `DKK ${fmt.format(v)}` : `${fmt.format(v)} kr.`);
  if (n > 1 && p.ex % n === 0) {
    return lang === 'en'
      ? { foer: `${n} columns like these:`, kr: kr(p.ex / n), efter: 'per column plus VAT' }
      : { foer: `${n} søjler som disse:`, kr: kr(p.ex / n), efter: 'pr. søjle plus moms' };
  }
  return { foer: null, kr: kr(p.ex), efter: lang === 'en' ? 'plus VAT and delivery' : 'plus moms og levering' };
}

export const eksempelPrisTekst = (id: string, lang: Lang = 'da') => {
  const p = eksempelPris(id, lang);
  return p ? [p.foer, p.kr, p.efter].filter(Boolean).join(' ') : undefined;
};
