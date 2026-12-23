// Lockerne i designerfeltet på forsiden (Milot 23-12-2026: "du bliver nødt til at vise nogle mere spændende ting, for Lockers …
// hvis jeg trykker overrask mig … så kommer der alle mulige andre mega fede designs"). Før startede feltet i 6 × 2 ens,
// rødbrune låger. Nu viser det seks af eksemplerne fra designeren (src/data/designer-eksempler.json — de samme, som
// "Overrask mig" tager fra), og fremvisningen går fra det ene til det andet.
// Som "Overrask mig" er det eksemplets stil, vi viser: målene herunder er valgt, så væggen fylder feltet — en skolegang på
// 8 meter bliver en smal stribe, især på telefon. Alle er i fyrrekrydsfiner.
// Planen sendes til designerens indlejring (ni-apps public/prisbog/designer/indlejr.js, { fremvis: plan }). En ældre indlejring
// kender kun true og viser så startdesignet uden fremvisning.
import EKS from '../data/designer-eksempler.json' with { type: 'json' };

export type LockerSt = Record<string, unknown> & { soejler: number; raekker: number; b: number; h: number; mat: string; sokkel: string; laagefarver: string; front: string; farve: Record<string, string> };
type Trin = { vent: number; saet?: LockerSt; aabne?: string[]; lukke?: true; kig?: string[] | null };

// Lockerens valg, når eksemplet ikke nævner dem (ni-apps produkter/locker/produkt.js, standard) — hvert design sættes helt, så
// intet hænger ved fra det forrige
const STANDARD = {
  soejler: 4, raekker: 2, b: 30, h: 80, d: 40, mat: 'kryds', laager: 'med', front: 'som', laagefarver: 'en', placering: 'udenpaa', sokkel: 'med',
  haengsel: 'standard', side: 'v', greb: 'fraeset', laas: 'noegle', laasPlads: 'top', huller: 'ingen', krog: 'ingen', daekside: 'ingen', hylder: 'ingen',
  skohylder: 'en', saede: 35, baenke: 'ingen', blok: 0, bl: 100, hynde: 'uden', ramme: 'ingen',
};
const FARVE = { kryds: 'natur', laage: 'blaa' };

// id i designer-eksempler.json + målene, der fylder feltet (og knage, hvor lågerne åbner)
export const LOCKER_DESIGNS: { id: string; maal: Record<string, unknown> }[] = [
  { id: 'skolegang-fem-farver', maal: { soejler: 8, krog: 'krog' } },
  { id: 'roede-huller-skorum', maal: { krog: 'krog' } },
  { id: 'dark-roast-lyse-laager', maal: {} },
  { id: 'blaa-skolegang-baenk-imellem', maal: { soejler: 8, blok: 4, bl: 120, h: 50 } },
  { id: 'groenne-laager-skobaenk', maal: { soejler: 8, h: 80 } },
  { id: 'smalle-hoeje-birk-charcoal', maal: { krog: 'krog', hylder: 'en' } },
];

export function lockerDesign(id: string, maal: Record<string, unknown> = {}): LockerSt {
  const e = EKS.find((x) => x.id === id && x.produkt === 'locker');
  if (!e) throw new Error(`forside-lockers: eksemplet "${id}" findes ikke i designer-eksempler.json`);
  const st = e.st as { farve?: Record<string, string>; mat?: string };
  const { kryds, laage } = { ...FARVE, ...st.farve };
  return { ...STANDARD, ...st, ...maal, mat: 'kryds', farve: { kryds, laage } } as unknown as LockerSt;
}

const DESIGNS = LOCKER_DESIGNS.map((d) => lockerDesign(d.id, d.maal));
export const LOCKER_START: LockerSt = DESIGNS[0];

// Fremvisningen: første trin kommer, så snart 3D'en står (indlejringens FORSIDE_START). Lågerne åbner på det første, det røde (tæt på
// hullerne og knagerne) og det høje; de andre skifter hele væggen. Til sidst står startdesignet igen, så runderne går over i hinanden,
// og "Byg selv i designeren" åbner det, når fremvisningen er slut.
const SE = 3000, TAET = ['element-0/s1/laage-1', 'element-0/s2/laage-1'];
const [, ROED, KONTOR, BLAA, GROEN, HOEJ] = DESIGNS;
export const LOCKER_PLAN: { runder: number; pause: number; trin: Trin[] } = {
  runder: 3,
  pause: 1500,
  trin: [
    { vent: 1500, aabne: ['element-0'] },
    { vent: SE, lukke: true, kig: null, saet: ROED },
    { vent: 1400, aabne: ['element-0'], kig: TAET },
    { vent: SE, lukke: true, kig: null, saet: KONTOR },
    { vent: SE, saet: BLAA },
    { vent: SE, saet: GROEN },
    { vent: SE, saet: HOEJ },
    { vent: 1200, aabne: ['element-0'] },
    { vent: SE, lukke: true, saet: LOCKER_START },
  ],
};

// Startdesignets mål, som designeren giver dem — står i læsefeltet, til 3D'en er klar
export const LOCKER_START_MAAL = '324 × 193 cm';
