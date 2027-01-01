// Fra-prisen: hver emne- og produktside begynder med prisen på basismodellen (fyrrekrydsfiner i klar olie med nøglelås og tomme
// rum), og resten er noget, man vælger til. Modellerne står i src/data/fra-modeller.json uden beløb, beløbene i
// src/data/fra-priser.json, som scripts/fra_priser.mjs regner med designerens egen prismodel. Knappen åbner præcis den model.
// Sætningen har altid samme rækkefølge: pris, enhed, moms, antal, træ, lås · levering og montage · den mindste ordre.
// Testes med node --test (src/lib/frapris.test.ts), så alle imports har endelse.
import M from '../data/fra-modeller.json' with { type: 'json' };
import P from '../data/fra-priser.json' with { type: 'json' };
import { eksempelLink } from './forside.ts';
import { designerSprog, type Lang } from './stier.ts';

type Ord = { da: string; en: string };
type Tekst = { hvad: string; kort: string; aabn: string };
type Model = {
  p: string; st: Record<string, unknown>; n: number; enhed: string; begge?: boolean; tekst: { da: Tekst; en: Tekst };
  lille?: { st: Record<string, unknown>; n: number; ialt?: boolean; tekst: Ord }; valg: string[];
};
type Beloeb = { ex: number; inkl: number };
type Pris = Beloeb & { lille?: Beloeb; valg: Record<string, number> };
const MODEL = M.modeller as unknown as Record<string, Model>;
const PRIS = P.modeller as unknown as Record<string, Pris>;
const VALG = M.valg as unknown as Record<string, Ord & { st: Record<string, unknown> }>;
const VAEG = M.lockerpriser as unknown as Record<string, { p?: string; st: Record<string, unknown>; n: number }>;
const VAEG_EX = P.lockerpriser as Record<string, number>;
const SIDER = M.sider as Record<string, string>;
const NAVNE = M.navne as Record<string, Ord>;
const PRODUKTER = M.produkter as Record<string, string>;

const ENHED_EN: Record<string, string> = { rum: 'compartment', skab: 'cabinet', plads: 'place', fag: 'section', 'm²': 'm²', væg: 'wall' };
const enhedTekst = (e: string, lang: Lang) => (lang === 'en' ? `per ${ENHED_EN[e]}` : `pr. ${e}`);

/** Et beløb med sidens tegnsætning. Hele kroner uden decimaler, ellers to (pr. m² går sjældent op). */
export const tal = (v: number, lang: Lang = 'da'): string => {
  const r = Math.round(v * 100) / 100;
  return new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'da-DK', Number.isInteger(r) ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(r);
};
export const beloeb = (v: number, lang: Lang = 'da'): string => (lang === 'en' ? `DKK ${tal(v, lang)}` : `${tal(v, lang)} kr.`);
const exMoms = { da: 'ekskl. moms', en: 'excl. VAT' }, inklMoms = { da: 'inkl. moms', en: 'incl. VAT' };
const begge = (v: Beloeb, n: number, vis: boolean | undefined, lang: Lang, enhed = '') =>
  `${beloeb(v.ex / n, lang)}${enhed} ${exMoms[lang]}${vis ? ` (${beloeb(v.inkl / n, lang)} ${inklMoms[lang]})` : ''}`;

export interface Valg { navn: string; pris: string; inkl: string }
export interface FraPris {
  id: string; produkt: string; enhed: string; enhedNavn: string;
  /** kr. pr. enhed ekskl. moms, og hele modellen ekskl. og inkl. moms */
  ex: number; ialt: number; ialtInkl: number;
  /** "Fra 1.640 kr. pr. rum ekskl. moms" – den del, der står stort */
  pris: string;
  /** " ved 24 rum …. Levering og montage kommer oveni. 3 rum: 1.840 kr. pr. rum." */
  vilkaar: string;
  /** hele sætningen på én linje */
  saetning: string;
  /** den korte til beskrivelsen i Google og llms.txt */
  kort: string;
  /** "ved 24 rum i fyrrekrydsfiner med nøglelås" */
  ved: string;
  aabn: string; knap: string; href: string; valg: Valg[]; basis: string;
  /** siden bruges også af private: prisen inkl. moms står ved siden af, lige så stort */
  begge: boolean;
}

export function fraPris(id: string, lang: Lang = 'da', navn?: Ord): FraPris {
  const m = MODEL[id], v = PRIS[id];
  if (!m || !v) throw new Error(`fra-pris: modellen "${id}" findes ikke (src/data/fra-modeller.json, scripts/fra_priser.mjs)`);
  const en = lang === 'en', t = m.tekst[lang], pr = enhedTekst(m.enhed, lang);
  const fra = navn ? `${navn[lang]} ${en ? 'from' : 'fra'}` : en ? 'From' : 'Fra';
  const pris = `${fra} ${begge(v, m.n, m.begge, lang, ` ${pr}`)}`;
  const lille = m.lille && v.lille
    ? ` ${m.lille.tekst[lang]}: ${m.lille.ialt ? begge(v.lille, 1, m.begge, lang) : m.begge ? begge(v.lille, m.lille.n, true, lang) : `${beloeb(v.lille.ex / m.lille.n, lang)}${m.lille.n > 1 ? ` ${pr}` : ''}`}.` : '';
  const ved = en ? 'for' : 'ved', levering = en ? 'Delivery and installation are added.' : 'Levering og montage kommer oveni.';
  const vilkaar = ` ${ved} ${t.hvad}. ${levering}${lille.replace(/\.\.$/, '.')}`;
  const tillaeg = (kr: number) => (kr === 0 ? (en ? 'same price' : 'samme pris') : `${kr > 0 ? '+' : '−'} ${beloeb(Math.abs(kr) / m.n, lang)}`);
  const valg = Object.entries(v.valg).map(([x, kr]) => ({ navn: VALG[x][lang], pris: tillaeg(kr), inkl: tillaeg(kr * 1.25) }));
  return {
    id, produkt: m.p, enhed: m.enhed, enhedNavn: pr, ex: v.ex / m.n, ialt: v.ex, ialtInkl: v.inkl, pris, vilkaar, saetning: pris + vilkaar,
    kort: `${pris} ${ved} ${t.kort}.`, ved: `${ved} ${t.kort}`,
    aabn: t.aabn, knap: `${t.aabn}: ${begge(v, 1, m.begge, lang)}`, begge: !!m.begge,
    href: designerSprog(eksempelLink({ produkt: m.p, st: m.st }), lang), valg,
    basis: t.kort[0].toUpperCase() + t.kort.slice(1),
  };
}

/** Basismodellen på en landingsside (dansk slug), ellers null: så står der ingen fra-pris på siden. */
export const fraForSide = (slug: string, lang: Lang = 'da'): FraPris | null => (SIDER[slug] ? fraPris(SIDER[slug], lang, NAVNE[slug]) : null);
/** Basismodellen på en produktside (dansk slug). */
export const fraForProdukt = (slug: string, lang: Lang = 'da'): FraPris | null => (PRODUKTER[slug] ? fraPris(PRODUKTER[slug], lang) : null);

/** Forsidens linje: "Lockers fra 1.640 kr. pr. rum · garderobeskabe fra … · akustikpaneler fra …", hver med sit link. */
export const fraForside = (lang: Lang = 'da') => M.forside.map((x) => {
  const f = fraPris(x.model, lang);
  return { navn: (x.navn as Ord)[lang], pris: `${lang === 'en' ? 'from' : 'fra'} ${beloeb(f.ex, lang)} ${f.enhedNavn}`, ved: f.ved, href: f.href };
});

/** Væggene bag lockerpriserne på de øvrige sprog og i teksterne: kr. pr. rum (eller for hele væggen) og tilstanden i designeren. */
export const lockerVaeg = (id: string) => {
  const m = VAEG[id], ex = VAEG_EX[id];
  if (!m || ex == null) throw new Error(`fra-pris: lockervæggen "${id}" findes ikke`);
  return { produkt: m.p ?? 'locker', dkk: Math.round(ex / m.n), ialt: ex, st: m.st };
};

// Beskrivelsen i Google: først fra-prisen, så det, siden handler om. Sætninger i den gemte beskrivelse, der selv nævner et
// beløb eller beder læseren finde prisen, falder ud, for prisen står nu forrest.
const OM_PRIS = /\d kr\.|DKK \d|\b(?:se|see) (?:prisen|the price)\b|\bpriser pr\. |\bprices? per /i;
export const udenPris = (gemt: string | null | undefined): string => (gemt ?? '').replace(/\b(kr|pr|ca|fx|inkl|ekskl)\. /g, '$1.\u00a0').split(/(?<=[.!?]) /)
  .map((s) => s.replace(/\u00a0/g, ' ')).filter((s) => s && !OM_PRIS.test(s)).join(' ');
export function beskrivelse(slug: string, gemt: string, lang: Lang = 'da'): string {
  const f = fraForSide(slug, lang);
  return f ? [f.kort, udenPris(gemt)].filter(Boolean).join(' ') : gemt;
}

// Beløb i teksterne fra databasen skrives som en kode og sættes ind ved build, så teksten altid siger det samme som designeren:
//   {{pris:elev}} 1.640 kr. · {{lille:elev}} den mindste ordre pr. enhed · {{ialt:elev}} hele modellen · {{plus:elev.birk}} tilvalget ·
//   {{pris:elev.birk}} modellen med tilvalget · {{link:elev}} og {{link:elev.birk}} linket til netop den udgave ·
//   {{aar:pine.30}} prisen pr. rum delt med 30 års levetid · {{pris:pine}}, {{ialt:pine}} og {{link:pine}} et af de andre eksempler i fra-modeller.json ("lockerpriser"), pr. enhed i hele kroner. En ukendt kode stopper buildet.
export function fyldPriser<T extends string | null | undefined>(tekst: T, lang: Lang = 'da'): T {
  if (!tekst || !tekst.includes('{{')) return tekst;
  const ud = tekst.replace(/\{\{(pris|lille|ialt|plus|inkl|aar|link):([a-z0-9]+)(?:\.([a-z0-9-]+))?\}\}/gi, (hel, hvad: string, id: string, valg?: string) => {
    const fejl = () => new Error(`ukendt priskode i teksten: ${hel}`);
    if (VAEG[id]) {
      const v = lockerVaeg(id);
      if (hvad === 'aar' && Number(valg) > 0) return beloeb(Math.round(v.dkk / Number(valg)), lang);
      if (valg) throw fejl();
      if (hvad === 'link') return designerSprog(eksempelLink({ produkt: v.produkt, st: v.st }), lang);
      if (hvad === 'pris') return beloeb(v.dkk, lang);
      if (hvad === 'ialt') return beloeb(v.ialt, lang);
      throw fejl();
    }
    const m = MODEL[id], p = PRIS[id];
    if (!m || !p || (valg && p.valg[valg] == null)) throw fejl();
    const ex = p.ex + (valg ? p.valg[valg] : 0);
    if (hvad === 'link') return designerSprog(eksempelLink({ produkt: m.p, st: { ...m.st, ...(valg ? VALG[valg].st : {}) } }), lang);
    if (hvad === 'pris') return beloeb(ex / m.n, lang);
    if (hvad === 'ialt') return beloeb(ex, lang);
    if (hvad === 'inkl' && !valg) return beloeb(p.inkl / m.n, lang);
    if (hvad === 'plus' && valg) return beloeb(p.valg[valg] / m.n, lang);
    if (hvad === 'lille' && !valg && p.lille && m.lille) return beloeb(p.lille.ex / (m.lille.ialt ? 1 : m.lille.n), lang);
    throw fejl();
  });
  if (/\{\{|\}\}/.test(ud)) throw new Error(`ukendt priskode i teksten: ${ud.match(/.{0,20}\{\{.{0,40}/)?.[0] ?? ud.slice(0, 60)}`);
  return ud as T;
}
