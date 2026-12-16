// Kunderejsen på et B2B-projekt (konto.neminventar.dk/projekt/?nr=<nr>): de seks faser, de 16 trin og de rene regler,
// der læser dem. Plan: Fable 16-12-2026 ("Min side → B2B-projektportal", afsnit 1). Ingen I/O — kører i browseren, i
// node:test og (senere) i Workeren, så listen på Min side og projektsiden altid siger det samme.
//
// Et projekt fra broen (projekt_for_email) har rejse = [{k, status, dato?, planlagt?, plan_slut?, frist?, antal?, dokument?}].
// status: naaet · igang · venter_paa_dig · kommer · udgaar (trinnet gælder ikke på sagen og vises ikke). Fasen regnes her
// af trinnene; broen sender den ikke. Broen (ni-apps konto-bro/projekt.js) laver formen af ERP'ets data.
// planlagt = trinnets egen dato (projektlederen har sat den). plan_slut = slutdatoen på tidsplanens fase for trinnet: den
// vises kun som uge for hele fasen (faserAf), aldrig som dato på trinnet — fire trin med samme fasedato er ikke fire aftaler.
// venter = [{id, trin, antal?, titel?, frist?, dokument?}]: trin er et af VENTER_TRIN; teksten står i tekster (venter.trin.*),
// og kun 'punkt' har sin egen titel (projektlederens kundetekst).

export const FASER = Object.freeze(['tilbud', 'afklaring', 'tegning', 'produktion', 'levering', 'aflevering']);

// Trinnene i rækkefølge med fasen, de hører til, og om kunden selv skal handle (Fable afsnit 1, kolonnen "Venter på
// kunden"). kilde = hvor broen læser det i ERP'et — kun til læseren af koden, aldrig til kunden.
export const TRIN = Object.freeze([
  { k: 'tilbud_sendt', fase: 'tilbud', kilde: 'project_quotes.sent_at' },
  { k: 'aftale', fase: 'tilbud', kunde: true, kilde: "project_quotes.status = 'accepted'" },
  { k: 'farveproever', fase: 'afklaring', kunde: true, kilde: 'ny: kunde_trin' },
  { k: 'budget', fase: 'afklaring', kunde: true, kilde: 'ny: kunde_trin' },
  { k: 'mockup_3d', fase: 'afklaring', kunde: true, kilde: 'ny: kunde_trin' },
  { k: 'mockup', fase: 'afklaring', kunde: true, kilde: 'ny: kunde_trin' },
  { k: 'afklaret', fase: 'afklaring', kilde: 'variant_milestone klar_design' },
  { k: 'tegninger_klar', fase: 'tegning', kilde: 'variant_milestone tegninger_klar' },
  { k: 'tegninger_godkendt', fase: 'tegning', kunde: true, kilde: 'variant_milestone kundegodkendt' },
  { k: 'produktionsklar', fase: 'tegning', kilde: 'variant_milestone produktionsklar' },
  { k: 'materialer', fase: 'produktion', kilde: 'variant_milestone (materialer modtaget)' },
  { k: 'produceret', fase: 'produktion', kilde: 'variant_milestone bygget' },
  { k: 'pakket', fase: 'produktion', kilde: 'variant_milestone slut_qc + pakket' },
  { k: 'leveret', fase: 'levering', kilde: 'variant_milestone modtaget' },
  { k: 'monteret', fase: 'levering', kilde: 'variant_milestone monteret' },
  { k: 'afleveret', fase: 'aflevering', kunde: true, kilde: 'variant_milestone mangelfri + aflevering' },
]);

export const STATUSSER = Object.freeze(['naaet', 'igang', 'venter_paa_dig', 'kommer']);
export const VENTER_TRIN = Object.freeze(['tegninger', 'farveproever', 'budget', 'mockup_3d', 'mockup', 'punkt']);
// Et trin, der ikke gælder på sagen (kundetrinene farveprøver, budget, 3D af mockup og mockup, før projektlederen har sat
// dem): broen sender status 'udgaar', og trinnet står hverken i pilene, i forløbet eller som næste trin.
export const UDGAAR = 'udgaar';
const TRIN_K = new Map(TRIN.map((x, i) => [x.k, i]));
const FASE_AF = new Map(TRIN.map((x) => [x.k, x.fase]));

export const erDato = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);

/**
 * Rejsens trin i fast rækkefølge. Ukendte trin og ukendte statusser fra broen falder fra (hvidliste), et trin, der udgår,
 * er væk, og et trin, broen ikke nævner, er "kommer".
 */
export function rejseAf(projekt) {
  const ind = Array.isArray(projekt?.rejse) ? projekt.rejse : [];
  const set = new Map();
  for (const r of ind) {
    if (!r || !TRIN_K.has(r.k) || set.has(r.k)) continue;
    if (r.status === UDGAAR) set.set(r.k, null);
    else if (STATUSSER.includes(r.status)) set.set(r.k, r);
  }
  return TRIN.filter((def) => set.get(def.k) !== null)
    .map((def) => ({ ...(set.get(def.k) ?? { k: def.k, status: 'kommer' }), fase: def.fase, kunde: Boolean(def.kunde) }));
}

const gyldigtAntal = (a) => !!a && Number.isSafeInteger(a.naaet) && Number.isSafeInteger(a.i_alt) && a.i_alt > 0 && a.naaet > 0;

// Trinnets egen dato: fristen, når vi venter på kunden, ellers projektlederens planlagte dato (kunde_trin, sql 03).
const egenDato = (r) => (r.status === 'venter_paa_dig' && erDato(r.frist) ? r.frist : erDato(r.planlagt) ? r.planlagt : null);

/**
 * En plandato fra tidsplanen er forældet, når et åbent trin i samme eller en tidligere fase har en egen dato efter den
 * ("Afklaring planlagt færdig uge 51" over "3D-tegningen planlagt 20. januar"). Så viser siden ingen uge frem for to
 * datoer, der strider mod hinanden; projektlederen ser modsigelsen i /afklaringer.
 */
const foraeldet = (rejse, fase, dato) => {
  const i = FASER.indexOf(fase);
  return rejse.some((r) => FASER.indexOf(r.fase) <= i && r.status !== 'naaet' && (egenDato(r) ?? '') > dato);
};

/**
 * Fasernes status: faerdig når hvert trin er nået, kommer når intet er sat i gang, ellers igang. En fase uden trin (alle
 * udgår) er færdig, når en senere fase er i gang, ellers kommer.
 * plan_slut = den seneste plandato blandt fasens trin (kun på en fase, der ikke er færdig, og ikke når den er forældet) —
 * vises som uge.
 * antal = antallet på fasens længst fremme trin med noget nået ("443 af 771 stk." siger mere end "0 af 3 trin").
 * → [{k, status, naaet, i_alt, venter, plan_slut?, antal?}] i FASER-rækkefølge.
 */
export function faserAf(rejse) {
  const startet = (k) => rejse.some((r) => r.fase === k && r.status !== 'kommer');
  return FASER.map((k, i) => {
    const trin = rejse.filter((r) => r.fase === k);
    const naaet = trin.filter((r) => r.status === 'naaet').length;
    const venter = trin.filter((r) => r.status === 'venter_paa_dig').length;
    const status = !trin.length ? (FASER.slice(i + 1).some(startet) ? 'faerdig' : 'kommer')
      : naaet === trin.length ? 'faerdig' : trin.some((r) => r.status !== 'kommer') ? 'igang' : 'kommer';
    const f = { k, status, naaet, i_alt: trin.length, venter };
    const plan = status === 'faerdig' ? [] : trin.map((r) => r.plan_slut).filter(erDato).sort();
    if (plan.length && !foraeldet(rejse, k, plan.at(-1))) f.plan_slut = plan.at(-1);
    const medAntal = trin.filter((r) => r.status !== 'naaet' && gyldigtAntal(r.antal)).at(-1);
    if (status === 'igang' && medAntal) f.antal = medAntal.antal;
    return f;
  });
}

/**
 * Fasen projektet er i nu: den længst fremme, der er sat i gang. Er den færdig, er det den næste. Intet sat i gang → den
 * første; alt færdigt → den sidste. En sag, der leveres i etaper (Mørkhøj: noget er leveret, mens andet stadig afklares),
 * er dermed i leveringen — ikke i den første fase, der ikke er færdig.
 */
export function faseNu(faser) {
  let i = -1;
  faser.forEach((f, j) => { if (f.status !== 'kommer') i = j; });
  if (i < 0) return faser[0].k;
  return (faser[i].status === 'faerdig' && i + 1 < faser.length ? faser[i + 1] : faser[i]).k;
}

/**
 * Det næste trin med den dato, der hører til: et trin, der venter på kunden, først; ellers det første trin i fasen nu
 * (faseNu), der ikke er nået; ellers det første, der ikke er nået. Datoen er fristen (venter på kunden), trinnets egen
 * planlagte dato, eller — som uge (uge: true) — slutdatoen på tidsplanens fase for trinnet.
 */
export function naesteTrin(rejse) {
  const nu = rejse.length ? faseNu(faserAf(rejse)) : null;
  const ikkeNaaet = (x) => x.status !== 'naaet';
  const r = rejse.find((x) => x.status === 'venter_paa_dig') ?? rejse.find((x) => x.fase === nu && ikkeNaaet(x)) ?? rejse.find(ikkeNaaet);
  if (!r) return null;
  if (r.status === 'venter_paa_dig' && erDato(r.frist)) return { trin: r.k, status: r.status, dato: r.frist, uge: false };
  if (erDato(r.planlagt)) return { trin: r.k, status: r.status, dato: r.planlagt, uge: false };
  const plan = erDato(r.plan_slut) && !foraeldet(rejse, r.fase, r.plan_slut) ? r.plan_slut : null;
  return { trin: r.k, status: r.status, dato: plan, uge: Boolean(plan) };
}

/** Det, vi venter på fra kunden, i den form siden og Min side viser det (kendte trin; et punkt kun med sin tekst). */
export function venterAf(projekt) {
  return (Array.isArray(projekt?.venter) ? projekt.venter : [])
    .filter((x) => x && VENTER_TRIN.includes(x.trin) && (x.trin !== 'punkt' || (typeof x.titel === 'string' && x.titel.trim())))
    .sort((a, b) => String(a.frist ?? '9').localeCompare(String(b.frist ?? '9')));
}

/** Én række i listen på Min side (samme regler som projektsiden). */
export function resume(projekt) {
  const rejse = rejseAf(projekt);
  const faser = faserAf(rejse);
  const venter = venterAf(projekt);
  return {
    nr: String(projekt?.nr ?? ''),
    navn: typeof projekt?.navn === 'string' ? projekt.navn : '',
    titel: typeof projekt?.titel === 'string' ? projekt.titel : '',
    fase: faseNu(faser),
    afleveret: faser.every((f) => f.status === 'faerdig'),
    venter: venter.length,
    // venter vi på kunden, er det det næste (Fable plan 2, fejl 14): den med den tidligste frist
    foersteVenter: venter[0] ?? null,
    naeste: naesteTrin(rejse),
  };
}

export const faseAfTrin = (k) => FASE_AF.get(k) ?? null;
