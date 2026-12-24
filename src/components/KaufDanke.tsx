// Takkesiden efter Stripe: spørger serveren om ordrens status (kun med nøglen fra adressen), til betalingen er meldt.
import { useEffect, useState } from 'react';
import { funktionFetch } from '../lib/api';

type D = { ok?: boolean; status?: string; ref?: string; inkl?: number };
export default function KaufDanke() {
  const [d, setD] = useState<D | null>(null), [slut, setSlut] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(location.search), o = q.get('ordre') ?? '', n = q.get('n') ?? '';
    if (!/^[0-9a-f-]{36}$/i.test(o) || !/^[0-9a-f]{32}$/.test(n)) { setSlut(true); return; }
    let gange = 0, t: ReturnType<typeof setTimeout>;
    const spoerg = async () => {
      let x: D | null = null;
      try { const { res } = await funktionFetch('designer-ordre', { cache: 'no-store' }, undefined, undefined, `?ordre=${o}&n=${n}`); x = await res.json(); } catch { /* prøv igen */ }
      if (x) setD(x);
      if (x?.ok === false || ['betalt', 'udloebet', 'fejlede', 'annulleret'].includes(x?.status ?? '') || ++gange >= 30) { setSlut(true); return; }
      t = setTimeout(spoerg, 2000);
    };
    spoerg();
    return () => clearTimeout(t);
  }, []);
  const betalt = d?.status === 'betalt';
  return (
    <div className="kd" role="status">
      <h1>{betalt ? 'Vielen Dank für Ihre Bestellung' : slut ? 'Ihre Bestellung' : 'Wir prüfen Ihre Zahlung'}</h1>
      {d?.ref && <p><strong>Bestellung {d.ref}{d.inkl != null ? ` · ${d.inkl.toLocaleString('de-DE', { minimumFractionDigits: 2 })} € inkl. MwSt.` : ''}</strong></p>}
      <p>{betalt ? 'Ihre Zahlung ist eingegangen. Die Bestellbestätigung kommt per E-Mail, und wir melden uns innerhalb eines Arbeitstags mit der Lieferwoche.'
        : !slut ? 'Einen Moment bitte.'
        : ['udloebet', 'fejlede', 'annulleret'].includes(d?.status ?? '') ? 'Die Zahlung wurde nicht abgeschlossen. Sie können den Spind noch einmal bestellen.'
        : 'Wir haben noch keine Bestätigung der Zahlung. Sobald sie da ist, bekommen Sie eine E-Mail. Fragen? Schreiben Sie an kontakt@neminventar.dk.'}</p>
    </div>
  );
}
