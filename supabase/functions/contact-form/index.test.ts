// node --test supabase/functions/contact-form/index.test.ts  (kun Node 24: registerHooks og snapshots, ikke deno test)
// Hele funktionen fra kald til svar, uden netværk: Deno, Supabase og fetch er byttet ud med attrapper, der skriver ned, hvad
// funktionen gør. Intet gemmes, og ingen mail sendes.
//
// index.test.ts.snapshot er det, funktionen gjorde med danske henvendelser i version 19 (commit 335b13e): lead, huskeliste, Teams,
// mailen til os, kvitteringen og svaret, tegn for tegn. Skifter den, har en ændring ramt neminventar.dk. Ret den kun, når det er
// meningen: node --test --test-update-snapshots supabase/functions/contact-form/index.test.ts
import { mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { inspect } from 'node:util';

// ---------- attrapperne ----------
const NU = Date.parse('2026-12-28T09:00:00Z');
const LEAD = 'fcd16b2b-eaa5-4e17-858a-850c2be71123', RAEKKE = '6650bfcf-6f4e-435d-8b2b-051ed74a77a9';
const UPLOAD = '11111111-2222-3333-4444-555555555555', MAPPE = `2026-12/${UPLOAD}`;
type Op = { tabel: string; kald: [string, unknown[]][] };
type Verden = {
  db: Op[]; storage: unknown[]; net: { url: string; body: any }[]; log: string[];
  tidligere: unknown[];                      // et lead med samme mail inden for 30 dage
  antalLeads: number;                        // leads fra formularen den sidste time
  spand: Record<string, string>;             // filer, der ligger i Storage: navn → indhold
  mailFejl: number;                          // så mange af de første mails afviser Graph
  fejl: (hvad: string) => unknown;           // en fejl fra databasen, Storage eller nettet
};
let V: Verden;
let uuid = 0;

registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('jsr:')) return { url: 'data:text/javascript,export{}', shortCircuit: true };
    if (spec.startsWith('npm:@supabase/supabase-js')) return { url: 'data:text/javascript,export const createClient=()=>globalThis.__klient()', shortCircuit: true };
    return next(spec, ctx);
  },
});

function dbSvar(o: Op): unknown {
  const [foerste, args] = o.kald[0] ?? ['', []];
  const fejl = V.fejl(`db ${o.tabel} ${foerste}`);
  if (fejl) return { data: null, error: fejl };
  if (o.tabel === 'api_secrets') return { data: { api_key: 'noegle' }, error: null };
  if (foerste === 'insert') return { data: { id: o.tabel.startsWith('crm') ? LEAD : RAEKKE }, error: null };
  if (foerste === 'update') return { data: null, error: null };
  if ((args[1] as any)?.count) return { count: o.tabel.startsWith('crm') ? V.antalLeads : 0, error: null };
  if (String(args[0]).includes('claimed_by')) return { data: V.tidligere, error: null };
  return { data: [], error: null };
}

const klient = () => ({
  from(tabel: string) {
    const o: Op = { tabel, kald: [] };
    V.db.push(o);
    const q: any = new Proxy({}, {
      get(_, navn: string) {
        if (navn === 'then') return (ok: (x: unknown) => void) => ok(dbSvar(o));
        return (...args: unknown[]) => { o.kald.push([navn, args]); return q; };
      },
    });
    return q;
  },
  storage: {
    from: (spand: string) => {
      const skriv = (navn: string, ...args: unknown[]) => { V.storage.push([spand, navn, ...args]); return V.fejl(`storage ${navn}`) ?? null; };
      return {
        async createSignedUploadUrl(sti: string) {
          const error = skriv('createSignedUploadUrl', sti);
          return error ? { data: null, error } : { data: { path: sti, signedUrl: `https://lager/${sti}`, token: 'tk' }, error: null };
        },
        async list(mappe: string, valg: unknown) {
          const error = skriv('list', mappe, valg);
          if (error) throw error;
          return { data: Object.keys(V.spand).map((name) => ({ name })), error: null };
        },
        async createSignedUrls(stier: string[], sek: number) {
          skriv('createSignedUrls', stier, sek);
          return { data: stier.map((s) => ({ signedUrl: `https://lager/${s}?token=x` })), error: null };
        },
        async download(sti: string) {
          const error = skriv('download', sti);
          return error ? { data: null, error } : { data: new Blob([V.spand[sti.split('/').pop()!] ?? '']), error: null };
        },
      };
    },
  },
});

let handler: (r: Request) => Promise<Response>;
Object.assign(globalThis, {
  __klient: klient,
  Deno: { env: { get: (k: string) => (k === 'SUPABASE_URL' ? 'https://db.test' : `test-${k}`) }, serve: (h: typeof handler) => { handler = h; } },
  async fetch(url: string, init?: { body?: any }) {
    if (url.startsWith('https://login.microsoftonline.com/')) return Response.json({ access_token: 't', expires_in: 3600 });
    if (url.endsWith('/varianter.json')) return Response.json({ paletter: {}, typer: [] });
    V.net.push({ url, body: JSON.parse(init!.body) });
    const fejl = V.fejl(`net ${url}`);
    if (fejl) throw fejl;
    if (url.endsWith('/sendMail')) {
      const til = JSON.parse(init!.body).message.toRecipients.map((x: any) => x.emailAddress.address).join(', ');
      return V.mailFejl-- > 0
        ? new Response(`{"error":{"code":"ErrorInvalidRecipients","message":"At least one recipient is not valid: ${til}"}}`, { status: 400 })
        : new Response(null, { status: 202 });
    }
    return Response.json({ ok: true, conversation_id: 'samtale', message_id: 'besked' });
  },
});
Object.defineProperty(globalThis.crypto, 'randomUUID', { value: () => `00000000-0000-4000-8000-${String(++uuid).padStart(12, '0')}`, configurable: true });
console.error = (...a: unknown[]) => { V.log.push(a.map((x) => (typeof x === 'string' ? x : inspect(x, { depth: 9 }))).join(' ')); };
mock.timers.enable({ apis: ['Date'], now: NU });
await import('./index.ts');

async function kald(body: unknown, verden: Partial<Verden> = {}, origin = 'https://neminventar.dk') {
  V = { db: [], storage: [], net: [], log: [], tidligere: [], antalLeads: 0, spand: {}, mailFejl: 0, fejl: () => null, ...verden };
  uuid = 0;
  const r = await handler(new Request('https://db.test/functions/v1/contact-form', { method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify(body) }));
  const tekst = await r.text();
  const mails = V.net.filter((n) => n.url.endsWith('/sendMail')).map((n) => ({ til: n.body.message.toRecipients.map((x: any) => x.emailAddress.address), emne: n.body.message.subject as string, html: n.body.message.body.content as string }));
  const indsat = (tabel: string) => V.db.filter((o) => o.tabel.startsWith(tabel) && o.kald[0]?.[0] === 'insert').map((o) => o.kald[0][1][0] as any);
  return { status: r.status, headers: Object.fromEntries(r.headers), tekst, svar: JSON.parse(tekst), db: V.db, storage: V.storage, net: V.net, log: V.log, mails, indsat };
}

// ---------- danske henvendelser: tegn for tegn som version 19 ----------
const MB = 1024 * 1024;
const BASIS = {
  name: 'Mette Hansen', company: 'Skolen på Bakken', email: 'mette@example.dk', phone: '+45 60 00 00 01', message: 'Vi skal bruge 48 lockers til en gang.\nVæggen er 6 m & <høj>.',
  side: '/kontakt/', landingsside: '/lockers/', referrer_host: 'www.google.dk', kilde_svar: 'Google', spor: 'besked', ms: 42000,
};
const fil = (navn: string, size = 70000) => ({ name: navn, size, path: `${MAPPE}/${navn}` });
const DESIGNER = '(ingen besked)\n\nBygget i designeren (Bænk):\n1. Bænk 70 × 42 × 50 cm — Mål (b × h × d): 70 × 42 × 50 cm · Materiale: Massiv eg, klar olie\n\nLevering: Flatpack · Til kantsten\nPris i designeren: 8.288 kr. inkl. moms (privat)';
const LINK = 'https://designer.neminventar.dk/designer.html?p=baenk&t=abc';

const DANSKE: [string, unknown, Partial<Verden>?][] = [
  ['besked med kvalificering', { ...BASIS, kvalifikation: { rolle: 'bygherre', fase: 'udbud', byggevindue: '2027-Q2', budget: '100_500', levetid: 'over_20' }, utm: { utm_source: 'google' } }],
  ['privatkunde uden telefon', { ...BASIS, company: 'Privatkunde', phone: '', kilde_svar: '' }],
  ['uden virksomhed og kilde (v5-kald)', { name: 'Mette Hansen', email: 'mette@example.dk', message: 'Hej' }],
  ['filer: to nåede frem, én gjorde ikke', { ...BASIS, spor: 'udbud', upload_id: UPLOAD, files: [fil('tegning.pdf', 3 * MB), fil('noter.txt'), fil('væk.pdf')] }, { spand: { 'tegning.pdf': '', 'noter.txt': 'Tre skabe' } }],
  ['ingen filer nåede frem', { ...BASIS, upload_id: UPLOAD, files: [fil('væk.pdf')] }],
  ['føjet til et lead, Milot har taget', { ...BASIS, kvalifikation: { byggevindue: '2027-Q1', budget: 'under_100' } }, { tidligere: [{ id: LEAD, description: 'Den første', claimed_by: 'kontakt@neminventar.dk' }] }],
  ['designeren', { ...BASIS, side: '', landingsside: '', spor: 'designer', message: DESIGNER, permalink: LINK, konfiguration: { t: 'baenk', b: 70 } }],
  ['beregneren', { ...BASIS, side: '/hvad-koster-lockers/', spor: 'beregner', message: 'Overslag fra lockerberegneren\nAntal brugere: 23\nPrisoverslag: 69.000 kr. inkl. moms', permalink: LINK }],
  ['variant', { ...BASIS, spor: 'variant', message: 'Vedr. Højskab i krydsfiner, blå\nAlt. klar olie', konfiguration: { type: 'variant', produkt: 'hoejskab-krydsfiner', kuloer: 'blaa' } }],
  ['den engelske side på neminventar.dk', { ...BASIS, side: '/en/contact/', landingsside: '/en/lockers/', message: 'Re: Lockers\n\n48 lockers for a school' }],
  ['lang besked skæres som før', { ...BASIS, message: `${'Vi skal bruge lockers. '.repeat(300)}SIDSTE LINJE` }],
  ['mistænkelig: udfyldt på under 3 sekunder', { ...BASIS, ms: 800 }],
  ['mistænkelig: seks links', { ...BASIS, message: 'se http://a.ru http://b.ru https://c.ru http://d.ru http://e.ru http://f.ru' }],
  ['mistænkelig: seks links til vores egen designer', { ...BASIS, message: Array(6).fill(LINK).join('\n') }],
  ['loftet på 20 leads i timen', BASIS, { antalLeads: 20 }],
  ['honeypot', { ...BASIS, hp: 'http://spam' }],
  ['dry_run', { ...BASIS, dry_run: true, kvalifikation: { rolle: 'arkitekt' } }],
  ['Graph afviser den første mail: v9-mailen', BASIS, { mailFejl: 1 }],
  ['Graph afviser begge mails', BASIS, { mailFejl: 2 }],
  ['Teams-chatten svarer ikke', BASIS, { fejl: (h) => (h.endsWith('/post-teams') ? new Error('nede') : null) }],
  ['bestil et opkald', { kind: 'opkald', name: 'Mette Hansen', company: 'Skolen', phone: '60 00 00 01', message: 'Lockers', side: '/', ref: 'www.google.dk' }],
  ['opkald uden nummer', { kind: 'opkald', name: 'Mette Hansen', phone: '123' }],
  ['uden besked', { ...BASIS, message: ' ' }],
  ['ugyldigt upload_id', { ...BASIS, upload_id: 'x', files: [fil('tegning.pdf')] }],
  ['en fil-sti fra en anden mappe', { ...BASIS, upload_id: UPLOAD, files: [{ name: 'a.pdf', size: 1, path: '2026-12/andres/a.pdf' }] }],
  ['upload-adresser', { action: 'upload-urls', files: [{ name: 'Tegning æøå 1.PDF', size: MB }, { name: 'foto.heic', size: 50 * MB }] }],
];
for (const [navn, body, verden] of DANSKE) {
  test(`som version 19: ${navn}`, async (t) => {
    const { status, headers, tekst, db, storage, net } = await kald(body, verden);
    t.assert.snapshot({ status, headers, tekst: tekst.replace(/"version":\d+/, '"version":N'), db, storage, net });
  });
}

const AFVISTE: [string, unknown][] = [
  ['ingen filer', []],
  ['11 filer', Array.from({ length: 11 }, (_, i) => ({ name: `${i}.pdf`, size: 10 }))],
  ['60 MB', [{ name: 'a.pdf', size: 10 }, { name: 'model.ifc', size: 60 * MB }]],
  ['.x83', [{ name: 'LV.x83', size: 10 }]],
  ['en tom fil', [{ name: 'tom.pdf', size: 0 }]],
  ['uden filtype', [{ name: 'tegning', size: 10 }]],
];
for (const [navn, files] of AFVISTE) {
  test(`som version 19: afviste filer, ${navn}`, async (t) => {
    const { status, svar } = await kald({ action: 'upload-urls', files });
    t.assert.snapshot({ status, error: svar.error });
  });
}
