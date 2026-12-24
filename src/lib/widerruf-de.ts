// Fortrydelsesvejledningen til tyske private. SAMME tekst som i bestillingsbekræftelsen (ni-apps
// supabase/functions/designer-ordre/de.js); begge tests tjekker sha256 af den. UDKAST: bygger på mønsteret i Anlage 1 til
// Art. 246a § 1 EGBGB, og en tysk jurist skal holde den ord for ord mod den udgave, der gælder.
const HVEM = 'Nem Inventar ApS, Mågevej 73, st., DK-2400 København NV, Dänemark', TELEFON = '+45 42 42 26 84', SIDE = 'https://neminventar.dk/de/';
export const widerrufsbelehrung = (lieferung: number | null): string[] => [
  'Widerrufsbelehrung',
  'Widerrufsrecht\nSie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen. Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag, an dem Sie oder ein von Ihnen benannter Dritter, der nicht der Beförderer ist, die Waren in Besitz genommen haben bzw. hat.',
  `Um Ihr Widerrufsrecht auszuüben, müssen Sie uns (${HVEM}, Telefon ${TELEFON}, E-Mail kontakt@neminventar.dk) mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder eine E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist.`,
  `Sie können Ihr Widerrufsrecht auch online unter ${SIDE}vertrag-widerrufen/ ausüben. Wenn Sie diese Online-Funktion nutzen, übermitteln wir Ihnen unverzüglich auf einem dauerhaften Datenträger (z. B. per E-Mail) eine Eingangsbestätigung mit dem Inhalt der Widerrufserklärung sowie dem Datum und der Uhrzeit ihres Eingangs.`,
  'Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.',
  'Folgen des Widerrufs\nWenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, einschließlich der Lieferkosten (mit Ausnahme der zusätzlichen Kosten, die sich daraus ergeben, dass Sie eine andere Art der Lieferung als die von uns angebotene, günstigste Standardlieferung gewählt haben), unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.',
  `Wir holen die Waren ab. Sie tragen die unmittelbaren Kosten der Rücksendung der Waren${lieferung ? ` in Höhe von ${lieferung.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €` : '. Sie sind so hoch wie die Lieferkosten auf der Produktseite'}.`,
  'Sie müssen für einen etwaigen Wertverlust der Waren nur aufkommen, wenn dieser Wertverlust auf einen zur Prüfung der Beschaffenheit, Eigenschaften und Funktionsweise der Waren nicht notwendigen Umgang mit ihnen zurückzuführen ist.',
];
export const WIDERRUFSFORMULAR = [
  'Muster-Widerrufsformular',
  '(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)',
  `An ${HVEM}, kontakt@neminventar.dk:`,
  'Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*)',
  'Bestellt am (*)/erhalten am (*)\nName des/der Verbraucher(s)\nAnschrift des/der Verbraucher(s)\nUnterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)\nDatum',
  '(*) Unzutreffendes streichen.',
];
