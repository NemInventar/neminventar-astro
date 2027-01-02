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

// ---------- v20: den engelske side stateofply.com ----------
const PLYWOOD = 'https://stateofply.com';
const ENGELSK = {
  kind: 'besked', lang: 'en', name: 'Anna Weber', email: 'anna@example.com', message: 'Country: Germany\n\n48 lockers for a <school> corridor.\nThe wall is 6 m wide.',
  side: 'stateofply.com/contact/', spor: 'besked', referrer_host: 'www.google.de', ms: 42000,
};
// Kvitteringen som læseren ser den: et afsnit pr. linje
const somTekst = (html: string) => html.replace(/<br>|<\/p>|<\/div>/g, '\n').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim().split('\n').map((l) => l.trim()).filter(Boolean);
const LOEFTER = /warrant|guarant|install|deliver|week|garanti|montage|levering/i;

test('v20: kvitteringen er på engelsk, ord for ord, og lover kun et svar', async () => {
  const { status, headers, mails, svar } = await kald(ENGELSK, {}, PLYWOOD);
  assert.equal(status, 200);
  assert.equal(headers['access-control-allow-origin'], PLYWOOD);
  assert.deepEqual([svar.success, svar.files, svar.file_errors], [true, 0, []]);
  assert.equal(mails.length, 2);
  assert.deepEqual([mails[1].til, mails[1].emne], [['anna@example.com'], 'We have your message']);
  assert.deepEqual(somTekst(mails[1].html), [
    'Hello Anna,',
    'Thank you for writing to us on stateofply.com. We have your message. Joachim or Milot replies in English within one working day.',
    'This is what you wrote',
    'Country: Germany', '48 lockers for a <school> corridor.', 'The wall is 6 m wide.',
    'If you have something to add, reply to this email. If it is urgent, call +45 42 42 26 84.',
    'Kind regards', 'State of Ply',
    'Nem Inventar ApS · Mågevej 73, st., 2400 Copenhagen NV, Denmark · hello@stateofply.com',
  ]);
  assert.doesNotMatch(mails[1].html, LOEFTER);
  assert.doesNotMatch(mails[1].html, /<school>|Hej|Mvh|København/);
});

test('v20: lead, huskeliste, Teams og mailen til os siger stateofply.com og er ellers på dansk', async () => {
  const { mails, indsat, net, db } = await kald(ENGELSK, {}, PLYWOOD);
  const [lead] = indsat('crm_deals'), [opgave] = indsat('team_memory');
  assert.equal(lead.title, 'Web: Anna Weber');            // virksomhed er ikke et krav: private må også skrive
  assert.equal(lead.source_channel, 'Hjemmeside: formular');
  assert.match(lead.description, /^Sendt fra: stateofply\.com\/contact\/$/m);
  assert.match(opgave.content, /^Henvendelse fra stateofply\.com \(Google, spor besked\)\. Lead i CRM: /);
  const teams = net.find((n) => n.url.endsWith('/post-teams'))!.body;
  assert.equal(teams.title, 'Ny henvendelse: Anna Weber');
  assert.equal(teams.lines[0], 'Formularen på stateofply.com/contact/ · kilde Google');
  assert.deepEqual(mails[0].til, ['tilbud@neminventar.dk', 'js@neminventar.dk', 'kontakt@neminventar.dk']);
  assert.match(mails[0].emne, /^Web-henvendelse: Anna Weber/);
  assert.match(mails[0].html, /Sendt fra<\/td><td[^>]*>stateofply\.com\/contact\/</);
  assert.match(mails[0].html, /Skrev fra den engelske side stateofply\.com, så svar på engelsk\./);
  assert.doesNotMatch(JSON.stringify([db, mails[0], teams]), /neminventar\.dkplywood|fra neminventar\.dk|på neminventar\.dk/);
  // reserven, når Graph afviser den første mail
  const v9 = (await kald(ENGELSK, { mailFejl: 1 }, PLYWOOD)).mails[1].html;
  assert.match(v9, /Ny henvendelse fra stateofply\.com<.*Sendt fra<\/td><td>stateofply\.com\/contact\/</s);
});

test('v20: designeren med lang "en" får den engelske kvittering, og alt hos os er som uden lang', async () => {
  const body = { ...BASIS, side: '', landingsside: '', spor: 'designer', message: `Sprog: engelsk (designeren på engelsk) — svar på engelsk\n\n${DESIGNER}`, permalink: LINK };
  // v22: den engelske designer sendte aldrig lang, så dens gæster fik den danske kvittering. Beskedens første linje er nok
  const uden = await kald(body), en = await kald({ ...body, lang: 'en' });
  assert.equal(uden.mails[1].emne, 'We have your message');
  assert.equal((await kald({ ...body, message: DESIGNER })).mails[1].emne, 'Vi har fået din henvendelse');
  assert.equal(en.mails[1].emne, 'We have your message');
  assert.match(en.mails[1].html, /Thank you for writing to us\. We have.*<a href="https:\/\/designer[^"]+">See your design in the 3D designer<\/a>/);
  assert.deepEqual(en.mails[0], uden.mails[0]);
  assert.deepEqual(en.db, uden.db);
});

test('v20: et andet sprog fra neminventar.dk er uændret, og overslaget fra beregneren er det samme', async () => {
  for (const x of [{ ...BASIS, lang: 'da' }, { ...BASIS, lang: 'de' }]) assert.deepEqual((await kald(x)).net, (await kald(BASIS)).net);
  const o = { ...BASIS, spor: 'beregner', message: 'Overslag fra lockerberegneren' };
  assert.equal((await kald({ ...o, lang: 'en' })).mails[1].emne, 'Dit overslag fra Nem Inventar');
});

const TJEK = { ...BASIS, spor: 'tjekliste', side: '/forespoergsel-paa-fast-inventar/', message: 'Vil gerne have tjeklisten på mail.' };
test('v24: tjeklisten sendes på sidens sprog, og leadet laves som for andre henvendelser', async () => {
  const T = ['crm_deals', 'team_memory', 'henvendelse_teams'];
  const antal = (x: Awaited<ReturnType<typeof kald>>) => T.map((t) => x.indsat(t).length); // læses før næste kald: indsat ser altid den nyeste verden
  const som = antal(await kald({ ...TJEK, spor: 'besked' })), en = await kald({ ...TJEK, side: '/en/guides/joinery-quote/' }), da = await kald(TJEK);
  assert.deepEqual(antal(da), som);
  assert.ok(som[0] === 1 && som[1] === 1);
  assert.equal(da.status, 200);
  assert.match(da.svar.moede, /^[a-f0-9]{32}$/);
  assert.equal(da.mails.length, 2);
  assert.deepEqual(da.mails[1].til, ['mette@example.dk']);
  assert.equal(da.mails[1].emne, '4 ting, der skal med, når I beder om pris på fast inventar');
  assert.equal((da.mails[1].html.match(/<li /g) ?? []).length, 4);
  assert.match(da.mails[0].html, /Mette Hansen fra Skolen på Bakken bad om tjeklisten til en forespørgsel på mail\./);
  assert.equal(en.mails[1].emne, '4 things to include when you ask for a price on built-in joinery');
  assert.doesNotMatch(en.mails[1].html.split('Nem Inventar ApS')[0], /[æøå]/i);
  assert.equal(da.indsat('web_henvendelser')[0].spor, 'tjekliste');
});
test('v24: navnet escapes, og bots og mistænkelige får ingen tjekliste', async () => {
  const x = await kald({ ...TJEK, name: '<b>x</b>' });
  assert.ok(!x.mails[1].html.includes('<b>x'));
  assert.equal((await kald({ ...TJEK, hp: 'x' })).mails.length, 0);
  const hurtig = await kald({ ...TJEK, ms: 500 });
  assert.equal(hurtig.mails.length, 1);
  assert.equal(hurtig.indsat('crm_deals').length, 0);
});

test('v20: kun stateofply.com selv er den engelske side', async () => {
  for (const side of ['stateofply.com.evil.ru/', '/stateofply.com/', 'xstateofply.com/']) {
    const { mails, svar } = await kald({ ...ENGELSK, lang: undefined, side });
    assert.equal(mails[1].emne, 'Vi har fået din henvendelse', side);
    assert.equal(svar.file_errors, undefined);
  }
  assert.equal((await kald(ENGELSK, {}, 'https://stateofply.com.evil.ru')).headers['access-control-allow-origin'], 'https://neminventar.dk');
});

// Otte gemte væg, som tegneværktøjet skriver dem (ni-apps scripts/plywoodlockers/tool.js, words() og list()), og kundens ord til sidst
const VAEG = (adresse: string) => (_: unknown, i: number) => `${i + 1}. ${24 + i} lockers for a school corridor, 3.64 m wide, 1.61 m high and 40 cm deep. Doors: blue. Price on the site: €9,458, excl. VAT, delivery and installation.\n${adresse}`;
const KORT = `${PLYWOOD}/?room=school&people=48&doors=blue&width=3.7#draw`;
const LANG = `https://designer.neminventar.dk/designer.html?lang=en&fra=plywood&p=locker&t=${'eyJzb2VqbGVyIjoxNi'.repeat(16)}`;
const SIDSTE = 'My own line: can you also make the benches?';

for (const [navn, adresse] of [['korte adresser', KORT], ['lange adresser til designeren', LANG], ['udkastet bag login', KORT.replace(PLYWOOD, 'https://ni-apps.pages.dev/forslag/plywoodlockers')]]) {
  test(`v20: otte gemte vægge og en linje selv er ikke spam, og den sidste linje er med (${navn})`, async () => {
    const message = `Country: Germany\n\n${Array.from({ length: 8 }, VAEG(adresse)).join('\n\n')}\n\n${SIDSTE}`;
    const toer = await kald({ ...ENGELSK, message, dry_run: true }, {}, PLYWOOD);
    assert.equal(toer.svar.mistanke, false);
    assert.ok(toer.svar.lead.description.includes(SIDSTE));
    assert.equal(toer.svar.receipt.subject, 'We have your message');
    assert.deepEqual([toer.db.length, toer.net.length], [0, 0]);
    const { indsat, mails } = await kald({ ...ENGELSK, message }, {}, PLYWOOD);
    assert.ok(indsat('crm_deals')[0].description.startsWith(message));
    assert.equal(indsat('web_henvendelser')[0].message, message);
    assert.equal(mails.length, 2);
    for (const m of mails) assert.ok(m.html.includes(SIDSTE));
  });
}

test('v20: en lang besked skæres ikke, heller ikke når den føjes til et lead med en lang besked', async () => {
  const message = `Country: Germany\nInstallation: Our contractor or our own people\n\n${'We need lockers for the hall. '.repeat(200)}\n${SIDSTE}`;
  assert.ok(message.length > 6000);
  assert.ok((await kald({ ...ENGELSK, message }, {}, PLYWOOD)).indsat('crm_deals')[0].description.includes(SIDSTE));
  const { db } = await kald({ ...ENGELSK, message }, { tidligere: [{ id: LEAD, description: 'x'.repeat(6000), claimed_by: null }] }, PLYWOOD);
  const rettet = db.find((o) => o.kald[0]?.[0] === 'update' && o.tabel.startsWith('crm'))!.kald[0][1][0] as any;
  assert.ok(rettet.description.includes(SIDSTE));
});

test('v20: spam fra den engelske side stoppes stadig: intet lead, ingen Teams og ingen kvittering', async () => {
  const seks = 'se http://a.ru http://b.ru https://c.ru http://d.ru http://e.ru http://f.ru';   // det gamle eksempel fra lead.test.ts
  for (const x of [{ message: seks }, { message: `${KORT}\n${seks}` }, { ms: 1200 }]) {
    const { indsat, net, mails } = await kald({ ...ENGELSK, ...x }, {}, PLYWOOD);
    assert.equal(indsat('crm_deals').length, 0);
    assert.equal(net.filter((n) => n.url.endsWith('/post-teams')).length, 0);
    assert.deepEqual(mails.map((m) => m.til.length), [3]);   // kun mailen til os selv, som før
  }
});

// ---------- v21: hvem kvitteringen kommer fra ----------
const breve = (net: Verden['net']) => net.filter((n) => n.url.endsWith('/sendMail')).map((n) => [decodeURIComponent(n.url.split('/users/')[1].split('/')[0]), n.body.message.replyTo?.[0]?.emailAddress.address]);
test('v21: kvitteringen fra den engelske side kommer fra hello@stateofply.com, alt andet fra tilbud@', async () => {
  assert.deepEqual(breve((await kald(ENGELSK, {}, PLYWOOD)).net), [['tilbud@neminventar.dk', 'anna@example.com'], ['hello@stateofply.com', 'hello@stateofply.com']]);
  const designer = await kald({ ...BASIS, lang: 'en' });
  assert.deepEqual(breve(designer.net).map((x) => x[0]), ['tilbud@neminventar.dk', 'tilbud@neminventar.dk']);
  assert.match(designer.mails[1].html, /Kind regards<br>Nem Inventar<.*Denmark · tilbud@neminventar\.dk</s);
});
test('v21: kan hello@ ikke sende, får kunden kvitteringen fra tilbud@, og svaret går stadig til hello@', async () => {
  const { net, svar, log } = await kald(ENGELSK, { fejl: (h) => (h.includes('hello%40stateofply.com') ? new Error('403') : null) }, PLYWOOD);
  assert.equal(svar.success, true);
  assert.deepEqual(breve(net), [['tilbud@neminventar.dk', 'anna@example.com'], ['hello@stateofply.com', 'hello@stateofply.com'], ['tilbud@neminventar.dk', 'hello@stateofply.com']]);
  assert.equal(log.length, 1);
});

// ---------- v22: kvitteringen på gæstens sprog ----------
const EMNE = { en: 'We have your message', da: 'Vi har fået jeres besked', de: 'Wir haben Ihre Nachricht erhalten', sv: 'Vi har fått ert meddelande', no: 'Vi har fått meldingen deres', fr: 'Nous avons bien reçu votre message', nl: 'Wij hebben uw bericht ontvangen' };
const SVARER = { en: /replies in English within one working day/, da: /svarer inden for én arbejdsdag/, de: /innerhalb eines Arbeitstages auf Englisch/, sv: /på danska eller engelska inom en arbetsdag/, no: /innen én arbeidsdag, på dansk eller engelsk/, fr: /en anglais ou en danois sous un jour ouvré/, nl: /binnen één werkdag, in het Engels of Deens/ };
const LOEFTE_ALLE = /garant|warrant|montage|monter|install|einbau|liefer|levering|leveran|livrais|\buger\b|wochen|veckor|\buker\b|semaines|\bweken\b|kosovo|[!–—]/i;
for (const [lang, emne] of Object.entries(EMNE) as [keyof typeof EMNE, string][]) {
  test(`v22: kvitteringen på ${lang}, fra siden og fra designeren`, async () => {
    const side = `stateofply.com/${lang === 'en' ? '' : `${lang}/`}`;
    const x = await kald({ ...ENGELSK, lang, side: `${side}kontakt/`, permalink: 'https://designer.neminventar.dk/designer.html?p=locker' }, {}, PLYWOOD);
    const [os, kunde] = x.mails;
    assert.equal(kunde.emne, emne);
    assert.deepEqual(breve(x.net)[1], ['hello@stateofply.com', 'hello@stateofply.com']);
    const tekst = somTekst(kunde.html);
    assert.match(tekst[1], SVARER[lang]); assert.match(tekst[1], /stateofply\.com/);
    assert.match(tekst[0], /Anna/); assert.ok(tekst.includes('State of Ply'));
    assert.ok(tekst.includes('48 lockers for a <school> corridor.'));
    assert.doesNotMatch(tekst.filter((l) => !/lockers/.test(l)).join('\n'), LOEFTE_ALLE);
    if (lang !== 'en') assert.doesNotMatch(kunde.html, /Kind regards|Thank you|Copenhagen NV/);
    assert.match(os.html, /stateofply\.com/);
    // designeren sender fra og lang, eller kun linket
    const link = `https://designer.neminventar.dk/designer.html?p=locker&lang=${lang}&fra=plywood&t=abc`;
    const besked = `Sprog: tysk (x)\n\nBuilding: Aarhus\n\nBygget i designeren (Lockers):\n1. Lockers — Material: Pine\n\nPris i designeren: 10 kr.`;
    for (const b of [{ fra: 'plywood', lang, permalink: '' }, { permalink: link }]) {
      const d = await kald({ ...ENGELSK, lang: undefined, side: '', spor: 'designer', message: besked, ...b }, {}, 'https://designer.neminventar.dk');
      assert.equal(d.mails[1].emne, emne);
      assert.match(d.indsat('crm_deals')[0].description, new RegExp(`^Sendt fra: ${side.replace('.', '\\.')}$`, 'm'));
      assert.match(d.mails[1].html, /Building: Aarhus/); assert.doesNotMatch(d.mails[1].html, /Bygget i designeren|Sprog:/);
      assert.equal(breve(d.net)[1][0], 'hello@stateofply.com');
    }
  });
}
test('v22: en side, der ikke er vores, bliver ikke State of Ply af feltet fra', async () => {
  const x = await kald({ ...BASIS, fra: 'plywood', lang: 'de', permalink: 'https://evil.example/?fra=plywood&lang=de' });

  assert.equal(x.mails[1].emne, 'Vi har fået din henvendelse');
});

// ---------- v20: filerne ----------
const koder = (svar: any) => svar.file_errors.map((f: any) => [f.index, f.name, f.code]);
const upload = (files: unknown[]) => kald({ action: 'upload-urls', lang: 'en', files }, {}, PLYWOOD);

test('v20: hver fil, vi ikke kan tage, har sin egen kode, og intet er lagt klar', async () => {
  const elleve = await upload(Array.from({ length: 11 }, (_, i) => ({ name: `${i + 1}.pdf`, size: 10 })));
  assert.deepEqual([elleve.status, koder(elleve.svar)], [400, [[10, '11.pdf', 'too_many']]]);
  assert.deepEqual(koder((await upload([{ name: 'plan.pdf', size: 10 }, { name: 'model.ifc', size: 60 * MB }])).svar), [[1, 'model.ifc', 'too_large']]);
  assert.deepEqual(koder((await upload([{ name: 'LV.x83', size: 10 }])).svar), [[0, 'LV.x83', 'type']]);
  assert.deepEqual(koder((await upload([{ name: 'empty.pdf', size: 0 }])).svar), [[0, 'empty.pdf', 'empty']]);
  // alt på én gang: når de to dårlige er væk, er der plads til de ni andre
  const blandet = await upload([{ name: 'LV.x83', size: 10 }, { name: 'model.ifc', size: 60 * MB }, ...Array.from({ length: 9 }, (_, i) => ({ name: `${i}.pdf`, size: 10 }))]);
  assert.deepEqual(koder(blandet.svar), [[0, 'LV.x83', 'type'], [1, 'model.ifc', 'too_large']]);
  assert.equal(blandet.storage.length, 0);
  const gode = await upload([{ name: 'plan.pdf', size: 50 * MB }, { name: 'LV.zip', size: 10 }]);
  assert.deepEqual([gode.status, gode.svar.files.length, gode.svar.file_errors], [200, 2, undefined]);
});

test('v20: en fil, der ikke kom med, stopper ikke beskeden og står i svaret, kvitteringen og mailen til os', async () => {
  const files = [fil('plan.pdf'), { name: 'LV.x83', size: 10, code: 'type' }, { name: 'model.ifc', size: 60 * MB, code: 'too_large' }, fil('photo.jpg'), { name: 'a.pdf', size: 1, path: '2026-12/andres/a.pdf' }];
  const { status, svar, mails, indsat } = await kald({ ...ENGELSK, upload_id: UPLOAD, files }, { spand: { 'plan.pdf': '' } }, PLYWOOD);
  assert.deepEqual([status, svar.success, svar.files], [200, true, 1]);
  assert.deepEqual(koder(svar), [[1, 'LV.x83', 'type'], [2, 'model.ifc', 'too_large'], [3, 'photo.jpg', 'not_received'], [4, 'a.pdf', 'not_received']]);
  const kvit = somTekst(mails[1].html);
  assert.ok(kvit.includes('We have received 1 file.'));
  assert.ok(kvit.includes('We did not receive LV.x83, model.ifc, photo.jpg, a.pdf. Please reply to this email with a ZIP file or a link.'));
  assert.match(mails[0].html, /valgte 5 fil\(er\), men 4 nåede ikke frem til Storage\. Spørg efter dem på mail\. Ikke modtaget: LV\.x83 \(filtypen tager vi ikke\), model\.ifc \(over 50 MB\), photo\.jpg \(nåede ikke frem\), a\.pdf \(nåede ikke frem\)\./);
  assert.deepEqual(indsat('web_henvendelser')[0].files.map((f: any) => f.name), ['plan.pdf']);
});

test('v20: et ugyldigt upload_id og en kode, vi ikke kender, taber heller ikke beskeden', async () => {
  const { status, svar, mails, indsat } = await kald({ ...ENGELSK, upload_id: 'x', files: [fil('plan.pdf'), { name: '<b>x</b>.pdf', code: '<script>' }] }, {}, PLYWOOD);
  assert.deepEqual([status, koder(svar)], [200, [[0, 'plan.pdf', 'not_received'], [1, '<b>x</b>.pdf', 'not_received']]]);
  assert.equal(indsat('web_henvendelser')[0].upload_id, null);
  for (const m of mails) assert.doesNotMatch(m.html, /<b>x<\/b>|<script>/);
});

// ---------- v20: loggen ----------
test('v20: kundens navn, telefon og mail står aldrig i loggen, uanset hvad der fejler', async () => {
  const kunde = { name: 'Mette Hansen', email: 'mette@example.dk', phone: '+45 60 00 00 01' };
  const raekke = { name: 'PostgrestError', code: '23514', message: 'new row for relation "crm_deals_2026_04_12" violates check constraint "lead_kanal_check"', details: `Failing row contains (${kunde.name}, ${kunde.email}, ${kunde.phone}).`, hint: null };
  const adresse = new TypeError(`error sending request for url (https://db.test/rest/v1/crm?contact_info=ilike.%25mette%40example.dk%25&p=%256%250%250)`);
  const lager = new Error(`Invalid key: ${MAPPE}/01_Mette Hansen 60000001.pdf`);
  const vaerdi = { message: `invalid input syntax for type uuid: "Mette Hansen"`, code: '22P02' };
  const fejl = [() => raekke, () => adresse, () => vaerdi, (h: string) => (h.startsWith('storage') ? lager : null)];
  const besked = { ...BASIS, upload_id: UPLOAD, files: [fil('Mette Hansen.txt')] };
  let linjer: string[] = [];
  for (const body of [besked, { ...besked, side: 'stateofply.com/contact/', lang: 'en' }, { kind: 'opkald', ...kunde }, { ...BASIS, hp: 'x' }, { action: 'upload-urls', files: [{ name: 'Mette Hansen.pdf', size: 1 }] }]) {
    for (const f of fejl) linjer = linjer.concat((await kald(body, { fejl: f, spand: { 'Mette Hansen.txt': 'x' } })).log);
    // hver tabel for sig, så også de sidste trin nås · og Graph, der gentager modtagerens adresse
    for (const t of ['crm', 'team_memory', 'web_henvendelser', 'henvendelse_teams']) linjer = linjer.concat((await kald(body, { fejl: (h) => (h.startsWith(`db ${t}`) && h.endsWith('insert') ? raekke : null) })).log);
    linjer = linjer.concat((await kald(body, { mailFejl: 9 })).log);
  }
  assert.ok(linjer.length > 30, `kun ${linjer.length} linjer`);
  const alt = linjer.join('\n');
  assert.doesNotMatch(alt, /mette|hansen|example\.dk|60 00 00 01|60000001|%256/i);
  // og fejlen kan stadig findes
  assert.match(alt, /lead fejlede PostgrestError · 23514 · new row for relation "crm_deals_2026_04_12" violates check constraint "lead_kanal_check"/);
  assert.match(alt, /Graph sendMail: 400 ErrorInvalidRecipients/);
});
