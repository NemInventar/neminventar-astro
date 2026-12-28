// Rene funktioner til contact-form (ingen Deno-API, så de kan testes med node --test).
// lead_kanal i crm_deals_2026_04_12 har en CHECK-regel: ChatGPT/AI, Google, Bing, Byggefakta, Opsøgende,
// Anbefaling, Relation, Opfordret, LinkedIn, Andet, Ukendt. Alt herfra skal lande i den liste.

const SVAR: Record<string, string> = {
  'Google': 'Google',
  'ChatGPT eller anden AI': 'ChatGPT/AI',
  'Anbefaling': 'Anbefaling',
  'LinkedIn': 'LinkedIn',
  'Vi har arbejdet sammen før': 'Relation',
  'Andet': 'Andet',
};

// Den eksterne side, der sendte besøgeren (hostname fra første sidevisning) → lead_kanal.
export function kanalFraHost(h: string): string {
  const s = String(h ?? '').toLowerCase();
  if (!s) return 'Ukendt';
  if (/(chatgpt\.com|openai\.com|perplexity\.ai|copilot\.microsoft\.com|gemini\.google\.com|claude\.ai)/.test(s)) return 'ChatGPT/AI';
  if (/(^|\.)google\./.test(s)) return 'Google';
  if (/(^|\.)bing\.com/.test(s)) return 'Bing';
  if (/linkedin\./.test(s)) return 'LinkedIn';
  return 'Ukendt';
}

// Besøgerens eget svar på "Hvor fandt I os?" vinder; ellers referreren.
export function mapKanal(kildeSvar: string, referrerHost: string): string {
  return SVAR[String(kildeSvar ?? '').trim()] ?? kanalFraHost(referrerHost);
}

// v20: det, en fejl må skrive i loggen. Kundens navn, telefon og mail må ikke stå der, og de gemmer sig i databasens `details`
// ("Failing row contains (…)"), i adressen på et kald (ilike.%mail%), i filnavne og i citater. Tilbage er koden og selve fejlen.
export function fejlTekst(e: unknown): string {
  const o = (e && typeof e === 'object' ? e : { message: e }) as Record<string, unknown>;
  const besked = String(o.message ?? '')
    .replace(/(\b(?:relation|constraint|column|table|function|schema)\s+)?"[^"]*"/g, (m, foer) => (foer ? m : '"…"'))
    .replace(/\?[^\s)]*/g, '?…')
    .replace(/\d{4}-\d{2}\/[0-9a-f-]{36}\/.*/g, '[fil]')
    .replace(/[^\s<>'(]+(?:@|%40)[^\s<>')]+/g, '[mail]')
    .replace(/\+?\d[\d\s().%-]{5,}\d/g, '[tal]');
  return [o.name === 'Error' ? '' : o.name, o.code, o.status ?? o.statusCode, besked.slice(0, 300)].filter(Boolean).join(' · ');
}

// v14 (08-12-2026, Joachim: "estimeret byggevindue og så bare sig Q1 osv · om det er til licitation eller et [direkte
// tilbud] · hvad din rolle er — entreprenør, bygherre, arkitekt, andet"): formularen spørger ét trin ad gangen. Svarene
// kommer som kvalifikation {rolle, fase, byggevindue, budget}; kun kendte værdier bruges, alt andet droppes stille.
// Samme dag, budget: "også helt klart ind med et budget. under 100.000, 100-500, 500-1000, over 1000" (i tusind kr.).
// Samme dag, fase: "hvad er det til. Er det til et udbud / licitation, er det til et igangværende projekt … Brug de
// rigtige ord" → byggeprocessens faser, set fra den der køber inventaret.
export const ROLLER: Record<string, string> = { entreprenoer: 'Entreprenør', bygherre: 'Bygherre', arkitekt: 'Arkitekt / rådgiver', andet: 'Andet' };
export const FASE: Record<string, string> = {
  projektering: 'Projektering (budgetpris)', udbud: 'Udbud / licitation', udfoerelse: 'Igangværende byggeri', drift: 'Eksisterende bygning (drift)',
};
export const BUDGET: Record<string, string> = {
  under_100: 'Under 100.000 kr.', '100_500': '100.000-500.000 kr.', '500_1000': '500.000-1 mio. kr.', over_1000: 'Over 1 mio. kr.',
};
// v16 (10-12-2026, Joachim: "i hvert fald det med hvor lang tid de håber det skal holde"): levetiden står ved siden af
// budgettet, fordi de to sammen afgør materialet ("under 100.000 kr. og over 20 år" er en snak om krydsfiner/HPL og pris).
export const LEVETID: Record<string, string> = {
  under_5: 'Under 5 år', '5_10': '5-10 år', '10_20': '10-20 år', over_20: 'Over 20 år',
};
export type Kvalifikation = { rolle?: string; fase?: string; byggevindue?: string; budget?: string; levetid?: string };

const VINDUE_RE = /^20\d{2}-Q[1-4]$/;
export function rensKvalifikation(x: unknown): Kvalifikation | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  const k: Kvalifikation = {};
  if (typeof o.rolle === 'string' && ROLLER[o.rolle]) k.rolle = o.rolle;
  if (typeof o.fase === 'string' && FASE[o.fase]) k.fase = o.fase;
  if (typeof o.byggevindue === 'string' && (VINDUE_RE.test(o.byggevindue) || o.byggevindue === 'senere' || o.byggevindue === 'ved_ikke')) k.byggevindue = o.byggevindue;
  if (typeof o.budget === 'string' && BUDGET[o.budget]) k.budget = o.budget;
  if (typeof o.levetid === 'string' && LEVETID[o.levetid]) k.levetid = o.levetid;
  return Object.keys(k).length ? k : null;
}

// '2027-Q1' → 'Q1 2027' (samme ord, som formularen viser) · til crm_deals.timing
export function vindueTekst(v?: string): string {
  if (!v) return '';
  if (v === 'senere') return 'Senere end det viste';
  if (v === 'ved_ikke') return 'Ved ikke endnu';
  const [aar, q] = v.split('-');
  return `${q} ${aar}`;
}

// Til crm_deals.timing: kun et rigtigt kvartal. "Senere" og "Ved ikke" må ikke overskrive en kendt periode på leadet
// (kolonnen rummer ellers fx "August 2026 – Juli 2027" fra Byggefakta); de står i beskrivelsen i stedet (Fable 08-12).
export function vindueTiming(v?: string): string | null {
  return v && VINDUE_RE.test(v) ? vindueTekst(v) : null;
}

// Én linje til leadet, mailen og Teams:
// "Entreprenør · udbud / licitation · byggevindue Q1 2027 · budget 100.000-500.000 kr. · skal holde 10-20 år"
export function kvalTekst(k: Kvalifikation | null | undefined): string {
  if (!k) return '';
  const lille = (s: string) => s.replace(/^Under|^Over/, (m) => m.toLowerCase());
  return [
    k.rolle ? ROLLER[k.rolle] : '',
    k.fase ? FASE[k.fase].toLowerCase() : '',
    k.byggevindue ? `byggevindue ${vindueTekst(k.byggevindue)}` : '',
    k.budget ? `budget ${lille(BUDGET[k.budget])}` : '',
    k.levetid ? `skal holde ${lille(LEVETID[k.levetid])}` : '',
  ].filter(Boolean).join(' · ');
}

// v20: den engelske side plywoodlockers.com (ni-apps scripts/plywoodlockers) sender side = "plywoodlockers.com/contact/", altså
// med domænet. Siderne på neminventar.dk sender kun stien ("/kontakt/").
export const erPlywood = (side: unknown) => /^plywoodlockers\.com(?=[/?#]|$)/.test(String(side ?? ''));
// Siden med domænet foran, som den står på leadet, i mailen og i Teams
export const fraSide = (side: string) => (erPlywood(side) ? side : `neminventar.dk${side}`);

// Så meget af beskeden læser vi, og så meget står på leadet. plywoodlockers.com sender op til otte tegnede vægge med kundens egne
// ord til sidst, så dér skæres intet (formularen tager 4.500 tegn og sætter land og montage foran). Dansk er som før v20.
export const MAX_BESKED = 5000, MAX_BESKED_PLYWOOD = 10000;
const MAX_PAA_LEAD = 1500;

export type LeadInput = {
  name: string; company: string; email: string; phone: string; message: string; side: string;
  spor: string; kanal: string; landingsside: string; referrer_host: string; filer: number; permalink?: string;
  kval?: Kvalifikation | null;
};

export function byggLead(i: LeadInput) {
  const who = i.company && i.company !== 'Privatkunde' ? i.company : i.name;
  const kval = kvalTekst(i.kval);
  return {
    title: `Web: ${who}`.slice(0, 120),
    pipeline_stage: 'lead',
    assigned_to: 'joachim',
    created_by: 'claude_auto',
    source_channel: 'Hjemmeside: formular',
    lead_kanal: i.kanal,
    primary_contact: i.name,
    primary_contact_phone: i.phone || null,
    contact_info: [i.name, i.company, i.email, i.phone].filter(Boolean).join(' · '),
    description: [
      i.message.slice(0, erPlywood(i.side) ? MAX_BESKED_PLYWOOD : MAX_PAA_LEAD),
      '',
      `Spor: ${i.spor}${i.filer ? ` · ${i.filer} fil(er)` : ''}`,
      kval ? `Kvalificering: ${kval}` : '',
      i.side ? `Sendt fra: ${fraSide(i.side)}` : '',
      i.landingsside ? `Landingsside: ${fraSide(i.landingsside)}` : '',
      i.referrer_host ? `Kom fra: ${i.referrer_host}` : '',
      i.permalink ? `Konfiguration: ${i.permalink}` : '',
    ].filter((x, n) => x !== '' || n === 1).join('\n'),
    timing: vindueTiming(i.kval?.byggevindue),
    budget_raw: i.kval?.budget ? BUDGET[i.kval.budget] : null,
    next_step: 'Svar inden for én arbejdsdag',
    tags: ['hjemmeside', 'formular', i.spor].filter(Boolean),
  };
}

// Uden Turnstile: udfyldt på under 3 sekunder eller 6+ links i beskeden → mailen sendes, men intet lead.
// ms mangler i gamle v5-kald → ikke mistænkt. Grænsen var 3 links indtil v9: en entreprenør, der indsætter links til
// Dalux, iBinder og Byggefakta, er tre links og en rigtig kunde (Fable 07-10-2026).
// v20: på plywoodlockers.com er hver tegnet væg ét link til siden selv eller til designeren, og man kan gemme otte. Vores egne
// adresser tæller derfor ikke med, når beskeden er sendt derfra (ni-apps.pages.dev er udkastet bag login). Kun selve adressen
// fjernes, så et fremmed link gemt bag vores ("https://plywoodlockers.com/?u=https://…") stadig tælles.
export const MAX_LINKS = 6;
const EGNE_LINKS = /https:\/\/(?:designer\.neminventar\.dk|(?:www\.)?plywoodlockers\.com|ni-apps\.pages\.dev)(?=[/?#\s]|$)/g;
export function erMistaenkelig(x: { ms?: number; message: string; side?: string }): boolean {
  if (typeof x.ms === 'number' && x.ms < 3000) return true;
  const tekst = erPlywood(x.side) ? String(x.message).replace(EGNE_LINKS, '') : String(x.message);
  return (tekst.match(/https?:\/\//g) ?? []).length >= MAX_LINKS;
}
