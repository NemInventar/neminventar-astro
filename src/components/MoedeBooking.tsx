import { useEffect, useState } from 'react';
import { funktionFetch } from '../lib/api';

// 15 minutter på Teams, booket på takkesiden (09-12-2026). Joachim 08-12: "når de har sendt tegningerne skal vi prøve at få
// dem til at booke et 15 minutters møde". contact-form v15 giver en engangsnøgle (svaret `moede`), når henvendelsen er blevet
// et lead; edge-funktionen moede-booking finder de ledige tider (Joachim og Milot, kl. 9-21 alle dage, 7 datoer frem,
// tidligst 3 timer frem) og lægger mødet i kalenderen hos den ledige. Kan tiderne ikke hentes, vises boksen slet ikke:
// takketeksten over den står alene, som før.
type Lang = 'da' | 'en' | 'de' | 'sv' | 'nb';
type Dag = { dato: string; tider: { start: string; tid: string }[] };
type Fase = 'henter' | 'vaelg' | 'booker' | 'booket' | 'skjult';

const LOCALE: Record<Lang, string> = { da: 'da-DK', en: 'en-GB', de: 'de-DE', sv: 'sv-SE', nb: 'nb-NO' };
const TXT = {
  da: {
    h: 'Book 15 minutter på Teams', p: 'Så gennemgår vi projektet sammen og aftaler, hvad der skal ske. Vælg et tidspunkt.', tz: '',
    henter: 'Henter ledige tider…', idag: 'I dag', imorgen: 'I morgen', idagL: 'i dag', imorgenL: 'i morgen', booker: 'Booker…',
    book: (dag: string, tid: string) => `Book ${dag} kl. ${tid}`,
    booket: (dag: string, tid: string, hos: string) => `Mødet er booket ${dag} kl. ${tid} med ${hos}.`,
    invitation: (email: string) => `Invitationen med linket til Teams er sendt til ${email}.`,
    fejl: 'Mødet kunne ikke bookes. Ring på +45 42 42 26 84.', optaget: 'Tiden er netop blevet taget. Vælg en anden.',
    dageAria: 'Vælg dag', tiderAria: 'Vælg tidspunkt',
    pEnt: 'Så går vi tilbudslisten igennem sammen, post for post, og finder det, der skal afklares. Vælg et tidspunkt.',
  },
  en: {
    h: 'Book 15 minutes on Teams', p: 'We will go through the project together and agree on the next steps. Choose a time.', tz: 'Times are Danish time (CET).',
    henter: 'Loading available times…', idag: 'Today', imorgen: 'Tomorrow', idagL: 'today', imorgenL: 'tomorrow', booker: 'Booking…',
    book: (dag: string, tid: string) => `Book ${dag} at ${tid}`,
    booket: (dag: string, tid: string, hos: string) => `The meeting is booked for ${dag} at ${tid} with ${hos}.`,
    invitation: (email: string) => `The invitation with the Teams link has been sent to ${email}.`,
    fejl: 'The meeting could not be booked. Please call +45 42 42 26 84.', optaget: 'That time was just taken. Please choose another.',
    dageAria: 'Choose a day', tiderAria: 'Choose a time',
    pEnt: 'We will go through the bill of quantities together, item by item, and find what needs to be clarified. Choose a time.',
  },
  de: {
    h: '15 Minuten auf Teams buchen', p: 'Wir gehen das Projekt gemeinsam durch und besprechen die nächsten Schritte. Wählen Sie einen Termin.', tz: 'Zeiten in dänischer Zeit (MEZ).',
    henter: 'Freie Termine werden geladen…', idag: 'Heute', imorgen: 'Morgen', idagL: 'Heute', imorgenL: 'Morgen', booker: 'Wird gebucht…',
    book: (dag: string, tid: string) => `${dag} um ${tid} Uhr buchen`,
    booket: (dag: string, tid: string, hos: string) => `Der Termin ist gebucht: ${dag} um ${tid} Uhr mit ${hos}.`,
    invitation: (email: string) => `Die Einladung mit dem Teams-Link wurde an ${email} gesendet.`,
    fejl: 'Der Termin konnte nicht gebucht werden. Bitte rufen Sie +45 42 42 26 84 an.', optaget: 'Dieser Termin wurde gerade vergeben. Bitte wählen Sie einen anderen.',
    dageAria: 'Tag wählen', tiderAria: 'Uhrzeit wählen',
  },
  sv: {
    h: 'Boka 15 minuter på Teams', p: 'Då går vi igenom projektet tillsammans och bestämmer nästa steg. Mötet hålls på danska eller engelska. Välj en tid.', tz: '',
    henter: 'Hämtar lediga tider…', idag: 'I dag', imorgen: 'I morgon', idagL: 'i dag', imorgenL: 'i morgon', booker: 'Bokar…',
    book: (dag: string, tid: string) => `Boka ${dag} kl. ${tid}`,
    booket: (dag: string, tid: string, hos: string) => `Mötet är bokat till ${dag} kl. ${tid} med ${hos}.`,
    invitation: (email: string) => `Inbjudan med länken till Teams har skickats till ${email}.`,
    fejl: 'Mötet kunde inte bokas. Ring +45 42 42 26 84.', optaget: 'Tiden har precis blivit bokad. Välj en annan.',
    dageAria: 'Välj dag', tiderAria: 'Välj tid',
  },
  nb: {
    h: 'Book 15 minutter på Teams', p: 'Da går vi gjennom prosjektet sammen og blir enige om neste steg. Møtet holdes på dansk eller engelsk. Velg et tidspunkt.', tz: '',
    henter: 'Henter ledige tider…', idag: 'I dag', imorgen: 'I morgen', idagL: 'i dag', imorgenL: 'i morgen', booker: 'Booker…',
    book: (dag: string, tid: string) => `Book ${dag} kl. ${tid}`,
    booket: (dag: string, tid: string, hos: string) => `Møtet er booket ${dag} kl. ${tid} med ${hos}.`,
    invitation: (email: string) => `Invitasjonen med lenken til Teams er sendt til ${email}.`,
    fejl: 'Møtet kunne ikke bookes. Ring +45 42 42 26 84.', optaget: 'Tidspunktet ble nettopp opptatt. Velg et annet.',
    dageAria: 'Velg dag', tiderAria: 'Velg tidspunkt',
  },
};

// Datoen i dansk tid (funktionen regner i Europe/Copenhagen), uanset hvor besøgeren sidder.
const iDag = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Copenhagen', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const somDato = (dato: string) => { const [y, m, d] = dato.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const kortDag = (dato: string, lang: Lang) =>
  new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'short', day: 'numeric', month: lang === 'en' ? 'short' : 'numeric', timeZone: 'UTC' }).format(somDato(dato));
const langDag = (dato: string, lang: Lang) =>
  new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(somDato(dato));
// Dansk skriver klokkeslæt med punktum (14.00)
const visTid = (tid: string, lang: Lang) => (lang === 'da' || lang === 'sv' || lang === 'nb' ? tid.replace(':', '.') : tid);

async function kald(body: Record<string, unknown>): Promise<{ status: number; data: any }> {
  const { res } = await funktionFetch('moede-booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

// rolle: en entreprenør får tilbudt at gå tilbudslisten igennem på mødet (dansk og engelsk). Alle andre ser teksten som før.
export default function MoedeBooking({ token, email, lang = 'da', rolle = '' }: { token: string; email: string; lang?: Lang; rolle?: string }) {
  const T = TXT[lang];
  const intro = rolle === 'entreprenoer' && 'pEnt' in T ? T.pEnt : T.p;
  const [fase, setFase] = useState<Fase>('henter');
  const [dage, setDage] = useState<Dag[]>([]);
  const [dagI, setDagI] = useState(0);
  const [valgt, setValgt] = useState<{ start: string; tid: string; dato: string } | null>(null);
  const [besked, setBesked] = useState('');
  const [hos, setHos] = useState('');

  async function hent(beholdDato?: string) {
    try {
      const { status, data } = await kald({ action: 'ledige', token });
      const d: Dag[] = Array.isArray(data?.dage) ? data.dage : [];
      if (status !== 200 || !data?.success || !d.length) { setFase('skjult'); return; }
      setDage(d);
      const i = beholdDato ? d.findIndex((x) => x.dato === beholdDato) : -1;
      setDagI(i >= 0 ? i : 0);
      setFase('vaelg');
    } catch { setFase('skjult'); }
  }
  useEffect(() => { hent(); }, [token]);

  async function book() {
    if (!valgt || fase === 'booker') return;
    setFase('booker');
    setBesked('');
    try {
      const { status, data } = await kald({ action: 'book', token, start: valgt.start, lang });
      if (status === 200 && data?.success) {
        setHos(String(data.hos ?? ''));
        setFase('booket');
        try { window.plausible?.('Møde booket', { props: { sprog: lang, ...(rolle ? { rolle } : {}) } }); } catch { /* statistik er valgfri */ }
        return;
      }
      if (data?.kode === 'optaget' || data?.kode === 'ugyldig') {
        setBesked(T.optaget);
        setValgt(null);
        await hent(valgt.dato);
        return;
      }
      setBesked(T.fejl);
      setFase('vaelg');
    } catch {
      setBesked(T.fejl);
      setFase('vaelg');
    }
  }

  if (fase === 'skjult') return null;
  if (fase === 'henter') return <div className="moede" aria-busy="true"><p className="moede-p">{T.henter}</p></div>;

  if (fase === 'booket' && valgt) {
    return (
      <div className="moede moede-ok" role="status">
        <h4>{T.booket(langDag(valgt.dato, lang), visTid(valgt.tid, lang), hos)}</h4>
        <p className="moede-p">{T.invitation(email)}</p>
      </div>
    );
  }

  const idag = iDag(Date.now());
  const imorgen = iDag(Date.now() + 86_400_000);
  const dagNavn = (dato: string) => (dato === idag ? T.idag : dato === imorgen ? T.imorgen : kortDag(dato, lang));
  const knapDag = (dato: string) => (dato === idag ? T.idagL : dato === imorgen ? T.imorgenL : kortDag(dato, lang));
  const dag = dage[dagI];
  return (
    <div className="moede">
      <h4>{T.h}</h4>
      <p className="moede-p">{intro}{T.tz ? ` ${T.tz}` : ''}</p>
      <div className="moede-dage" role="group" aria-label={T.dageAria}>
        {dage.map((d, i) => (
          <button key={d.dato} type="button" className={`moede-dag${i === dagI ? ' on' : ''}`} aria-pressed={i === dagI}
            onClick={() => { setDagI(i); setValgt(null); setBesked(''); }}>{dagNavn(d.dato)}</button>
        ))}
      </div>
      <div className="moede-tider" role="group" aria-label={T.tiderAria}>
        {dag?.tider.map((t) => (
          <button key={t.start} type="button" className={`moede-tid${valgt?.start === t.start ? ' on' : ''}`} aria-pressed={valgt?.start === t.start}
            onClick={() => { setValgt({ ...t, dato: dag.dato }); setBesked(''); }}>{visTid(t.tid, lang)}</button>
        ))}
      </div>
      {besked && <p className="form-msg err" role="alert">{besked}</p>}
      {valgt && (
        <button type="button" className="btn btn-primary moede-book" onClick={book} disabled={fase === 'booker'}>
          {fase === 'booker' ? T.booker : T.book(knapDag(valgt.dato), visTid(valgt.tid, lang))}
        </button>
      )}
    </div>
  );
}
