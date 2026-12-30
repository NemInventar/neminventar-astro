// Kvitteringen til gæsten fra State of Ply og fra den engelske designer (v22, 30-12-2026). Den danske kvittering fra neminventar.dk
// står i index.ts og er uændret.
//
// v20 havde kun engelsk. Nu findes stateofply.com på dansk, tysk, svensk, norsk, fransk og nederlandsk, og kvitteringen er på det sprog,
// siden eller designeren stod på. Den lover kun det, siden selv lover: et svar inden for én arbejdsdag, og på hvilket sprog. Ingen
// garanti, ingen montage og ingen leveringstid (index.test.ts holder det).
// Rene funktioner uden netværk og uden Deno-API. Linjeskift er <br>, fordi Outlook ignorerer pre-wrap.
import { erPlywood } from './lead.ts';
import { designerSpec, esc, tekstHtml } from './mail.ts';
import type { FilFejl } from './vedhaeft.ts';

export const KVIT_SPROG = ['en', 'da', 'de', 'sv', 'no', 'fr', 'nl'] as const;
export type KvitSprog = typeof KVIT_SPROG[number];
const erKvitSprog = (x: unknown): x is KvitSprog => (KVIT_SPROG as readonly unknown[]).includes(x);

type Ord = {
  emne: string; hej: (navn: string) => string; heltNavn?: true;   // heltNavn: "Guten Tag Anna Weber," hvor fornavnet alene er for nært
  tak: string; design: string; skrev: string; filer: (n: number) => string; mangler: (navne: string) => string;
  tilfoej: (tlf: string) => string; hilsen: string; adresse: string;
};
const SOP = 'stateofply.com';
const ORD: Record<KvitSprog, Ord> = {
  en: {
    emne: 'We have your message', hej: (n) => `Hello ${n},`,
    tak: `Thank you for writing to us on ${SOP}. We have your message. Joachim or Milot replies in English within one working day.`,
    design: 'See your design in the 3D designer', skrev: 'This is what you wrote',
    filer: (n) => `We have received ${n} ${n === 1 ? 'file' : 'files'}.`,
    mangler: (x) => `We did not receive ${x}. Please reply to this email with a ZIP file or a link.`,
    tilfoej: (t) => `If you have something to add, reply to this email. If it is urgent, call ${t}.`,
    hilsen: 'Kind regards', adresse: 'Mågevej 73, st., 2400 Copenhagen NV, Denmark',
  },
  da: {
    emne: 'Vi har fået jeres besked', hej: (n) => `Hej ${n},`,
    tak: `Tak for jeres besked på ${SOP}. Joachim eller Milot svarer inden for én arbejdsdag.`,
    design: 'Se jeres væg i designeren', skrev: 'Det skrev I',
    filer: (n) => `Vi har modtaget ${n} ${n === 1 ? 'fil' : 'filer'}.`,
    mangler: (x) => `Vi har ikke fået ${x}. Svar på denne mail med en ZIP-fil eller et link.`,
    tilfoej: (t) => `Har I noget at tilføje, så svar på denne mail. Haster det, så ring på ${t}.`,
    hilsen: 'Venlig hilsen', adresse: 'Mågevej 73, st., 2400 København NV',
  },
  de: {
    emne: 'Wir haben Ihre Nachricht erhalten', hej: (n) => `Guten Tag ${n},`, heltNavn: true,
    tak: `vielen Dank für Ihre Nachricht über ${SOP}. Joachim oder Milot antwortet innerhalb eines Arbeitstages auf Englisch.`,
    design: 'Ihren Entwurf im 3D-Designer öffnen', skrev: 'Das haben Sie geschrieben',
    filer: (n) => `Wir haben ${n} ${n === 1 ? 'Datei' : 'Dateien'} erhalten.`,
    mangler: (x) => `Nicht angekommen: ${x}. Bitte antworten Sie auf diese E-Mail mit einer ZIP-Datei oder einem Link.`,
    tilfoej: (t) => `Wenn Sie etwas ergänzen möchten, antworten Sie auf diese E-Mail. Wenn es eilt, rufen Sie uns an: ${t}.`,
    hilsen: 'Freundliche Grüße', adresse: 'Mågevej 73, st., 2400 Kopenhagen NV, Dänemark',
  },
  sv: {
    emne: 'Vi har fått ert meddelande', hej: (n) => `Hej ${n},`,
    tak: `Tack för ert meddelande på ${SOP}. Joachim eller Milot svarar på danska eller engelska inom en arbetsdag.`,
    design: 'Öppna er design i 3D-verktyget', skrev: 'Det här skrev ni',
    filer: (n) => `Vi har fått ${n} ${n === 1 ? 'fil' : 'filer'}.`,
    mangler: (x) => `Vi har inte fått ${x}. Svara på det här mejlet med en ZIP-fil eller en länk.`,
    tilfoej: (t) => `Vill ni lägga till något, svara på det här mejlet. Är det bråttom, ring ${t}.`,
    hilsen: 'Vänliga hälsningar', adresse: 'Mågevej 73, st., 2400 Köpenhamn NV, Danmark',
  },
  no: {
    emne: 'Vi har fått meldingen deres', hej: (n) => `Hei ${n},`,
    tak: `Takk for meldingen på ${SOP}. Joachim eller Milot svarer innen én arbeidsdag, på dansk eller engelsk.`,
    design: 'Åpne designet deres i 3D-verktøyet', skrev: 'Dette skrev dere',
    filer: (n) => `Vi har mottatt ${n} ${n === 1 ? 'fil' : 'filer'}.`,
    mangler: (x) => `Vi har ikke mottatt ${x}. Svar på denne e-posten med en ZIP-fil eller en lenke.`,
    tilfoej: (t) => `Har dere noe å legge til, kan dere svare på denne e-posten. Haster det, kan dere ringe ${t}.`,
    hilsen: 'Vennlig hilsen', adresse: 'Mågevej 73, st., 2400 København NV, Danmark',
  },
  fr: {
    emne: 'Nous avons bien reçu votre message', hej: (n) => `Bonjour ${n},`, heltNavn: true,
    tak: `Merci pour votre message sur ${SOP}. Joachim ou Milot vous répond en anglais ou en danois sous un jour ouvré.`,
    design: 'Ouvrir votre projet dans l’outil 3D', skrev: 'Voici ce que vous avez écrit',
    filer: (n) => `Nous avons reçu ${n} ${n === 1 ? 'fichier' : 'fichiers'}.`,
    mangler: (x) => `Nous n’avons pas reçu ${x}. Répondez à cet e-mail avec un fichier ZIP ou un lien.`,
    tilfoej: (t) => `Si vous souhaitez ajouter quelque chose, répondez à cet e-mail. Si c’est urgent, appelez le ${t}.`,
    hilsen: 'Cordialement', adresse: 'Mågevej 73, st., 2400 Copenhague NV, Danemark',
  },
  nl: {
    emne: 'Wij hebben uw bericht ontvangen', hej: (n) => `Beste ${n},`, heltNavn: true,
    tak: `Bedankt voor uw bericht via ${SOP}. Joachim of Milot antwoordt binnen één werkdag, in het Engels of Deens.`,
    design: 'Open uw ontwerp in de 3D-configurator', skrev: 'Dit hebt u geschreven',
    filer: (n) => `Wij hebben ${n} ${n === 1 ? 'bestand' : 'bestanden'} ontvangen.`,
    mangler: (x) => `Wij hebben ${x} niet ontvangen. Beantwoord deze e-mail met een ZIP-bestand of een link.`,
    tilfoej: (t) => `Wilt u iets toevoegen, beantwoord dan deze e-mail. Is het dringend, bel dan ${t}.`,
    hilsen: 'Met vriendelijke groet', adresse: 'Mågevej 73, st., 2400 Kopenhagen NV, Denemarken',
  },
};

// Hvem skriver? side er den, siden sender ("stateofply.com/de/kontakt/"); designeren sender ingen, men fra = "plywood" og lang. Et link
// til designeren bærer det samme (?lang=de&fra=plywood), så en ældre designer også kendes. sprog = null: den almindelige danske kvittering.
export function gaestAf(b: { side?: unknown; fra?: unknown; lang?: unknown; permalink?: unknown; message?: unknown }): { side: string; sprog: KvitSprog | null } {
  const side = String(b.side ?? '').trim();
  let link: URLSearchParams | null = null;
  try { const u = new URL(String(b.permalink ?? '')); if (u.hostname === 'designer.neminventar.dk') link = u.searchParams; } catch { /* intet link */ }
  if (erPlywood(side) || (!side && (b.fra === 'plywood' || link?.get('fra') === 'plywood'))) {
    const sprog = [b.lang, side.match(/^stateofply\.com\/([a-z]{2})(?=\/|$)/)?.[1], link?.get('lang')].find(erKvitSprog) ?? 'en';
    return { side: side || `${SOP}/${sprog === 'en' ? '' : `${sprog}/`}`, sprog };
  }
  // Den engelske designer sendte aldrig lang, så dens gæster fik den danske kvittering. Beskedens første linje siger det også.
  return { side, sprog: b.lang === 'en' || /^Sprog: engelsk\b/.test(String(b.message ?? '').trim()) ? 'en' : null };
}

export function kvitteringTilGaest(i: { sprog: KvitSprog; name: string; message: string; side: string; permalink: string; filer: number; manglende: FilFejl[] }): { subject: string; html: string } {
  const o = ORD[i.sprog], plywood = erPlywood(i.side);
  // "Dr. Anna Weber" og "Weber, Anna" bliver ikke til "Hello Dr.,"
  const foerste = i.name.trim().split(/\s+/)[0];
  const navn = o.heltNavn || /[.,]$/.test(foerste) ? i.name.trim() : foerste;
  const p = [
    esc(o.hej(navn)),
    plywood ? o.tak : o.tak.replace(` on ${SOP}`, ''),   // den engelske designer uden State of Ply
    i.permalink ? `<a href="${esc(i.permalink)}">${o.design}</a>` : '',
  ];
  const q = [
    i.filer ? o.filer(i.filer) : '',
    i.manglende.length ? o.mangler(esc(i.manglende.map((f) => f.name).join(', '))) : '',
    o.tilfoej('<a href="tel:+4542422684">+45 42 42 26 84</a>'),
    `${o.hilsen}<br>${plywood ? 'State of Ply by Nem Inventar' : 'Nem Inventar'}`,
  ];
  // Fra designeren: kun gæstens egne ord. Resten af beskeden er skrevet til os (danske linjer og specifikationen), og linket viser væggen
  const spec = designerSpec(i.message), citat = spec ? spec.egneOrd : i.message;
  const afsnit = (x: string[]) => x.filter(Boolean).map((t) => `<p>${t}</p>`).join('');
  return {
    subject: o.emne,
    html: `<div lang="${i.sprog === 'no' ? 'nb' : i.sprog}" style="font-family:Inter,Arial,sans-serif;font-size:15px;color:#17140E;max-width:620px">` + afsnit(p) +
      (citat ? `<p style="margin:16px 0 6px;color:#6b6253">${o.skrev}</p>` +
      `<div style="border-left:3px solid #C8A86B;padding:8px 14px;background:#faf8f4">${tekstHtml(citat)}</div>` : '') + afsnit(q) +
      `<p style="margin-top:20px;color:#9a917f;font-size:13px">Nem Inventar ApS · ${o.adresse} · ${plywood ? 'hello@stateofply.com' : 'tilbud@neminventar.dk'}</p>` +
      `</div>`,
  };
}

// Linjen i mailen til os: hvilket sprog de skrev på, og hvad siden har lovet dem
const SVAR: Record<KvitSprog, string> = {
  en: 'Skrev fra den engelske side stateofply.com, så svar på engelsk.',
  da: 'Skrev fra den danske side stateofply.com, så svar som State of Ply.',
  de: 'Skrev på tysk fra stateofply.com. Siden lover et svar på engelsk.',
  sv: 'Skrev på svensk fra stateofply.com. Siden lover et svar på dansk eller engelsk.',
  no: 'Skrev på norsk fra stateofply.com. Siden lover et svar på dansk eller engelsk.',
  fr: 'Skrev på fransk fra stateofply.com. Siden lover et svar på engelsk eller dansk.',
  nl: 'Skrev på nederlandsk fra stateofply.com. Siden lover et svar på engelsk eller dansk.',
};
export const svarSprog = (sprog?: string | null) => SVAR[erKvitSprog(sprog) ? sprog : 'en'];
