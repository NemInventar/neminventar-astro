import { useEffect, useRef, useState } from 'react';
import MoedeBooking from './MoedeBooking';
import NaesteSkridt from './NaesteSkridt';
import { funktionFetch } from '../lib/api';
import { hentKilde } from '../lib/kilde';

// "Få overslaget på mail" under en beregner (11-12-2026). Lead magnet: Joachim 10-12-2026 efter videoen om lead magnets,
// "Vi skal have mere af det på vores hjemmeside". Beregneren giver stadig sit resultat frit på siden; her kan man få det
// sendt med linket til designeren. Det går til contact-form som spor 'beregner' (v17): lead til Milot, mail til os, kopi med
// overslaget til kunden, og svaret har engangsnøglen til 15-minutters mødet (MoedeBooking), som er den næste handling.
// Rollen er videoens kvalificering: ét klik og ikke påkrævet. Værdierne skal matche ROLLER i contact-form/lead.ts.
// Beregneren melder sit overslag med hændelsen 'ni:overslag' ({ tekst, link } eller null, når der intet resultat er) og
// lægger det seneste på window.__niOverslag, så blokken også har det, når den hydreres efter første beregning.
export type Overslag = { tekst: string; link: string };
type Vindue = Window & { __niOverslag?: Overslag | null; plausible?: (e: string, o?: { props?: Record<string, string> }) => void };

const ROLLER: [string, string][] = [
  ['entreprenoer', 'Entreprenør'], ['bygherre', 'Bygherre'], ['arkitekt', 'Arkitekt / rådgiver'], ['andet', 'Andet'],
];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FEJL = 'Overslaget kunne ikke sendes. Prøv igen, eller ring på +45 42 42 26 84.';

export default function OverslagPaaMail() {
  const [overslag, setOverslag] = useState<Overslag | null>(null);
  const [aaben, setAaben] = useState(false);
  const [f, setF] = useState({ name: '', company: '', email: '', phone: '', hp: '' });
  const [rolle, setRolle] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'ok' | 'error'>('idle');
  const [fejl, setFejl] = useState('');
  const [moede, setMoede] = useState('');
  const t0 = useRef(Date.now());
  const navnRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const w = window as Vindue;
    setOverslag(w.__niOverslag ?? null);
    const lyt = (e: Event) => setOverslag((e as CustomEvent<Overslag | null>).detail ?? null);
    window.addEventListener('ni:overslag', lyt);
    return () => window.removeEventListener('ni:overslag', lyt);
  }, []);
  useEffect(() => { if (aaben) navnRef.current?.focus(); }, [aaben]);

  const saet = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!overslag || status === 'sending') return;
    if (!f.name.trim()) { setStatus('error'); setFejl('Skriv dit navn.'); return; }
    if (!EMAIL_RE.test(f.email.trim())) { setStatus('error'); setFejl('Skriv en gyldig e-mail.'); return; }
    setStatus('sending');
    setFejl('');
    try {
      const { res } = await funktionFetch('contact-form', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: f.name.trim(), company: f.company.trim(), email: f.email.trim(), phone: f.phone.trim(), hp: f.hp,
          message: overslag.tekst, permalink: overslag.link, side: location.pathname, spor: 'beregner',
          ...(rolle ? { kvalifikation: { rolle } } : {}), ...hentKilde(), ms: Date.now() - t0.current,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.success) throw new Error(d?.error || FEJL);
      if (typeof d.moede === 'string' && /^[a-f0-9]{32}$/.test(d.moede)) setMoede(d.moede);
      setStatus('ok');
      try { (window as Vindue).plausible?.('Henvendelse sendt', { props: { spor: 'beregner', kilde: 'ikke oplyst' } }); } catch { /* statistik er valgfri */ }
    } catch (err) {
      setStatus('error');
      setFejl((err instanceof Error && err.message) || FEJL);
    }
  }

  if (status === 'ok') {
    return (
      <div className="om om-ok" role="status">
        <p className="om-h">Overslaget er sendt til {f.email.trim()}.</p>
        <p className="om-p">Vi kontakter dig inden for én arbejdsdag.</p>
        <NaesteSkridt rolle={rolle} lang="da" />
        {moede && <MoedeBooking token={moede} email={f.email.trim()} lang="da" rolle={rolle} />}
      </div>
    );
  }

  if (!aaben) {
    return (
      <div className="om">
        <button type="button" className="btn btn-ghost om-aabn" disabled={!overslag} onClick={() => setAaben(true)}>
          Få overslaget på mail
        </button>
      </div>
    );
  }

  return (
    <form className="om om-form" onSubmit={send} noValidate>
      <p className="om-h">Få overslaget på mail</p>
      <p className="om-p">Med valgene, prisen og linket til væggen i designeren, så I kan bruge det i budgettet.</p>
      <div className="om-felter">
        <div className="field">
          <label htmlFor="om-navn">Navn</label>
          <input id="om-navn" ref={navnRef} type="text" autoComplete="name" value={f.name} onChange={saet('name')} required />
        </div>
        <div className="field">
          <label htmlFor="om-email">E-mail</label>
          <input id="om-email" type="email" inputMode="email" autoComplete="email" value={f.email} onChange={saet('email')} required />
        </div>
        <div className="field">
          <label htmlFor="om-tlf">Telefon <span className="valgfrit">(valgfrit)</span></label>
          <input id="om-tlf" type="tel" autoComplete="tel" value={f.phone} onChange={saet('phone')} />
        </div>
        <div className="field">
          <label htmlFor="om-firma">Virksomhed <span className="valgfrit">(valgfrit)</span></label>
          <input id="om-firma" type="text" autoComplete="organization" value={f.company} onChange={saet('company')} />
        </div>
      </div>
      <fieldset className="om-rolle">
        <legend>Hvad er din rolle? <span className="valgfrit">(valgfrit)</span></legend>
        <div className="valg-grid">
          {ROLLER.map(([v, t]) => (
            <button type="button" key={v} className={`valg${rolle === v ? ' on' : ''}`} aria-pressed={rolle === v}
              onClick={() => setRolle(rolle === v ? '' : v)}>{t}</button>
          ))}
        </div>
      </fieldset>
      {/* Honeypot: usynligt for mennesker, bots udfylder det og afvises server-side */}
      <input type="text" name="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.hp} onChange={saet('hp')}
        style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }} />
      <button type="submit" className="btn btn-primary" disabled={status === 'sending' || !overslag}>
        {status === 'sending' ? 'Sender…' : 'Send overslaget'}
      </button>
      {status === 'error' && <p className="form-msg err" role="alert">{fejl}</p>}
      <p className="om-fod">
        Oplysningerne bruges kun til at svare dig. Se vores <a href={`${import.meta.env.BASE_URL}privatlivspolitik`}>privatlivspolitik</a>.
      </p>
    </form>
  );
}
