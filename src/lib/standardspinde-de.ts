// Standardskabene på tysk (/de/standardspinde/), Joachim 24-12-2026: en tysk udgave med PayPal og faktura fra start.
// UDKAST: siderne bygges kun med NI_DE_UDKAST=1 (src/pages/de/standardspinde/[...id].astro). De åbnes først, når købet kan
// gennemføres i Tyskland: PayPal slået til i Stripe, moms bekræftet af revisor, emballage registreret (LUCID) og vilkårene læst.
// Private køber direkte på siden (ni-apps designer-ordre, handling checkout_de), virksomheder sender en forespørgsel.
// Mål, farver og pris kommer fra samme datafil som de danske sider. Ordvalg: "Spind" er det, tyskerne søger på.
import type { Skab } from './standardskabe';

export const KURS = 7.46;        // DKK pr. EUR (kronen følger euroen; samme kurs som /investeringer)
export const eur = (n: number) => n.toLocaleString('de-DE');
/** Momsen i prisen til private. ANTAGELSE, som revisor skal bekræfte: tysk moms (19 %) via One Stop Shop. Under EU's grænse for
 *  fjernsalg (10.000 € om året) kan det være dansk moms (25 %). Ændres den, så kør scripts/spinde-de-eksport.ts bagefter. */
export const MWST = 0.19;
/** Skabet og leveringen inkl. moms, i hele euro: tallet på siden, i Google-filen og i kassen. Runder først til hel euro her. */
export const bruttoDe = (s: Pick<Skab, 'ex'>) => Math.round((s.ex / KURS) * (1 + MWST));
export const lieferBruttoDe = (s: { lev: number }) => Math.round((s.lev / 1.25 / KURS) * (1 + MWST));
/** Hele skabet uden levering, i hele euro og uden moms: til virksomheder og institutioner. */
export const prisDe = (s: Skab) => Math.round(s.ex / KURS);
/** Levering til kantsten for ét skab, ekskl. moms: samme pris som i Danmark (Joachim 24-12-2026). lev er inkl. dansk moms. */
export const lieferDe = (s: Skab) => Math.round((s as Skab & { lev: number }).lev / 1.25 / KURS);
export const datoDe = (d: Date) => d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Copenhagen' });
/** Udkastet bygges kun, når det bliver bedt om det. Aldrig sat i workflows (standardspinde-de.test.ts). */
export const UDKAST = process.env.NI_DE_UDKAST === '1';

const HOLZ = 'Kiefernsperrholz';
const LUFT = 'Die Löcher in den Türen lassen Luft an Kleidung und Schuhe.';
const INNEN = 'Die Tür liegt im Rahmen, bündig mit der Vorderkante.';
const BANK = 'Davor steht eine Sitzbank aus Birke mit offenen Schuhfächern.';
/** [entydigt navn i titel og adresse, flertal, brug] pr. dansk type. */
export const TYP_DE: Record<string, [string, string, string]> = {
  garderobeskab: ['Garderobenspind', 'Garderobenspinde', 'Ein hohes Fach pro Person.'],
  'garderobeskab-inde': ['Garderobenspind mit innenliegenden Türen', 'Garderobenspinde mit innenliegenden Türen', `Ein hohes Fach pro Person. ${INNEN}`],
  omklaedningsskab: ['Umkleidespind', 'Umkleidespinde', 'Zwei Fächer übereinander, so teilen sich zwei Personen eine Säule.'],
  'omklaedningsskab-inde': ['Umkleidespind mit innenliegenden Türen', 'Umkleidespinde mit innenliegenden Türen', `Zwei Fächer übereinander. ${INNEN}`],
  sportslocker: ['Sportspind', 'Sportspinde', `Zwei Fächer übereinander. ${LUFT}`],
  'sportslocker-inde': ['Sportspind mit innenliegenden Türen', 'Sportspinde mit innenliegenden Türen', `Zwei Fächer übereinander. ${INNEN} ${LUFT}`],
  'sportslocker-hoej': ['Hoher Sportspind', 'Hohe Sportspinde', `Ein hohes Fach pro Person. ${LUFT}`],
  'sportslocker-hoej-inde': ['Hoher Sportspind mit innenliegenden Türen', 'Hohe Sportspinde mit innenliegenden Türen', `Ein hohes Fach pro Person. ${INNEN} ${LUFT}`],
  'sportslocker-lille': ['Kleiner Sportspind', 'Kleine Sportspinde', `Drei Fächer übereinander. ${LUFT}`],
  'sportslocker-baenk': ['Sportspind mit Sitzbank', 'Sportspinde mit Sitzbank', `Zwei Fächer übereinander. ${LUFT} ${BANK}`],
  'sportslocker-baenk-hoej': ['Hoher Sportspind mit Sitzbank', 'Hohe Sportspinde mit Sitzbank', `Ein hohes Fach pro Person. ${LUFT} ${BANK}`],
  personaleskab: ['Personalspind', 'Personalspinde', 'Drei Fächer übereinander für Tasche, Pullover und Pausenbrot.'],
  elevskab: ['Schulspind', 'Schulspinde', 'Vier Fächer übereinander für Bücher, Laptop und Tasche.'],
  skolelocker: ['Schulspind mit Lochung', 'Schulspinde mit Lochung', 'Vier Fächer übereinander. Die Löcher oben in der Tür lassen Luft ins Fach.'],
  'garderobeskab-bredt': ['Breiter Garderobenspind', 'Breite Garderobenspinde', 'Ein hohes Fach pro Person, 40 cm breit, mit Platz für eine dicke Jacke.'],
  'omklaedningsskab-bredt': ['Breiter Umkleidespind', 'Breite Umkleidespinde', 'Zwei Fächer übereinander, 40 cm breit, mit Platz für eine Sporttasche.'],
};
/** Farvens danske navn → [navn, som den står i titlen, olien i ord]. */
export const FARBE_DE: Record<string, [string, string, string]> = {
  Natur: ['Natur', 'natur', 'Klar geölt, die Maserung bleibt sichtbar'],
  Hvid: ['Weiß', 'weiße Türen', 'Weiß geölt (Cotton White)'],
  Grøn: ['Grün', 'grüne Türen', 'Grün geölt'],
  Blå: ['Blau', 'blaue Türen', 'Blau geölt'],
  Rødbrun: ['Rotbraun', 'rotbraune Türen', 'Rotbraun geölt'],
  Mørkebrun: ['Dunkelbraun', 'dunkelbraune Türen', 'Dunkelbraun geölt'],
};
const slug = (t: string) => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-');
export const faecher = (n: number) => `${n} ${n === 1 ? 'Fach' : 'Fächer'}`;
const mitFaechern = (n: number) => `${n} ${n === 1 ? 'Fach' : 'Fächern'}`;
export const titelDe = (s: Skab) => { const [navn] = TYP_DE[s.type], [kort, rest] = navn.split(' mit '); return `${kort} aus Holz mit ${mitFaechern(s.rum)}${rest ? ` und ${rest}` : ''}, ${FARBE_DE[s.farve][1]}`; };
export const slugDe = (s: Skab) => `${slug(TYP_DE[s.type][0])}-${s.rum}-${s.rum === 1 ? 'fach' : 'faecher'}-${slug(FARBE_DE[s.farve][0])}`;
export const stiDe = (s?: Skab) => `de/standardspinde/${s ? `${slugDe(s)}/` : ''}`;
export const masseDe = (s: Skab) => `${s.maal.b} cm breit, ${s.maal.h} cm hoch und ${s.maal.d} cm tief`;

export const specDe = (s: Skab): [string, string][] => [
  ['Maße', `${masseDe(s)}, mit ${s.baenk ? 'Sitzbank' : 'Sockel und Tür'}`],
  ['Fächer', `${faecher(s.rum)}, ${s.rum > 1 ? 'je ' : ''}ca. ${s.inde.b} cm breit und ${s.inde.h} cm hoch innen`],
  ['Material', `${HOLZ}, 18 mm, geölt`],
  ['Türen', `${s.indeliggende ? 'Innenliegend, bündig mit der Vorderkante. ' : ''}${FARBE_DE[s.farve][2]}`],
  ...(s.huller ? [['Lochung', `${s.huller === 'top' ? 'Oben in der Tür' : 'In der ganzen Tür'}, 8 mm`] as [string, string]] : []),
  ...(s.baenk ? [['Sitzbank', 'Sitzfläche aus Birke, 41 cm über dem Boden, mit zwei offenen Schuhfächern unter jeder Säule'] as [string, string]] : []),
  ['Griff', 'In die Tür gefräst'],
  ['Schloss', 'Schlüsselschloss an jedem Fach'],
  ['Innen', 'Ohne Haken und Einlegeböden'],
];
