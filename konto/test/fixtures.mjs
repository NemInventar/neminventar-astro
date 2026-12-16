// Ordrer i hver af de 16 tilstande (Fable runde 3 afsnit e) som broen kunne sende dem (kontrakter §5), med et fast "nu"
// pr. tilstand. Bruges af node-testene og af den falske API bag skærmbillederne (konto/scripts/fake-api.mjs).
// Data er opdigtede som i mockuppen (Mette Holm, NI-1D078A14, 16.012,50 kr.). H1 er Fables ordret (afsnit e).
// LÆK = felter, der aldrig må nå kunden (kontrakter §5 "Aldrig"); de står her med vilje, så testen kan se, at
// renderen ikke viser dem, selv hvis broen en dag sendte dem med.
import { EKSEMPLER } from '../src/lib/projekt-eksempel.mjs';

export const REF = 'NI-1D078A14';
export const EMAIL = 'mette.holm@eksempel.dk';
export const LAEK = ['+45 20 30 40 50', '20304050', EMAIL, 'milot@neminventar.dk', 'kontakt@neminventar.dk', 'cs_test_a1b2', 'pi_3Q', 'intern note'];

const AFTALT = 'Soklen laves 8 cm høj, så den flugter med din fodliste. Aftalt på mail 9. november.';
const BESKED = 'Kan soklen laves lidt lavere, så den flugter med fodlisten? Vi bor på 2. sal uden elevator.';

const trin = (t, data, tid) => ({ trin: t, data, tid, sat_af: 'milot@neminventar.dk' });
const UGE51 = trin('uge_bekraeftet', { aar: 2026, uge: 51, praecis: false, aftalt: { tekst: AFTALT, kundens_ja: 'mail 9/11' } }, '2026-11-09T08:30:00.000Z');
const UGE2 = trin('uge_flyttet', { aar: 2027, uge: 2, fra: { aar: 2026, uge: 51 }, aarsag: 'Pladerne fra vores leverandør er forsinkede' }, '2026-12-02T09:00:00.000Z');
const DAG15 = trin('dag_aftalt', { dato: '2026-12-15', fra: '08:00', til: '12:00' }, '2026-12-08T10:00:00.000Z');
const DAG17 = trin('dag_flyttet', { dato: '2026-12-17', fra: '08:00', til: '12:00', tidligere: '2026-12-15', efter_kundens_oenske: true }, '2026-12-10T10:00:00.000Z');
const LEVERET = trin('leveret', { dato: '2026-12-15', fortryd_til: '2026-12-29' }, '2026-12-15T14:00:00.000Z');
const KLAR = trin('klar_afhentning', {}, '2026-12-14T09:00:00.000Z');
const HENTET = trin('hentet', { dato: '2026-12-15', fortryd_til: null }, '2026-12-15T14:00:00.000Z');
const FORTRUDT = trin('fortrudt', { dato: '2026-12-22', beloeb_oere: 1426250 }, '2026-12-22T10:00:00.000Z');
const SKJULTE = [
  trin('ordreside_aabnet', {}, '2026-11-07T11:00:00.000Z'),
  trin('email_rettet', { gammel: 'mette.hollm@eksempel.dk', ny: EMAIL, aarsag: 'tastefejl' }, '2026-11-08T09:00:00.000Z'),
];

function base() {
  return {
    ref: REF,
    bestilt: '2026-11-07T10:15:00.000Z',
    status: 'betalt',
    sprog: 'da',
    produkt: 'hoejskab',
    linjer: [
      { tekst: 'Skabsvæg med 4 højskabe', antal: 1, beloeb_oere: 1426250 },
      // designerens egen leveringslinje, som broen sender den (siden skriver selv "Levering: samlet, båret ind", port 3 nr. 5)
      { tekst: 'Levering, båret ind · 4 skabe', antal: 1, beloeb_oere: 175000 },
    ],
    levering: { form: 'baaret_ind', tekst: 'Samlet, båret ind' },   // som kernens leveringAf (kontrakter §5)
    total: { ex_oere: 1281000, moms_oere: 320250, inkl_oere: 1601250, valuta: 'DKK' },
    beskrivelse: [
      ['Bredde', '240 cm, fire skabe på 60 cm'],
      ['Højde og dybde', '236 cm · 60 cm'],
      ['Skabe og låger', 'Hvid melamin, otte glatte låger med sorte greb'],
      ['Skab 1 og 2', 'Bøjlestang og hylde'],
      ['Skab 3', 'Fem hylder'],
      ['Skab 4', 'Tre skuffer og bøjlestang'],
      ['Sokkel', '10 cm, hvid'],
    ],
    forloeb: [...SKJULTE],
    betaling: { betalt_at: '2026-11-07T10:16:00.000Z', betalingsmiddel: 'card', refunderet_oere: 0, refunderet_at: null, stripe_pi: 'pi_3Q' },
    fortrydelsesret: false,
    uge_frist_at: '2026-11-09T22:59:59.000Z',
    adresse: { postnr: '2500', by: 'Valby', navn: 'Mette Holm', gade: 'Rosenvej 14, 2. th.', telefon: '20304050' },
    besked: BESKED,
    permalink: 'https://designer.neminventar.dk/designer?p=hoejskab&t=eyJiIjoyNDAsImgiOjIzNn0',
    // LÆK
    telefon: '+45 20 30 40 50',
    email: EMAIL,
    ansvarlig: 'kontakt@neminventar.dk',
    stripe_session: 'cs_test_a1b2',
    noter: 'intern note',
  };
}

const AFHENT = { form: 'afhentning', tekst: 'Flatpack, afhentning på Mågevej' };   // som kernens leveringAf (kontrakter §5)
const AFHENT_LINJER = [{ tekst: 'Skabsvæg med 4 højskabe', antal: 1, beloeb_oere: 1426250 }];
const AFHENT_TOTAL = { ex_oere: 1141000, moms_oere: 285250, inkl_oere: 1426250, valuta: 'DKK' };

// nr → { navn, nu, h1, ordre(): fuld ordre (med login-felter + LÆK) }
export const TILSTANDE = [
  { nr: 1, navn: 'Betalt, fristen ikke nået', nu: '2026-11-08T12:00:00.000Z', h1: 'Vi bekræfter leveringsugen senest mandag 9. november', lav: (o) => o },
  { nr: 2, navn: 'Fristen overskredet', nu: '2026-11-10T09:00:00.000Z', h1: 'Leveringsugen er ikke bekræftet endnu', lav: (o) => o },
  { nr: 3, navn: 'Ugen bekræftet', nu: '2026-11-12T10:00:00.000Z', h1: 'Vi leverer i uge 51 (14.–18. december 2026)', lav: (o) => ({ ...o, forloeb: [...o.forloeb, UGE51] }) },
  { nr: 4, navn: 'Ugen flyttet', nu: '2026-12-03T10:00:00.000Z', h1: 'Vi leverer i uge 2 (11.–15. januar 2027)', lav: (o) => ({ ...o, forloeb: [...o.forloeb, UGE51, UGE2] }) },
  { nr: 5, navn: 'Ugen gået uden aftalt dag', nu: '2026-12-21T09:00:00.000Z', h1: 'Leveringen i uge 51 er ikke aftalt endnu', lav: (o) => ({ ...o, forloeb: [...o.forloeb, UGE51] }) },
  { nr: 6, navn: 'Dagen aftalt', nu: '2026-12-09T10:00:00.000Z', h1: 'Vi leverer tirsdag 15. december', lav: (o) => ({ ...o, forloeb: [...o.forloeb, UGE51, DAG15] }) },
  { nr: 7, navn: 'Dagen flyttet', nu: '2026-12-11T10:00:00.000Z', h1: 'Vi leverer torsdag 17. december', lav: (o) => ({ ...o, forloeb: [...o.forloeb, UGE51, DAG15, DAG17] }) },
  { nr: 8, navn: 'Den aftalte dag', nu: '2026-12-15T07:00:00.000Z', h1: 'Vi leverer i dag', lav: (o) => ({ ...o, forloeb: [...o.forloeb, UGE51, DAG15] }) },
  { nr: 9, navn: 'Dagen passeret, ikke meldt leveret', nu: '2026-12-16T10:00:00.000Z', h1: 'Aftalt levering tirsdag 15. december', lav: (o) => ({ ...o, forloeb: [...o.forloeb, UGE51, DAG15] }) },
  { nr: 10, navn: 'Leveret', nu: '2026-12-16T10:00:00.000Z', h1: 'Leveret tirsdag 15. december', lav: (o) => ({ ...o, fortrydelsesret: true, forloeb: [...o.forloeb, UGE51, DAG15, LEVERET] }) },
  { nr: 11, navn: 'Afhentning, ugen bekræftet', nu: '2026-11-12T10:00:00.000Z', h1: 'Klar til afhentning i uge 51 (14.–18. december 2026)', lav: (o) => ({ ...o, levering: AFHENT, linjer: AFHENT_LINJER, total: AFHENT_TOTAL, forloeb: [...o.forloeb, UGE51] }) },
  { nr: 12, navn: 'Afhentning, klar', nu: '2026-12-14T12:00:00.000Z', h1: 'Klar til afhentning', lav: (o) => ({ ...o, levering: AFHENT, linjer: AFHENT_LINJER, total: AFHENT_TOTAL, forloeb: [...o.forloeb, UGE51, KLAR] }) },
  { nr: 13, navn: 'Afhentning, hentet', nu: '2026-12-16T10:00:00.000Z', h1: 'Hentet tirsdag 15. december', lav: (o) => ({ ...o, levering: AFHENT, linjer: AFHENT_LINJER, total: AFHENT_TOTAL, forloeb: [...o.forloeb, UGE51, KLAR, HENTET] }) },
  { nr: 14, navn: 'Annulleret', nu: '2026-11-11T10:00:00.000Z', h1: 'Bestillingen er annulleret', lav: (o) => ({ ...o, status: 'annulleret', betaling: { ...o.betaling, refunderet_oere: 1601250, refunderet_at: '2026-11-10T13:00:00.000Z' } }) },
  { nr: 15, navn: 'Fortrudt', nu: '2026-12-23T10:00:00.000Z', h1: 'Du har fortrudt købet', lav: (o) => ({ ...o, fortrydelsesret: true, forloeb: [...o.forloeb, UGE51, DAG15, LEVERET, FORTRUDT], betaling: { ...o.betaling, refunderet_oere: 1426250, refunderet_at: '2026-12-22T10:00:00.000Z' } }) },
  { nr: 16, navn: 'Delvis refusion (overskriften uændret)', nu: '2026-11-12T10:00:00.000Z', h1: 'Vi leverer i uge 51 (14.–18. december 2026)', grundNr: 3, lav: (o) => ({ ...o, forloeb: [...o.forloeb, UGE51], betaling: { ...o.betaling, refunderet_oere: 175000, refunderet_at: '2026-11-10T13:00:00.000Z' } }) },
].map((x) => ({ ...x, form: x.nr >= 11 && x.nr <= 13 ? 'afhentning' : 'levering' }));

// Undersætningerne, Fable e skriver ud (ordret med fixturens værdier)
export const UNDER = {
  1: 'Du får en mail, og ugen står her på siden.',
  2: 'Det skulle den have været. Ring på +45 42 42 26 84, eller svar på ordrebekræftelsen.',
  3: 'Vi aftaler leveringsdagen med dig.',
  4: 'Ændret 2. december fra uge 51: Pladerne fra vores leverandør er forsinkede. Vi aftaler leveringsdagen med dig.',
  5: 'Vi fik ikke aftalt en dag med dig i den uge. Ring på +45 42 42 26 84, eller svar på ordrebekræftelsen.',
  6: 'Mellem kl. 8 og 12. Samlet, båret ind.',
  7: 'Ændret 10. december fra tirsdag 15. december. Mellem kl. 8 og 12.',
  9: 'Er der noget, så ring på +45 42 42 26 84.',
  10: 'Du kan fortryde til og med 29. december 2026.',
  11: 'Du får en mail, når din bestilling står klar.',
  12: 'Mågevej 73, st., 2400 København NV. Ring på +45 42 42 26 84 og aftal et tidspunkt.',
  13: 'To års reklamationsret efter købeloven.',
  14: 'Vi har tilbageført 16.012,50 kr. den 10. november. Hvornår beløbet står på din konto, afhænger af din bank.',
  15: 'Vi har tilbageført 14.262,50 kr. den 22. december. Hvornår beløbet står på din konto, afhænger af din bank.',
};

// Varianter ud over de 16 med Fables runde 4-tekster (afsnit 6 og 7). Kun skærmbillederne bruger dem (fake-api: nøglen
// v05a…/v14u…); testene gennemløber TILSTANDE. nr = tilstanden, siden viser.
export const VARIANTER = [
  { id: '05a', nr: 5, navn: 'Afhentning, ugen gået uden "klar" (runde 4, afsnit 6)', nu: '2026-12-21T09:00:00.000Z', form: 'afhentning',
    lav: (o) => ({ ...o, levering: AFHENT, linjer: AFHENT_LINJER, total: AFHENT_TOTAL, forloeb: [...o.forloeb, UGE51] }) },
  { id: '14u', nr: 14, navn: 'Annulleret uden registreret tilbageførsel (runde 4, afsnit 7)', nu: '2026-11-11T10:00:00.000Z', form: 'levering',
    lav: (o) => ({ ...o, status: 'annulleret' }) },
];

// Fable port 3, nr. 1: overskrifter med de længste uger (over månedsskiftet og over nytår), til 320, 360 og 375 px
const ugeTrin = (aar, uge) => trin('uge_bekraeftet', { aar, uge, praecis: true }, '2026-11-09T08:30:00.000Z');
export const UGE_VARIANTER = [
  { id: '03w49', nr: 3, navn: 'Ugen bekræftet: uge 49 (over månedsskiftet)', nu: '2026-11-12T10:00:00.000Z', form: 'levering',
    h1: 'Vi leverer i uge 49 (30. november–4. december 2026)', lav: (o) => ({ ...o, forloeb: [...o.forloeb, ugeTrin(2026, 49)] }) },
  { id: '03w53', nr: 3, navn: 'Ugen bekræftet: uge 53 (over nytår)', nu: '2026-11-12T10:00:00.000Z', form: 'levering',
    h1: 'Vi leverer i uge 53 (28. december 2026–1. januar 2027)', lav: (o) => ({ ...o, forloeb: [...o.forloeb, ugeTrin(2026, 53)] }) },
  { id: '11w53', nr: 11, navn: 'Afhentning i uge 53 (over nytår)', nu: '2026-11-12T10:00:00.000Z', form: 'afhentning',
    h1: 'Klar til afhentning i uge 53 (28. december 2026–1. januar 2027)',
    lav: (o) => ({ ...o, levering: AFHENT, linjer: AFHENT_LINJER, total: AFHENT_TOTAL, forloeb: [...o.forloeb, ugeTrin(2026, 53)] }) },
];

// Fable port 3, nr. 11: "Mål og indretning" foldet ud på tre forskellige ordrer. Beskrivelserne er designerens egne (ni-apps
// scripts/designer/ordre-pris.js beskrivelseAf for standardtilstanden — det, designer-ordre fryser ved betaling), og linjerne og
// beløbene er serverPris for samme tilstand (inkl. moms i øre, som broen sender linjer.stripe). Ordrerne er i tilstand 3.
const maal = (produkt, linjer, inkl, levering, beskrivelse) => (o) => ({
  ...o, produkt, linjer: linjer.map(([tekst, beloeb_oere]) => ({ tekst, antal: 1, beloeb_oere })), levering, beskrivelse,
  total: { ex_oere: inkl - inkl / 5, moms_oere: inkl / 5, inkl_oere: inkl, valuta: 'DKK' }, forloeb: [...o.forloeb, UGE51],
});
export const MAAL_VARIANTER = [
  { id: '03m1', nr: 3, navn: 'Skabsvæg med 2 højskabe (designerens specifikation)', nu: '2026-11-12T10:00:00.000Z', form: 'levering',
    lav: maal('hoejskab', [['Skabsvæg: 2 højskabe à 60 × 210 × 60 cm, 1 låge pr. skab, garderobe pr. skab — Egetræsfinér, klar olie', 1925000], ['Levering til kantsten · 2 skabe, fladpakket', 73875]],
      1998875, { form: 'kantsten', tekst: 'Flatpack, til kantsten' }, [
        ['Mål (b × h × d)', '120 × 210 × 60 cm'], ['Samlet højde', '225 cm inkl. sokkel på 15 cm'], ['Materiale', 'Egetræsfinér, klar olie'],
        ['Låger', '2 låger, udenpåliggende, hængsler i yderkanterne'], ['Lågernes overflade', 'Som skabet'],
        ['Hængsler', '4 pr. låge · institutionshængsel, EN 15570 niveau 3'], ['Greb', 'Standardgreb i børstet stål'], ['Indretning', 'Hattehylde og bøjlestang']]) },
  { id: '03m2', nr: 3, navn: 'To lockers 4 × 2 (to af samme vare)', nu: '2026-11-12T10:00:00.000Z', form: 'levering',
    lav: maal('locker', [['2 × Lockers 4 × 2, 8 rum', 5040000], ['Levering til kantsten · 2 elementer', 65375]],
      5105375, { form: 'kantsten', tekst: 'Samlet, til kantsten' }, [
        ['Vare', '2 × Lockers 4 × 2'], ['Antal rum', '8 (4 i bredden × 2 i højden)'], ['Rum (c/c)', '30 × 80 × 40 cm'],
        ['Samlet', '122 × 173 cm inkl. sokkel 11 cm'], ['Elementer', '1 element'], ['Materiale', 'Krydsfiner, klar olie'],
        ['Låger', 'udenpåliggende, som skabet'], ['Bagplade', 'Krydsfiner 6,5 mm'], ['Hængsler', 'Standardhængsel, venstre'],
        ['Greb', 'Fræset greb'], ['Lås', 'Cylinderlås'], ['I rummet', 'tomt']]) },
  { id: '03m3', nr: 3, navn: 'Bænk med skuffer og hynde', nu: '2026-11-12T10:00:00.000Z', form: 'levering',
    lav: maal('baenk', [['Bænk 100 × 42 × 40 cm', 692500], ['Levering til kantsten · 1 bænk, fladpakket', 35250]],
      727750, { form: 'kantsten', tekst: 'Flatpack, til kantsten' }, [
        ['Mål (b × h × d)', '100 × 42 × 40 cm'], ['Sædehøjde', '42 cm, 48 cm med hynde · sokkel 15 cm'], ['Materiale', 'Egetræsfinér, klar olie'],
        ['Under sædet', '2 skuffer side om side under sædet'], ['Greb', 'Fræset greb i skuffernes front'],
        ['Hynde', '6 cm koldskum i et aftageligt betræk med lynlås af Kvadrat Field 2 0132, grå. To rækker burrebånd holder hynden fast på sædet, så den ikke skrider, og betrækket kan tages af og renses']]) },
];
const ALLE_VARIANTER = [...VARIANTER, ...UGE_VARIANTER, ...MAAL_VARIANTER];

/** Ordren som broen/Workeren sender den i en visning. 'uden_login' = uden navn, gade, besked, permalink (kontrakter §5).
 *  nr = 1–16 (TILSTANDE) eller en variants id ('05a', '14u'). */
export function ordreI(nr, visning = 'med_login', { medLaek = true } = {}) {
  const x = typeof nr === 'string' ? ALLE_VARIANTER.find((v) => v.id === nr) : TILSTANDE.find((s) => s.nr === nr);
  const o = x.lav(base());
  if (!medLaek) {
    for (const k of ['telefon', 'email', 'ansvarlig', 'stripe_session', 'noter']) delete o[k];
    o.forloeb = o.forloeb.filter((f) => !['ordreside_aabnet', 'email_rettet'].includes(f.trin)).map(({ sat_af, ...f }) => f);
    delete o.adresse.telefon;
    delete o.betaling.stripe_pi;
  }
  if (visning === 'uden_login') {
    delete o.adresse.navn;
    delete o.adresse.gade;
    delete o.besked;
    delete o.permalink;
  }
  return o;
}

// Min side med en bestilling pr. ny statustekst (Fable runde 4, afsnit 5), set mandag 21. december 2026 (MIN_SIDE_STATUS_NU):
// tilstand 9 (dagOver), afhentning med ugen gået (afhentUgeOver), afhentning i uge 2 (afhentUge) + leveret og annulleret.
export const MIN_SIDE_STATUS_NU = '2026-12-21T09:00:00.000Z';
function minSideStatusOrdrer() {
  const m = (nr, ref, bestilt, ekstra = {}) => ({ ...ordreI(nr, 'med_login', { medLaek: false }), ref, bestilt, ...ekstra });
  const uge2 = trin('uge_bekraeftet', { aar: 2027, uge: 2, praecis: true }, '2026-12-01T09:00:00.000Z');
  const o11 = m(11, 'NI-4C83B2E5', '2026-11-20T09:00:00.000Z');
  return [
    m(9, 'NI-2A61F0C3', '2026-11-25T09:00:00.000Z'),
    m('05a', 'NI-3B72A1D4', '2026-11-22T09:00:00.000Z'),
    { ...o11, forloeb: [uge2].map(({ sat_af, ...f }) => f) },
    m(10, 'NI-7C21E0B5', '2026-09-02T08:00:00.000Z'),
    m('14u', 'NI-5D94C3F6', '2026-08-14T08:00:00.000Z'),
  ];
}

// Projektportalen: opdigtede projekter formet som de fire pilotsager 16-12-2026 (og 26915 med kundetrinene, sql 03) (Fable plan 2, K3), som broen sender
// dem efter Workerens hvidliste. Ingen rigtige navne, adresser eller personer — kun formen: levering i etaper med tegninger hos
// kunden og en blandet betalingsplan (som 25001), alt leveret men ikke monteret (26047), faseniveau midt i materialerne
// (26033), og tidlig afklaring, hvor planens faser slutter en søndag (26035).
const PK = Object.freeze({ navn: 'Nem Inventar', email: 'tilbud@neminventar.dk', telefon: '+45 42 42 26 84' });
const UDGAAR = ['farveproever', 'budget', 'mockup_3d', 'mockup'].map((k) => ({ k, status: 'udgaar' }));
const stk = (naaet) => ({ naaet, i_alt: 771, enhed: 'stk' });
const tom = { punkter: [], mangler: [], dokumenter: [], levering: [], rater: [] };
export const PILOT_FORMER = Object.freeze([
  { ...tom, nr: '26911', navn: 'Eksempel Skole', titel: null, adresse: { postnr: '2400', by: 'København NV' }, kontakt: PK,
    rejse: [{ k: 'tilbud_sendt', status: 'naaet', dato: '2026-01-19' }, { k: 'aftale', status: 'naaet', dato: '2026-06-08' }, ...UDGAAR,
      { k: 'afklaret', status: 'igang', antal: stk(520) }, { k: 'tegninger_klar', status: 'igang', antal: stk(514) },
      { k: 'tegninger_godkendt', status: 'venter_paa_dig', antal: stk(510) }, { k: 'produktionsklar', status: 'igang', antal: stk(443) },
      { k: 'materialer', status: 'igang', antal: stk(443) }, { k: 'produceret', status: 'igang', antal: stk(417) },
      { k: 'pakket', status: 'igang', antal: stk(352) }, { k: 'leveret', status: 'igang', antal: stk(352) },
      { k: 'monteret', status: 'kommer', plan_slut: '2027-01-29' }, { k: 'afleveret', status: 'kommer', plan_slut: '2027-01-29' }],
    venter: [{ id: 'tegninger', trin: 'tegninger', antal: 4 }],
    // manglerne vises, fordi leveringen er i gang (sql 03, beslutning 5)
    mangler: [{ id: 'm1', tekst: 'Skramme på lågen til skab 3 i rum 2.14', status: 'aaben', dato: '2027-01-12' },
      { id: 'm2', tekst: 'Hængslet på højskabet ved trappen justeres', status: 'udbedret', dato: '2026-12-10' }],
    rater: [{ titel: 'Fløj 2, første leverance', forfald: null, status: 'betalt', betalt: '2026-06-02' }, { titel: 'Rate 2', forfald: null, status: 'betalt' },
      { titel: 'Fløj 1, lockers og skohylder', forfald: '2026-11-21', status: 'faktureret' }, { titel: 'Fløj 1, installationsvægge', forfald: null, status: 'planlagt' },
      { titel: 'Fløj 1, bænke og højskabe', forfald: '2026-12-28', status: 'planlagt' }] },
  { ...tom, nr: '26912', navn: 'Eksempel garderobe', titel: 'Skabsvæg med 2 højskabe og overskabe', adresse: { postnr: '2300', by: 'København S' }, kontakt: PK,
    rejse: [{ k: 'tilbud_sendt', status: 'naaet' }, { k: 'aftale', status: 'naaet', dato: '2026-11-07' }, ...UDGAAR,
      ...['afklaret', 'tegninger_klar', 'tegninger_godkendt', 'produktionsklar', 'materialer', 'produceret', 'pakket', 'leveret'].map((k) => ({ k, status: 'naaet', dato: '2026-12-07' })),
      { k: 'monteret', status: 'kommer' }, { k: 'afleveret', status: 'kommer' }],
    venter: [], levering: [{ titel: 'Levering 1', sendt: '2026-12-01', leveres: '2026-12-06', leveret: '2026-12-06' }] },
  { ...tom, nr: '26913', navn: 'Eksempel vindueskarme', titel: null, adresse: null, kontakt: PK,
    rejse: [{ k: 'tilbud_sendt', status: 'naaet', dato: '2026-09-30' }, { k: 'aftale', status: 'naaet', dato: '2026-11-25' }, ...UDGAAR,
      ...['afklaret', 'tegninger_klar', 'tegninger_godkendt', 'produktionsklar'].map((k) => ({ k, status: 'naaet' })),
      { k: 'materialer', status: 'igang', plan_slut: '2026-12-23' }, { k: 'produceret', status: 'kommer', plan_slut: '2027-01-20' },
      { k: 'pakket', status: 'kommer', plan_slut: '2027-01-20' }, { k: 'leveret', status: 'kommer', plan_slut: '2027-02-03' },
      { k: 'monteret', status: 'kommer', plan_slut: '2027-02-10' }, { k: 'afleveret', status: 'kommer', plan_slut: '2027-02-10' }],
    venter: [] },
  { ...tom, nr: '26914', navn: 'Eksempel kontor', titel: 'Kontorinventar', adresse: { postnr: '1050', by: 'København K' }, kontakt: PK,
    rejse: [{ k: 'tilbud_sendt', status: 'naaet', dato: '2026-10-27' }, { k: 'aftale', status: 'naaet', dato: '2026-11-19' }, ...UDGAAR,
      { k: 'afklaret', status: 'igang', plan_slut: '2026-12-20' },
      ...['tegninger_klar', 'tegninger_godkendt', 'produktionsklar'].map((k) => ({ k, status: 'kommer', plan_slut: '2026-12-20' })),
      ...['materialer', 'produceret', 'pakket', 'leveret', 'monteret', 'afleveret'].map((k) => ({ k, status: 'kommer' }))],
    venter: [] },
  // Som 26914, efter at projektlederen har sat kundetrinene i /afklaringer (sql 03): hver status én gang, og et punkt hos kunden
  { ...tom, nr: '26915', navn: 'Eksempel showroom', titel: 'Showroom-ø og disk', adresse: { postnr: '2100', by: 'København Ø' }, kontakt: PK,
    rejse: [{ k: 'tilbud_sendt', status: 'naaet', dato: '2026-10-27' }, { k: 'aftale', status: 'naaet', dato: '2026-11-19' },
      { k: 'farveproever', status: 'naaet', dato: '2026-12-02', tekst: 'Eg med hvid olie og mørkegrå linoleum' },
      { k: 'budget', status: 'venter_paa_dig', frist: '2027-01-15', tekst: 'Budgettet ligger i jeres mail fra 14. december' },
      { k: 'mockup_3d', status: 'kommer', planlagt: '2027-01-20' }, { k: 'mockup', status: 'udgaar' },
      { k: 'afklaret', status: 'igang', plan_slut: '2026-12-20' },
      ...['tegninger_klar', 'tegninger_godkendt', 'produktionsklar'].map((k) => ({ k, status: 'kommer', plan_slut: '2026-12-20' })),
      ...['materialer', 'produceret', 'pakket', 'leveret', 'monteret', 'afleveret'].map((k) => ({ k, status: 'kommer' }))],
    venter: [{ id: 'budget', trin: 'budget', frist: '2027-01-15' },
      { id: 'p1', trin: 'punkt', titel: 'Placering af stikkontakter i disken', frist: '2027-01-08' }] },
]);

// Min side: svaret fra GET /api/min-side (kontrakter §6)
export function minSideData({ tom = false, nede = false, status = false, b2b = false, projekterNede = false } = {}) {
  if (tom) return { email: 'jonas.berg@eksempel.dk', projekter: [], ordrer: [], designs: [], gemt_uden_login: [] };
  if (status) return { ...minSideData(), ordrer: minSideStatusOrdrer() };
  // B2B-portalen (Fable 16-12-2026): en erhvervskunde med eksemplerne og pilotformerne og intet fra designerens tid
  if (b2b) return { email: EMAIL, projekter: projekterNede ? { fejl: 'nede' } : [...EKSEMPLER, ...PILOT_FORMER], ordrer: [], designs: [], gemt_uden_login: [] };
  const o3 = ordreI(3, 'med_login', { medLaek: false });
  const o10 = { ...ordreI(10, 'med_login', { medLaek: false }), ref: 'NI-7C21E0B5', bestilt: '2026-09-02T08:00:00.000Z' };
  return {
    email: EMAIL,
    projekter: [...EKSEMPLER],
    ordrer: nede ? { fejl: 'nede' } : [o10, o3],
    // titel = designets opsummering fra /pris ved gem; miniature = sti på konto-værten (fake-api tegner den); rumbillede = link
    // og dato (kontrakter §6, Fable port 3 nr. 15). Bænken har ingen miniature: siden viser produktets ikon.
    designs: [
      { id: '0b9f6c1e-1f3a-4c55-9a77-1d2e3f4a5b6c', produkt: 'hoejskab', navn: 'Garderobe til soveværelset', titel: 'Skabsvæg: 3 højskabe à 60 × 210 × 60 cm', t: 'eyJiIjoxODB9', pris_oere: 2148750, gemt: '2026-11-02T15:20:00.000Z',
        miniature: '/api/design/miniature?id=0b9f6c1e-1f3a-4c55-9a77-1d2e3f4a5b6c', rumbillede: { url: 'https://guhbrpektblabndqttgp.supabase.co/storage/v1/object/public/designer-renders/eksempel.jpg', gemt_til: '2027-11-02' } },
      { id: '3c1d2e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f', produkt: 'hoejskab', navn: 'Skabsvæg, udgave med skuffer', titel: 'Skabsvæg: 4 højskabe à 60 × 210 × 60 cm', t: 'eyJiIjoyNDB9', pris_oere: 1518750, gemt: '2026-10-30T10:00:00.000Z',
        miniature: '/api/design/miniature?id=3c1d2e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f', rumbillede: null },
      { id: '9a8b7c6d-5e4f-4a3b-2c1d-0e9f8a7b6c5d', produkt: 'baenk', navn: 'Bænk til entréen', titel: 'Bænk 140 × 42 × 40 cm', t: 'eyJiIjoxNDB9', pris_oere: 624375, gemt: '2026-10-18T09:00:00.000Z',
        miniature: null, rumbillede: null },
    ],
    gemt_uden_login: [
      { id: 4711, produkt: 'locker', titel: 'Lockerskab', dato: '2026-10-09T12:00:00.000Z', permalink: 'https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjozfQ', pris_oere: null },
    ],
  };
}
