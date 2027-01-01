// Leveringstiden, som siderne siger den. Lockers og omklædningsskabe går hurtigere igennem end resten af inventaret og regnes
// fra den godkendte tegning; alt andet er 8–12 uger fra ordre. Ét sted, så boksen, trinnene og kontaktblokken på samme side
// siger det samme. Sidens egen tekst (landing_web, src/data/engelsk/landing.json) skal passe til.
export const LOCKER_SIDER = new Set([
  'lockers', 'lockers-til-kontor', 'lockers-til-hotel-spa-og-fitness', 'lockers-til-arkitekter', 'hvad-koster-lockers',
  'mobilskab', 'omklaedningsskabe', 'omklaedningsskabe-til-fitnesscentre',
]);

const TEKST = {
  da: {
    inventar: {
      boks: 'Typisk 8–12 uger fra ordre',
      trin: 'I vores egenproduktion, leveret efter byggepladsens tidsplan, typisk 8–12 uger fra ordre.',
      linje: 'Der går typisk 8–12 uger fra ordre til levering',
    },
    lockers: {
      boks: 'Typisk 2–6 uger fra godkendt tegning, alt efter omfang',
      trin: 'I vores egenproduktion, typisk 2–6 uger fra godkendt tegning. Er det mange skabe eller en særlig løsning, aftaler vi tiden i tilbuddet.',
      linje: 'Lockers tager typisk 2–6 uger fra godkendt tegning, alt efter omfang',
    },
  },
  en: {
    inventar: {
      boks: 'Typically 8–12 weeks from order',
      trin: 'In our own production, delivered to the site schedule, typically 8–12 weeks from order.',
      linje: 'Delivery is typically 8–12 weeks from order',
    },
    lockers: {
      boks: 'Typically 2–6 weeks from approved drawings, depending on size',
      trin: 'In our own production, typically 2–6 weeks from approved drawings. For a large order or a special design, we agree the time in the quote.',
      linje: 'Lockers typically take 2–6 weeks from approved drawings, depending on size',
    },
  },
} as const;

/** Standardskabene har faste mål og ingen tegning at godkende, så de samme 2–6 uger regnes fra bestillingen. Teksten på siderne,
 *  afsendelsesdatoen, de strukturerede data og Google-filen kommer herfra (lib/standardskabe.ts). */
export const STANDARDSKABE_UGER = { min: 2, max: 6 };
export const standardskabeTid = `typisk på ${STANDARDSKABE_UGER.min}–${STANDARDSKABE_UGER.max} uger`;

export const leveringstid = (lang: 'da' | 'en', lockers = false) => TEKST[lang][lockers ? 'lockers' : 'inventar'];
