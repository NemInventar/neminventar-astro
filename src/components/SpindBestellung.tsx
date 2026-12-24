// Bestillingen på /de/standardspinde/: kunden vælger PayPal eller faktura, og valget står øverst i beskeden og i leadets
// konfiguration. Det er en forespørgsel, ikke et køb: aftalen er først indgået, når vi har bekræftet pris, levering og moms.
import { useState } from 'react';
import ContactForm from './ContactForm';

const ZAHLUNG = {
  paypal: ['PayPal', 'Sie erhalten mit der Bestätigung einen Zahlungslink.'],
  rechnung: ['Rechnung', 'Sie erhalten die Rechnung per E-Mail.'],
} as const;
type Zahlung = keyof typeof ZAHLUNG;

export default function SpindBestellung({ id, titel, preis, lieferung }: { id: string; titel: string; preis: string; lieferung: string }) {
  const [zahlung, setZahlung] = useState<Zahlung>('paypal');
  const besked = `Bestellanfrage: ${titel} (NI-${id})\nPreis pro Stück: ${preis} € netto\nLieferung bis Bordsteinkante: ${lieferung} € netto für einen Spind\nZahlung: ${ZAHLUNG[zahlung][0]}\nStückzahl: 1\nLieferadresse: \nUSt-IdNr. (falls vorhanden): `;
  return (
    <div>
      <fieldset className="sb-zahlung">
        <legend>Wie möchten Sie bezahlen?</legend>
        {(Object.keys(ZAHLUNG) as Zahlung[]).map((z) => (
          <label key={z} className={zahlung === z ? 'on' : ''}>
            <input type="radio" name="zahlung" value={z} checked={zahlung === z} onChange={() => setZahlung(z)} />
            <span><b>{ZAHLUNG[z][0]}</b><small>{ZAHLUNG[z][1]}</small></span>
          </label>
        ))}
      </fieldset>
      <ContactForm lang="de" spor="variant" besked={besked} konfiguration={{ type: 'standardspind', id, zahlung, sprog: 'de' }} />
    </div>
  );
}
