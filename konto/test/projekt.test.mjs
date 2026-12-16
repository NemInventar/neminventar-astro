// B2B-portalen (Fable 16-12-2026): kunderejsens regler (projekt-rejse.mjs), projektsiden og projektlisten på Min side
// (projekt-visning.mjs) — renderet i Node mod de opdigtede eksempler (projekt-eksempel.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRIN, FASER, rejseAf, faserAf, faseNu, naesteTrin, resume } from '../src/lib/projekt-rejse.mjs';
import { renderProjekt, renderProjektFejl, renderProjektListe } from '../src/lib/projekt-visning.mjs';
import { PROJEKT_AFKLARING, PROJEKT_PRODUKTION, EKSEMPLER } from '../src/lib/projekt-eksempel.mjs';
import { projektAdresse, sikkerRetur, loginAdresse } from '../src/lib/adresser.mjs';
import { ordvagt } from '../vendor/webordre/ordvagt.mjs';
import { t } from '../src/lib/tekst.mjs';

const tekstAf = (html) => html.replace(/<(div|p|td|th|tr|small|li|b|span|em|h1|h2)\b[^>]*>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const sektion = (h, id) => {
  const i = h.indexOf(`id="h-${id}"`);
  if (i < 0) return null;
  const j = h.indexOf('</section>', i);
  return h.slice(i, j);
};

test('rejsen: 16 trin i seks faser, hvert trin hører til en kendt fase', () => {
  assert.equal(TRIN.length, 16);
  assert.deepEqual(FASER, ['tilbud', 'afklaring', 'tegning', 'produktion', 'levering', 'aflevering']);
  for (const x of TRIN) assert.ok(FASER.includes(x.fase), x.k);
  // Joachims eksempler (16-12-2026) står i afklaringen i hans rækkefølge: farveprøver, budget, 3D af mockup, mockup
  const afk = TRIN.filter((x) => x.fase === 'afklaring').map((x) => x.k);
  assert.deepEqual(afk.slice(0, 4), ['farveproever', 'budget', 'mockup_3d', 'mockup']);
});

test('rejseAf: fast rækkefølge, ukendte trin og statusser falder fra, manglende trin er "kommer"', () => {
  const r = rejseAf({ rejse: [
    { k: 'leveret', status: 'naaet', dato: '2027-01-11' },
    { k: 'hemmeligt_trin', status: 'naaet' },
    { k: 'aftale', status: 'slettet' },
    { k: 'tilbud_sendt', status: 'naaet', dato: '2026-09-14' },
  ] });
  assert.equal(r.length, 16);
  assert.deepEqual(r.map((x) => x.k), TRIN.map((x) => x.k));
  assert.equal(r[0].status, 'naaet');
  assert.equal(r[1].status, 'kommer', 'ukendt status → kommer');
  assert.equal(r.find((x) => x.k === 'leveret').status, 'naaet');
  assert.ok(!r.some((x) => x.k === 'hemmeligt_trin'));
});

test('faserne og fasen nu: afklaringen er i gang og venter på kunden; produktionsprojektet er i produktion', () => {
  const f = faserAf(rejseAf(PROJEKT_AFKLARING));
  assert.deepEqual(f.map((x) => x.status), ['faerdig', 'igang', 'kommer', 'kommer', 'kommer', 'kommer']);
  assert.equal(f[1].venter, 1);
  assert.equal(f[1].naaet, 2);
  assert.equal(f[1].i_alt, 5);
  assert.equal(faseNu(f), 'afklaring');
  assert.equal(faseNu(faserAf(rejseAf(PROJEKT_PRODUKTION))), 'produktion');
  // alt nået → den sidste fase
  assert.equal(faseNu(faserAf(rejseAf({ rejse: TRIN.map((x) => ({ k: x.k, status: 'naaet' })) }))), 'aflevering');
});

test('næste trin: fristen når vi venter på kunden, ellers den planlagte dato', () => {
  assert.deepEqual(naesteTrin(rejseAf(PROJEKT_AFKLARING)), { trin: 'mockup_3d', status: 'venter_paa_dig', dato: '2026-12-21' });
  assert.deepEqual(naesteTrin(rejseAf(PROJEKT_PRODUKTION)), { trin: 'produceret', status: 'igang', dato: '2026-12-23' });
  assert.equal(naesteTrin(rejseAf({ rejse: TRIN.map((x) => ({ k: x.k, status: 'naaet' })) })), null);
  assert.deepEqual(resume(PROJEKT_AFKLARING), { nr: '26901', navn: 'Eksempelskolen', titel: 'Garderober og skabsvægge, 2. sal', fase: 'afklaring', venter: 1, naeste: { trin: 'mockup_3d', status: 'venter_paa_dig', dato: '2026-12-21' } });
});

test('projektsiden: rejsen som seks pile med fasen i gang markeret', () => {
  const h = renderProjekt({ projekt: PROJEKT_AFKLARING, sprog: 'da' });
  const pile = h.match(/<li class="rejse-fase [a-z]+"/g);
  assert.equal(pile.length, 6);
  assert.equal((h.match(/aria-current="step"/g) || []).length, 1);
  assert.ok(/<li class="rejse-fase igang" aria-current="step"><small>2 · Afklaring<\/small><b>I gang<\/b><span>2 af 5 trin<\/span><em>Venter på jer<\/em>/.test(h));
  assert.ok(h.includes('<h1 id="side-h1" tabindex="-1">Eksempelskolen</h1>'));
  assert.ok(tekstAf(h).includes('Garderober og skabsvægge, 2. sal · 2400 København NV'));
});

test('Vi venter på dig: opgaven, fristen og dokumentet — og hvordan man svarer, uden formular', () => {
  const h = renderProjekt({ projekt: PROJEKT_AFKLARING, sprog: 'da' });
  const v = tekstAf(sektion(h, 'venter'));
  assert.ok(v.includes('Godkend 3D-tegningen af mockuppen'));
  assert.ok(v.includes('21. december 2026'));
  assert.ok(v.includes('3D-tegning af mockup, garderobe med bænk'), 'dokumentets titel, ikke dets id');
  assert.ok(v.includes('Giv besked til jeres kontaktperson'));
  assert.ok(!/<(form|input|textarea|select)\b/.test(h), 'ingen formular på projektsiden (spørgsmål på kundesiden, 30-11 og 16-12)');
  const tom = tekstAf(sektion(renderProjekt({ projekt: PROJEKT_PRODUKTION, sprog: 'da' }), 'venter'));
  assert.ok(tom.includes('Vi venter ikke på noget fra jer lige nu.'));
});

test('Trin, der udgår (kundetrinene før kunde_trin findes): væk fra pile, forløb og næste trin; en tom fase er færdig, når en senere er i gang', () => {
  const KUNDE = ['farveproever', 'budget', 'mockup_3d', 'mockup'];
  const rejse = [{ k: 'tilbud_sendt', status: 'naaet' }, { k: 'aftale', status: 'naaet' }, ...KUNDE.map((k) => ({ k, status: 'udgaar' })),
    { k: 'afklaret', status: 'igang', antal: { naaet: 520, i_alt: 771, enhed: 'stk' } }];
  const r = rejseAf({ rejse });
  assert.equal(r.length, 12);
  assert.ok(!r.some((x) => KUNDE.includes(x.k)));
  assert.deepEqual(faserAf(r).find((f) => f.k === 'afklaring'), { k: 'afklaring', status: 'igang', naaet: 0, i_alt: 1, venter: 0 });
  assert.deepEqual(naesteTrin(r), { trin: 'afklaret', status: 'igang', dato: null });
  const h = renderProjekt({ projekt: { ...PROJEKT_AFKLARING, rejse, venter: [] }, sprog: 'da' });
  assert.equal((h.match(/<tr class="trin-/g) || []).length, 12);
  const forloeb = sektion(h, 'forloeb');
  for (const k of KUNDE) assert.ok(!forloeb.includes(`<td>${t('da', `trin.${k}`)}</td>`), k);
  // hele afklaringen udgår: fasen er færdig, når tegningen er i gang — og står uden rækker og uden "0 af 0"
  const alle = rejseAf({ rejse: [...TRIN.filter((x) => x.fase === 'afklaring').map((x) => ({ k: x.k, status: 'udgaar' })), { k: 'tegninger_klar', status: 'igang' }] });
  const f = faserAf(alle);
  assert.deepEqual([f[1].status, f[1].i_alt, f[5].status], ['faerdig', 0, 'kommer']);
  const h2 = renderProjekt({ projekt: { ...PROJEKT_AFKLARING, rejse: alle.map(({ k, status }) => ({ k, status })).concat(TRIN.filter((x) => x.fase === 'afklaring').map((x) => ({ k: x.k, status: 'udgaar' }))), venter: [] }, sprog: 'da' });
  assert.ok(!h2.includes('0 af 0'));
  assert.equal((h2.match(/<tr class="fase-r"/g) || []).length, 5);
});

test('Levering i etaper (som Mørkhøj 16-12): fasen nu er den længst fremme, næste trin er det, der venter på kunden, og kun én pil er markeret', () => {
  const del = (naaet) => ({ naaet, i_alt: 771, enhed: 'stk' });
  const rejse = [{ k: 'tilbud_sendt', status: 'naaet' }, { k: 'aftale', status: 'naaet' },
    ...['farveproever', 'budget', 'mockup_3d', 'mockup'].map((k) => ({ k, status: 'udgaar' })),
    { k: 'afklaret', status: 'igang', antal: del(520) }, { k: 'tegninger_klar', status: 'igang', antal: del(514) },
    { k: 'tegninger_godkendt', status: 'venter_paa_dig', antal: del(510) }, { k: 'produktionsklar', status: 'igang', antal: del(443) },
    { k: 'materialer', status: 'igang', antal: del(443) }, { k: 'produceret', status: 'igang', antal: del(417) },
    { k: 'pakket', status: 'igang', antal: del(352) }, { k: 'leveret', status: 'igang', antal: del(352) },
    { k: 'monteret', status: 'kommer', planlagt: '2027-01-29' }, { k: 'afleveret', status: 'kommer', planlagt: '2027-01-29' }];
  const r = rejseAf({ rejse });
  assert.equal(faseNu(faserAf(r)), 'levering', 'ikke afklaringen, selv om den ikke er færdig');
  assert.deepEqual(naesteTrin(r), { trin: 'tegninger_godkendt', status: 'venter_paa_dig', dato: null });
  // uden noget hos kunden: det første trin i fasen nu, der ikke er nået
  const uden = rejseAf({ rejse: rejse.map((x) => (x.status === 'venter_paa_dig' ? { ...x, status: 'igang' } : x)) });
  assert.deepEqual(naesteTrin(uden), { trin: 'leveret', status: 'igang', dato: null });
  const h = renderProjekt({ projekt: { ...PROJEKT_AFKLARING, rejse, venter: [] }, sprog: 'da' });
  assert.equal((h.match(/aria-current="step"/g) || []).length, 1);
  assert.ok(/<li class="rejse-fase igang" aria-current="step"><small>5 · /.test(h));
  // en færdig fase med en, der ikke er startet, efter sig: fasen nu er den næste
  const f = faserAf(rejseAf({ rejse: [{ k: 'tilbud_sendt', status: 'naaet' }, { k: 'aftale', status: 'naaet' }] }));
  assert.equal(faseNu(f), 'afklaring');
});

test('Hele forløbet: 16 trin under seks faser, status, dato og antal', () => {
  const h = sektion(renderProjekt({ projekt: PROJEKT_AFKLARING, sprog: 'da' }), 'forloeb');
  assert.equal((h.match(/<tr class="fase-r">/g) || []).length, 6);
  assert.equal((h.match(/<tr class="trin-/g) || []).length, 16);
  const x = tekstAf(h);
  assert.ok(x.includes('Budget godkendt Færdig 4. november 2026'));
  assert.ok(x.includes('3D-tegning af mockup godkendt Venter på jer Frist 21. december 2026'));
  assert.ok(x.includes('Mål og detaljer afklaret I gang 9 af 14 produkter'));
  assert.ok(x.includes('Produceret Kommer Planlagt 5. marts 2027 0 af 212 stk.'));
});

test('Åbne punkter: kun de åbne, kundens først; Mangler og Levering står kun, når der er noget', () => {
  const h = renderProjekt({ projekt: PROJEKT_AFKLARING, sprog: 'da' });
  const p = tekstAf(sektion(h, 'punkter'));
  assert.ok(p.indexOf('stikkontakter') < p.indexOf('Endelige mål'), 'kundens punkt først');
  assert.ok(!p.includes('Farve på greb'), 'lukket punkt vises ikke');
  assert.equal(sektion(h, 'mangler'), null);
  assert.equal(sektion(h, 'lev'), null);
  const prod = renderProjekt({ projekt: PROJEKT_PRODUKTION, sprog: 'da' });
  assert.ok(tekstAf(sektion(prod, 'lev')).includes('Teknikskabe, første del 18. december 2026 11. januar 2027 —'));
  assert.equal(sektion(prod, 'rate'), null, 'ingen rater → ingen betalingsplan');
  assert.ok(tekstAf(sektion(prod, 'punkter')).includes('Der er ingen åbne punkter.'));
});

test('dokumenter nyeste øverst, betalingsplan uden beløb, kontaktperson med mail og telefon som links', () => {
  const h = renderProjekt({ projekt: PROJEKT_AFKLARING, sprog: 'da' });
  const d = tekstAf(sektion(h, 'dok'));
  assert.ok(d.indexOf('3D-tegning af mockup') < d.indexOf('Tilbud på garderober'));
  const r = sektion(h, 'rate');
  assert.ok(tekstAf(r).includes('Første rate ved ordre 16. oktober 2026 Betalt'));
  assert.ok(!/kr\.|DKK/.test(r), 'ingen beløb (beslutning 3 venter)');
  const k = sektion(h, 'kontakt');
  assert.ok(k.includes('href="mailto:tilbud@neminventar.dk?subject=Eksempelskolen%20(26901)"'));
  assert.ok(k.includes('href="tel:+4542422684"'));
});

test('hvidliste: felter, siden ikke kender, kommer aldrig ud — heller ikke produktionsstedet eller interne noter', () => {
  const laek = {
    ...PROJEKT_AFKLARING,
    intern: 'Korpus Ferizaj', kommentar: 'intern note', db_pct: 31.5, kost: 123456,
    rejse: PROJEKT_AFKLARING.rejse.map((r) => ({ ...r, kilde: 'variant_milestone', sat_af: 'cf@neminventar.dk' })),
    punkter: PROJEKT_AFKLARING.punkter.map((p) => ({ ...p, ansvarlig: 'vigan@neminventar.dk', kommentar: 'intern note' })),
    kontakt: { ...PROJEKT_AFKLARING.kontakt, email: 'privat@gmail.com' },
  };
  const h = renderProjekt({ projekt: laek, sprog: 'da' });
  for (const s of ['Korpus', 'Ferizaj', 'intern note', '31.5', '123456', 'variant_milestone', 'cf@', 'vigan@', 'gmail']) assert.ok(!h.includes(s), s);
});

test('fri tekst escapes; ordvagten finder intet i eksemplerne eller på de renderede sider', () => {
  const h = renderProjekt({ projekt: { ...PROJEKT_AFKLARING, navn: '<script>alert(1)</script>' }, sprog: 'da' });
  assert.ok(!h.includes('<script>'));
  assert.ok(h.includes('&lt;script&gt;'));
  for (const p of EKSEMPLER) {
    for (const sp of ['da', 'en']) {
      const x = tekstAf(renderProjekt({ projekt: p, sprog: sp }));
      assert.ok(!x.includes('TODO-TEKST'), `${p.nr} ${sp}`);
      const fund = ordvagt(x);
      assert.equal(fund, null, `${p.nr} ${sp}: "${fund?.ord}" (${fund?.grund})`);
    }
  }
});

test('eksemplet (?nr=demo) siger, at det er opdigtet; fejlsiden for et ukendt projekt', () => {
  assert.ok(tekstAf(renderProjekt({ projekt: PROJEKT_AFKLARING, sprog: 'da', demo: true })).includes('Navne, tal og datoer er opdigtede.'));
  assert.ok(!renderProjekt({ projekt: PROJEKT_AFKLARING, sprog: 'da' }).includes('class="form-msg ok demo"'));
  const f = renderProjektFejl('ukendt', 'da');
  assert.equal(/<h1[^>]*>(.*?)<\/h1>/s.exec(f)?.[1], 'Vi kan ikke finde projektet');
  assert.ok(f.includes('href="/min-side/"'));
  assert.ok(!f.includes('data-handling="igen"'), 'ukendt: intet "Prøv igen"');
  assert.ok(renderProjektFejl('nede', 'da').includes('data-handling="igen"'));
});

test('projektlisten på Min side: link, fase nu, venter på dig og det næste trin', () => {
  const h = renderProjektListe([...EKSEMPLER], 'da');
  assert.ok(h.includes('href="/projekt/?nr=26901" aria-label="Projekt Eksempelskolen"'));
  const x = tekstAf(h);
  assert.ok(x.includes('Eksempelskolen Garderober og skabsvægge, 2. sal Afklaring 1 3D-tegning af mockup godkendt Frist 21. december 2026'));
  assert.ok(x.includes('Eksempel Kontorhus Teknikskabe og reception Produktion — Produceret Planlagt 23. december 2026'));
  assert.ok(tekstAf(renderProjektListe([], 'da')).includes('Her står jeres projekter hos os.'));
  assert.ok(renderProjektListe({ fejl: 'nede' }, 'da').includes('data-handling="igen"'));
});

test('efter log ind lander kunden på projektet igen (nummeret står i query, som sikkerRetur beholder)', () => {
  const adr = projektAdresse('26901');
  assert.equal(adr, '/projekt/?nr=26901');
  const login = loginAdresse(adr);
  const retur = new URLSearchParams(login.split('?')[1]).get('retur');
  assert.equal(sikkerRetur(retur, 'https://konto.neminventar.dk'), '/projekt/?nr=26901');
});
