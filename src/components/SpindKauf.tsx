// Købet på /de/standardspinde/ for private: adressen, varen og prisen samlet lige over knappen (§ 312j BGB), så videre til Stripe,
// hvor kunden betaler med kort eller PayPal. Serveren regner prisen igen og afviser, hvis den ikke er den, der står her.
import { useEffect, useRef, useState } from 'react';
import { funktionFetch } from '../lib/api';
import { FEHLER, TOM, angebotOrt, fehlerIn, kropAf, svarTekst, type KaufFelter } from '../lib/kauf-de';

type Props = { id: string; titel: string; preis: number; lieferung: number; mwst: number; masse: string; farbe: string; versand: string; base: string };
const eur = (n: number) => `${n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

export default function SpindKauf({ id, titel, preis, lieferung, mwst, masse, farbe, versand, base }: Props) {
  const [f, setF] = useState<KaufFelter>(TOM), [agb, setAgb] = useState(false), [website, setWebsite] = useState('');
  const [fejl, setFejl] = useState<keyof typeof FEHLER | null>(null), [besked, setBesked] = useState(''), [sender, setSender] = useState(false);
  const form = useRef<HTMLFormElement>(null), gesamt = preis + lieferung, insel = angebotOrt(f.postnr);
  useEffect(() => { if (new URLSearchParams(location.search).has('abbruch')) setBesked('Sie haben die Zahlung abgebrochen. Es wurde nichts bezahlt.'); }, []);

  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setBesked('');
    const x = fehlerIn(f, agb); setFejl(x);
    if (x) { form.current?.querySelector<HTMLInputElement>(`[name="${x}"]`)?.focus(); return; }
    if (insel) return;
    setSender(true);
    try {
      const { res } = await funktionFetch('designer-ordre', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(kropAf(id, gesamt, f, website)) });
      const d = await res.json().catch(() => null);
      if (res.ok && typeof d?.url === 'string' && d.url.startsWith('https://checkout.stripe.com/')) { location.href = d.url; return; }
      setBesked(svarTekst(d?.error));
    } catch { setBesked(svarTekst(undefined)); }
    setSender(false);
  };
  const felt = (k: Exclude<keyof KaufFelter, 'besked'>, label: string, type: string, auto: string, max: number, klasse = '') => (
    <div className={`sk-felt ${klasse}`}>
      <label htmlFor={`sk-${k}`}>{label}</label>
      <input id={`sk-${k}`} name={k} type={type} autoComplete={auto} maxLength={max} inputMode={k === 'postnr' ? 'numeric' : undefined} value={f[k]} aria-invalid={fejl === k} aria-describedby={fejl === k ? `sk-${k}-f` : undefined}
        onChange={(e) => { setF({ ...f, [k]: e.target.value }); if (fejl === k) setFejl(null); }} />
      {fejl === k && <p id={`sk-${k}-f`} className="sk-fejl" role="alert">{FEHLER[k]}</p>}
    </div>
  );
  return (
    <form className="sk" ref={form} onSubmit={send} noValidate>
      <h3>Lieferadresse in Deutschland</h3>
      <div className="sk-grid">
        {felt('navn', 'Vor- und Nachname', 'text', 'name', 100, 'hel')}
        {felt('gade', 'Straße und Hausnummer', 'text', 'street-address', 120, 'hel')}
        {felt('postnr', 'Postleitzahl', 'text', 'postal-code', 5)}{felt('by', 'Ort', 'text', 'address-level2', 60)}
        {felt('email', 'E-Mail', 'email', 'email', 200)}{felt('telefon', 'Telefon', 'tel', 'tel', 24)}
        <div className="sk-felt hel"><label htmlFor="sk-besked">Hinweis zur Lieferung (freiwillig)</label><textarea id="sk-besked" name="besked" rows={2} maxLength={1000} value={f.besked} onChange={(e) => setF({ ...f, besked: e.target.value })} /></div>
        <input className="sk-hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      {insel && <p className="sk-fejl" role="alert">Nach {insel} berechnen wir die Lieferung einzeln. <a href="#anfrage">Senden Sie uns eine Anfrage</a>.</p>}
      <label className="sk-agb"><input type="checkbox" name="agb" checked={agb} onChange={(e) => { setAgb(e.target.checked); if (fejl === 'agb') setFejl(null); }} aria-invalid={fejl === 'agb'} />
        <span>Ich habe die <a href={`${base}de/agb/`} target="_blank">AGB</a> und die <a href={`${base}de/widerruf/`} target="_blank">Widerrufsbelehrung</a> gelesen und bin mit den AGB einverstanden.</span></label>
      {fejl === 'agb' && <p className="sk-fejl" role="alert">{FEHLER.agb}</p>}
      <div className="sk-sum">
        <h3>Ihre Bestellung</h3>
        <p><strong>{titel}</strong><br />{masse}. {farbe}. Fertig montiert, mit Schlüsselschloss.</p>
        <table><tbody>
          <tr><td>1 Spind</td><td>{eur(preis)}</td></tr>
          <tr><td>Lieferung bis Bordsteinkante</td><td>{eur(lieferung)}</td></tr>
          <tr className="tot"><td>Gesamt inkl. {Math.round(mwst * 100)} % MwSt.</td><td>{eur(gesamt)}</td></tr>
        </tbody></table>
        <p className="sk-note">Versand voraussichtlich um den {versand}. Sie haben 14 Tage Widerrufsrecht ab Lieferung.</p>
        <button type="submit" className="btn btn-primary" disabled={sender || !!insel}>{sender ? 'Einen Moment…' : 'Zahlungspflichtig bestellen'}</button>
        <p className="sk-note">Sie bezahlen im nächsten Schritt bei unserem Zahlungsdienstleister Stripe.</p>
        {besked && <p className="sk-fejl" role="alert">{besked}</p>}
      </div>
    </form>
  );
}
