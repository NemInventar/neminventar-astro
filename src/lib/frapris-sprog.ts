// Fra-prisen på de svenske, norske og tyske sider om lockers: samme basismodel som på den danske side (src/data/fra-modeller.json),
// i danske kroner som i 3D-værktøjet og med det omtrentlige beløb i landets egen valuta. Mål, antal og lås læses af modellen, så
// sætningen altid beskriver det, knappen åbner. Alle modellerne her er lockers i klart olieret fyrrekrydsfiner.
// Testes med node --test (src/lib/frapris.test.ts), så alle imports har endelse.
import { fraMedValg, fraModel, fraPris, type FraPris } from './frapris.ts';
import { EUR_KURS, iNok, iSek } from './lockerpriser.ts';

export type FraSprog = 'sv' | 'nb' | 'de';
const S = {
  sv: {
    locale: 'sv-SE', fra: 'från', pr: 'per fack', moms: 'exkl. moms', ved: 'vid', n: (n: number) => `${n} fack`, tr: 'i oljad furuplywood', i: (kr: string) => `ca ${kr} SEK`, valuta: iSek,
    laas: { noegle: 'med nyckellås', haengelaas: 'med beslag för hänglås' }, oveni: 'Frakt och montering tillkommer.', ikkeMed: 'exkl. moms, frakt och montering',
    aabn: (n: number) => `Öppna de ${n} facken i 3D`,
  },
  nb: {
    locale: 'nb-NO', fra: 'fra', pr: 'per rom', moms: 'uten mva.', ved: 'ved', n: (n: number) => `${n} rom`, tr: 'i oljet furukryssfiner', i: (kr: string) => `ca. ${kr} NOK`, valuta: iNok,
    laas: { noegle: 'med nøkkellås', haengelaas: 'med beslag for hengelås' }, oveni: 'Frakt, toll og montering kommer i tillegg.', ikkeMed: 'uten mva., frakt, toll og montering',
    aabn: (n: number) => `Åpne de ${n} rommene i 3D`,
  },
  de: {
    locale: 'de-DE', fra: 'ab', pr: 'pro Fach', moms: 'zzgl. MwSt.', ved: 'bei', n: (n: number) => `${n} Fächern`, tr: 'aus geöltem Kiefernsperrholz', i: (kr: string) => `ca. ${kr} EUR`, valuta: (v: number) => Math.round(v / EUR_KURS),
    laas: { noegle: 'mit Schlüsselschloss', haengelaas: 'mit Öse für ein Vorhängeschloss' }, oveni: 'Die Lieferung kommt hinzu.', ikkeMed: 'zzgl. MwSt. und Lieferung',
    aabn: (n: number) => `Die ${n} Fächer in 3D öffnen`,
  },
} as const;

export type FraPaaSprog = Pick<FraPris, 'pris' | 'vilkaar' | 'href' | 'knap' | 'produkt' | 'ex' | 'ialt'> & { seo: string; navn: string };

/** navn = det, prisen gælder ("Skolskåp"), for sidens første billeder viser andre udgaver end basismodellen. */
export function fraPaaSprog(id: string, lang: FraSprog, navn: string): FraPaaSprog {
  const f = fraPris(id, 'en'), m = fraModel(id), T = S[lang], st = m.st as { b: number; h: number; d: number; laas: 'noegle' | 'haengelaas' };
  const tal = (v: number) => v.toLocaleString(T.locale), dkk = (v: number) => `${tal(v)}\u00a0DKK`;
  const navnFra = `${navn} ${T.fra}`;
  const lille = m.lille ? ` ${T.n(m.lille.n).replace('Fächern', 'Fächer')}: ${dkk(f.lille!)} ${T.pr}.` : '';
  return {
    produkt: f.produkt, href: f.href, ex: f.ex, ialt: f.ialt, navn,
    pris: `${navnFra} ${dkk(f.ex)} (${T.i(tal(T.valuta(f.ex)))}) ${T.pr} ${T.moms}`,
    vilkaar: ` ${T.ved} ${T.n(m.n)} ${lang === 'de' ? 'von' : 'på'} ${st.b} × ${st.h} × ${st.d} cm ${T.tr} ${T.laas[st.laas]}. ${T.oveni}${lille}`,
    knap: `${T.aabn(m.n)}: ${dkk(f.ialt)} ${T.moms}`,
    seo: `${navnFra} ${dkk(f.ex)} ${T.pr} ${T.ved} ${T.n(m.n)}, ${T.ikkeMed}.`,
  };
}

const VIST = { sv: { viser: 'Bilden visar', aabn: 'Öppna i 3D' }, nb: { viser: 'Bildet viser', aabn: 'Åpne i 3D' } } as const;
/** Linjen under fra-prisen: hvad billedet viser med alle tilvalg, og hvad det koster pr. rum (hele væggen, når rummene ikke er ens). */
export function vistPaaSprog(navn: string, v: { ex: number; pr: number | null }, lang: 'sv' | 'nb'): { tekst: string; aabn: string } {
  const T = S[lang], V = VIST[lang], pris = `${(v.pr ?? v.ex).toLocaleString(T.locale)}\u00a0DKK${v.pr == null ? '' : ` ${T.pr}`}`;
  return { tekst: `${V.viser}: ${navn.replace(/[.\s]+$/, '')}. ${pris} ${T.moms}${T.moms.endsWith('.') ? '' : '.'}`, aabn: V.aabn };
}

/** Det, ét tilvalg lægger til pr. rum, med det omtrentlige beløb: "660 DKK (ca. 88 EUR)". */
export function tilvalgPaaSprog(id: string, valg: string, lang: FraSprog): string {
  const T = S[lang], v = fraMedValg(id, valg).ex - fraPris(id).ex;
  return `${v.toLocaleString(T.locale)}\u00a0DKK (${T.i(T.valuta(v).toLocaleString(T.locale))})`;
}
