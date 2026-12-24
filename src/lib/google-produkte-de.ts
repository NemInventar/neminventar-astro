// Rækkerne i den tyske produktfil til Google (/de/standardspinde/google-produkte.tsv). UDKAST som resten af det tyske salg.
// Samme felter og regler som den danske (google-produkter.ts), på tysk, i euro inkl. moms og med tysk levering.
import { AFSENDES, billede, billederAf, googleDato, hovedside, rumBillede, type Skab } from './standardskabe';
import { FARBE_DE, TYP_DE, bruttoDe, faecher, lieferBruttoDe, masseDe, stiDe, titelDe } from './standardspinde-de';

const punkte = (s: Skab): string[] => [
  `Geöltes Kiefernsperrholz${s.farve === 'Natur' ? ' mit sichtbarer Maserung' : ` mit Türen in ${FARBE_DE[s.farve][0]}`}`,
  s.rum > 1 ? `${faecher(s.rum)} mit eigenem Schlüsselschloss` : 'Ein Fach mit Schlüsselschloss',
  `${s.rum > 1 ? 'Jedes Fach ist' : 'Das Fach ist'} innen ca. ${s.inde.b} cm breit und ${s.inde.h} cm hoch`,
  ...(s.huller ? ['Löcher in den Türen lassen Luft an Kleidung und Schuhe'] : []),
  ...(s.indeliggende ? ['Innenliegende Türen bündig mit der Vorderkante'] : []),
  ...(s.baenk ? ['Sitzbank aus Birke mit offenen Schuhfächern'] : []),
  'Wird fertig montiert geliefert', 'Griff in die Tür gefräst',
].slice(0, 6);
const details = (s: Skab): string[] => [
  ['Maße', 'Breite', `${s.maal.b} cm`], ['Maße', 'Höhe', `${s.maal.h} cm`], ['Maße', 'Tiefe', `${s.maal.d} cm`],
  ['Ausstattung', 'Anzahl der Fächer', `${s.rum}`], ['Ausstattung', 'Schloss', 'Schlüsselschloss an jedem Fach'],
  ['Material', 'Platte', 'Kiefernsperrholz'], ['Material', 'Türen', FARBE_DE[s.farve][2].split(',')[0]], ['Material', 'Türart', s.indeliggende ? 'Innenliegend' : 'Aufliegend'],
].map((x) => x.join(':'));

export function googleZeile(s: Skab, fuld: (sti: string) => string): Record<string, string> {
  const foto = (b: string) => fuld(b.slice(1));
  return {
    id: `NI-${s.id}-DE`, item_group_id: `NI-${s.gruppe}-DE`, title: `${titelDe(s)}, ${s.maal.b} x ${s.maal.h} cm`,
    description: `${TYP_DE[s.type][2]} Der Spind ist ${masseDe(s)}. Innen ist ${s.rum > 1 ? 'jedes Fach' : 'das Fach'} ca. ${s.inde.b} cm breit und ${s.inde.h} cm hoch. Gebaut aus geöltem Kiefernsperrholz. ${FARBE_DE[s.farve][2]}. Der Griff ist in die Tür gefräst, und jedes Fach hat ein Schlüsselschloss. Der Spind kommt fertig montiert, ohne Haken und Einlegeböden. Wir bauen ihn auf Bestellung in eigener Fertigung.`,
    link: fuld(stiDe(s)), canonical_link: fuld(stiDe(hovedside(s))),
    image_link: foto(billede(s)), additional_image_link: billederAf(s).slice(1).map(foto).join(','), lifestyle_image_link: foto(rumBillede(s)),
    availability: 'backorder', availability_date: googleDato(AFSENDES), price: `${bruttoDe(s).toFixed(2)} EUR`, shipping: `DE:::${lieferBruttoDe(s).toFixed(2)} EUR`,
    brand: 'Nem Inventar', identifier_exists: 'no', condition: 'new', google_product_category: '5938', product_type: `Spinde aus Holz > ${TYP_DE[s.type][1]}`,
    product_highlight: punkte(s).join(','), 'product_detail(section_name:attribute_name:attribute_value)': details(s).join(','),
    material: 'Kiefernsperrholz', color: FARBE_DE[s.farve][0], size: faecher(s.rum), product_width: `${s.maal.b} cm`, product_height: `${s.maal.h} cm`, product_length: `${s.maal.d} cm`,
  };
}
