// node --test src/lib/klikmaal.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { googleKlik, meldOpkald } from './klikmaal.ts';

const ID = 'EAIaIQobChMI_abc-123';
function optager(fejl?: Error) {
  const kald: { navn: string; init: RequestInit }[] = [];
  const send = async (navn: string, init: RequestInit) => { kald.push({ navn, init }); if (fejl) throw fejl; return {}; };
  return { kald, send: send as never };
}

test('googleKlik: gclid først, ellers gbraid eller wbraid; Meta og et tomt link er ikke et Google-klik', () => {
  assert.deepEqual(googleKlik(`?utm_source=google_ads&gclid=${ID}&gbraid=0AAAAAAAAAA`), { klik_type: 'gclid', klik_id: ID });
  assert.deepEqual(googleKlik('?wbraid=CjkBabcdefghij'), { klik_type: 'wbraid', klik_id: 'CjkBabcdefghij' });
  assert.equal(googleKlik('?fbclid=IwAR1234567890'), null);
  assert.equal(googleKlik('?utm_source=google_ads&utm_medium=cpc'), null);
  assert.equal(googleKlik(''), null);
});

test('meldOpkald: et bestilt opkald fra et annonceklik meldes én gang som "Bestil opkald", uden navn og telefon', async () => {
  const o = optager();
  await meldOpkald(`?utm_source=google_ads&gclid=${ID}`, false, o.send);
  assert.equal(o.kald.length, 1);
  assert.equal(o.kald[0].navn, 'google-konvertering');
  assert.equal(o.kald[0].init.method, 'POST');
  assert.equal(o.kald[0].init.keepalive, true);
  assert.deepEqual(JSON.parse(String(o.kald[0].init.body)), { navn: 'Bestil opkald', klik_type: 'gclid', klik_id: ID });
});

test('meldOpkald: intet kald uden annonceklik eller i vores egne browsere', async () => {
  const o = optager();
  await meldOpkald('?utm_source=mail', false, o.send);
  await meldOpkald(`?gclid=${ID}`, true, o.send);
  assert.equal(o.kald.length, 0);
});

test('meldOpkald: en fejl når aldrig formularen', async () => {
  const o = optager(new TypeError('Failed to fetch'));
  await assert.doesNotReject(meldOpkald(`?gclid=${ID}`, false, o.send));
});
