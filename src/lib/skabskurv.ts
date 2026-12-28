// Køb af standardskabe uden om designeren: "Køb" går direkte til adresse og betaling, "Læg i kurv" er til den,
// der vil handle videre, og designeren er til den, der vil ændre skabet. Siden er /standardskabe/bestil/: med ?skab=<id> er det
// ét skab fra "Køb", uden er det kurven. Prisen regnes af edge function designer-ordre (ni-apps), samme kode som designeren.
// Kurven ligger i browserens lager (kun id og antal), fordi kunden selv har bedt om den. Intet navn og ingen adresse gemmes her.
// Rene funktioner, ingen Astro-imports: testes med node --test.
import { kildeParametre } from './kilde.ts';

export const ORDRE_API = 'https://guhbrpektblabndqttgp.supabase.co/functions/v1/designer-ordre';
/** = BESTIL_VERSION i ni-apps core/bestil.js: teksten ved krydset er den samme som i designeren. Ret begge steder. */
export const VILKAAR_VERSION = '2026-10-24-1';
export const accept = 'Jeg har tjekket det, jeg bestiller, og ved, at jeg har 14 dages fortrydelsesret fra levering.';
/** Køb som virksomhed: navn og CVR til fakturaen, ingen fortrydelsesret. Prisen og momsen er den samme, for vi leverer kun i Danmark. */
export const VILKAAR_ERHVERV = '2026-12-28-erhverv-1';
export const acceptErhverv = 'Jeg har tjekket det, jeg bestiller, og må købe for virksomheden. Der er ingen fortrydelsesret, når en virksomhed køber.';
export type Kunde = 'privat' | 'erhverv';
/** Annoncerne til erhverv (utm_campaign=erhverv-…) åbner med Virksomhed valgt. Alle andre med Privat. */
export const kundeFra = (search: string): Kunde => (/^erhverv/i.test(new URLSearchParams(search).get('utm_campaign') || '') ? 'erhverv' : 'privat');
export const cvrTal = (s: string) => s.trim().replace(/^DK/i, '').replace(/\s/g, '');
/** 8 cifre med kontrolciffer (modulus 11), samme regel som serverens cvrOk. */
export function cvrOk(s: string): boolean {
  const c = cvrTal(s);
  return /^[1-9]\d{7}$/.test(c) && [2, 7, 6, 5, 4, 3, 2, 1].reduce((n, v, i) => n + v * Number(c[i]), 0) % 11 === 0;
}
export const KURV = 'ni-skabskurv-v1';
export const MAX_ANTAL = 50, MAX_VARER = 10;

export type Linje = { id: string; antal: number };
export type KortSkab = { titel: string; inkl: number; lev: number; t: string };
export type Levering = { form: string; trin: string; titel: string; tekst: string; inkl: number; ex: number; linjer: { navn: string; oere: number }[] };
export type Pris = { levering: Levering[]; uden_fastland: [number, number, string][] };
type Lager = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const antalOk = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= MAX_ANTAL;
/** Kurven, som den ligger i browseren. Alt, der ikke er en gyldig linje, falder ud. */
export function laesKurv(lager: Lager): Linje[] {
  try {
    const x = JSON.parse(lager.getItem(KURV) || '[]');
    return (Array.isArray(x) ? x : []).filter((l) => typeof l?.id === 'string' && /^[a-z0-9-]{1,60}$/.test(l.id) && antalOk(l.antal)).slice(0, MAX_VARER).map(({ id, antal }) => ({ id, antal }));
  } catch { return []; }
}
export function gemKurv(lager: Lager, k: Linje[]): boolean {
  try { if (k.length) lager.setItem(KURV, JSON.stringify(k)); else lager.removeItem(KURV); return true; } catch { return false; }
}
/** Ét skab mere: ligger det der, tælles antallet op. null = kurven er fuld. */
export function laegI(k: Linje[], id: string): Linje[] | null {
  const har = k.find((l) => l.id === id);
  if (har) return har.antal >= MAX_ANTAL ? null : k.map((l) => (l.id === id ? { ...l, antal: l.antal + 1 } : l));
  return k.length >= MAX_VARER ? null : [...k, { id, antal: 1 }];
}
export const saetAntal = (k: Linje[], id: string, antal: number) => (antal < 1 ? k.filter((l) => l.id !== id) : k.map((l) => (l.id === id ? { ...l, antal: Math.min(antal, MAX_ANTAL) } : l)));
export const iAlt = (k: Linje[]) => k.reduce((n, l) => n + l.antal, 0);

/** Stedet, vi ikke har en fast fragtpris til (Bornholm, øer uden bro), eller null. Listen kommer fra serveren med prisen. */
export function stedUdenFastland(postnr: string, liste: Pris['uden_fastland']): string | null {
  if (!/^\d{4}$/.test(postnr.trim())) return null;
  const n = Number(postnr);
  return liste.find(([fra, til]) => n >= fra && n <= til)?.[2] ?? null;
}

export type Felt = 'firma' | 'cvr' | 'navn' | 'telefon' | 'email' | 'gade' | 'postnr' | 'by' | 'accept';
export const FEJL: Record<Felt, string> = {
  firma: 'Skriv virksomhedens navn.', cvr: 'CVR-nummeret passer ikke. Det er 8 tal. Tjek det, og prøv igen.',
  navn: 'Skriv dit navn.', telefon: 'Skriv et telefonnummer med mindst 8 tal.', email: 'Skriv en gyldig e-mailadresse.', gade: 'Skriv vej og husnummer.',
  postnr: 'Skriv et postnummer med 4 tal.', by: 'Skriv byen.', accept: 'Sæt kryds, før du går til betaling.',
};
/** Første felt, der mangler eller er forkert (samme krav som serverens kundeinfoAf), eller null. */
export function fejlI(v: Record<string, string>, kryds: boolean, kunde: Kunde = 'privat'): Felt | null {
  const t = (k: string) => (v[k] ?? '').trim();
  if (kunde === 'erhverv' && t('firma').length < 2) return 'firma';
  if (kunde === 'erhverv' && !cvrOk(t('cvr'))) return 'cvr';
  if (t('navn').length < 2) return 'navn';
  if (!/^\+?[0-9 ]{8,20}$/.test(t('telefon'))) return 'telefon';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t('email'))) return 'email';
  if (!t('gade')) return 'gade';
  if (!/^\d{4}$/.test(t('postnr'))) return 'postnr';
  if (!t('by')) return 'by';
  return kryds ? null : 'accept';
}

export const varerTil = (k: Linje[], skabe: Record<string, KortSkab>) => k.map((l) => ({ t: skabe[l.id].t, antal: l.antal }));
/** Kroppen til bestillingen. Beløbet er kun et tjek: serveren regner selv og afviser, hvis det ikke er det, kunden så. */
export function ordreKrop(o: { kurv: Linje[]; skabe: Record<string, KortSkab>; v: Record<string, string>; levering: Levering; permalink: string; href: string; referrer: string; turnstile: string; kunde?: Kunde }) {
  const erhverv = o.kunde === 'erhverv';
  const t = (k: string) => (o.v[k] ?? '').trim();
  const u = new URL(o.href), utm = kildeParametre(u.searchParams);
  for (const k of ['ordre', 'n']) u.searchParams.delete(k);
  u.hash = '';
  return {
    handling: 'checkout', produkt: 'locker', kilde: 'offentlig', kunde: erhverv ? 'erhverv' : 'privat', varer: varerTil(o.kurv, o.skabe),
    ...(erhverv ? { firma: { navn: t('firma'), cvr: cvrTal(t('cvr')), ref: t('ref') } } : {}),
    tilvalg: { form: o.levering.form, lev: o.levering.trin }, forventet_inkl: o.levering.inkl, vilkaar_version: erhverv ? VILKAAR_ERHVERV : VILKAAR_VERSION,
    kundeinfo: { navn: t('navn'), telefon: t('telefon'), email: t('email'), adresse: { gade: t('gade'), postnr: t('postnr'), by: t('by') }, besked: t('besked'), accept: true },
    permalink: o.permalink, retur: u.href, utm: Object.keys(utm).length ? utm : null, referrer_host: o.referrer, website: o.v.website ?? '',
    ...(o.turnstile ? { turnstile: o.turnstile } : {}),
  };
}
/** Serverens svar på et afvist køb som tekst til kunden. */
export function svarTekst(status: number, error?: string): string {
  if (status === 409) return 'Prisen er ændret, siden du åbnede siden. Se den nye pris, og tryk igen.';
  if (status === 403 && error === 'robot') return 'Vi kunne ikke bekræfte, at du er et menneske. Tryk igen, og sæt kryds i boksen over knappen, hvis den står der. Hjælper det ikke, så skriv til os på tilbud@neminventar.dk.';
  if (status === 429) return 'Der er startet mange bestillinger fra din forbindelse i dag. Skriv til os på tilbud@neminventar.dk.';
  if (status === 503) return 'Betalingen er ikke åben lige nu. Skriv til os på tilbud@neminventar.dk, så hjælper vi dig.';
  if (status === 400 && error === 'email') return FEJL.email;
  if (status === 400 && error === 'firma') return 'Tjek virksomhedens navn og CVR-nummer.';
  if (status === 400 && error === 'kundeinfo') return 'Tjek navn, telefon, e-mail og adresse.';
  if (status === 400 && (error === 'loft_beloeb' || error === 'antal' || error === 'varer')) return 'Ordren er større, end vi tager imod her på siden. Få et tilbud i stedet.';
  if (status === 400 && error === 'fragt') return 'Vi har ingen fast fragtpris til dit postnummer. Få et tilbud, så regner vi fragten med.';
  return 'Det gik ikke at starte betalingen. Prøv igen om lidt, eller skriv til os på tilbud@neminventar.dk.';
}
/** Tilbage fra betalingen: ?ordre=<id>&n=<nøgle>. */
export function returAf(search: string): { ordre: string; n: string } | null {
  const q = new URLSearchParams(search), ordre = q.get('ordre') || '', n = q.get('n') || '';
  return /^[0-9a-f-]{36}$/i.test(ordre) && /^[0-9a-f]{32}$/.test(n) ? { ordre, n } : null;
}
