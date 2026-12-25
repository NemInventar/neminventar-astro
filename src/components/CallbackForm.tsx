import { useState } from 'react';
import { hentKilde, sideMedKilde } from '../lib/kilde';
import { formularFetch } from '../lib/api';
import { meldOpkald } from '../lib/klikmaal';

// "Bestil et opkald" — poster til contact-form edge function med kind='opkald'.
// Funktionen opretter et lead i CRM, lægger en opgave på Milots huskeliste og giver ham besked
// på mail og Slack. Milot ringer tilbage (Joachim 30-09-2026).
// verify_jwt=false → ingen nøgle i klient-bundtet (honeypot + validering + dedup server-side).
// ref = den eksterne side, der sendte besøgeren hertil (document.referrer) → leadets lead_kanal.
// Bevidst INGEN sessionStorage/localStorage: sitet gemmer intet på besøgerens enhed (ingen cookie-banner).
// Kom de via en intern side, er ref tom → 'Ukendt', og Milot spørger i opkaldet.
// side = siden med annoncens utm_* og klik-id'er (sideMedKilde, 22-10-2026): så kan et opkald fra en annonce ses i leadet
// og i mailen ("Bestilt fra"), også uden et utm-felt i contact-form.
// Adressen vælges i src/lib/api.ts: supabase.co direkte, eller api.neminventar.dk, når API_AKTIV er sat.

type Status = 'idle' | 'sending' | 'ok' | 'error';

// lang: den engelske forsides "Send os materialet" (06-11-2026). Leadet og Milots besked er de samme.
// raekke: knappen vises som en række i landingssidens boks "Klar til at snakke?" (titel + forklaring) i stedet for en knap.
interface Props { defaultOpen?: boolean; label?: string; lang?: 'da' | 'en'; raekke?: { titel: string; tekst: string } }

const TEKST = {
  da: { mangler: 'Skriv dit navn og et telefonnummer, så ringer vi dig op.', fejl: 'Det lykkedes ikke at sende. Ring til os på +45 42 42 26 84.',
    tak: 'Tak, vi ringer dig op.', takTekst: 'Du hører fra os inden for en arbejdsdag. Haster det, så ring på +45 42 42 26 84.',
    titel: 'Bestil et opkald', lead: 'Skriv dit nummer, så ringer vi dig op og tager en snak om projektet.',
    navn: 'Navn *', telefon: 'Telefon *', firma: 'Virksomhed', hvad: 'Hvad drejer det sig om?', ph: 'Fx garderober til en skole, udbud i november',
    sender: 'Sender…', send: 'Ring mig op', note: 'Vi bruger kun dit nummer til at ringe dig op. Se vores', politik: 'privatlivspolitik' },
  en: { mangler: 'Enter your name and a phone number, and we will call you.', fejl: 'Sending failed. Call us on +45 42 42 26 84.',
    tak: 'Thank you, we will call you.', takTekst: 'You will hear from us within one working day. If it is urgent, call +45 42 42 26 84.',
    titel: 'Book a call', lead: 'Enter your number, and we will call you to talk about the project.',
    navn: 'Name *', telefon: 'Phone *', firma: 'Company', hvad: 'What is it about?', ph: 'E.g. wardrobes for a school, tender in November',
    sender: 'Sending…', send: 'Call me', note: 'We only use your number to call you. See our', politik: 'privacy policy' },
};
const POLITIK = { da: 'privatlivspolitik', en: 'en/privacy/' };

export default function CallbackForm({ defaultOpen = false, label, lang = 'da', raekke }: Props) {
  const t = TEKST[lang];
  label ??= t.titel;
  const [open, setOpen] = useState(defaultOpen);
  const [form, setForm] = useState({ name: '', company: '', phone: '', message: '', hp: '' });
  const [status, setStatus] = useState<Status>('idle');
  const [errMsg, setErrMsg] = useState('');

  const update = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || form.phone.replace(/\D/g, '').length < 8) {
      setStatus('error');
      setErrMsg(t.mangler);
      return;
    }
    setStatus('sending');
    setErrMsg('');
    const ref = hentKilde().referrer_host;
    try {
      const { res } = await formularFetch({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, kind: 'opkald', side: sideMedKilde(location.pathname, location.search), ref }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        setStatus('ok');
        const w = window as unknown as { plausible?: (e: string, o?: object) => void };
        w.plausible?.('Opkald', { props: { side: location.pathname } });
        if (!form.hp) void meldOpkald(location.search); // fra en annonce: tæller som "Bestil opkald" i Google Ads
      } else {
        throw new Error(data?.error || 'fejl');
      }
    } catch {
      setStatus('error');
      setErrMsg(t.fejl);
    }
  }

  if (!open) {
    if (raekke) return (
      <button type="button" className="lp-ref-raekke" onClick={() => setOpen(true)}>
        <b>{raekke.titel}</b><span>{raekke.tekst}</span>
      </button>
    );
    return (
      <button type="button" className="btn btn-ghost" onClick={() => setOpen(true)}>
        {label}
      </button>
    );
  }

  if (status === 'ok') {
    return (
      <div className="form callback-form">
        <div className="form-done">
          <h3>{t.tak}</h3>
          <p>{t.takTekst}</p>
        </div>
      </div>
    );
  }

  const sending = status === 'sending';
  return (
    <form className="form callback-form" id="opkald" onSubmit={submit} noValidate>
      <h3 className="callback-title">{t.titel}</h3>
      <p className="callback-lead">{t.lead}</p>
      {/* Honeypot — usynligt for mennesker; bots udfylder det og afvises server-side */}
      <input type="text" name="hp" tabIndex={-1} autoComplete="off" aria-hidden="true"
        value={form.hp} onChange={update}
        style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }} />
      <div className="row">
        <div className="field">
          <label htmlFor="cb-name">{t.navn}</label>
          <input id="cb-name" name="name" autoComplete="name" required value={form.name} onChange={update} disabled={sending} />
        </div>
        <div className="field">
          <label htmlFor="cb-phone">{t.telefon}</label>
          <input id="cb-phone" name="phone" type="tel" autoComplete="tel" required value={form.phone} onChange={update} disabled={sending} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="cb-company">{t.firma}</label>
        <input id="cb-company" name="company" autoComplete="organization" value={form.company} onChange={update} disabled={sending} />
      </div>
      <div className="field">
        <label htmlFor="cb-message">{t.hvad}</label>
        <input id="cb-message" name="message" value={form.message} onChange={update} disabled={sending}
          placeholder={t.ph} />
      </div>
      <button type="submit" className="btn btn-primary" disabled={sending}>
        {sending ? t.sender : t.send} <span className="arr">→</span>
      </button>
      {status === 'error' && <p className="form-msg err">{errMsg}</p>}
      <p className="callback-note">{t.note} <a href={`${import.meta.env.BASE_URL}${POLITIK[lang]}`}>{t.politik}</a>.</p>
    </form>
  );
}
