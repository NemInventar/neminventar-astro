// Svensk og norsk light-udgave (/sv/ og /no/, 25-12-2026): sider om lockers. Ét hjem for listen over sider, for hvilken dansk
// side hver af dem svarer til (hreflang) og for de tekster, siderne deler (skabelonen Lockerside.astro, menu og footer).
// Å, ä, ö, æ og ø skrives uden i adressen. Vi svarer på dansk eller engelsk; levering og montage loves ikke uden for Danmark.
import { iNok, iSek, NOK_KURS, SEK_KURS } from './lockerpriser.ts';

export type Nordisk = 'sv' | 'nb';
type Side = { sti: string; navn: string; fod: string; tekst: string; da?: string }; // da = den danske side, den svarer til

const kurs = (k: number, locale: string) => k.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const LOCKERSIDER = {
  sv: {
    locale: 'sv-SE',
    forside: 'sv/',
    valuta: iSek,
    sider: [
      { sti: 'sv/', navn: 'Lockers', fod: 'Lockers i trä', da: 'lockers', tekst: 'Lockers och låsbara skåp efter mått i furuplywood, björkplywood och kompaktlaminat till skolor, idrottshallar och kontor, med pris per fack.' },
      { sti: 'sv/omkladningsskap/', navn: 'Omklädningsskåp', fod: 'Omklädningsskåp', da: 'omklaedningsskabe', tekst: 'Omklädningsskåp och personalskåp till idrottshallar, simhallar, gym och arbetsplatser, i trä och i kompaktlaminat nära duscharna.' },
      { sti: 'sv/skolskap/', navn: 'Skolskåp', fod: 'Skolskåp och elevskåp', tekst: 'Skolskåp och elevskåp i trä efter mått, med bänk, skohylla och kodlås.' },
      { sti: 'sv/kontorsskap/', navn: 'Kontorsskåp', fod: 'Kontorsskåp och personalskåp', da: 'lockers-til-kontor', tekst: 'Kontorsskåp och personalskåp med kodlås till kontor med flexibla arbetsplatser.' },
      { sti: 'sv/vad-kostar-lockers/', navn: 'Priser', fod: 'Vad kostar lockers?', da: 'hvad-koster-lockers', tekst: 'Vad lockers, elevskåp, omklädningsskåp och personalskåp i trä och kompaktlaminat kostar per fack, och vad material, lås, storlek och bänk betyder för priset.' },
    ] as Side[],
    nav: { send: 'Skicka förfrågan', menu: 'Meny', ring: 'Ring oss på' },
    fod: {
      om: 'Lockers, omklädningsskåp och bänkar i trä och kompaktlaminat, ritade i 3D och byggda efter mått i vår egen produktion.',
      paa: 'På svenska', jura: 'Juridik', privat: 'Integritetspolicy (på engelska)', cookies: 'Cookies (på engelska)', andre: 'Andra språk',
      vat: 'VAT-nr', by: 'Köpenhamn NV',
    },
    llms: {
      h: 'Svenska',
      note: 'Priserna är i danska kronor exklusive moms, frakt och montering. Leverans och montering i Sverige: skicka ritningarna och adressen, så svarar vi vad vi kan erbjuda. Vi svarar på danska eller engelska.',
    },
    tekst: (designer: string) => ({
      send: 'Skicka förfrågan',
      byg: 'Bygg skåpen i 3D (på engelska)',
      bygTitel: '3D-verktyget är på engelska och visar pris för leverans i Danmark.',
      svar: 'Ni får svar inom en arbetsdag, på danska eller engelska.',
      eksempel: 'Exempel', vaelger: 'Det här väljer ni',
      leveringH: 'Från ritning till leverans',
      levering: [
        'I Danmark levererar och monterar vi själva. Gäller det en lokal i Sverige skickar ni ritningarna och adressen, så återkommer vi med besked om vad vi kan leverera och om vi kan montera skåpen på plats. Leveranstid samt pris för frakt och eventuell montering står i offerten.',
        `Vi ritar skåpen i 3D efter lokalen, och ni godkänner ritningen innan vi tillverkar. Arkitekten kan hämta modellen som IFC till Revit och ArchiCAD från vårt [3D-verktyg](${designer}) och använda den i förfrågningsunderlaget. Är det en serie med många likadana fack bygger vi först en prototyp, så att lås och gångjärn är provade innan resten tillverkas.`,
      ],
      prisH: 'Pris per fack',
      prisP: `Priserna är beräknade i vårt 3D-verktyg i december 2026, i danska kronor per fack exklusive moms, frakt och montering. Klicka på ett pris för att öppna just det skåpet i 3D-verktyget, där ni kan ändra antal, mått, material och lås. Beloppen i svenska kronor är ungefärliga, vid kursen ${kurs(SEK_KURS, 'sv-SE')} SEK för 1 DKK.`,
      prisTh: ['Exempel', 'Bredd × höjd', 'DKK per fack', 'Ca SEK'],
      prisMer: 'Läs mer om [vad material, lås, storlek och bänk betyder för priset](/sv/vad-kostar-lockers/).',
      asideH: 'Har ni en ritning eller en upphandling?',
      asideP: 'Skicka ritningarna och antalet användare eller mängdförteckningen. Vi återkommer med eventuella frågor och ett pris per post.',
      fotoL: 'Foton', fotoH: ['Från våra', 'leveranser.'],
      visL: '3D-visualiseringar', visH: ['Byggda i', '3D-verktyget.'],
      visP: 'Bilderna är visualiseringar från vårt 3D-verktyg. Öppna ett exempel, ändra antal fack, material eller lås och se priset.',
      faqL: 'Frågor och svar', faqH: ['Det här får vi ofta', 'frågor om.'],
      faq: [
        { q: 'Levererar Nem Inventar till Sverige?', a: 'Skicka ritningarna och adressen, så återkommer vi med besked om vad vi kan leverera och om vi kan montera. I Danmark levererar och monterar vi själva. Vårt kontor ligger i Köpenhamn. Priserna på sidan är i danska kronor exklusive moms, frakt och montering.' },
        { q: 'Vad ska vi skicka för att få en offert?', a: 'En planritning med väggarna markerade och antalet användare räcker för att börja. Gäller det en upphandling skickar ni ritningarna, den tekniska beskrivningen och mängdförteckningen till tilbud@neminventar.dk, så får ni ett pris per post. Vi läser svenska och svarar på danska eller engelska.' },
      ],
      seOgsaa: 'Se även:',
      kontaktL: 'Förfrågan', kontaktH: ['Skicka ritningar och', 'antal användare.'],
      kontaktP: 'En planritning med väggarna markerade och antalet användare räcker för att börja. Skriv gärna på svenska. Vi svarar på danska eller engelska inom en arbetsdag.',
      tilbud: 'Offert', adresse: 'Adress', by: 'Köpenhamn NV',
    }),
  },
  nb: {
    locale: 'nb-NO',
    forside: 'no/',
    valuta: iNok,
    sider: [
      { sti: 'no/', navn: 'Lockers', fod: 'Lockers og låsbare skap', da: 'lockers', tekst: 'Lockers og låsbare skap etter mål i furukryssfiner, bjørkekryssfiner og kompaktlaminat til skoler, idrettshaller og kontorer, med pris per rom.' },
      { sti: 'no/omkledningsskap/', navn: 'Omkledningsskap', fod: 'Omkledningsskap og garderobeskap', da: 'omklaedningsskabe', tekst: 'Omkledningsskap, garderobeskap og personalskap til idrettshaller, svømmehaller, treningssentre og arbeidsplasser, i tre og i kompaktlaminat nær dusjene.' },
      { sti: 'no/mobilhotell/', navn: 'Mobilhotell', fod: 'Mobilhotell og mobilskap', da: 'mobilskab', tekst: 'Mobilhotell og mobilskap i tre etter mål til skoler og arbeidsplasser, med ett låsbart rom til hver telefon.' },
      { sti: 'no/hva-koster-lockers/', navn: 'Priser', fod: 'Hva koster lockers?', da: 'hvad-koster-lockers', tekst: 'Hva lockers, elevskap, omkledningsskap og personalskap i tre og kompaktlaminat koster per rom, og hva materiale, lås, størrelse og benk betyr for prisen.' },
    ] as Side[],
    nav: { send: 'Send forespørsel', menu: 'Meny', ring: 'Ring oss på' },
    fod: {
      om: 'Lockers, omkledningsskap og benker i tre og kompaktlaminat, tegnet i 3D og bygget etter mål i vår egen produksjon.',
      paa: 'På norsk', jura: 'Personvern', privat: 'Personvernerklæring (på engelsk)', cookies: 'Informasjonskapsler (på engelsk)', andre: 'Andre språk',
      vat: 'Dansk mva.-nr.', by: 'København NV',
    },
    llms: {
      h: 'Norsk',
      note: 'Prisene er i danske kroner uten mva., frakt, toll og montering. Levering og montering i Norge: send tegningene og adressen, så svarer vi på hva vi kan tilby. Vi svarer på dansk eller engelsk.',
    },
    tekst: (designer: string) => ({
      send: 'Send forespørsel',
      byg: 'Bygg skapene i 3D (på engelsk)',
      bygTitel: '3D-verktøyet er på engelsk og viser pris for levering i Danmark.',
      svar: 'Dere får svar innen én arbeidsdag, på dansk eller engelsk.',
      eksempel: 'Eksempler', vaelger: 'Dette velger dere',
      leveringH: 'Fra tegning til ferdige skap',
      levering: [
        'I Danmark leverer og monterer vi selv. Gjelder det et bygg i Norge, sender dere tegningene og adressen, så svarer vi på hva vi kan tilby. Tilbudet viser leveringstid, frakt og hva som ellers er med.',
        `Vi tegner skapene i 3D etter lokalet, og dere godkjenner tegningen før vi bygger. Arkitekten kan laste ned modellen som IFC til Revit og ArchiCAD fra [3D-verktøyet](${designer}) vårt og bruke den i anbudsgrunnlaget. Er det en serie med mange like rom, bygger vi først en prototype, så lås og hengsler er prøvd før resten bygges.`,
      ],
      prisH: 'Pris per rom',
      prisP: `Prisene er regnet ut i 3D-verktøyet vårt i desember 2026, i danske kroner per rom uten mva., frakt, toll og montering. Klikk på en pris for å åpne akkurat det skapet i 3D-verktøyet, der dere kan endre antall, mål, materiale og lås. Beløpene i norske kroner er omtrentlige, med kursen ${kurs(NOK_KURS, 'nb-NO')} NOK for 1 DKK.`,
      prisTh: ['Eksempel', 'Bredde × høyde', 'DKK per rom', 'Ca. NOK'],
      prisMer: 'Les mer om [hva materiale, lås, størrelse og benk betyr for prisen](/no/hva-koster-lockers/).',
      asideH: 'Har dere en tegning eller et anbud?',
      asideP: 'Send tegningene og antall brukere, eller mengdeoversikten. Vi kommer tilbake med eventuelle spørsmål og en pris per post.',
      fotoL: 'Foto', fotoH: ['Fra våre', 'leveranser.'],
      visL: '3D-visualiseringer', visH: ['Bygget i', '3D-verktøyet.'],
      visP: 'Bildene er visualiseringer fra 3D-verktøyet vårt, ikke foto. Åpne et eksempel, endre antall rom, materiale eller lås, og se prisen.',
      faqL: 'Spørsmål og svar', faqH: ['Dette blir vi ofte', 'spurt om.'],
      faq: [
        { q: 'Leverer Nem Inventar til Norge?', a: 'Send tegningene og adressen, så svarer vi på hva vi kan tilby. I Danmark leverer og monterer vi selv. Kontoret vårt ligger i København. Prisene på siden er i danske kroner uten mva., frakt, toll og montering.' },
        { q: 'Hva skal vi sende for å få et tilbud?', a: 'En plantegning med veggene markert og antall brukere er nok til å begynne med. Gjelder det et anbud, sender dere tegningene, beskrivelsen og mengdeoversikten til tilbud@neminventar.dk, så får dere en pris per post. Vi leser norsk og svarer på dansk eller engelsk.' },
      ],
      seOgsaa: 'Se også:',
      kontaktL: 'Forespørsel', kontaktH: ['Send tegninger og', 'antall brukere.'],
      kontaktP: 'En plantegning med veggene markert og antall brukere er nok til å begynne med. Skriv gjerne på norsk. Vi svarer på dansk eller engelsk innen én arbeidsdag.',
      tilbud: 'Tilbud', adresse: 'Adresse', by: 'København NV',
    }),
  },
};

/** De svenske og norske sider, der svarer til en dansk landingsside (hreflang). */
export const nordiskeAf = (daSlug: string): { lang: Nordisk; path: string }[] =>
  (['sv', 'nb'] as const).flatMap((lang) => LOCKERSIDER[lang].sider.filter((s) => s.da === daSlug).map((s) => ({ lang, path: s.sti })));
