import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KURV, MAX_VARER, fejlI, gemKurv, iAlt, kundeFra, laegI, laesKurv, ordreKrop, returAf, saetAntal, stedUdenFastland, svarTekst } from './skabskurv.ts';
import { meldKurv } from './klikmaal.ts';

const lager = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
const V = { navn: 'Ida Hansen', telefon: '12 34 56 78', email: 'ida@eksempel.dk', gade: 'Mågevej 1', postnr: '2400', by: 'København NV', besked: '' };
const LEV = { form: 'samlet', trin: 'kantsten', titel: '', tekst: '', inkl: 15627.5, ex: 12502, linjer: [] };

test('kurven: læg i, tæl op, fjern, og alt ugyldigt i lageret falder ud', () => {
  const l = lager();
  let k = laegI([], 'a')!; k = laegI(k, 'b')!; k = laegI(k, 'a')!;
  assert.deepEqual(k, [{ id: 'a', antal: 2 }, { id: 'b', antal: 1 }]); assert.equal(iAlt(k), 3);
  gemKurv(l, k); assert.deepEqual(laesKurv(l), k);
  assert.deepEqual(saetAntal(k, 'a', 0), [{ id: 'b', antal: 1 }]); assert.equal(saetAntal(k, 'a', 99)[0].antal, 50);
  gemKurv(l, []); assert.equal(l.getItem(KURV), null);
  l.setItem(KURV, '[{"id":"<x>","antal":1},{"id":"a","antal":0},{"id":"b","antal":2,"pris":1},null]');
  assert.deepEqual(laesKurv(l), [{ id: 'b', antal: 2 }]);
  l.setItem(KURV, 'ikke json'); assert.deepEqual(laesKurv(l), []);
  assert.equal(laegI(Array.from({ length: MAX_VARER }, (_, i) => ({ id: `x${i}`, antal: 1 })), 'ny'), null);
  assert.equal(laegI([{ id: 'a', antal: 50 }], 'a'), null);
});

test('formularen siger, hvilket felt der mangler', () => {
  assert.equal(fejlI(V, true), null); assert.equal(fejlI(V, false), 'accept');
  for (const [k, x] of [['navn', ' '], ['telefon', '12'], ['email', 'nej'], ['gade', ''], ['postnr', '24'], ['by', '']]) assert.equal(fejlI({ ...V, [k]: x }, true), k);
});

test('bestillingen bærer annoncens kilde og vender tilbage til samme side', () => {
  const b = ordreKrop({ kurv: [{ id: 'a', antal: 2 }], skabe: { a: { titel: 'A', inkl: 1, lev: 1, t: 'kode' } }, v: V, levering: LEV, permalink: 'https://designer.neminventar.dk/designer.html?p=locker&t=kode',
    href: 'https://neminventar.dk/standardskabe/bestil/?skab=a&utm_source=google_ads&utm_term=NI-a&gclid=Cj0abc123456&ordre=gammel&n=gammel#x', referrer: '', turnstile: 'tok' });
  assert.deepEqual(b.utm, { utm_source: 'google_ads', utm_term: 'NI-a', gclid: 'Cj0abc123456' });
  assert.equal(b.retur, 'https://neminventar.dk/standardskabe/bestil/?skab=a&utm_source=google_ads&utm_term=NI-a&gclid=Cj0abc123456');
  assert.deepEqual(b.varer, [{ t: 'kode', antal: 2 }]); assert.deepEqual(b.tilvalg, { form: 'samlet', lev: 'kantsten' });
  assert.equal(b.forventet_inkl, 15627.5); assert.equal(b.kunde, 'privat'); assert.equal(b.kundeinfo.accept, true); assert.equal(b.turnstile, 'tok');
});

test('køb som virksomhed: navn og gyldigt CVR kræves, følger med, og annoncerne til erhverv åbner med Virksomhed', () => {
  const E = { ...V, firma: 'Prøve ApS', cvr: 'DK 45 08 54 73', ref: 'R-1' };
  assert.equal(fejlI(E, true, 'erhverv'), null); assert.equal(fejlI({ ...E, firma: '' }, true, 'erhverv'), 'firma');
  for (const cvr of ['', '4508547', '45085474', 'DE136695976']) assert.equal(fejlI({ ...E, cvr }, true, 'erhverv'), 'cvr', cvr);
  const o = { kurv: [{ id: 'a', antal: 1 }], skabe: { a: { titel: 'A', inkl: 1, lev: 1, t: 'kode' } }, v: E, levering: LEV, permalink: '', href: 'https://neminventar.dk/standardskabe/bestil/?skab=a', referrer: '', turnstile: '' };
  const b = ordreKrop({ ...o, kunde: 'erhverv' }), p = ordreKrop(o);
  assert.equal(b.kunde, 'erhverv'); assert.deepEqual(b.firma, { navn: 'Prøve ApS', cvr: '45085473', ref: 'R-1' }); assert.equal(b.forventet_inkl, p.forventet_inkl);
  assert.equal(p.kunde, 'privat'); assert.ok(!('firma' in p)); assert.notEqual(b.vilkaar_version, p.vilkaar_version);
  assert.equal(kundeFra('?utm_campaign=erhverv-shopping'), 'erhverv'); assert.equal(kundeFra('?utm_campaign=andet'), 'privat'); assert.equal(kundeFra(''), 'privat');
});

test('øer uden fast fragtpris, svar fra serveren og vejen tilbage fra betalingen', () => {
  const L: [number, number, string][] = [[3700, 3799, 'Bornholm']];
  assert.equal(stedUdenFastland('3700', L), 'Bornholm'); assert.equal(stedUdenFastland('2400', L), null); assert.equal(stedUdenFastland('37', L), null);
  assert.match(svarTekst(409), /nye pris/); assert.match(svarTekst(400, 'fragt'), /tilbud/); assert.match(svarTekst(502), /Prøv igen/);
  assert.deepEqual(returAf(`?ordre=12345678-1234-1234-1234-123456789012&n=${'a'.repeat(32)}`), { ordre: '12345678-1234-1234-1234-123456789012', n: 'a'.repeat(32) });
  assert.equal(returAf('?ordre=x&n=y'), null);
});

test('Google Ads får "Lagt i kurv" uden moms, kun fra et annonceklik og aldrig fra os selv', async () => {
  const kald: any[] = []; const send = (async (n: string, i: RequestInit) => { kald.push([n, JSON.parse(String(i.body))]); return {} as never; }) as never;
  await meldKurv('?gclid=Cj0abc123456', 15200, false, send);
  await meldKurv('?utm_source=x', 15200, false, send); await meldKurv('?gclid=Cj0abc123456', 15200, true, send);
  assert.deepEqual(kald, [['google-konvertering', { navn: 'Lagt i kurv', klik_type: 'gclid', klik_id: 'Cj0abc123456', produkt: 'locker', pris: 12160 }]]);
});
