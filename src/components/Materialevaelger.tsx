import { useEffect, useRef, useState } from 'react';
import { MATTEKST, SPOERGSMAAL, anbefal, billigere, kontaktParametre, levetidTekst, type Svar } from '../lib/materialevalg';
import { side } from '../lib/stier';

// Materialevælgeren: fire spørgsmål på én side, og forslaget kommer, når alle er besvaret. Ingenting sendes herfra;
// knappen åbner kontaktformularen med svarene udfyldt. Reglerne står i src/lib/materialevalg.ts.
const TXT = {
  da: { mangler: (n: number) => (n === 1 ? 'Svar på det sidste spørgsmål for at se forslaget.' : `Svar på ${n} spørgsmål mere for at se forslaget.`), forslag: 'Vores forslag', husk: 'Vær opmærksom på:', vand: 'Vi bruger ikke træ, hvor der er vand på gulv og inventar.', spar: 'Skal det koste mindre, så se på:', knap: 'Send svarene med en forespørgsel', note: 'Et møbel bygges ofte af flere materialer. Send tegningerne, så viser vi fordelingen på jeres eget.' },
  en: { mangler: (n: number) => (n === 1 ? 'Answer the last question to see the suggestion.' : `Answer ${n} more questions to see the suggestion.`), forslag: 'Our suggestion', husk: 'Please note:', vand: 'We do not use wood where there is water on the floor and the furniture.', spar: 'If it has to cost less, consider:', knap: 'Send the answers with an enquiry', note: 'Furniture is often built from several materials. Send the drawings, and we will show the split on yours.' },
};

export default function Materialevaelger({ lang = 'da' }: { lang?: 'da' | 'en' }) {
  const T = TXT[lang];
  const [svar, setSvar] = useState<Partial<Svar>>({});
  const mangler = SPOERGSMAAL[lang].filter((q) => !svar[q.felt]).length;
  const s = mangler ? null : (svar as Svar);
  const m = s && anbefal(s);
  const b = s && billigere(s);
  const talt = useRef(false);
  useEffect(() => {
    if (!m || talt.current) return;
    talt.current = true;
    try { window.plausible?.('Materialevælger', { props: { materiale: m, sprog: lang } }); } catch { /* statistik er valgfri */ }
  }, [m, lang]);
  return (
    <div className="mv">
      <div className="mv-spg">
        {SPOERGSMAAL[lang].map((q) => (
          <fieldset key={q.felt} className="trin-felt">
            <legend className="trin-q">{q.q}</legend>
            <div className="valg-grid">
              {q.valg.map((v) => (
                <button key={v.v} type="button" className={`valg${svar[q.felt] === v.v ? ' on' : ''}`} aria-pressed={svar[q.felt] === v.v}
                  onClick={() => setSvar((f) => ({ ...f, [q.felt]: v.v }))}>
                  {v.t}{v.s && <small>{v.s}</small>}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="mv-svar" aria-live="polite">
        {!s || !m ? <p className="mv-tom">{T.mangler(mangler)}</p> : (
          <>
            <span className="label">{T.forslag}</span>
            <h2>{MATTEKST[lang][m].navn}</h2>
            <p>{MATTEKST[lang][m].hvorfor} {levetidTekst(m, lang)}</p>
            <p><b>{T.husk}</b> {MATTEKST[lang][m].vaer}{s.rum === 'vand' && s.udtryk !== 'ensfarvet' ? ` ${T.vand}` : ''}</p>
            {b && <p><b>{T.spar}</b> {MATTEKST[lang][b].navn}. {MATTEKST[lang][b].vaer}</p>}
            <p className="mv-note">{T.note}</p>
            <a className="btn btn-primary" href={`${import.meta.env.BASE_URL}${side(lang, 'kontakt')}${lang === 'da' ? '/' : ''}${kontaktParametre(s, lang)}`}>
              {T.knap} <span className="arr">→</span>
            </a>
          </>
        )}
      </div>
    </div>
  );
}
