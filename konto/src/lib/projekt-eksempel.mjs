// Opdigtede projekter i broens form (projekt_for_email), til eksemplet på /projekt/?nr=demo, fake-API'et og testene.
// Ingen rigtig kunde, sag eller person. Navnene er opdigtede, og kontakten er husets fælles mail og telefon.

const KONTAKT = Object.freeze({ navn: 'Jeres projektleder', email: 'tilbud@neminventar.dk', telefon: '+45 42 42 26 84' });

// I afklaringen: farveprøver og budget er godkendt, vi venter på kundens ja til 3D-tegningen af mockuppen.
export const PROJEKT_AFKLARING = Object.freeze({
  nr: '26901',
  navn: 'Eksempelskolen',
  titel: 'Garderober og skabsvægge, 2. sal',
  adresse: { postnr: '2400', by: 'København NV' },
  rejse: [
    { k: 'tilbud_sendt', status: 'naaet', dato: '2026-09-14', dokument: 'd1' },
    { k: 'aftale', status: 'naaet', dato: '2026-10-02', dokument: 'd2' },
    { k: 'farveproever', status: 'naaet', dato: '2026-10-20' },
    { k: 'budget', status: 'naaet', dato: '2026-11-04', dokument: 'd3' },
    { k: 'mockup_3d', status: 'venter_paa_dig', frist: '2026-12-21', dokument: 'd4', tekst: 'Garderoben med bænk, som den skal stå i lokale 2.14' },
    { k: 'mockup', status: 'kommer', planlagt: '2027-01-15', tekst: 'Vi stiller den op på skolen, så I kan prøve den' },
    { k: 'afklaret', status: 'igang', antal: { naaet: 9, i_alt: 14, enhed: 'produkter' }, plan_slut: '2027-02-05' },
    { k: 'tegninger_klar', status: 'kommer', plan_slut: '2027-02-05' },
    { k: 'tegninger_godkendt', status: 'kommer', plan_slut: '2027-02-05' },
    { k: 'produktionsklar', status: 'kommer', plan_slut: '2027-02-05' },
    { k: 'materialer', status: 'kommer', plan_slut: '2027-02-19' },
    { k: 'produceret', status: 'kommer', plan_slut: '2027-03-12', antal: { naaet: 0, i_alt: 212, enhed: 'stk' } },
    { k: 'pakket', status: 'kommer', plan_slut: '2027-03-12' },
    { k: 'leveret', status: 'kommer', plan_slut: '2027-03-22' },
    { k: 'monteret', status: 'kommer', plan_slut: '2027-04-09' },
    { k: 'afleveret', status: 'kommer', plan_slut: '2027-04-09' },
  ],
  // Kundetrinnet (3D-tegningen) og et punkt "hos kunden" med projektlederens kundetekst (kunde_trin og afklaring_punkt.kunde_tekst)
  venter: [
    { id: 'mockup_3d', trin: 'mockup_3d', frist: '2026-12-21', dokument: 'd4' },
    { id: 'p1', trin: 'punkt', titel: 'Placering af stikkontakter i skabsvæggen ved lærerværelset', frist: '2027-01-08' },
  ],
  punkter: [
    { id: 'p2', titel: 'Endelige mål på væggene i lokale 2.14 og 2.15 efter opmåling', hos: 'os', frist: '2027-01-15', status: 'aaben' },
  ],
  mangler: [],
  dokumenter: [
    { id: 'd1', slags: 'tilbud', titel: 'Tilbud på garderober og skabsvægge', dato: '2026-09-14' },
    { id: 'd2', slags: 'aftale', titel: 'Ordrebekræftelse', dato: '2026-10-02' },
    { id: 'd3', slags: 'aftale', titel: 'Godkendt budget', dato: '2026-11-04' },
    { id: 'd4', slags: 'tegning', titel: '3D-tegning af prøveopstillingen, garderobe med bænk', dato: '2026-12-14' },
  ],
  levering: [],
  rater: [
    { titel: 'Første rate ved ordre', forfald: '2026-10-16', status: 'betalt', betalt: '2026-10-14' },
    { titel: 'Anden rate ved levering', forfald: '2027-03-31', status: 'planlagt' },
    { titel: 'Sidste rate ved aflevering', forfald: '2027-04-30', status: 'planlagt' },
  ],
  kontakt: KONTAKT,
});

// I produktionen: tegningerne er godkendt, materialerne er modtaget, og halvdelen er produceret. Første levering er sendt.
export const PROJEKT_PRODUKTION = Object.freeze({
  nr: '26902',
  navn: 'Eksempel Kontorhus',
  titel: 'Teknikskabe og reception',
  adresse: { postnr: '2150', by: 'Nordhavn' },
  rejse: [
    { k: 'tilbud_sendt', status: 'naaet', dato: '2026-07-01' },
    { k: 'aftale', status: 'naaet', dato: '2026-08-12' },
    { k: 'farveproever', status: 'naaet', dato: '2026-08-26' },
    { k: 'budget', status: 'naaet', dato: '2026-08-26' },
    { k: 'mockup_3d', status: 'naaet', dato: '2026-09-09' },
    { k: 'mockup', status: 'naaet', dato: '2026-09-30' },
    { k: 'afklaret', status: 'naaet', dato: '2026-10-07', antal: { naaet: 6, i_alt: 6, enhed: 'produkter' } },
    { k: 'tegninger_klar', status: 'naaet', dato: '2026-10-21', antal: { naaet: 6, i_alt: 6, enhed: 'produkter' } },
    { k: 'tegninger_godkendt', status: 'naaet', dato: '2026-10-28', antal: { naaet: 6, i_alt: 6, enhed: 'produkter' } },
    { k: 'produktionsklar', status: 'naaet', dato: '2026-11-04', antal: { naaet: 6, i_alt: 6, enhed: 'produkter' } },
    { k: 'materialer', status: 'naaet', dato: '2026-11-25' },
    { k: 'produceret', status: 'igang', plan_slut: '2026-12-23', antal: { naaet: 21, i_alt: 40, enhed: 'stk' } },
    { k: 'pakket', status: 'igang', antal: { naaet: 12, i_alt: 40, enhed: 'stk' }, plan_slut: '2026-12-23' },
    { k: 'leveret', status: 'kommer', plan_slut: '2027-01-11' },
    { k: 'monteret', status: 'kommer', plan_slut: '2027-01-22' },
    { k: 'afleveret', status: 'kommer', plan_slut: '2027-01-22' },
  ],
  venter: [],
  punkter: [],
  mangler: [],
  dokumenter: [
    { id: 'd1', slags: 'tilbud', titel: 'Tilbud på teknikskabe og reception', dato: '2026-07-01' },
    { id: 'd2', slags: 'tegning', titel: 'Godkendte tegninger, revision B', dato: '2026-10-28' },
  ],
  levering: [
    { titel: 'Teknikskabe, første del', sendt: '2026-12-18', leveres: '2027-01-11', leveret: null },
  ],
  rater: [],
  kontakt: KONTAKT,
});

export const EKSEMPLER = Object.freeze([PROJEKT_AFKLARING, PROJEKT_PRODUKTION]);
export const eksempel = (nr) => EKSEMPLER.find((p) => p.nr === nr) ?? null;
