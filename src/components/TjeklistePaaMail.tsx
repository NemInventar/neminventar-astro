import { useState } from 'react';
import MoedeBooking from './MoedeBooking';
import { funktionFetch } from '../lib/api';
import { hentKilde } from '../lib/kilde';

// "Få tjeklisten på mail": navn og e-mail er nok. Går til contact-form som spor 'tjekliste' (v24), der sender tjeklisten på
// sidens sprog og laver et lead som for enhver anden henvendelse. Samme opbygning og stil (.om) som OverslagPaaMail.
// Funktionen skal være udgivet før siden: en ældre udgave læser sporet som en almindelig besked og sender den almindelige kvittering.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TXT = {
  da: {
    navn: 'Navn', firma: 'Virksomhed', valgfrit: '(valgfrit)', knap: 'Send tjeklisten til mig', sender: 'Sender…',
    fejlNavn: 'Skriv dit navn.', fejlMail: 'Skriv en gyldig e-mail.', fejl: 'Tjeklisten kunne ikke sendes. Prøv igen, eller ring på +45 42 42 26 84.',
    ok: (m: string) => `Tjeklisten er sendt til ${m}.`, okP: 'Har I materialet klar, så send det som svar på mailen.',
    besked: 'Vil gerne have tjeklisten på mail.', fod: 'Vi bruger oplysningerne til at sende tjeklisten og kontakte dig om den. Se vores', priv: 'privatlivspolitik', privHref: 'privatlivspolitik',
  },
  en: {
    navn: 'Name', firma: 'Company', valgfrit: '(optional)', knap: 'Send me the checklist', sender: 'Sending…',
    fejlNavn: 'Please enter your name.', fejlMail: 'Please enter a valid email address.', fejl: 'The checklist could not be sent. Try again, or call +45 42 42 26 84.',
    ok: (m: string) => `The checklist has been sent to ${m}.`, okP: 'If you have the material ready, send it in reply to the email.',
    besked: 'Would like the checklist by email.', fod: 'We use your details to send the checklist and to contact you about it. See our', priv: 'privacy policy', privHref: 'en/privacy/',
  },
};

export default function TjeklistePaaMail({ lang = 'da' }: { lang?: 'da' | 'en' }) {
  const T = TXT[lang];
  const [f, setF] = useState({ name: '', company: '', email: '', hp: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'ok' | 'error'>('idle');
  const [fejl, setFejl] = useState('');
  const [moede, setMoede] = useState('');
  const saet = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (status === 'sending') return;
    if (!f.name.trim()) { setStatus('error'); setFejl(T.fejlNavn); return; }
    if (!EMAIL_RE.test(f.email.trim())) { setStatus('error'); setFejl(T.fejlMail); return; }
    setStatus('sending');
    setFejl('');
    try {
      const { res } = await funktionFetch('contact-form', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: f.name.trim(), company: f.company.trim(), email: f.email.trim(), hp: f.hp, message: T.besked,
          // ms tælles fra sidens start, ikke fra feltet kom til syne: med autoudfyld sender et menneske på under de 3 sekunder,
          // hvor funktionen regner afsenderen for en robot og svarer ok uden at sende noget.
          side: location.pathname, spor: 'tjekliste', ...hentKilde(), ms: Math.round(performance.now()),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.success) throw new Error();
      if (typeof d.moede === 'string' && /^[a-f0-9]{32}$/.test(d.moede)) setMoede(d.moede);
      setStatus('ok');
      try { window.plausible?.('Tjekliste sendt', { props: { sprog: lang } }); } catch { /* statistik er valgfri */ }
    } catch {
      setStatus('error');
      setFejl(T.fejl);
    }
  }

  if (status === 'ok') {
    return (
      <div className="om om-ok" role="status">
        <p className="om-h">{T.ok(f.email.trim())}</p>
        <p className="om-p">{T.okP}</p>
        {moede && <MoedeBooking token={moede} email={f.email.trim()} lang={lang} />}
      </div>
    );
  }
  return (
    <form className="om om-form" onSubmit={send} noValidate style={{ borderTop: 0, margin: 0, padding: 0 }}>
      <div className="field">
        <label htmlFor="tj-navn">{T.navn}</label>
        <input id="tj-navn" type="text" autoComplete="name" value={f.name} onChange={saet('name')} required />
      </div>
      <div className="field">
        <label htmlFor="tj-email">E-mail</label>
        <input id="tj-email" type="email" inputMode="email" autoComplete="email" value={f.email} onChange={saet('email')} required />
      </div>
      <div className="field">
        <label htmlFor="tj-firma">{T.firma} <span className="valgfrit">{T.valgfrit}</span></label>
        <input id="tj-firma" type="text" autoComplete="organization" value={f.company} onChange={saet('company')} />
      </div>
      {/* Honeypot: usynligt for mennesker, bots udfylder det og afvises server-side */}
      <input type="text" name="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.hp} onChange={saet('hp')}
        style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }} />
      <button type="submit" className="btn btn-primary" disabled={status === 'sending'}>{status === 'sending' ? T.sender : T.knap}</button>
      {status === 'error' && <p className="form-msg err" role="alert">{fejl}</p>}
      <p className="om-fod">{T.fod} <a href={`${import.meta.env.BASE_URL}${T.privHref}`}>{T.priv}</a>.</p>
    </form>
  );
}
