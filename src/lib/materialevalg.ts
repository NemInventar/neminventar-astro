// Materialevælgeren (/materialevaelger/ og /en/material-chooser/): fire svar giver ét materiale med begrundelser.
// Reglerne og tallene er dem, guiderne på siden allerede bruger: "Melamin, finer eller massivt træ" (levetid, seks karakterer og
// zonerne), "Kompaktlaminat eller laminat" og "Krydsfiner eller MDF". Et materiale uden et standardtal for levetiden siger dét
// (Joachim: ingen levetid uden kilde). Ingen mærker og ingen priser. Ingen imports, så testen kan køre alene.
export type Levetid = 'under_5' | '5_10' | '10_20' | 'over_20'; // samme værdier som kontaktformularen
export type Slid = 'let' | 'dagligt' | 'haardt';
export type Rum = 'toert' | 'vask' | 'fugt' | 'vand';
export type Udtryk = 'aegte' | 'trae' | 'ensfarvet';
export interface Svar { levetid: Levetid; slid: Slid; rum: Rum; udtryk: Udtryk }

// Rækkefølgen på siden: det dyreste først og hvid melamin sidst, som i designeren (Joachim 09-11-2026)
export const MATERIALER = ['massiv', 'finer_kant', 'finer_kryds', 'finer_fugt', 'finer_mdf', 'krydsfiner', 'kompakt', 'laminat', 'dekor', 'melamin'] as const;
export type Materiale = (typeof MATERIALER)[number];

// Standardtal i år fra guiderne. null = der findes ikke et standardtal.
export const LEVETID_AAR: Record<Materiale, [number, number] | null> = {
  massiv: [40, 40], finer_kant: [30, 30], finer_kryds: [30, 30], finer_fugt: [30, 30], finer_mdf: [30, 30],
  krydsfiner: null, kompakt: [20, 50], laminat: null, dekor: [15, 25], melamin: [15, 25],
};

export function anbefal({ levetid, slid, rum, udtryk }: Svar): Materiale {
  if (rum === 'vand') return 'kompakt';
  const laenge = levetid === 'over_20';
  if (udtryk === 'ensfarvet') {
    if (laenge || slid === 'haardt') return 'kompakt';
    return rum === 'fugt' ? 'laminat' : 'melamin';
  }
  if (rum === 'fugt') return slid === 'haardt' ? 'finer_kryds' : 'finer_fugt';
  if (slid === 'haardt') {
    if (laenge) return udtryk === 'aegte' ? 'massiv' : 'finer_kant';
    return rum === 'vask' ? 'finer_kryds' : 'krydsfiner';
  }
  if (udtryk === 'trae') return laenge ? 'finer_mdf' : 'dekor';
  if (slid === 'let') return 'finer_mdf';
  return laenge ? 'finer_kant' : 'finer_kryds';
}

// Et billigere valg, der stadig passer til svarene (prisfaktoren i guiden er lavere). null = intet oplagt.
export function billigere(s: Svar): Materiale | null {
  const m = anbefal(s);
  if (m === 'massiv') return 'finer_kant';
  if (m === 'finer_kant') return 'finer_kryds';
  if (m === 'finer_kryds') return s.rum === 'fugt' || s.slid === 'haardt' ? null : 'finer_mdf';
  if (m === 'finer_mdf') return s.levetid === 'over_20' ? null : 'dekor';
  if (m === 'dekor') return 'melamin';
  return null;
}

type Lang = 'da' | 'en';
type Tekst = { navn: string; kort: string; hvorfor: string; vaer: string };
export const MATTEKST: Record<Lang, Record<Materiale, Tekst>> = {
  da: {
    massiv: { navn: 'Massivt træ', kort: 'Træ hele vejen igennem, også i kanten.', hvorfor: 'Kanter og hjørner tåler stød, og træet kan slibes og lakeres igen mange gange.', vaer: 'Det er det dyreste materiale. Brug det dér, hvor møblet får stød og ses tæt på.' },
    finer_kant: { navn: 'Finér med massive kanter', kort: 'Finér på fladerne og massivt træ i kanterne.', hvorfor: 'Kanterne er massivt træ, og det er dem, der får stødene fra vogne og tasker.', vaer: 'Finéren på fladerne er et tyndt lag træ og tåler én let slibning.' },
    finer_kryds: { navn: 'Finér på krydsfiner', kort: 'Ægte træ på en plade af krydslagte lag.', hvorfor: 'Overfladen er ægte træ, og krydsfiner holder på skruerne og er stærk ved kanten.', vaer: 'Finéren er et tyndt lag træ og tåler én let slibning.' },
    finer_fugt: { navn: 'Finér på fugtbestandig MDF', kort: 'Ægte træ på en plade til fugtige rum.', hvorfor: 'Pladen under finéren tåler fugt fra gulvvask bedre end almindelig MDF og spånplade.', vaer: 'Den tåler fugt, men ikke at stå i vand.' },
    finer_mdf: { navn: 'Finér på MDF eller spånplade', kort: 'Ægte træ på en glat plade.', hvorfor: 'I får ægte træ på de synlige flader til en lavere pris end med finér på krydsfiner.', vaer: 'Kanten er det svage punkt, så den passer bedst, hvor møblet ikke får stød.' },
    krydsfiner: { navn: 'Olieret krydsfiner', kort: 'Krydslagte lag af træ med olie på overfladen.', hvorfor: 'Mærker efter stød kan slibes og olieres på stedet, uden at delen skiftes.', vaer: 'Olien skal vedligeholdes. Der findes ikke et standardtal for levetiden.' },
    kompakt: { navn: 'Kompaktlaminat', kort: 'Laminat hele vejen igennem.', hvorfor: 'Pladen suger ikke vand, heller ikke i kanter og huller.', vaer: 'Den er tung, og en dyb ridse kan ikke slibes væk.' },
    laminat: { navn: 'Laminat på plade', kort: 'Et tyndt, hårdt lag laminat limet på en plade.', hvorfor: 'Overfladen er hård og let at tørre af, og skabene kan stå i et fugtigt rum som et personalekøkken.', vaer: 'Vælg kompaktlaminat til bordpladen omkring vasken. Der findes ikke et standardtal for levetiden.' },
    dekor: { navn: 'Melamin med trædekor', kort: 'Melamin med et trykt billede af træ.', hvorfor: 'Overfladen er hård, tåler ridser og er let at tørre af.', vaer: 'Kanten er det svage punkt, og en skade kan ikke slibes væk. Så skiftes delen.' },
    melamin: { navn: 'Hvid melamin', kort: 'En hård, glat overflade, der er færdig fra fabrikken.', hvorfor: 'Overfladen er hård, tåler ridser og er let at tørre af, og det er den billigste plade.', vaer: 'Kanten er det svage punkt, og en skade kan ikke slibes væk. Så skiftes delen.' },
  },
  en: {
    massiv: { navn: 'Solid wood', kort: 'Wood all the way through, including the edge.', hvorfor: 'Edges and corners take knocks, and the wood can be sanded and lacquered again many times.', vaer: 'It is the most expensive material. Use it where the furniture takes knocks and is seen up close.' },
    finer_kant: { navn: 'Veneer with solid wood edging', kort: 'Veneer on the surfaces and solid wood on the edges.', hvorfor: 'The edges are solid wood, and they are what trolleys and bags knock against.', vaer: 'The veneer on the surfaces is a thin layer of wood and takes one light sanding.' },
    finer_kryds: { navn: 'Veneer on plywood', kort: 'Real wood on a board of crosswise layers.', hvorfor: 'The surface is real wood, and plywood holds screws and is strong at the edge.', vaer: 'The veneer is a thin layer of wood and takes one light sanding.' },
    finer_fugt: { navn: 'Veneer on moisture-resistant MDF', kort: 'Real wood on a board made for damp rooms.', hvorfor: 'The board under the veneer stands up to damp from floor mopping better than ordinary MDF and chipboard.', vaer: 'It stands up to damp, but not to standing in water.' },
    finer_mdf: { navn: 'Veneer on MDF or chipboard', kort: 'Real wood on a smooth board.', hvorfor: 'You get real wood on the visible surfaces at a lower price than veneer on plywood.', vaer: 'The edge is the weak point, so it suits places where the furniture does not take knocks.' },
    krydsfiner: { navn: 'Oiled plywood', kort: 'Crosswise layers of wood with an oiled surface.', hvorfor: 'Marks from knocks can be sanded and oiled on site, without replacing the part.', vaer: 'The oil needs maintaining. There is no standard figure for the service life.' },
    kompakt: { navn: 'Compact laminate', kort: 'Laminate all the way through.', hvorfor: 'The board does not soak up water, not even at edges and holes.', vaer: 'It is heavy, and a deep scratch cannot be sanded away.' },
    laminat: { navn: 'Laminate on a core board', kort: 'A thin, hard layer of laminate glued to a board.', hvorfor: 'The surface is hard and easy to wipe, and the cabinets can stand in a damp room such as a staff kitchen.', vaer: 'Choose compact laminate for the worktop around the sink. There is no standard figure for the service life.' },
    dekor: { navn: 'Melamine with wood decor', kort: 'Melamine with a printed image of wood.', hvorfor: 'The surface is hard, resists scratches and is easy to wipe.', vaer: 'The edge is the weak point, and damage cannot be sanded away. The part is replaced.' },
    melamin: { navn: 'White melamine', kort: 'A hard, smooth surface, finished from the factory.', hvorfor: 'The surface is hard, resists scratches and is easy to wipe, and it is the cheapest board.', vaer: 'The edge is the weak point, and damage cannot be sanded away. The part is replaced.' },
  },
};

type Felt = keyof Svar;
type Spoergsmaal = { [F in Felt]: { felt: F; q: string; valg: { v: Svar[F]; t: string; s?: string }[] } }[Felt];
export const SPOERGSMAAL: Record<Lang, Spoergsmaal[]> = {
  da: [
    { felt: 'levetid', q: 'Hvor længe skal inventaret holde?', valg: [{ v: 'under_5', t: 'Under 5 år' }, { v: '5_10', t: '5-10 år' }, { v: '10_20', t: '10-20 år' }, { v: 'over_20', t: 'Over 20 år' }] },
    { felt: 'slid', q: 'Hvor meget slid får det?', valg: [{ v: 'let', t: 'Lidt', s: 'Fx et mødelokale' }, { v: 'dagligt', t: 'Brug hver dag', s: 'Fx et kontor' }, { v: 'haardt', t: 'Stød hver dag', s: 'Fx en skolegang' }] },
    { felt: 'rum', q: 'Hvad er det for et rum?', valg: [{ v: 'toert', t: 'Tørt rum' }, { v: 'vask', t: 'Tørt, men tørres ofte af', s: 'Fx en klinik' }, { v: 'fugt', t: 'Fugtigt rum', s: 'Fx et personalekøkken' }, { v: 'vand', t: 'Vand på gulv og inventar', s: 'Fx toilet og omklædning' }] },
    { felt: 'udtryk', q: 'Hvordan skal det se ud?', valg: [{ v: 'aegte', t: 'Ægte træ' }, { v: 'trae', t: 'Som træ', s: 'Det må gerne være et mønster' }, { v: 'ensfarvet', t: 'Ensfarvet' }] },
  ],
  en: [
    { felt: 'levetid', q: 'How long should the furniture last?', valg: [{ v: 'under_5', t: 'Under 5 years' }, { v: '5_10', t: '5-10 years' }, { v: '10_20', t: '10-20 years' }, { v: 'over_20', t: 'Over 20 years' }] },
    { felt: 'slid', q: 'How much wear will it get?', valg: [{ v: 'let', t: 'A little', s: 'E.g. a meeting room' }, { v: 'dagligt', t: 'Daily use', s: 'E.g. an office' }, { v: 'haardt', t: 'Knocks every day', s: 'E.g. a school corridor' }] },
    { felt: 'rum', q: 'What kind of room is it?', valg: [{ v: 'toert', t: 'Dry room' }, { v: 'vask', t: 'Dry, but wiped often', s: 'E.g. a clinic' }, { v: 'fugt', t: 'Damp room', s: 'E.g. a staff kitchen' }, { v: 'vand', t: 'Water on floor and furniture', s: 'E.g. toilets and changing rooms' }] },
    { felt: 'udtryk', q: 'How should it look?', valg: [{ v: 'aegte', t: 'Real wood' }, { v: 'trae', t: 'Like wood', s: 'A printed pattern is fine' }, { v: 'ensfarvet', t: 'Plain colour' }] },
  ],
};

export function levetidTekst(m: Materiale, lang: Lang): string {
  const a = LEVETID_AAR[m];
  if (!a) return '';
  const aar = a[0] === a[1] ? `${a[0]}` : `${a[0]}-${a[1]}`;
  return lang === 'en' ? `Standard figure for the service life: ${aar} years.` : `Standardtal for levetiden: ${aar} år.`;
}

const valgTekst = (s: Svar, lang: Lang) => SPOERGSMAAL[lang].map((q) => q.valg.find((v) => v.v === s[q.felt])!.t);

// Til kontaktformularen: levetiden vælges dér (?levetid=), og resten står i beskeden (?emne=), så svarene ikke skal gives igen.
export function kontaktParametre(s: Svar, lang: Lang): string {
  const svar = valgTekst(s, lang).map((t) => t.charAt(0).toLowerCase() + t.slice(1)).join(', ');
  const navn = MATTEKST[lang][anbefal(s)].navn;
  const emne = lang === 'en' ? `choice of material. Suggested: ${navn}. Our answers: ${svar}.` : `materialevalg. Forslag: ${navn}. Vores svar: ${svar}.`;
  return `?emne=${encodeURIComponent(emne)}&levetid=${s.levetid}#formular`;
}
