import { useState } from 'react';
import { funktionFetch } from '../lib/api';
import { hentKilde } from '../lib/kilde';

// "Få tjeklisten på mail" (24-12-2026): én A4-side med det, der skal med i en forespørgsel. Bygget som OverslagPaaMail: samme
// edge function (contact-form, spor 'tjekliste', v19), samme honeypot og samme felter, men kun navn og e-mail. PDF'en ligger
// altid som et frit link ved siden af. Funktionen svarer `tjekliste_sendt: true`, når mailen er sendt; ellers (loftet pr.
// time, mistænkelig udfyldning, en ældre udgave af funktionen) siger vi det og giver linket, så ingen venter på en mail.
// ms tælles fra siden blev åbnet: to felter med autoudfyld kan tage under de 3 sekunder, der ellers regnes for en bot.
export type TjeklisteProps = { lang: 'da' | 'en'; titel: string; pdf: string; privatliv: string };
type Vindue = Window & { plausible?: (e: string, o?: { props?: Record<string, string> }) => void };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TEKST = {
  da: {
    h: 'Få tjeklisten på mail', side: 'Én side, klar til print.', navn: 'Navn', email: 'E-mail', knap: 'Send tjeklisten', sender: 'Sender…', hent: 'Hent den som PDF uden mail',
    intetNavn: 'Skriv et navn.', ugyldig: 'Skriv en gyldig e-mail.', fejl: 'Vi kunne ikke sende tjeklisten på mail. I kan hente den som PDF her på siden.',
    sendt: (m: string) => `Tjeklisten er sendt til ${m}.`, hentOk: 'Hent den også her som PDF',
    fod: ['Oplysningerne bruges kun til at sende tjeklisten og til at svare jer. I kommer ikke på en mailliste. Se vores ', 'privatlivspolitik'],
    besked: 'Tjekliste på mail (dansk)',
  },
  en: {
    h: 'Get the checklist by email', side: 'One page, ready to print.', navn: 'Name', email: 'Email', knap: 'Send the checklist', sender: 'Sending…', hent: 'Download the PDF without an email',
    intetNavn: 'Please enter your name.', ugyldig: 'Please enter a valid email address.', fejl: 'We could not send the checklist by email. You can download the PDF here on the page.',
    sendt: (m: string) => `The checklist has been sent to ${m}.`, hentOk: 'You can also download the PDF here',
    fod: ['Your details are used only to send the checklist and to reply to you. You will not be added to a mailing list. See our ', 'privacy policy'],
    besked: 'Tjekliste på mail (engelsk)',
  },
};

export default function TjeklistePaaMail({ lang, titel, pdf, privatliv }: TjeklisteProps) {
  const T = TEKST[lang];
  const [f, setF] = useState({ name: '', email: '', hp: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'ok' | 'error'>('idle');
  const [fejl, setFejl] = useState('');
  const saet = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (status === 'sending') return;
    if (!f.name.trim()) { setStatus('error'); setFejl(T.intetNavn); return; }
    if (!EMAIL_RE.test(f.email.trim())) { setStatus('error'); setFejl(T.ugyldig); return; }
    setStatus('sending');
    setFejl('');
    try {
      const { res } = await funktionFetch('contact-form', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: f.name.trim(), email: f.email.trim(), hp: f.hp, message: T.besked, sprog: lang,
          side: location.pathname, spor: 'tjekliste', ...hentKilde(), ms: Math.round(performance.now()),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || d?.tjekliste_sendt !== true) throw new Error('ikke sendt');
      setStatus('ok');
      try { (window as Vindue).plausible?.('Tjekliste sendt', { props: { side: location.pathname, sprog: lang } }); } catch { /* statistik er valgfri */ }
    } catch {
      setStatus('error');
      setFejl(T.fejl);
    }
  }

  const hent = (t: string) => <a className="tj-pdf" href={pdf} target="_blank" rel="noopener">{t}</a>;

  if (status === 'ok') {
    return (
      <div className="om tj" role="status">
        <p className="om-h">{T.sendt(f.email.trim())}</p>
        <p className="om-p tj-ok">{hent(T.hentOk)}</p>
      </div>
    );
  }

  return (
    <form className="om om-form tj" onSubmit={send} noValidate>
      <p className="om-h">{T.h}</p>
      <p className="om-p">{titel}. {T.side}</p>
      <div className="om-felter">
        <div className="field">
          <label htmlFor="tj-navn">{T.navn}</label>
          <input id="tj-navn" type="text" autoComplete="name" value={f.name} onChange={saet('name')} required />
        </div>
        <div className="field">
          <label htmlFor="tj-email">{T.email}</label>
          <input id="tj-email" type="email" inputMode="email" autoComplete="email" value={f.email} onChange={saet('email')} required />
        </div>
      </div>
      {/* Honeypot: usynligt for mennesker, bots udfylder det og afvises server-side */}
      <input type="text" name="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.hp} onChange={saet('hp')}
        style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }} />
      <div className="tj-knapper">
        <button type="submit" className="btn btn-primary" disabled={status === 'sending'}>{status === 'sending' ? T.sender : T.knap}</button>
        {hent(T.hent)}
      </div>
      {status === 'error' && <p className="form-msg err" role="alert">{fejl}</p>}
      <p className="om-fod">{T.fod[0]}<a href={privatliv}>{T.fod[1]}</a>.</p>
    </form>
  );
}
