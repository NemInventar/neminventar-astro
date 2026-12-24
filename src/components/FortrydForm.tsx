// "Fortryd aftale" i to trin: oplysningerne, så "Bekræft fortrydelse". Intet er sendt før trin 2. Oplysningerne går til edge
// function fortrydelse via api.neminventar.dk og gemmes ikke i browseren.
import { useEffect, useRef, useState } from 'react';
import { funktionFetch } from '../lib/api';
import { TEKST, erklaering, fejlI, type Felter, type Sprog } from '../lib/fortryd';

const POST = 'kontakt@neminventar.dk';
type Svar = { ref: string; tidspunkt: string; kvittering: boolean };

export default function FortrydForm({ sprog = 'da' }: { sprog?: Sprog }) {
  const T = TEKST[sprog];
  const [f, setF] = useState<Felter>({ navn: '', aftale: '', email: '', del: '' });
  const [trin, setTrin] = useState<'felter' | 'tjek' | 'tak'>('felter');
  const [fejl, setFejl] = useState<keyof Felter | null>(null);
  const [nede, setNede] = useState(false), [sender, setSender] = useState(false), [svar, setSvar] = useState<Svar | null>(null);
  const forsoeg = useRef(''), top = useRef<HTMLHeadingElement>(null), boks = useRef<HTMLDivElement>(null);
  // linket i en mail kan have ordrenummeret med: /fortryd/?ordre=NI-A1B2C3D4
  useEffect(() => { const o = new URLSearchParams(location.search).get('ordre'); if (o && /^[\w -]{4,40}$/.test(o)) setF((x) => ({ ...x, aftale: o })); }, []);
  useEffect(() => { if (trin !== 'felter') top.current?.focus(); }, [trin]);
  const ren: Felter = { navn: f.navn.trim(), aftale: f.aftale.trim(), email: f.email.trim(), del: f.del.trim() };

  const videre = (e: React.FormEvent) => {
    e.preventDefault();
    const x = fejlI(ren); setFejl(x); setNede(false);
    if (x) { boks.current?.querySelector<HTMLInputElement>(`[name="${x}"]`)?.focus(); return; }
    forsoeg.current = crypto.randomUUID(); setTrin('tjek');
  };
  const bekraeft = async () => {
    setSender(true); setNede(false);
    try {
      const { res } = await funktionFetch('fortrydelse', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sprog, ...ren, forsoeg: forsoeg.current, bekraeftet: true }) });
      const d = await res.json().catch(() => null);
      if (!res.ok || !d?.ok) throw new Error(String(res.status));
      setSvar(d); setTrin('tak');
    } catch { setNede(true); } finally { setSender(false); }
  };
  const felt = (k: keyof Felter, type: string, auto: string, max: number, hj?: string) => (
    <div className="fo-felt">
      <label htmlFor={`fo-${k}`}>{T[k]}</label>
      <input id={`fo-${k}`} name={k} type={type} autoComplete={auto} maxLength={max} value={f[k]} aria-invalid={fejl === k} aria-describedby={`fo-${k}-hj`}
        onChange={(e) => { setF({ ...f, [k]: e.target.value }); if (fejl === k) setFejl(null); }} />
      <p id={`fo-${k}-hj`} className={fejl === k ? 'fo-fejl' : 'fo-hj'} role={fejl === k ? 'alert' : undefined}>{fejl === k ? T.fejl[k] : hj}</p>
    </div>
  );
  return (
    <div className="fo" ref={boks}>
      {trin === 'felter' && <form onSubmit={videre} noValidate>
        {felt('navn', 'text', 'name', 100)}{felt('aftale', 'text', 'off', 120, T.aftaleHj)}{felt('email', 'email', 'email', 200)}{felt('del', 'text', 'off', 200)}
        <button type="submit" className="btn btn-primary">{T.videre} <span className="arr">→</span></button>
      </form>}
      {trin === 'tjek' && <div>
        <h2 ref={top} tabIndex={-1}>{T.tjekH}</h2>
        <blockquote>{erklaering(ren, sprog)}</blockquote>
        <p>{T.tjek} <strong>{ren.email}</strong>.</p>
        {nede && <p className="fo-fejl" role="alert">{T.nede} <a href={`mailto:${POST}?subject=${encodeURIComponent(T.videre)}&body=${encodeURIComponent(erklaering(ren, sprog))}`}>{POST}</a>. {T.nede2}</p>}
        <div className="fo-knapper">
          <button type="button" className="btn btn-primary" onClick={bekraeft} disabled={sender}>{sender ? T.sender : T.bekraeft}</button>
          <button type="button" className="btn btn-ghost" onClick={() => setTrin('felter')} disabled={sender}>{T.tilbage}</button>
        </div>
      </div>}
      {trin === 'tak' && svar && <div>
        <h2 ref={top} tabIndex={-1}>{T.takH}</h2>
        <p><strong>{T.tak(svar.tidspunkt, svar.ref)}</strong></p>
        <blockquote>{erklaering(ren, sprog)}</blockquote>
        <p>{svar.kvittering ? <>{T.kvit} <strong>{ren.email}</strong>.</> : T.kvitNej} {T.saa}</p>
      </div>}
    </div>
  );
}
