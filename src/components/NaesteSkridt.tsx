import { ARKITEKTARK, designerSprog, side } from '../lib/stier';

// Takkesidens næste skridt efter rollen (formularen og "Få overslaget på mail"; Joachim valgte det 12-12-2026).
// Arkitekt: IFC-fil og beskrivelsestekst i designeren. Bygherre: materialevælgeren. Entreprenør: tilbudslisten gennemgås på
// mødet, så dét står i mødeboksen selv (MoedeBooking). Andet eller intet svar: ingenting, takkesiden er som før.
// Linkene åbner i en ny fane, så mødeboksen under dem bliver stående.
const TXT = {
  da: {
    arkitekt: { h: 'IFC-fil og beskrivelsestekst til projektet', p: 'Tegn inventaret i vores 3D-designer. IFC-filen henter du gratis med det samme, og beskrivelsesteksten får du på mail.', knap: 'Åbn designeren' },
    bygherre: { h: 'Hvilket materiale passer til jeres inventar?', p: 'Svar på fire korte spørgsmål, og få et forslag til materiale med begrundelser.', knap: 'Prøv materialevælgeren' },
  },
  en: {
    arkitekt: { h: 'IFC file and specification text for the project', p: 'Draw the furniture in our 3D designer. You download the IFC file free of charge at once, and the specification text comes by email.', knap: 'Open the designer' },
    bygherre: { h: 'Which material suits your furniture?', p: 'Answer four short questions and get a suggested material, with the reasons.', knap: 'Try the material chooser' },
  },
} as const;

export default function NaesteSkridt({ rolle, lang = 'da' }: { rolle: string; lang?: 'da' | 'en' }) {
  if (rolle !== 'arkitekt' && rolle !== 'bygherre') return null;
  const t = TXT[lang][rolle];
  const href = rolle === 'arkitekt' ? designerSprog(ARKITEKTARK, lang) : import.meta.env.BASE_URL + side(lang, 'materialevaelger');
  return (
    <div className="moede naeste-skridt">
      <h4>{t.h}</h4>
      <p className="moede-p">{t.p}</p>
      <a className="btn btn-ghost" href={href} target="_blank" rel="noopener"
        onClick={() => { try { window.plausible?.('Næste skridt', { props: { rolle, sprog: lang } }); } catch { /* statistik er valgfri */ } }}>
        {t.knap} <span className="arr">→</span>
      </a>
    </div>
  );
}
