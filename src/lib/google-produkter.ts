// Rækkerne i produktfilen til Google Merchant Center, efter Googles produktspecifikation (support.google.com/merchants/answer/7052112,
// læst 24-12-2026). Pris, levering, dato, farve og mål er de samme tal som på skabets side: samme datafil, samme build.
// Flere værdier i ét felt skilles af komma, og product_detail skiller sine tre dele med kolon. Derfor står der hverken komma eller
// kolon inde i de tekster (testen holder øje).
import { AFSENDES, TYPER, billederAf, googleDato, hovedside, hulTekst, maalTekst, rumBillede, sti, type Skab } from './standardskabe';

/** Det, der står i punktform under produktet hos Google. Google anbefaler 4-6 stk., højst 150 tegn hver. */
export const hoejdepunkter = (s: Skab): string[] => [
  `Fyrrekrydsfiner med olie i ${s.farve === 'Natur' ? 'klar tone så træet ses' : `farven ${s.farve.toLowerCase()} på lågerne`}`,
  s.rum > 1 ? `${s.rum} rum med hver sin nøglelås` : 'Ét rum med nøglelås',
  `${s.rum > 1 ? 'Hvert rum' : 'Rummet'} er ca. ${s.inde.b} cm bredt og ${s.inde.h} cm højt indvendigt`,
  ...(s.huller ? [`${hulTekst(s)} giver luft til tøj og sko`] : []),
  ...(s.indeliggende ? ['Indeliggende låger plan med skabets forkant'] : []),
  ...(s.baenk ? ['Bænk i birk foran med åbne rum til sko'] : []),
  'Leveres samlet som ét skab',
  'Greb fræset i lågen',
].slice(0, 6);
const detaljer = (s: Skab): string[] => [
  ['Mål', 'Bredde', `${s.maal.b} cm`], ['Mål', 'Højde', `${s.maal.h} cm`], ['Mål', 'Dybde', `${s.maal.d} cm`],
  ['Indretning', 'Antal rum', `${s.rum}`], ['Indretning', 'Rum over hinanden', `${s.raekker}`], ['Indretning', 'Lås', 'Nøglelås på hvert rum'],
  ['Materiale', 'Plade', 'Fyrrekrydsfiner'], ['Materiale', 'Låger', s.olie.replace(/,/g, '')],
  ['Materiale', 'Lågetype', s.indeliggende ? 'Indeliggende' : 'Udenpåliggende'],
].map((x) => x.join(':'));
// Google vil se farven i teksten, og "Natur" stod kun i kolonnen (de andre farver står i olien: "Grøn olie").
const olieTekst = (s: Skab) => (s.farve === 'Natur' ? 'Klar olie, så træet ses i sin naturlige farve (natur)' : s.olie);
export const beskrivelse = (s: Skab) => [
  s.brug, `Skabet er ${maalTekst(s)}. ${s.rum > 1 ? 'Hvert rum' : 'Rummet'} er ca. ${s.inde.b} cm bredt og ${s.inde.h} cm højt indvendigt.`,
  `Det er bygget i fyrrekrydsfiner med olie. ${olieTekst(s)}. Grebet er fræset i lågen, og der er nøglelås på hvert rum.`,
  `Skabet leveres samlet og uden krog og hylder. Vi bygger det på bestilling i egen produktion.`,
].join(' ');

export function googleRaekke(s: Skab, fuld: (sti: string) => string): Record<string, string> {
  const foto = (b: string) => fuld(b.slice(1));
  return {
    id: `NI-${s.id}`, item_group_id: `NI-${s.gruppe}`,
    title: `${s.titel}, ${s.maal.b} x ${s.maal.h} cm`, description: beskrivelse(s),
    link: fuld(sti(s)), canonical_link: fuld(sti(hovedside(s))),
    image_link: foto(billederAf(s)[0]), additional_image_link: billederAf(s).slice(1).map(foto).join(','), lifestyle_image_link: foto(rumBillede(s)),
    availability: 'backorder', availability_date: googleDato(AFSENDES), price: `${s.inkl.toFixed(2)} DKK`,
    shipping: `DK:::${s.lev.toFixed(2)} DKK`,
    brand: 'Nem Inventar', identifier_exists: 'no', condition: 'new', google_product_category: '5938',
    product_type: `Skabe med låger > ${TYPER.find((t) => t.id === s.type)!.flertal}`,
    product_highlight: hoejdepunkter(s).join(','), 'product_detail(section_name:attribute_name:attribute_value)': detaljer(s).join(','),
    material: 'Fyrrekrydsfiner', color: s.farve, size: `${s.rum} rum`,
    product_width: `${s.maal.b} cm`, product_height: `${s.maal.h} cm`, product_length: `${s.maal.d} cm`,
  };
}
/** Tabuleret tekst: ingen værdi må have tabulator, linjeskift eller anførselstegn. */
export function tsv(raekker: Record<string, string>[]) {
  const felter = Object.keys(raekker[0]);
  for (const r of raekker) for (const f of felter) if (/[\t\r\n"]/.test(r[f] ?? '\t')) throw new Error(`Google-filen: ${r.id} har et ulovligt tegn i ${f}`);
  return [felter.join('\t'), ...raekker.map((r) => felter.map((f) => r[f]).join('\t'))].join('\n') + '\n';
}
