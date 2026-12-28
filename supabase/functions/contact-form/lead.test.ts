// node --test supabase/functions/contact-form/lead.test.ts  (Node 24: TypeScript køres direkte)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapKanal, byggLead, erMistaenkelig, kanalFraHost, rensKvalifikation, vindueTekst, kvalTekst } from './lead.ts';

const CHECK = ['ChatGPT/AI', 'Google', 'Bing', 'Byggefakta', 'Opsøgende', 'Anbefaling', 'Relation', 'Opfordret', 'LinkedIn', 'Andet', 'Ukendt'];

test('kilde_svar vinder over referrer', () => {
  assert.equal(mapKanal('Google', 'chatgpt.com'), 'Google');
  assert.equal(mapKanal('ChatGPT eller anden AI', ''), 'ChatGPT/AI');
  assert.equal(mapKanal('Anbefaling', ''), 'Anbefaling');
  assert.equal(mapKanal('LinkedIn', ''), 'LinkedIn');
  assert.equal(mapKanal('Vi har arbejdet sammen før', ''), 'Relation');
  assert.equal(mapKanal('Andet', ''), 'Andet');
});

test('uden svar bruges referrer, og ukendte værdier bliver Ukendt', () => {
  assert.equal(mapKanal('', 'chatgpt.com'), 'ChatGPT/AI');
  assert.equal(mapKanal('', 'www.google.dk'), 'Google');
  assert.equal(mapKanal('', 'www.bing.com'), 'Bing');
  assert.equal(mapKanal('', 'dk.linkedin.com'), 'LinkedIn');
  assert.equal(mapKanal('', 'krak.dk'), 'Ukendt');
  assert.equal(mapKanal('', ''), 'Ukendt');
  assert.equal(mapKanal('<script>', 'krak.dk'), 'Ukendt');
});

test('alle mapninger overholder CHECK-reglen', () => {
  for (const s of ['Google', 'ChatGPT eller anden AI', 'Anbefaling', 'LinkedIn', 'Vi har arbejdet sammen før', 'Andet', '', 'x'])
    for (const h of ['chatgpt.com', 'google.com', 'bing.com', 'linkedin.com', 'krak.dk', ''])
      assert.ok(CHECK.includes(mapKanal(s, h)), `${s} / ${h}`);
  assert.ok(CHECK.includes(kanalFraHost('perplexity.ai')));
});

test('lead-rækken overholder CHECK-reglerne og bærer kilden', () => {
  const r = byggLead({ name: 'Asmus', company: 'JVST', email: 'a@jvst.dk', phone: '', message: 'Toiletbåse til en pub', side: '/kontakt/', spor: 'besked', kanal: 'ChatGPT/AI', landingsside: '/toiletbaase/', referrer_host: 'chatgpt.com', filer: 2 });
  assert.equal(r.pipeline_stage, 'lead');
  assert.equal(r.created_by, 'claude_auto');
  assert.equal(r.assigned_to, 'joachim');
  assert.equal(r.source_channel, 'Hjemmeside: formular');
  assert.equal(r.lead_kanal, 'ChatGPT/AI');
  assert.equal(r.title, 'Web: JVST');
  assert.equal(r.primary_contact_phone, null);
  assert.match(r.contact_info, /a@jvst\.dk/);
  assert.match(r.description, /Landingsside: neminventar\.dk\/toiletbaase\//);
  assert.match(r.description, /Spor: besked · 2 fil\(er\)/);
  assert.deepEqual(r.tags, ['hjemmeside', 'formular', 'besked']);
});

test('privatkunde får navnet i titlen', () => {
  const r = byggLead({ name: 'Mette', company: 'Privatkunde', email: 'm@x.dk', phone: '12345678', message: 'Garderobe', side: '/', spor: 'skitse', kanal: 'Google', landingsside: '/', referrer_host: 'google.com', filer: 0 });
  assert.equal(r.title, 'Web: Mette');
  assert.equal(r.primary_contact_phone, '12345678');
});

test('mistanke: for hurtig udfyldning eller mange links', () => {
  assert.equal(erMistaenkelig({ ms: 1200, message: 'hej' }), true);
  assert.equal(erMistaenkelig({ ms: 9000, message: 'se http://a.ru http://b.ru https://c.ru http://d.ru http://e.ru http://f.ru' }), true);
  // tre links til udbudsmaterialet er en rigtig kunde, ikke spam (v9)
  assert.equal(erMistaenkelig({ ms: 9000, message: 'Tegninger: https://dalux.com/x https://ibinder.com/y https://byggefakta.dk/z' }), false);
  assert.equal(erMistaenkelig({ ms: 9000, message: 'Vi skal bruge 12 lockers' }), false);
  assert.equal(erMistaenkelig({ ms: undefined, message: 'gammelt v5-kald' }), false);
});

test('v20 mistanke: vores egne links tæller ikke fra plywoodlockers.com, alt andet stoppes som før', () => {
  const side = 'plywoodlockers.com/contact/', seks = 'se http://a.ru http://b.ru https://c.ru http://d.ru http://e.ru http://f.ru';
  const egne = 'https://plywoodlockers.com/?room=gym#draw https://designer.neminventar.dk/designer.html?t=x '.repeat(4);
  assert.equal(erMistaenkelig({ ms: 9000, message: egne, side }), false);
  assert.equal(erMistaenkelig({ ms: 9000, message: egne, side: '/kontakt/' }), true);   // neminventar.dk er uændret
  assert.equal(erMistaenkelig({ ms: 9000, message: egne }), true);
  assert.equal(erMistaenkelig({ ms: 1200, message: 'hello', side }), true);
  assert.equal(erMistaenkelig({ ms: 9000, message: seks, side }), true);
  assert.equal(erMistaenkelig({ ms: 9000, message: egne + seks, side }), true);
  // fremmede links, der ligner vores eller gemmer sig bag dem
  for (const x of ['https://plywoodlockers.com.evil.ru/', 'https://plywoodlockers.com@evil.ru/', 'http://plywoodlockers.com/', 'https://plywoodlockers.com/?u=https://evil.ru/'])
    assert.equal(erMistaenkelig({ ms: 9000, message: `${x} `.repeat(6), side }), true, x);
});

test('v14 kvalifikation: kun kendte værdier, ellers null', () => {
  assert.deepEqual(rensKvalifikation({ rolle: 'entreprenoer', fase: 'udbud', byggevindue: '2027-Q1' }), { rolle: 'entreprenoer', fase: 'udbud', byggevindue: '2027-Q1' });
  assert.deepEqual(rensKvalifikation({ rolle: 'hacker', fase: 'udfoerelse', byggevindue: '2027-Q5' }), { fase: 'udfoerelse' });
  assert.equal(rensKvalifikation({ fase: 'licitation' }), null);
  assert.deepEqual(rensKvalifikation({ byggevindue: 'ved_ikke' }), { byggevindue: 'ved_ikke' });
  assert.deepEqual(rensKvalifikation({ budget: '500_1000' }), { budget: '500_1000' });
  assert.equal(rensKvalifikation({ budget: '1000000' }), null);
  assert.equal(rensKvalifikation({ rolle: '<script>' }), null);
  assert.equal(rensKvalifikation(null), null);
  assert.equal(rensKvalifikation(['entreprenoer']), null);
  assert.equal(rensKvalifikation('entreprenoer'), null);
});

test('v14 kvalifikation: tekst til lead, mail og Teams', () => {
  assert.equal(vindueTekst('2027-Q3'), 'Q3 2027');
  assert.equal(vindueTekst('senere'), 'Senere end det viste');
  assert.equal(vindueTekst('ved_ikke'), 'Ved ikke endnu');
  assert.equal(kvalTekst({ rolle: 'entreprenoer', fase: 'udbud', byggevindue: '2027-Q1' }), 'Entreprenør · udbud / licitation · byggevindue Q1 2027');
  assert.equal(kvalTekst({ fase: 'projektering' }), 'projektering (budgetpris)');
  assert.equal(kvalTekst({ fase: 'drift' }), 'eksisterende bygning (drift)');
  assert.equal(kvalTekst({ byggevindue: '2027-Q2' }), 'byggevindue Q2 2027');
  assert.equal(kvalTekst({ rolle: 'arkitekt', budget: 'over_1000' }), 'Arkitekt / rådgiver · budget over 1 mio. kr.');
  assert.equal(kvalTekst({ budget: '100_500' }), 'budget 100.000-500.000 kr.');
  assert.equal(kvalTekst(null), '');
});

test('v14 kvalifikation på leadet: timing og en linje i beskrivelsen', () => {
  const base = { name: 'Asmus', company: 'JVST', email: 'a@jvst.dk', phone: '', message: 'Inventar til skole', side: '/kontakt/', spor: 'besked', kanal: 'Google', landingsside: '/', referrer_host: '', filer: 0 };
  const r = byggLead({ ...base, kval: { rolle: 'bygherre', fase: 'udfoerelse', byggevindue: '2027-Q2', budget: 'under_100' } });
  assert.equal(r.timing, 'Q2 2027');
  assert.equal(r.budget_raw, 'Under 100.000 kr.');
  assert.match(r.description, /Kvalificering: Bygherre · igangværende byggeri · byggevindue Q2 2027 · budget under 100\.000 kr\./);
  // "Ved ikke endnu" står i beskrivelsen, men skriver ikke i timing (overskriver aldrig en kendt periode)
  const vedIkke = byggLead({ ...base, kval: { byggevindue: 'ved_ikke' } });
  assert.equal(vedIkke.timing, null);
  assert.match(vedIkke.description, /byggevindue Ved ikke endnu/);
  const uden = byggLead(base);
  assert.equal(uden.timing, null);
  assert.equal(uden.budget_raw, null);
  assert.doesNotMatch(uden.description, /Kvalificering/);
});

test('v16 levetid: kun kendte værdier, og den står efter budgettet', () => {
  assert.deepEqual(rensKvalifikation({ budget: 'under_100', levetid: 'over_20' }), { budget: 'under_100', levetid: 'over_20' });
  assert.deepEqual(rensKvalifikation({ levetid: '10_20' }), { levetid: '10_20' });
  assert.equal(rensKvalifikation({ levetid: '25' }), null);
  assert.equal(rensKvalifikation({ levetid: 'evigt' }), null);
  assert.equal(kvalTekst({ levetid: 'under_5' }), 'skal holde under 5 år');
  assert.equal(kvalTekst({ budget: '100_500', levetid: '5_10' }), 'budget 100.000-500.000 kr. · skal holde 5-10 år');
  const base = { name: 'Asmus', company: 'JVST', email: 'a@jvst.dk', phone: '', message: 'Inventar til skole', side: '/kontakt/', spor: 'besked', kanal: 'Google', landingsside: '/', referrer_host: '', filer: 0 };
  const r = byggLead({ ...base, kval: { rolle: 'bygherre', budget: 'under_100', levetid: 'over_20' } });
  assert.match(r.description, /Kvalificering: Bygherre · budget under 100\.000 kr\. · skal holde over 20 år/);
});
