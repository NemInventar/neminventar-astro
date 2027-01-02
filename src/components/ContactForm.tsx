import { useEffect, useRef, useState } from 'react';
import { KILDE_SVAR, hentKilde } from '../lib/kilde';
import { variantFraUrl } from '../lib/varianter';
import { formularFetch, uploadAdresse, type Via } from '../lib/api';
import MoedeBooking from './MoedeBooking';
import NaesteSkridt from './NaesteSkridt';

// Poster til contact-form edge function på ERP-projektet (guhbrpektblabndqttgp).
// Adressen vælges i src/lib/api.ts: supabase.co direkte, eller api.neminventar.dk, når API_AKTIV er sat.
// Funktionen sender en notifikation via Microsoft Graph til tilbud@ + kontakt@ med reply-to
// = afsenderen. verify_jwt=false → ingen nøgle i klient-bundtet (fast modtager + honeypot beskytter).
//
// Filer (04-10-2026): tegninger, udbudsmateriale og fotos kan vedhæftes. Flowet er to trin:
//   1) action='upload-urls' → funktionen tjekker filtype/størrelse og udsteder signerede upload-adresser
//   2) browseren PUT'er hver fil direkte til Storage (bucket web-henvendelser, privat) — ingen nøgle, ingen omvej
//   3) beskeden sendes med upload_id + fil-stierne; mailen får links, og henvendelsen gemmes i Supabase.
// Grænserne (10 filer, 50 MB, filtyper) er de samme som i funktionen — tjekkes her for hurtig besked til brugeren.
const MAX_FILES = 10;
const MAX_MB = 50;
const EXT = ['pdf', 'dwg', 'dxf', 'ifc', 'rvt', 'skp', 'step', 'stp', 'zip', '7z', 'rar', 'jpg', 'jpeg', 'png', 'heic', 'heif', 'webp', 'gif', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'txt', 'pptx', 'odt', 'ods'];
const ACCEPT = EXT.map((e) => '.' + e).join(',') + ',image/*,application/pdf';

type Status = 'idle' | 'sending' | 'ok' | 'error';
type UploadUrl = { name: string; size: number; path: string; url: string; token: string };
type Progress = { i: number; pct: number };

const extOf = (n: string) => (n.match(/\.([A-Za-z0-9]{1,8})$/)?.[1] ?? '').toLowerCase();
const fmt = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

// PUT direkte til den signerede adresse. XMLHttpRequest, så vi kan vise fremdrift på store tegninger.
function putFile(url: string, file: File, onProgress: (pct: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`upload ${xhr.status}`)));
    xhr.onerror = () => reject(new Error('upload network'));
    xhr.send(file);
  });
}

// Gik kaldet via api.neminventar.dk, går filen også den vej. Netværksfejl dér → én gang direkte til supabase.co.
// Et HTTP-svar (fx 400) prøves ikke igen.
async function putFil(url: string, via: Via, file: File, onProgress: (pct: number) => void): Promise<void> {
  const adr = uploadAdresse(url, via);
  try {
    await putFile(adr, file, onProgress);
  } catch (e) {
    if (adr === url || !(e instanceof Error && e.message === 'upload network')) throw e;
    onProgress(0);
    await putFile(url, file, onProgress);
  }
}

// spor (05-10-2026, konverteringslaget): hvor formularen er åbnet — følger med i leadet i CRM.
type Spor = 'besked' | 'skitse' | 'udbud' | 'designer' | 'variant';
declare global { interface Window { plausible?: (e: string, o?: { props?: Record<string, string> }) => void } }

// Pladsholder pr. spor (forsidens "Send os materialet"); besked = forudfyldt tekst (fx spec fra designeren).
const PLACEHOLDER: Partial<Record<Spor, string>> = {
  skitse: 'Fx 6 højskabe i blå krydsfiner, 210 cm høje, til et personalerum. Et foto af rummet eller en skitse med mål kan vedhæftes herunder.',
  udbud: 'Fx fast inventar til en ny daginstitution, licitation 14/11. Vedhæft udbuddet herunder, eller skriv linket til Dalux eller iBinder.',
};

// konfiguration (D4): varianten (eller senere designerens tilstand) følger med henvendelsen (contact-form v6, højst 4 KB).
// Kommer man fra "Få pris på denne" på en typeside, står varianten i ?v=<slug>~<kulør> → spor 'variant'.
// Engelsk udgave (/en/contact/, backlog e2c66652): samme formular og samme edge function. Sproget kan ses på leadet,
// fordi `side` (/en/contact/) følger med og står i leadets beskrivelse og i mailen. "Hvor fandt I os?" sender den danske
// værdi (KILDE_SVAR), så lead_kanal mappes ens; kun teksten i listen er engelsk.
const KILDE_EN: Record<string, string> = {
  'Google': 'Google', 'ChatGPT eller anden AI': 'ChatGPT or another AI', 'Anbefaling': 'Recommendation',
  'LinkedIn': 'LinkedIn', 'Vi har arbejdet sammen før': 'We have worked together before', 'Andet': 'Other',
};
// Tysk light-udgave (/de/, backlog 3de10daf): samme mekanik, `side` = /de/ viser sproget på leadet.
const KILDE_DE: Record<string, string> = {
  'Google': 'Google', 'ChatGPT eller anden AI': 'ChatGPT oder eine andere KI', 'Anbefaling': 'Empfehlung',
  'LinkedIn': 'LinkedIn', 'Vi har arbejdet sammen før': 'Wir haben schon zusammengearbeitet', 'Andet': 'Sonstiges',
};
// Svensk light-udgave (/sv/, 25-12-2026): samme mekanik, `side` = /sv/… viser sproget på leadet.
const KILDE_SV: Record<string, string> = {
  'Google': 'Google', 'ChatGPT eller anden AI': 'ChatGPT eller annan AI', 'Anbefaling': 'Rekommendation',
  'LinkedIn': 'LinkedIn', 'Vi har arbejdet sammen før': 'Vi har arbetat ihop tidigare', 'Andet': 'Annat',
};
const KILDE_NB: Record<string, string> = {
  'Google': 'Google', 'ChatGPT eller anden AI': 'ChatGPT eller annen KI', 'Anbefaling': 'Anbefaling',
  'LinkedIn': 'LinkedIn', 'Vi har arbejdet sammen før': 'Vi har jobbet sammen før', 'Andet': 'Annet',
};
// Sporet fra adressen (?spor=skitse|udbud, fra "Send mål" og "Send udbud" i ContactCta, 04-12-2026): en kort overskrift og
// én hjælpelinje over felterne. Vises kun, når sporet kommer fra adressen — forsidens SendPanel har sine egne faner.
type UrlSpor = 'skitse' | 'udbud';
const SPORTXT: Record<'da' | 'en' | 'de' | 'sv' | 'nb', Record<UrlSpor, { h: string; p: string }>> = {
  da: {
    skitse: { h: 'Send mål eller en skitse', p: 'Skriv mål, antal og materiale. Et foto af rummet eller en skitse kan vedhæftes herunder.' },
    udbud: { h: 'Send tegninger eller udbud', p: 'Vedhæft tegninger, beskrivelse og tilbudsliste herunder. Ligger udbuddet i Dalux eller iBinder, så skriv linket i beskeden, eller inviter tilbud@neminventar.dk.' },
  },
  en: {
    skitse: { h: 'Send measurements or a sketch', p: 'Write the measurements, the number and the material. A photo of the room or a sketch can be attached below.' },
    udbud: { h: 'Send drawings or tender documents', p: 'Attach drawings, specifications and the bill of quantities below. If the tender is in Dalux or iBinder, paste the link in the message or invite tilbud@neminventar.dk.' },
  },
  de: {
    skitse: { h: 'Maße oder eine Skizze senden', p: 'Schreiben Sie Maße, Stückzahl und Material. Ein Foto des Raums oder eine Skizze können Sie unten anhängen.' },
    udbud: { h: 'Zeichnungen oder Ausschreibung senden', p: 'Hängen Sie Zeichnungen, Leistungsverzeichnis und Ausschreibung unten an, oder schreiben Sie den Link zur Projektplattform in die Nachricht.' },
  },
  sv: {
    skitse: { h: 'Skicka mått eller en skiss', p: 'Skriv mått, antal och material. Du kan bifoga ett foto av lokalen eller en skiss nedan.' },
    udbud: { h: 'Skicka ritningar eller förfrågningsunderlag', p: 'Bifoga ritningar, beskrivning och mängdförteckning nedan, eller klistra in länken till projektplattformen i meddelandet.' },
  },
  nb: {
    skitse: { h: 'Send mål eller en skisse', p: 'Skriv mål, antall og materiale. Du kan legge ved et bilde av lokalet eller en skisse nedenfor.' },
    udbud: { h: 'Send tegninger eller anbudsgrunnlag', p: 'Legg ved tegninger, beskrivelse og mengdeoversikt nedenfor, eller lim inn lenken til prosjektplattformen i meldingen.' },
  },
};
// "Budgetpris på jeres tegninger" (Budgetpris.astro på arkitekt- og bygherresiderne) åbner formularen med ?fase=projektering:
// fasen er valgt på forhånd (den kan ændres på næste side), og overskriften siger, hvad der skal sendes. Kun dansk og engelsk.
const BUDGETTXT: Partial<Record<'da' | 'en' | 'de' | 'sv' | 'nb', { h: string; p: string }>> = {
  da: { h: 'Budgetpris på jeres tegninger', p: 'Til projekter, hvor der er tegninger. Vedhæft plan og opstalter herunder, og skriv, hvad der ikke er besluttet endnu.' },
  en: { h: 'A budget price from your drawings', p: 'For projects that have drawings. Attach plans and elevations below, and tell us what has not been decided yet.' },
};
const TXT = {
  da: {
    badEmail: 'Indtast venligst en gyldig e-mailadresse.', needPriv: 'Udfyld navn og en besked.', needBiz: 'Udfyld navn, virksomhed og en besked.',
    fail: 'Der opstod en fejl ved afsendelse. Prøv igen, eller ring til os på +45 42 42 26 84.',
    thanks: (n: number) => `Tak, beskeden${n ? ` og ${n} ${n === 1 ? 'fil' : 'filer'}` : ''} er sendt.`,
    thanksP: 'Vi vender tilbage hurtigst muligt. Haster det, så ring på +45 42 42 26 84.',
    sendingFile: (i: number, n: number, pct: number) => `Sender fil ${i} af ${n} · ${pct} %`, sending: 'Sender…',
    send: (n: number) => (n ? `Send besked og ${n} ${n === 1 ? 'fil' : 'filer'}` : 'Send besked'),
    typeAria: 'Er du privat eller erhverv?', biz: 'Erhverv', priv: 'Privat',
    privNej: 'Vi laver inventar til virksomheder, institutioner og boligbyggeri og tager ikke opgaver for private.',
    name: 'Navn *', phone: 'Telefon', company: 'Virksomhed *', email: 'E-mail *',
    msgPriv: 'Hvad skal du have lavet?', msgBiz: 'Hvad skal laves?',
    phPriv: 'Fx en reol på mål til stuen eller skabe til entréen — gerne med mål. Et foto af rummet kan vedhæftes herunder.',
    phBiz: 'Beskriv kort jeres projekt og behov. Tegninger, beskrivelse eller tilbudsliste kan vedhæftes herunder.',
    filesPriv: 'Fotos, skitser eller tegninger (valgfrit)', filesBiz: 'Tegninger, beskrivelse eller tilbudsliste (valgfrit)',
    dzAria: 'Vælg filer, eller træk dem hertil', dz1: 'Træk filer hertil', dz2: 'eller klik for at vælge',
    dzSmall: `PDF, DWG, DXF, IFC, billeder, Excel, Word, ZIP · højst ${MAX_FILES} filer på ${MAX_MB} MB hver`,
    filesAria: 'Valgte filer', remove: 'Fjern', kilde: 'Hvor fandt I os?', optional: '(valgfrit)', choose: 'Vælg',
    fileFail: (n: string) => `${n} kunne ikke sendes. Prøv igen — eller send filerne i en mail til tilbud@neminventar.dk.`,
    sidste: 'Sidste trin', tilbage: 'Tilbage', videre: 'Videre', needSvar: 'Vælg et svar for at gå videre.',
    filSenere: 'Ikke ved hånden? Send dem bagefter til tilbud@neminventar.dk.',
    qRolle: 'Hvad er din rolle i projektet?',
    roller: { entreprenoer: 'Entreprenør', bygherre: 'Bygherre', arkitekt: 'Arkitekt / rådgiver', andet: 'Andet' },
    qFase: 'Hvad er det til?',
    faser: {
      projektering: ['Projektering', 'Der skal bruges en budgetpris'], udbud: ['Udbud / licitation', 'Der skal afgives bud'],
      udfoerelse: ['Igangværende byggeri', 'Kontrakten er på plads, og inventaret skal købes ind'], drift: ['Eksisterende bygning', 'Nyt inventar til en bygning i drift'],
    },
    qVindueBiz: 'Hvornår er det estimerede byggevindue?', hVindueBiz: 'Det kvartal, inventaret skal monteres i. Et skøn er fint.',
    qVinduePriv: 'Hvornår skal det være klar?', hVinduePriv: 'Et skøn er fint.',
    mdr: ['jan.-mar.', 'apr.-jun.', 'jul.-sep.', 'okt.-dec.'], senere: 'Senere', efter: 'Efter', vedIkke: 'Ved ikke endnu',
    qBudgetBiz: 'Hvad er budgettet for inventaret?', qBudgetPriv: 'Hvad er dit budget?',
    budgetter: { under_100: 'Under 100.000 kr.', '100_500': '100.000-500.000 kr.', '500_1000': '500.000-1 mio. kr.', over_1000: 'Over 1 mio. kr.' },
    qLevetidBiz: 'Hvor længe skal inventaret holde?', qLevetidPriv: 'Hvor længe skal det holde?',
    hLevetid: 'Det afgør, hvilket materiale vi foreslår. Et skøn er fint.',
    levetider: { under_5: 'Under 5 år', '5_10': '5-10 år', '10_20': '10-20 år', over_20: 'Over 20 år' },
    qKontakt: 'Hvem skal vi svare?', needMsg: 'Skriv kort, hvad det drejer sig om.',
  },
  en: {
    badEmail: 'Please enter a valid email address.', needPriv: 'Please fill in your name and a message.', needBiz: 'Please fill in your name, company and a message.',
    fail: 'Something went wrong. Please try again, or email tilbud@neminventar.dk.',
    thanks: (n: number) => `Thank you, your message${n ? ` and ${n} ${n === 1 ? 'file' : 'files'}` : ''} has been sent.`,
    thanksP: 'We will reply in English as soon as we can. If it is urgent, call +45 42 42 26 84.',
    sendingFile: (i: number, n: number, pct: number) => `Sending file ${i} of ${n} · ${pct} %`, sending: 'Sending…',
    send: (n: number) => (n ? `Send message and ${n} ${n === 1 ? 'file' : 'files'}` : 'Send message'),
    typeAria: 'Business or private?', biz: 'Business', priv: 'Private',
    privNej: 'We make furniture for companies, institutions and housing projects, and we do not take on work for private customers.',
    name: 'Name *', phone: 'Phone', company: 'Company *', email: 'Email *',
    msgPriv: 'What would you like us to make?', msgBiz: 'What needs to be made?',
    phPriv: 'For example a wardrobe for the hallway, with the measurements of the wall. A photo of the room can be attached below.',
    phBiz: 'Tell us briefly about the project: building type, quantities and timing. Drawings, specifications or the bill of quantities can be attached below.',
    filesPriv: 'Photos, sketches or drawings (optional)', filesBiz: 'Drawings, specifications or bill of quantities (optional)',
    dzAria: 'Choose files, or drag them here', dz1: 'Drag files here', dz2: 'or click to choose',
    dzSmall: `PDF, DWG, DXF, IFC, images, Excel, Word, ZIP · up to ${MAX_FILES} files of ${MAX_MB} MB`,
    filesAria: 'Selected files', remove: 'Remove', kilde: 'How did you find us?', optional: '(optional)', choose: 'Choose',
    fileFail: (n: string) => `${n} could not be sent. Try again, or email the files to tilbud@neminventar.dk.`,
    sidste: 'Last step', tilbage: 'Back', videre: 'Next', needSvar: 'Choose an answer to continue.',
    filSenere: 'Not at hand? Send them afterwards to tilbud@neminventar.dk.',
    qRolle: 'What is your role in the project?',
    roller: { entreprenoer: 'Contractor', bygherre: 'Client', arkitekt: 'Architect / consultant', andet: 'Other' },
    qFase: 'What is it for?',
    faser: {
      projektering: ['Design stage', 'A budget price is needed'], udbud: ['Tender', 'A bid is to be submitted'],
      udfoerelse: ['Construction under way', 'The contract is signed and the furniture is to be ordered'], drift: ['Existing building', 'New furniture for a building in use'],
    },
    qVindueBiz: 'When is the estimated build window?', hVindueBiz: 'The quarter the furniture is to be installed. An estimate is fine.',
    qVinduePriv: 'When would you like it ready?', hVinduePriv: 'An estimate is fine.',
    mdr: ['Jan-Mar', 'Apr-Jun', 'Jul-Sep', 'Oct-Dec'], senere: 'Later', efter: 'After', vedIkke: 'Not sure yet',
    qBudgetBiz: 'What is the budget for the furniture?', qBudgetPriv: 'What is your budget?',
    budgetter: { under_100: 'Under DKK 100,000', '100_500': 'DKK 100,000-500,000', '500_1000': 'DKK 500,000-1 million', over_1000: 'Over DKK 1 million' },
    qLevetidBiz: 'How long should the furniture last?', qLevetidPriv: 'How long should it last?',
    hLevetid: 'It decides which material we suggest. An estimate is fine.',
    levetider: { under_5: 'Under 5 years', '5_10': '5-10 years', '10_20': '10-20 years', over_20: 'Over 20 years' },
    qKontakt: 'Who should we reply to?', needMsg: 'Please describe briefly what you need.',
  },
  de: {
    badEmail: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.', needPriv: 'Bitte Name und Nachricht ausfüllen.', needBiz: 'Bitte Name, Firma und Nachricht ausfüllen.',
    fail: 'Beim Senden ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut oder schreiben Sie an tilbud@neminventar.dk.',
    thanks: (n: number) => `Vielen Dank, Ihre Nachricht${n ? ` und ${n} ${n === 1 ? 'Datei' : 'Dateien'}` : ''} wurde gesendet.`,
    thanksP: 'Wir antworten so bald wie möglich, auf Deutsch oder Englisch. In dringenden Fällen: +45 42 42 26 84.',
    sendingFile: (i: number, n: number, pct: number) => `Sende Datei ${i} von ${n} · ${pct} %`, sending: 'Wird gesendet…',
    send: (n: number) => (n ? `Nachricht und ${n} ${n === 1 ? 'Datei' : 'Dateien'} senden` : 'Nachricht senden'),
    typeAria: 'Gewerblich oder privat?', biz: 'Gewerblich', priv: 'Privat',
    privNej: 'Wir fertigen Einrichtungen für Unternehmen, Institutionen und den Wohnungsbau und übernehmen keine Aufträge von Privatpersonen.',
    name: 'Name *', phone: 'Telefon', company: 'Firma / Schule *', email: 'E-Mail *',
    msgPriv: 'Was sollen wir für Sie bauen?', msgBiz: 'Was soll gebaut werden?',
    phPriv: 'Zum Beispiel ein Schrank für den Flur, mit den Maßen der Wand. Ein Foto des Raums können Sie unten anhängen.',
    phBiz: 'Beschreiben Sie kurz das Projekt: Gebäude, Stückzahlen und Zeitplan. Zeichnungen, Leistungsverzeichnis oder Ausschreibung können Sie unten anhängen.',
    filesPriv: 'Fotos, Skizzen oder Zeichnungen (optional)', filesBiz: 'Zeichnungen, Leistungsverzeichnis oder Ausschreibung (optional)',
    dzAria: 'Dateien auswählen oder hierher ziehen', dz1: 'Dateien hierher ziehen', dz2: 'oder zum Auswählen klicken',
    dzSmall: `PDF, DWG, DXF, IFC, Bilder, Excel, Word, ZIP · bis zu ${MAX_FILES} Dateien à ${MAX_MB} MB`,
    filesAria: 'Ausgewählte Dateien', remove: 'Entfernen', kilde: 'Wie haben Sie uns gefunden?', optional: '(optional)', choose: 'Auswählen',
    fileFail: (n: string) => `${n} konnte nicht gesendet werden. Bitte erneut versuchen oder die Dateien per E-Mail an tilbud@neminventar.dk senden.`,
    sidste: 'Letzter Schritt', tilbage: 'Zurück', videre: 'Weiter', needSvar: 'Bitte wählen Sie eine Antwort, um fortzufahren.',
    filSenere: 'Nicht zur Hand? Senden Sie sie später an tilbud@neminventar.dk.',
    qRolle: 'Welche Rolle haben Sie im Projekt?',
    roller: { entreprenoer: 'Bauunternehmen', bygherre: 'Bauherr', arkitekt: 'Architekt / Planer', andet: 'Sonstiges' },
    qFase: 'Wofür ist es?',
    faser: {
      projektering: ['Planungsphase', 'Es wird ein Budgetpreis gebraucht'], udbud: ['Ausschreibung', 'Es soll ein Angebot abgegeben werden'],
      udfoerelse: ['Laufende Baustelle', 'Der Vertrag steht, die Einrichtung wird bestellt'], drift: ['Bestehendes Gebäude', 'Neue Einrichtung für ein Gebäude im Betrieb'],
    },
    qVindueBiz: 'Wann ist das geplante Bauzeitfenster?', hVindueBiz: 'Das Quartal, in dem die Einrichtung montiert wird. Eine Schätzung reicht.',
    qVinduePriv: 'Wann soll es fertig sein?', hVinduePriv: 'Eine Schätzung reicht.',
    mdr: ['Jan.-März', 'Apr.-Juni', 'Juli-Sep.', 'Okt.-Dez.'], senere: 'Später', efter: 'Nach', vedIkke: 'Noch offen',
    qBudgetBiz: 'Wie hoch ist das Budget für die Einrichtung?', qBudgetPriv: 'Wie hoch ist Ihr Budget?',
    budgetter: { under_100: 'Unter 100.000 DKK', '100_500': '100.000-500.000 DKK', '500_1000': '500.000-1 Mio. DKK', over_1000: 'Über 1 Mio. DKK' },
    qLevetidBiz: 'Wie lange soll die Einrichtung halten?', qLevetidPriv: 'Wie lange soll es halten?',
    hLevetid: 'Davon hängt ab, welches Material wir vorschlagen. Eine Schätzung reicht.',
    levetider: { under_5: 'Unter 5 Jahre', '5_10': '5-10 Jahre', '10_20': '10-20 Jahre', over_20: 'Über 20 Jahre' },
    qKontakt: 'Wem sollen wir antworten?', needMsg: 'Bitte beschreiben Sie kurz, was Sie brauchen.',
  },
  sv: {
    badEmail: 'Ange en giltig e-postadress.', needPriv: 'Fyll i namn och ett meddelande.', needBiz: 'Fyll i namn, företag och ett meddelande.',
    fail: 'Något gick fel när meddelandet skulle skickas. Försök igen, eller mejla tilbud@neminventar.dk.',
    thanks: (n: number) => `Tack, ditt meddelande${n ? ` och ${n} ${n === 1 ? 'fil' : 'filer'}` : ''} har skickats.`,
    thanksP: 'Vi svarar så snart vi kan, på danska eller engelska. Är det bråttom, ring +45 42 42 26 84.',
    sendingFile: (i: number, n: number, pct: number) => `Skickar fil ${i} av ${n} · ${pct} %`, sending: 'Skickar…',
    send: (n: number) => (n ? `Skicka meddelande och ${n} ${n === 1 ? 'fil' : 'filer'}` : 'Skicka meddelande'),
    typeAria: 'Företag eller privatperson?', biz: 'Företag', priv: 'Privat',
    privNej: 'Vi bygger inredning till företag, offentlig verksamhet och bostadsprojekt och tar inte emot uppdrag från privatpersoner.',
    name: 'Namn *', phone: 'Telefon', company: 'Företag / skola *', email: 'E-post *',
    msgPriv: 'Vad vill du ha byggt?', msgBiz: 'Vad ska byggas?',
    phPriv: 'Till exempel ett skåp till hallen, med väggens mått. Du kan bifoga ett foto av rummet nedan.',
    phBiz: 'Beskriv projektet kort: typ av byggnad, antal skåp, ort och tidplan. Du kan bifoga ritningar, beskrivning eller mängdförteckning nedan.',
    filesPriv: 'Foton, skisser eller ritningar (valfritt)', filesBiz: 'Ritningar, beskrivning eller mängdförteckning (valfritt)',
    dzAria: 'Välj filer eller dra dem hit', dz1: 'Dra filer hit', dz2: 'eller klicka för att välja',
    dzSmall: `PDF, DWG, DXF, IFC, bilder, Excel, Word, ZIP · högst ${MAX_FILES} filer à ${MAX_MB} MB`,
    filesAria: 'Valda filer', remove: 'Ta bort', kilde: 'Hur hittade ni oss?', optional: '(valfritt)', choose: 'Välj',
    fileFail: (n: string) => `${n} kunde inte skickas. Försök igen, eller mejla filerna till tilbud@neminventar.dk.`,
    sidste: 'Sista steget', tilbage: 'Tillbaka', videre: 'Nästa', needSvar: 'Välj ett svar för att gå vidare.',
    filSenere: 'Inte till hands? Mejla dem efteråt till tilbud@neminventar.dk.',
    qRolle: 'Vilken är din roll i projektet?',
    roller: { entreprenoer: 'Entreprenör', bygherre: 'Byggherre', arkitekt: 'Arkitekt / konsult', andet: 'Annat' },
    qFase: 'Vad gäller det?',
    faser: {
      projektering: ['Projektering', 'Ett budgetpris behövs'], udbud: ['Upphandling', 'Ett anbud ska lämnas'],
      udfoerelse: ['Pågående byggprojekt', 'Avtalet är klart och inredningen ska beställas'], drift: ['Befintlig byggnad', 'Ny inredning till en byggnad i drift'],
    },
    qVindueBiz: 'När ska inredningen vara på plats?', hVindueBiz: 'Kvartalet när inredningen ska monteras. En uppskattning räcker.',
    qVinduePriv: 'När ska det vara klart?', hVinduePriv: 'En uppskattning räcker.',
    mdr: ['jan–mars', 'apr–juni', 'juli–sep', 'okt–dec'], senere: 'Senare', efter: 'Efter', vedIkke: 'Vet inte ännu',
    qBudgetBiz: 'Vilken budget finns för inredningen?', qBudgetPriv: 'Vilken är din budget?',
    budgetter: { under_100: 'Under 100 000 DKK', '100_500': '100 000–500 000 DKK', '500_1000': '500 000–1 miljon DKK', over_1000: 'Över 1 miljon DKK' },
    qLevetidBiz: 'Hur länge ska inredningen hålla?', qLevetidPriv: 'Hur länge ska det hålla?',
    hLevetid: 'Svaret avgör vilket material vi föreslår. En uppskattning räcker.',
    levetider: { under_5: 'Under 5 år', '5_10': '5–10 år', '10_20': '10–20 år', over_20: 'Över 20 år' },
    qKontakt: 'Vem ska vi svara?', needMsg: 'Beskriv kort vad ni behöver.',
  },
  nb: {
    badEmail: 'Skriv inn en gyldig e-postadresse.', needPriv: 'Fyll inn navn og en melding.', needBiz: 'Fyll inn navn, virksomhet og en melding.',
    fail: 'Noe gikk galt da meldingen skulle sendes. Prøv igjen, eller send en e-post til tilbud@neminventar.dk.',
    thanks: (n: number) => `Takk, meldingen${n ? ` og ${n} ${n === 1 ? 'fil' : 'filer'}` : ''} er sendt.`,
    thanksP: 'Vi svarer så snart vi kan, på dansk eller engelsk. Haster det, ring +45 42 42 26 84.',
    sendingFile: (i: number, n: number, pct: number) => `Sender fil ${i} av ${n} · ${pct} %`, sending: 'Sender…',
    send: (n: number) => (n ? `Send melding og ${n} ${n === 1 ? 'fil' : 'filer'}` : 'Send melding'),
    typeAria: 'Virksomhet eller privatperson?', biz: 'Virksomhet', priv: 'Privat',
    privNej: 'Vi bygger innredning til bedrifter, offentlige virksomheter og boligprosjekter og tar ikke oppdrag for privatpersoner.',
    name: 'Navn *', phone: 'Telefon', company: 'Virksomhet / skole *', email: 'E-post *',
    msgPriv: 'Hva vil du ha bygget?', msgBiz: 'Hva skal bygges?',
    phPriv: 'For eksempel et skap til gangen, med målene på veggen. Du kan legge ved et bilde av rommet nedenfor.',
    phBiz: 'Beskriv prosjektet kort: type bygg, antall skap, sted og tidsplan. Du kan legge ved tegninger, beskrivelse eller mengdeoversikt nedenfor.',
    filesPriv: 'Bilder, skisser eller tegninger (valgfritt)', filesBiz: 'Tegninger, beskrivelse eller mengdeoversikt (valgfritt)',
    dzAria: 'Velg filer, eller dra dem hit', dz1: 'Dra filer hit', dz2: 'eller klikk for å velge',
    dzSmall: `PDF, DWG, DXF, IFC, bilder, Excel, Word, ZIP · høyst ${MAX_FILES} filer à ${MAX_MB} MB`,
    filesAria: 'Valgte filer', remove: 'Fjern', kilde: 'Hvordan fant dere oss?', optional: '(valgfritt)', choose: 'Velg',
    fileFail: (n: string) => `${n} kunne ikke sendes. Prøv igjen, eller send filene på e-post til tilbud@neminventar.dk.`,
    sidste: 'Siste steg', tilbage: 'Tilbake', videre: 'Neste', needSvar: 'Velg et svar for å gå videre.',
    filSenere: 'Har du dem ikke for hånden? Send dem etterpå til tilbud@neminventar.dk.',
    qRolle: 'Hvilken rolle har du i prosjektet?',
    roller: { entreprenoer: 'Entreprenør', bygherre: 'Byggherre', arkitekt: 'Arkitekt / rådgiver', andet: 'Annet' },
    qFase: 'Hva gjelder det?',
    faser: {
      projektering: ['Prosjektering', 'Det trengs en budsjettpris'], udbud: ['Anbud', 'Det skal leveres et tilbud'],
      udfoerelse: ['Pågående byggeprosjekt', 'Kontrakten er på plass, og innredningen skal bestilles'], drift: ['Eksisterende bygg', 'Ny innredning til et bygg i drift'],
    },
    qVindueBiz: 'Når skal innredningen være på plass?', hVindueBiz: 'Kvartalet innredningen skal monteres i. Et anslag er nok.',
    qVinduePriv: 'Når skal det være ferdig?', hVinduePriv: 'Et anslag er nok.',
    mdr: ['jan.–mars', 'april–juni', 'juli–sep.', 'okt.–des.'], senere: 'Senere', efter: 'Etter', vedIkke: 'Vet ikke ennå',
    qBudgetBiz: 'Hva er budsjettet for innredningen?', qBudgetPriv: 'Hva er budsjettet ditt?',
    budgetter: { under_100: 'Under 100 000 DKK', '100_500': '100 000–500 000 DKK', '500_1000': '500 000–1 million DKK', over_1000: 'Over 1 million DKK' },
    qLevetidBiz: 'Hvor lenge skal innredningen vare?', qLevetidPriv: 'Hvor lenge skal det vare?',
    hLevetid: 'Svaret avgjør hvilket materiale vi foreslår. Et anslag er nok.',
    levetider: { under_5: 'Under 5 år', '5_10': '5–10 år', '10_20': '10–20 år', over_20: 'Over 20 år' },
    qKontakt: 'Hvem skal vi svare?', needMsg: 'Beskriv kort hva dere trenger.',
  },
};

// Formularen i sider (v14 08-12-2026, v15 09-12-2026). Joachim 08-12: "det skal laves sådan at man svarer på lidt af gangen".
// Joachim 09-12: "starte med beskrivelsen og tegninger, og så liiige et par hurtige spørgsmål. og så et par flere. Og så skal
// det afsted" og "kan heller ikke så godt lide at der står 6/7". Derfor:
// Joachim 10-12: levetiden skal med ("i hvert fald det med hvor lang tid de håber det skal holde"). Den står ved siden af
// budgettet, fordi de to sammen afgør materialet, og byggevinduet får sin egen side lige før kontakt. Derfor:
//   Erhverv: projektet (beskrivelse og tegninger) · hvad det er til + rolle · budget + levetid · byggevindue · kontakt.
//   Privat:  projektet · budget + levetid · hvornår · kontakt.
// To klik-spørgsmål pr. side, der hører sammen. Ingen tæller og ingen statusbjælke: en bjælke, der ser langsom ud i starten,
// får flere til at give op (Villar, Callegaro & Yang 2013). Kun den sidste side siger "Sidste trin", og kun den har "Send".
// Svar givet på forhånd vises ikke: fanen "Udbud og tegninger" (spor udbud) har svaret på fase, designeren har prisen.
// Levetiden spørges heller ikke på udbud (beskrivelsen afgør materialet) eller fra designeren (materialet er valgt). Så står
// budgettet ved byggevinduet som før (udbud: rolle · byggevindue + budget · kontakt), og en side uden spørgsmål springes over.
// Svarene følger med som kvalifikation {rolle, fase, byggevindue, budget, levetid}; contact-form renser dem og lægger dem på
// leadet (timing, budget_raw). Værdierne skal matche ROLLER/FASE/BUDGET/LEVETID i supabase/functions/contact-form/lead.ts.
type Side = 'projekt' | 'rolle' | 'pris' | 'tid' | 'kontakt';
type Kundetype = 'erhverv' | 'privat';
type Spg = 'fase' | 'rolle' | 'vindue' | 'budget' | 'levetid';
const alleSider = (k: Kundetype): Side[] => (k === 'privat' ? ['projekt', 'pris', 'tid', 'kontakt'] : ['projekt', 'rolle', 'pris', 'tid', 'kontakt']);
const ROLLE_V = ['entreprenoer', 'bygherre', 'arkitekt', 'andet'] as const;
const FASE_V = ['projektering', 'udbud', 'udfoerelse', 'drift'] as const;
const BUDGET_V = ['under_100', '100_500', '500_1000', 'over_1000'] as const;
const LEVETID_V = ['under_5', '5_10', '10_20', 'over_20'] as const;

// Fire kvartaler fra det kvartal, man er i om 30 dage (8. december → Q1 næste år). Værdien er '2027-Q1'.
function kvartalerFra(nu: Date, antal = 4) {
  const d = new Date(nu.getTime() + 30 * 86400_000);
  let aar = d.getFullYear(), q = Math.floor(d.getMonth() / 3) + 1;
  const ud: { v: string; q: number; aar: number }[] = [];
  for (let i = 0; i < antal; i++) { ud.push({ v: `${aar}-Q${q}`, q, aar }); if (++q > 4) { q = 1; aar++; } }
  return ud;
}

type Mulighed = { v: string; label: string; sub?: string };
// Et spørgsmål med store knapper. Et klik vælger; er sidens andet spørgsmål også besvaret, går siden selv videre.
function Valg({ q, hint, valg, valgt, tre, onPick, disabled }: { q: string; hint?: string; valg: Mulighed[]; valgt: string; tre?: boolean; onPick: (v: string) => void; disabled?: boolean }) {
  return (
    <fieldset className="trin-felt">
      <legend className="trin-q">{q}</legend>
      {hint && <p className="trin-hint">{hint}</p>}
      <div className={`valg-grid${tre ? ' tre' : ''}`}>
        {valg.map((m) => (
          <button key={m.v} type="button" className={`valg${valgt === m.v ? ' on' : ''}`} aria-pressed={valgt === m.v}
            onClick={() => onPick(m.v)} disabled={disabled}>
            <span>{m.label}</span>{m.sub && <small>{m.sub}</small>}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function ContactForm({ spor, besked = '', konfiguration, lang = 'da' }: { spor?: Spor; besked?: string; konfiguration?: Record<string, string>; lang?: 'da' | 'en' | 'de' | 'sv' | 'nb' }) {
  const T = TXT[lang];
  const en = lang !== 'da';   // engelsk, tysk, svensk og norsk deler de faste valg (ingen danske pladsholdere, fast fejltekst)
  const [form, setForm] = useState({ name: '', company: '', phone: '', email: '', message: '', hp: '' });
  const [urlVariant, setUrlVariant] = useState<Record<string, string> | null>(null);
  const konf = konfiguration ?? urlVariant;
  // Sporet: det, siden har givet (prop), ellers varianten i adressen, ellers ?spor= fra "Send mål"/"Send udbud".
  const [urlSpor, setUrlSpor] = useState<UrlSpor | null>(null);
  const sporNu: Spor = konfiguration ? spor ?? 'besked' : urlVariant ? 'variant' : spor ?? urlSpor ?? 'besked';
  const [budgetpris, setBudgetpris] = useState(false);
  const sporTekst = spor ? null : urlSpor ? SPORTXT[lang][urlSpor] : budgetpris ? BUDGETTXT[lang] ?? null : null;
  // "Hvor fandt I os?" — valgfrit. Besøgerens eget svar vinder over referreren i leadets lead_kanal.
  const [kilde, setKilde] = useState('');
  // Tidsfælde: en formular udfyldt på under 3 sekunder får ingen lead (edge-funktionen afgør det).
  const t0 = useRef(Date.now());
  // Privat eller erhverv (Joachim 01-10-2026): virksomhedsfeltet kræves kun for erhverv.
  // Edge-funktionen kræver ikke virksomhed, så private sendes som "Privatkunde" i det felt.
  const [kundetype, setKundetype] = useState<Kundetype>('erhverv');
  const privat = kundetype === 'privat';
  // siden og svarene
  const [trin, setTrin] = useState<Side>('projekt');
  const trinNu = useRef<Side>('projekt');
  trinNu.current = trin;
  const [rolle, setRolle] = useState('');
  const [fase, setFase] = useState('');
  const [vindue, setVindue] = useState('');
  const [budget, setBudget] = useState('');
  const [levetid, setLevetid] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const trinRef = useRef<HTMLDivElement>(null);
  const flyttet = useRef(false);
  // Næste trins knapper ligger, hvor man lige klikkede: et dobbeltklik må ikke også besvare næste spørgsmål (Fable 08-12)
  const laas = useRef(0);
  const [status, setStatus] = useState<Status>('idle');
  const [errMsg, setErrMsg] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [sentFiles, setSentFiles] = useState(0);
  // contact-form v15: engangsnøglen til mødet på takkesiden (MoedeBooking). Kommer kun, når henvendelsen er blevet et lead.
  const [moede, setMoede] = useState('');
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Kommer man fra en produkt- eller landingsside ("Få pris på denne"), står emnet i ?emne=… og skrives
  // øverst i beskeden, så vi ved, hvad henvendelsen handler om. Sættes efter mount, så server og klient er ens.
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const emne = q.get('emne');
    // efter mount, så server- og klient-HTML er ens
    const us = spor ? null : q.get('spor');
    if (us === 'skitse' || us === 'udbud') setUrlSpor(us);
    else if (!spor && q.get('fase') === 'projektering' && BUDGETTXT[lang]) { setBudgetpris(true); setFase('projektering'); }
    // materialevælgeren spørger også om levetiden; svaret følger med hertil (?levetid=10_20)
    const lt = q.get('levetid');
    if (!spor && LEVETID_V.some((v) => v === lt)) setLevetid(lt!);
    if (besked) setForm((f) => ({ ...f, message: `${besked}\n\n` }));
    else if (emne) setForm((f) => (f.message ? f : { ...f, message: `${lang === 'sv' ? 'Ang.' : lang === 'nb' ? 'Ang.' : lang === 'de' ? 'Betreff:' : en ? 'Re:' : 'Vedr.'} ${emne}\n\n` }));
    setUrlVariant(variantFraUrl(location.search));
    // Erhverv er altid forvalgt (11-12-2026, Joachim: "Bare luk for private. Det er aftalen") — også fra en side med et privat emne
  }, [besked, en, spor]);

  // Nyt trin: fokus på trinnet (skærmlæsere), og ligger formularens top over skærmen, rulles den frem. Ikke ved første visning.
  useEffect(() => {
    if (!flyttet.current) return;
    trinRef.current?.focus({ preventScroll: true });
    const top = formRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [trin]);

  // Svar, der er givet på forhånd: fanen "Udbud og tegninger" er et udbud, og designeren har prisen
  const udenFase = sporNu === 'udbud';
  const udenBudget = sporNu === 'designer' || sporNu === 'variant';
  const udenLevetid = udenFase || udenBudget;
  const faseSvar = fase || (udenFase ? 'udbud' : '');
  const spgPaa = (s: Side): Spg[] =>
    s === 'rolle' ? (udenFase ? ['rolle'] : ['fase', 'rolle'])
      // uden levetid står budgettet ved byggevinduet som før (udbud: rolle · byggevindue + budget · kontakt)
      : s === 'pris' ? (udenLevetid ? [] : ['budget', 'levetid'])
      : s === 'tid' ? (udenLevetid && !udenBudget ? ['vindue', 'budget'] : ['vindue']) : [];
  const svarPaa: Record<Spg, string> = { fase, rolle, vindue, budget, levetid };
  const saetSvar: Record<Spg, (v: string) => void> = { fase: setFase, rolle: setRolle, vindue: setVindue, budget: setBudget, levetid: setLevetid };
  // en side uden spørgsmål (fx budget + levetid fra designeren) springes over
  const siderFor = (k: Kundetype): Side[] => alleSider(k).filter((s) => s === 'projekt' || s === 'kontakt' || spgPaa(s).length > 0);

  function gaaTil(t: Side, k: Kundetype = kundetype) {
    flyttet.current = true;
    laas.current = Date.now() + 400;
    setTrin(t);
    if (status === 'error') { setStatus('idle'); setErrMsg(''); }
    // Hvor langt kommer folk: Plausible-målet "Formular trin" med egenskaberne trin og kundetype (oprettet 09-12-2026)
    try { window.plausible?.('Formular trin', { props: { trin: t, kundetype: k } }); } catch { /* statistik er valgfri */ }
  }
  function naeste(k: Kundetype = kundetype) {
    const l = siderFor(k);
    gaaTil(l[Math.min(l.indexOf(trin) + 1, l.length - 1)], k);
  }
  function tilbage() {
    const l = siderFor(kundetype);
    gaaTil(l[Math.max(l.indexOf(trin) - 1, 0)]);
  }
  // Et klik vælger. Er resten af siden besvaret, går den videre efter et kort øjeblik, så valget nås at blive set.
  // Låsen spærrer imens, så et dobbeltklik ikke også svarer på næste side (Fable 08-12).
  function svar(q: Spg, v: string) {
    if (Date.now() < laas.current) return;
    saetSvar[q](v);
    if (status === 'error') { setStatus('idle'); setErrMsg(''); }
    const her = trin;
    if (spgPaa(her).every((s) => s === q || svarPaa[s])) {
      laas.current = Date.now() + 700;
      setTimeout(() => { if (trinNu.current === her) naeste(); }, 280);
    }
  }
  function videre() {
    if (!spgPaa(trin).every((s) => svarPaa[s])) { setStatus('error'); setErrMsg(T.needSvar); return; }
    naeste();
  }
  function videreFraProjekt() {
    if (!form.message.trim()) { setStatus('error'); setErrMsg(T.needMsg); return; }
    naeste();
  }

  const update = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  function addFiles(list: FileList | File[]) {
    const next = [...files];
    const errs: string[] = [];
    for (const f of Array.from(list)) {
      if (next.some((x) => x.name === f.name && x.size === f.size)) continue;
      if (!EXT.includes(extOf(f.name))) { errs.push(lang === 'sv' ? `${f.name}: filtypen kan inte skickas här` : lang === 'nb' ? `${f.name}: filtypen kan ikke sendes her` : lang === 'de' ? `${f.name}: dieser Dateityp kann hier nicht gesendet werden` : en ? `${f.name}: this file type cannot be sent here` : `${f.name}: den filtype kan ikke sendes her`); continue; }
      if (f.size > MAX_MB * 1024 * 1024) { errs.push(lang === 'sv' ? `${f.name}: större än ${MAX_MB} MB` : lang === 'nb' ? `${f.name}: større enn ${MAX_MB} MB` : `${f.name}: over ${MAX_MB} MB`); continue; }
      if (f.size === 0) { errs.push(lang === 'sv' ? `${f.name}: filen är tom` : lang === 'nb' ? `${f.name}: filen er tom` : lang === 'de' ? `${f.name}: die Datei ist leer` : en ? `${f.name}: the file is empty` : `${f.name}: filen er tom`); continue; }
      if (next.length >= MAX_FILES) { errs.push(lang === 'sv' ? `Högst ${MAX_FILES} filer åt gången` : lang === 'nb' ? `Høyst ${MAX_FILES} filer om gangen` : lang === 'de' ? `Höchstens ${MAX_FILES} Dateien auf einmal` : en ? `Up to ${MAX_FILES} files at a time` : `Højst ${MAX_FILES} filer ad gangen`); break; }
      next.push(f);
    }
    setFiles(next);
    if (errs.length) { setStatus('error'); setErrMsg(errs.join(' · ')); }
    else if (status === 'error') { setStatus('idle'); setErrMsg(''); }
  }
  const removeFile = (i: number) => setFiles((fs) => fs.filter((_, j) => j !== i));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (trin !== 'kontakt' || privat) return;   // Enter før sidste trin sender ikke · private sender aldrig (11-12-2026)
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(form.email)) {
      setStatus('error');
      setErrMsg(T.badEmail);
      return;
    }
    if (!form.name.trim() || !form.message.trim() || (!privat && !form.company.trim())) {
      setStatus('error');
      setErrMsg(privat ? T.needPriv : T.needBiz);
      return;
    }
    setStatus('sending');
    setErrMsg('');
    const headers = { 'Content-Type': 'application/json' };
    let filFejl = false;   // v14: fejler en fil, vises fejlen på trinnet med fillisten, så filen kan fjernes
    try {
      // Trin 1 + 2: filerne lægges i Storage, før beskeden sendes
      let upload_id: string | undefined;
      const sent: { name: string; size: number; path: string }[] = [];
      if (files.length) {
        filFejl = true;
        const { res: r, via } = await formularFetch({
          method: 'POST', headers,
          body: JSON.stringify({ action: 'upload-urls', hp: form.hp, files: files.map((f) => ({ name: f.name, size: f.size, type: f.type })) }),
        });
        const d = await r.json().catch(() => ({}));
        const urls: UploadUrl[] = Array.isArray(d?.files) ? d.files : [];
        if (!r.ok || !d?.success || urls.length !== files.length) throw new Error(d?.error || 'Kunne ikke gøre klar til upload.');
        upload_id = d.upload_id;
        for (let i = 0; i < files.length; i++) {
          setProgress({ i, pct: 0 });
          try {
            await putFil(urls[i].url, via, files[i], (pct) => setProgress({ i, pct }));
          } catch {
            throw new Error(T.fileFail(files[i].name));
          }
          sent.push({ name: files[i].name, size: files[i].size, path: urls[i].path });
        }
        setProgress(null);
        filFejl = false;
      }
      // Trin 3: beskeden
      const { res } = await formularFetch({
        method: 'POST', headers,
        body: JSON.stringify({
          ...form, company: privat ? 'Privatkunde' : form.company, side: location.pathname, upload_id, files: sent,
          spor: sporNu, ...(konf ? { konfiguration: konf } : {}), kilde_svar: kilde, ...hentKilde(), ms: Date.now() - t0.current,
          kvalifikation: { ...(privat ? {} : { rolle: rolle || undefined, fase: faseSvar || undefined }), byggevindue: vindue || undefined, budget: budget || undefined, levetid: levetid || undefined },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        setSentFiles(Number(data.files ?? sent.length));
        if (typeof data.moede === 'string' && /^[a-f0-9]{32}$/.test(data.moede)) setMoede(data.moede);
        setStatus('ok');
        try { window.plausible?.('Henvendelse sendt', { props: { spor: sporNu, kilde: kilde || 'ikke oplyst' } }); } catch { /* statistik er valgfri */ }
      } else {
        throw new Error(data?.error || 'Kunne ikke sende beskeden.');
      }
    } catch (err) {
      setProgress(null);
      setStatus('error');
      const msg = err instanceof Error ? err.message : '';
      // Funktionens egne fejltekster er på dansk; på engelsk vises filfejlen eller en fast tekst.
      setErrMsg(msg && !/^upload /.test(msg) && (!en || /could not be sent|konnte nicht gesendet|kunde inte skickas|kunne ikke sendes/.test(msg)) ? msg : T.fail);
      if (filFejl) { flyttet.current = true; setTrin('projekt'); }
    }
  }

  if (status === 'ok') {
    return (
      <div className="form" id="formular">
        <div className="form-done">
          <h3>{T.thanks(sentFiles)}</h3>
          <p>{T.thanksP}</p>
        </div>
        {(lang === 'da' || lang === 'en') && <NaesteSkridt rolle={rolle} lang={lang} />}
        {moede && <MoedeBooking token={moede} email={form.email} lang={lang} rolle={rolle} />}
      </div>
    );
  }

  const sending = status === 'sending';
  const sendLabel = sending
    ? (progress ? T.sendingFile(progress.i + 1, files.length, progress.pct) : T.sending)
    : T.send(files.length);

  // siderne
  const kvartaler = trin === 'tid' || vindue ? kvartalerFra(new Date()) : [];
  const sidste = kvartaler[kvartaler.length - 1];
  const vindueValg: Mulighed[] = [
    ...kvartaler.map((k) => ({ v: k.v, label: `Q${k.q} ${k.aar}`, sub: T.mdr[k.q - 1] })),
    { v: 'senere', label: T.senere, sub: sidste ? `${T.efter} Q${sidste.q} ${sidste.aar}` : undefined },
    { v: 'ved_ikke', label: T.vedIkke },
  ];
  const vindueNavn = vindueValg.find((m) => m.v === vindue)?.label ?? '';
  const resume = [
    privat ? T.priv : T.biz,
    !privat && faseSvar ? T.faser[faseSvar as keyof typeof T.faser][0] : '',
    !privat && rolle ? T.roller[rolle as keyof typeof T.roller] : '',
    budget ? T.budgetter[budget as keyof typeof T.budgetter] : '',
    levetid ? T.levetider[levetid as keyof typeof T.levetider] : '',
    vindueNavn,
  ].filter(Boolean).join(' · ');

  return (
    <form className="form" id="formular" onSubmit={submit} noValidate ref={formRef}>
      {/* Overskriften følger hele vejen; hjælpelinjen ("vedhæft herunder") kun på trinnet med filfeltet */}
      {sporTekst && (
        <div className="form-spor">
          <h2>{sporTekst.h}</h2>
          {trin === 'projekt' && <p>{sporTekst.p}</p>}
        </div>
      )}
      {/* Honeypot — usynligt for mennesker; bots udfylder det og afvises server-side */}
      <input type="text" name="hp" tabIndex={-1} autoComplete="off" aria-hidden="true"
        value={form.hp} onChange={update}
        style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }} />
      {trin !== 'projekt' && (
        <div className="trin-top">
          <button type="button" className="trin-tilbage" onClick={tilbage} disabled={sending}>← {T.tilbage}</button>
          {trin === 'kontakt' && <span className="trin-sidste">{T.sidste}</span>}
        </div>
      )}
      <div className="trin" ref={trinRef} tabIndex={-1}>
      {trin === 'rolle' && (<div className="trin-par">
        {!udenFase && <Valg q={T.qFase} valgt={fase} onPick={(v) => svar('fase', v)}
          valg={FASE_V.map((v) => ({ v, label: T.faser[v][0], sub: T.faser[v][1] }))} />}
        <Valg q={T.qRolle} valgt={rolle} onPick={(v) => svar('rolle', v)}
          valg={ROLLE_V.map((v) => ({ v, label: T.roller[v] }))} />
        <button type="button" className="btn btn-primary" onClick={videre}>{T.videre} <span className="arr">→</span></button>
      </div>)}
      {trin === 'pris' && (<div className="trin-par">
        <Valg q={privat ? T.qBudgetPriv : T.qBudgetBiz} valgt={budget} onPick={(v) => svar('budget', v)}
          valg={BUDGET_V.map((v) => ({ v, label: T.budgetter[v] }))} />
        <Valg q={privat ? T.qLevetidPriv : T.qLevetidBiz} hint={T.hLevetid} valgt={levetid}
          onPick={(v) => svar('levetid', v)} valg={LEVETID_V.map((v) => ({ v, label: T.levetider[v] }))} />
        <button type="button" className="btn btn-primary" onClick={videre}>{T.videre} <span className="arr">→</span></button>
      </div>)}
      {trin === 'tid' && (<div className="trin-par">
        <Valg q={privat ? T.qVinduePriv : T.qVindueBiz} hint={privat ? T.hVinduePriv : T.hVindueBiz} valgt={vindue} tre
          onPick={(v) => svar('vindue', v)} valg={vindueValg} />
        {spgPaa('tid').includes('budget') && <Valg q={privat ? T.qBudgetPriv : T.qBudgetBiz} valgt={budget} onPick={(v) => svar('budget', v)}
          valg={BUDGET_V.map((v) => ({ v, label: T.budgetter[v] }))} />}
        <button type="button" className="btn btn-primary" onClick={videre}>{T.videre} <span className="arr">→</span></button>
      </div>)}
      {trin === 'kontakt' && <p className="trin-resume">{resume}</p>}
      {trin === 'projekt' && (<>
      {/* Erhverv eller privat: en lille vælger øverst, ikke sin egen side. Et udbud er altid erhverv. */}
      {!udenFase && (
        <div className="kundetype" role="group" aria-label={T.typeAria}>
          {(['erhverv', 'privat'] as const).map((k) => (
            <button key={k} type="button" className={kundetype === k ? 'on' : ''} aria-pressed={kundetype === k}
              onClick={() => setKundetype(k)}>{k === 'privat' ? T.priv : T.biz}</button>
          ))}
        </div>
      )}
      {/* Privat: beskeden i stedet for felterne, ingen videre (11-12-2026: vi sælger ikke til private) */}
      {privat ? <p className="privat-nej" role="status">{T.privNej}{lang === 'da' && <> Lockers kan private dog købe direkte: se vores <a href={`${import.meta.env.BASE_URL}standardskabe/`}>standardskabe</a>, eller tegn dine egne i designeren.</>}</p> : (<>
      <div className="field">
        <label htmlFor="cf-message" className="trin-q">{privat ? T.msgPriv : T.msgBiz}</label>
        <textarea id="cf-message" name="message" required rows={5} value={form.message} onChange={update}
          disabled={sending} placeholder={privat ? T.phPriv : (en ? undefined : PLACEHOLDER[sporNu]) ?? T.phBiz} />
      </div>
      <div className="field">
        <label htmlFor="cf-files">{privat ? T.filesPriv : T.filesBiz}</label>
        <div className={`dropzone${drag ? ' drag' : ''}${sending ? ' off' : ''}`} role="button" tabIndex={sending ? -1 : 0}
          aria-label={T.dzAria}
          onClick={() => !sending && fileRef.current?.click()}
          onKeyDown={(e) => { if (!sending && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fileRef.current?.click(); } }}
          onDragOver={(e) => { e.preventDefault(); if (!sending) setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); if (!sending && e.dataTransfer.files?.length) addFiles(e.dataTransfer.files); }}>
          <input ref={fileRef} id="cf-files" type="file" multiple accept={ACCEPT} hidden disabled={sending}
            onChange={(e) => { if (e.target.files?.length) addFiles(e.target.files); e.target.value = ''; }} />
          <span className="dz-ico" aria-hidden="true">↑</span>
          <span><b>{T.dz1}</b> {T.dz2}</span>
          <small>{T.dzSmall}</small>
        </div>
        {files.length > 0 && (
          <ul className="filelist" aria-label={T.filesAria}>
            {files.map((f, i) => (
              <li key={f.name + f.size}>
                <span className="fn" title={f.name}>{f.name}</span>
                <span className="fs">{fmt(f.size)}</span>
                <button type="button" aria-label={`${T.remove} ${f.name}`} onClick={() => removeFile(i)} disabled={sending}>✕</button>
              </li>
            ))}
          </ul>
        )}
        {files.length === 0 && <p className="fil-senere">{T.filSenere}</p>}
      </div>
      <button type="button" className="btn btn-primary" onClick={videreFraProjekt}>
        {T.videre} <span className="arr">→</span>
      </button>
      </>)}
      </>)}
      {trin === 'kontakt' && (<>
      <p className="trin-q">{T.qKontakt}</p>
      <div className="row">
        <div className="field">
          <label htmlFor="cf-name">{T.name}</label>
          <input id="cf-name" name="name" autoComplete="name" required value={form.name} onChange={update} disabled={sending} />
        </div>
        {privat ? (
          <div className="field">
            <label htmlFor="cf-phone">{T.phone}</label>
            <input id="cf-phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={update} disabled={sending} />
          </div>
        ) : (
          <div className="field">
            <label htmlFor="cf-company">{T.company}</label>
            <input id="cf-company" name="company" autoComplete="organization" required value={form.company} onChange={update} disabled={sending} />
          </div>
        )}
      </div>
      {privat ? (
        <div className="field">
          <label htmlFor="cf-email">{T.email}</label>
          <input id="cf-email" name="email" type="email" autoComplete="email" required value={form.email} onChange={update} disabled={sending} />
        </div>
      ) : (
        <div className="row">
          <div className="field">
            <label htmlFor="cf-email">{T.email}</label>
            <input id="cf-email" name="email" type="email" autoComplete="email" required value={form.email} onChange={update} disabled={sending} />
          </div>
          <div className="field">
            <label htmlFor="cf-phone">{T.phone}</label>
            <input id="cf-phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={update} disabled={sending} />
          </div>
        </div>
      )}
      <div className="field">
        <label htmlFor="cf-kilde">{T.kilde} <span className="valgfrit">{T.optional}</span></label>
        <select id="cf-kilde" name="kilde" value={kilde} onChange={(e) => setKilde(e.target.value)} disabled={sending}>
          <option value="">{T.choose}</option>
          {KILDE_SVAR.map((k) => <option key={k} value={k}>{lang === 'sv' ? KILDE_SV[k] ?? k : lang === 'nb' ? KILDE_NB[k] ?? k : lang === 'de' ? KILDE_DE[k] ?? k : en ? KILDE_EN[k] ?? k : k}</option>)}
        </select>
      </div>
      <button type="submit" className="btn btn-primary" disabled={sending}>
        {sendLabel} <span className="arr">→</span>
      </button>
      </>)}
      </div>
      {status === 'error' && <p className="form-msg err">{errMsg}</p>}
      {lang === 'sv' ? (
      <p className="callback-note">
        Dina uppgifter och filer lagras hos vårt personuppgiftsbiträde och används bara för att svara dig. Läs vår <a href={`${import.meta.env.BASE_URL}en/privacy/`} hrefLang="en">integritetspolicy (på engelska)</a>.
      </p>
      ) : lang === 'nb' ? (
      <p className="callback-note">
        Opplysningene og filene dine lagres hos databehandleren vår og brukes bare til å svare deg. Les <a href={`${import.meta.env.BASE_URL}en/privacy/`} hrefLang="en">personvernerklæringen (på engelsk)</a>.
      </p>
      ) : lang === 'de' ? (
      <p className="callback-note">
        Ihre Angaben und Dateien werden bei unserem Auftragsverarbeiter gespeichert und nur verwendet, um Ihnen zu antworten. Siehe <a href={`${import.meta.env.BASE_URL}de/datenschutz/`}>Datenschutzerklärung</a>.
      </p>
      ) : en ? (
      <p className="callback-note">
        Your details and files are stored with our data processor and used only to reply to you. See our <a href={`${import.meta.env.BASE_URL}en/privacy/`}>privacy policy</a>.
      </p>
      ) : (
      <p className="callback-note">
        Oplysninger og filer gemmes hos vores databehandler og bruges kun til at svare dig — se vores <a href={`${import.meta.env.BASE_URL}privatlivspolitik`}>privatlivspolitik</a>.      </p>
      )}
    </form>
  );
}
