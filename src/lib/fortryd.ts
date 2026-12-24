// Den digitale fortrydelsesfunktion: teksterne på /fortryd/ (og på tysk, når salget til Tyskland åbner). Krav fra
// forbrugeraftalelovens § 20 a og § 356a BGB: navn, aftalen og en e-mail, så et trin, der bekræfter, og en kvittering med
// indhold, dato og klokkeslæt. Kvitteringen sendes af edge function fortrydelse (ni-apps supabase/functions/fortrydelse/).
export type Sprog = 'da' | 'de';
export type Felter = { navn: string; aftale: string; email: string; del: string };

/** Meddelelsen, som kunden bekræfter. SAMME sætning som erklaering() i funktionens regler.js: den står også i kvitteringen. */
export function erklaering(f: Pick<Felter, 'navn' | 'aftale' | 'del'>, sprog: Sprog): string {
  return sprog === 'de'
    ? `Hiermit widerrufe ich, ${f.navn}, den Vertrag: ${f.aftale}.${f.del ? ` Der Widerruf gilt nur für: ${f.del}.` : ''}`
    : `Jeg, ${f.navn}, fortryder hermed aftalen: ${f.aftale}.${f.del ? ` Fortrydelsen gælder kun: ${f.del}.` : ''}`;
}
const LINK = /(https?:|www\.|\/\/|<|>)/i;
/** Første felt med en fejl, eller null. Samme regler som funktionen, så serveren ikke afviser noget, siden har godtaget. */
export function fejlI(f: Felter): keyof Felter | null {
  const [navn, aftale, email, del] = [f.navn, f.aftale, f.email, f.del].map((x) => x.trim());
  if (navn.length < 2 || LINK.test(navn)) return 'navn';
  if (aftale.length < 2 || LINK.test(aftale)) return 'aftale';
  if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(email) || email.length > 200) return 'email';
  return LINK.test(del) ? 'del' : null;
}
export const TEKST = {
  da: {
    navn: 'Dit navn', aftale: 'Ordrenummer', aftaleHj: 'Det står i din ordrebekræftelse, fx NI-A1B2C3D4. Kan du ikke finde det, så skriv, hvad du købte og hvornår.',
    email: 'E-mail til kvitteringen', del: 'Vil du kun fortryde en del af ordren? Skriv hvilken (valgfrit)',
    videre: 'Fortryd aftale', tilbage: 'Ret oplysningerne', bekraeft: 'Bekræft fortrydelse', sender: 'Sender…',
    tjekH: 'Tjek, og bekræft', tjek: 'Når du trykker på knappen, er din fortrydelse sendt til os. Kvitteringen kommer på mail til', 
    fejl: { navn: 'Skriv dit navn.', aftale: 'Skriv ordrenummeret, eller hvad du købte.', email: 'Skriv en e-mail, vi kan sende kvitteringen til.', del: 'Skriv det uden links.' },
    nede: 'Vi kunne ikke sende den. Prøv igen, eller send teksten herover i en mail til', nede2: 'Den tæller lige så meget.',
    takH: 'Vi har modtaget din fortrydelse', tak: (t: string, ref: string) => `Modtaget ${t}. Sagsnummer ${ref}.`,
    kvit: 'Kvitteringen er sendt til', kvitNej: 'Mailen med kvitteringen kom ikke afsted. Din fortrydelse er modtaget, og vi sender kvitteringen selv. Gem gerne et billede af siden.',
    saa: 'Vi skriver til dig om afhentning og tilbagebetaling.',
  },
  de: {
    navn: 'Ihr Name', aftale: 'Bestellnummer', aftaleHj: 'Sie steht in Ihrer Bestellbestätigung, zum Beispiel NI-A1B2C3D4. Finden Sie sie nicht, schreiben Sie, was Sie wann gekauft haben.',
    email: 'E-Mail für die Eingangsbestätigung', del: 'Möchten Sie nur einen Teil widerrufen? Schreiben Sie, welchen (freiwillig)',
    videre: 'Vertrag widerrufen', tilbage: 'Angaben ändern', bekraeft: 'Widerruf bestätigen', sender: 'Wird gesendet…',
    tjekH: 'Prüfen und bestätigen', tjek: 'Mit dem Klick auf den Button senden Sie uns Ihren Widerruf. Die Eingangsbestätigung geht per E-Mail an',
    fejl: { navn: 'Bitte geben Sie Ihren Namen ein.', aftale: 'Bitte geben Sie die Bestellnummer ein oder was Sie gekauft haben.', email: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.', del: 'Bitte ohne Links.' },
    nede: 'Das Senden hat nicht geklappt. Versuchen Sie es noch einmal, oder senden Sie den Text oben per E-Mail an', nede2: 'Das ist genauso gültig.',
    takH: 'Wir haben Ihren Widerruf erhalten', tak: (t: string, ref: string) => `Eingegangen am ${t}. Vorgangsnummer ${ref}.`,
    kvit: 'Die Eingangsbestätigung geht an', kvitNej: 'Die E-Mail mit der Eingangsbestätigung konnte nicht gesendet werden. Ihr Widerruf ist eingegangen, und wir senden die Bestätigung nach. Machen Sie gern ein Bild von dieser Seite.',
    saa: 'Wir melden uns zur Abholung und zur Rückzahlung.',
  },
} as const;
