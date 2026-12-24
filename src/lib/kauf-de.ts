// Reglerne for "Zahlungspflichtig bestellen" på /de/standardspinde/ (private, ét skab). Samme regler som serveren (ni-apps
// supabase/functions/designer-ordre/de.js), så den ikke afviser noget, siden har godtaget. Serveren regner selv prisen.
export type KaufFelter = { navn: string; email: string; telefon: string; gade: string; postnr: string; by: string; besked: string };
export const TOM: KaufFelter = { navn: '', email: '', telefon: '', gade: '', postnr: '', by: '', besked: '' };
/** Øer uden bro og steder uden for EU's moms- eller toldområde: dem regner vi fragten til i et tilbud. */
export const PLZ_ANGEBOT: [number, number, string][] = [
  [18565, 18565, 'Hiddensee'], [25849, 25849, 'Pellworm'], [25859, 25869, 'die Halligen'], [25929, 25938, 'Föhr'], [25946, 25946, 'Amrum'], [25980, 25999, 'Sylt'],
  [26465, 26465, 'Langeoog'], [26474, 26474, 'Spiekeroog'], [26486, 26486, 'Wangerooge'], [26548, 26548, 'Norderney'], [26571, 26571, 'Juist'], [26579, 26579, 'Baltrum'],
  [26757, 26757, 'Borkum'], [27498, 27498, 'Helgoland'], [27499, 27499, 'Neuwerk'], [78266, 78266, 'Büsingen'],
];
export const angebotOrt = (plz: string) => (/^\d{5}$/.test(plz.trim()) ? PLZ_ANGEBOT.find(([a, b]) => Number(plz) >= a && Number(plz) <= b)?.[2] ?? null : null);
export const FEHLER: Record<keyof KaufFelter | 'agb', string> = {
  navn: 'Bitte geben Sie Ihren Namen ein.', email: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.', telefon: 'Bitte geben Sie eine Telefonnummer ein. Wir brauchen sie für die Lieferung.',
  gade: 'Bitte geben Sie Straße und Hausnummer ein.', postnr: 'Bitte geben Sie eine deutsche Postleitzahl mit fünf Ziffern ein.', by: 'Bitte geben Sie den Ort ein.', besked: '',
  agb: 'Bitte bestätigen Sie die AGB und die Widerrufsbelehrung.',
};
export function fehlerIn(f: KaufFelter, agb: boolean): keyof typeof FEHLER | null {
  const t = (k: keyof KaufFelter) => f[k].trim();
  if (t('navn').length < 2) return 'navn';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t('email')) || t('email').length > 200) return 'email';
  if (!/^\+?[0-9 ]{7,22}$/.test(t('telefon').replace(/[()/-]/g, ' ').replace(/\s+/g, ' ').trim())) return 'telefon';
  if (!/\d/.test(t('gade'))) return 'gade';
  if (!/^\d{5}$/.test(t('postnr')) || Number(t('postnr')) < 1001) return 'postnr';
  if (!t('by')) return 'by';
  return agb ? null : 'agb';
}
export const kropAf = (spind: string, gesamt: number, f: KaufFelter, website: string) => ({
  handling: 'checkout_de', spind, forventet: gesamt, website,
  kundeinfo: { navn: f.navn.trim(), email: f.email.trim(), telefon: f.telefon.trim(), adresse: { gade: f.gade.trim(), postnr: f.postnr.trim(), by: f.by.trim() }, besked: f.besked.trim(), agb: true },
});
/** Serverens fejlkode i ord. */
export const svarTekst = (kode: string | undefined) => ({
  lukket: 'Der Kauf auf dieser Seite ist gerade nicht möglich. Senden Sie uns eine Anfrage, dann melden wir uns.',
  pris_aendret: 'Der Preis hat sich gerade geändert. Bitte laden Sie die Seite neu.',
  fragt: 'Für diese Postleitzahl berechnen wir die Lieferung einzeln. Senden Sie uns eine Anfrage.',
  email: FEHLER.email, plz: FEHLER.postnr, agb: FEHLER.agb,
}[kode ?? ''] ?? 'Das hat nicht geklappt. Es wurde nichts bezahlt. Versuchen Sie es noch einmal, oder schreiben Sie uns.');
