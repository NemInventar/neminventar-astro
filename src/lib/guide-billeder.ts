// Guidernes billeder står i teksten ved det afsnit, de viser, ikke i et galleri nederst på siden.
// images[].afsnit = begyndelsen af det afsnit, billedet står efter (mindst 8 tegn), eller en mellemoverskrift ("## Stål"
// eller bare "Stål"). Ved en mellemoverskrift står billedet efter afsnittets første tekstafsnit.
// Billeder uden afsnit, eller med et afsnit, der ikke findes, fordeles i rækkefølge over mellemoverskrifterne
// (sidst i hvert afsnit). En side uden mellemoverskrifter får dem efter hvert tredje afsnit.
// En oversat guide (daAfsnit) placerer efter det danske afsnit med samme nummer, når de to tekster har lige mange afsnit,
// ellers efter et anker på sproget (image_alts[src].afsnit i lib/guides-i18n.ts).
// Ved ét afsnit står tegningerne for sig i fuld spaltebredde og fotos og visualiseringer for sig (figGrupper).
// Ingen kode i guidernes skabeloner må vise billeder nederst: alle billeder får en plads i teksten.

export type MedAfsnit = { afsnit?: string | number | null };

const LINK = /\[([^\]]+)\]\([^)]+\)/g;
const ren = (s: string | number) => String(s).replace(/^##\s+/, '').replace(LINK, '$1').replace(/\s+/g, ' ').trim().toLowerCase();
const erOverskrift = (s: string) => s.startsWith('## ');

/** Afsnittets nummer, billedet skal stå efter, eller -1. */
function findAnker(afsnit: string | number, paras: string[]): number {
  const a = ren(afsnit);
  if (a.length < 2) return -1;
  // mellemoverskrift: hele overskriften skal passe
  const h = paras.findIndex((p) => erOverskrift(p) && ren(p) === a);
  if (h >= 0) {
    const tekst = paras.findIndex((p, i) => i > h && !erOverskrift(p));
    const naesteH = paras.findIndex((p, i) => i > h && erOverskrift(p));
    return tekst >= 0 && (naesteH < 0 || tekst < naesteH) ? tekst : h;
  }
  if (a.length < 8) return -1;
  return paras.findIndex((p) => !erOverskrift(p) && ren(p).startsWith(a));
}

// Tabeller i guiderne: tekstkolonner står venstrestillet og må bryde linjen, så tabellen passer i spalten.
// En kolonne, hvor alle celler er tal (beløb, år, procent), står højrestillet (klassen "n").
const ENHED = /(^|\s)(ca\.?|fra|kr\.?|år|stk\.?|mm|cm|m²|m|db|s|pr\.?|eks\.?|inkl\.?|moms)(?=\s|$)/gi;
export const erTal = (c: string) => {
  const s = c.replace(LINK, '$1').replace(/[%~≈]/g, ' ').replace(ENHED, ' ').trim();
  return /\d/.test(s) && /^[\d\s.,–\-/]+$/.test(s);
};
/** Pr. kolonne: står den som tal? Første kolonne er altid tekst (rækkens navn). */
export const talKolonner = (rk: string[][]) =>
  (rk[0] ?? []).map((_, j) => j > 0 && rk.some((r) => (r[j] ?? '').trim()) && rk.every((r) => !(r[j] ?? '').trim() || erTal(r[j])));

/** Placerer billederne i teksten: afsnittets nummer → billederne, der står efter det, i deres rækkefølge. */
export function placerBilleder<T extends MedAfsnit>(paras: string[], billeder: T[], daAfsnit?: string[]): Map<number, T[]> {
  const ud = new Map<number, T[]>();
  if (!paras.length) return ud;
  const saet = (i: number, b: T) => ud.set(i, [...(ud.get(i) ?? []), b]);
  // først den danske tekst (når afsnittene passer), så sidens egen tekst (et anker skrevet på sproget)
  const kilder = [daAfsnit && daAfsnit.length === paras.length ? daAfsnit : null, paras].filter((k): k is string[] => !!k);
  const frie: T[] = [];
  for (const b of billeder) {
    let i = -1;
    if (b.afsnit) for (const k of kilder) if ((i = findAnker(b.afsnit, k)) >= 0) break;
    if (i >= 0) saet(i, b);
    else frie.push(b);
  }
  if (!frie.length) return ud;
  // pladser til de frie: sidste afsnit før hver mellemoverskrift (indledningen tæller ikke) og tekstens sidste afsnit
  const h = paras.map((p, i) => (erOverskrift(p) ? i : -1)).filter((i) => i > 0);
  let pladser = h.length ? [...h.slice(1).map((i) => i - 1), paras.length - 1] : [];
  if (!pladser.length) for (let i = 2; i < paras.length; i += 3) pladser.push(i);
  if (!pladser.length) pladser = [paras.length - 1];
  pladser = [...new Set(pladser)].filter((i) => !erOverskrift(paras[i]));
  if (!pladser.length) pladser = [paras.length - 1];
  frie.forEach((b, k) => saet(pladser[Math.floor((k * pladser.length) / frie.length)], b));
  return ud;
}

/** Billederne ved ét afsnit i grupper med hver sin klasse: tegninger for sig (fuld spaltebredde, 16:9), resten for sig. */
export function figGrupper<T extends { kind?: string | null }>(figs: T[]): { cls: string; figs: T[] }[] {
  const tegn = figs.filter((im) => im.kind === 'tegning');
  const andre = figs.filter((im) => im.kind !== 'tegning');
  return (figs[0]?.kind === 'tegning' ? [tegn, andre] : [andre, tegn])
    .filter((l) => l.length)
    .map((l) => ({ figs: l, cls: `guide-figs n${l.length === 1 ? 1 : l.length % 3 === 0 ? 3 : 2}${l[0].kind === 'tegning' ? ' tegn' : ''}` }));
}
