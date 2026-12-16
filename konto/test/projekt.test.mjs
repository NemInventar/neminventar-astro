// B2B-portalen (Fable 16-12-2026): kunderejsens regler (projekt-rejse.mjs), projektsiden og projektlisten på Min side
// (projekt-visning.mjs) — renderet i Node mod de opdigtede eksempler (projekt-eksempel.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRIN, FASER, VENTER_TRIN, rejseAf, faserAf, faseNu, naesteTrin, venterAf, resume } from '../src/lib/projekt-rejse.mjs';
import { renderProjekt, renderProjektFejl, renderProjektListe, venterTekst } from '../src/lib/projekt-visning.mjs';
import { PROJEKT_AFKLARING, PROJEKT_PRODUKTION, EKSEMPLER } from '../src/lib/projekt-eksempel.mjs';
import { PILOT_FORMER } from './fixtures.mjs';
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

test('næste trin: fristen når vi venter på kunden, ellers trinnets dato, ellers fasens plandato som uge', () => {
  assert.deepEqual(naesteTrin(rejseAf(PROJEKT_AFKLARING)), { trin: 'mockup_3d', status: 'venter_paa_dig', dato: '2026-12-21', uge: false });
  // uden egen dato: fasens plandato, som uge
  assert.deepEqual(naesteTrin(rejseAf(PROJEKT_PRODUKTION)), { trin: 'produceret', status: 'igang', dato: '2026-12-23', uge: true });
  assert.equal(naesteTrin(rejseAf({ rejse: TRIN.map((x) => ({ k: x.k, status: 'naaet' })) })), null);
  assert.deepEqual(resume(PROJEKT_AFKLARING), { nr: '26901', navn: 'Eksempelskolen', titel: 'Garderober og skabsvægge, 2. sal', fase: 'afklaring', afleveret: false, venter: 2,
    foersteVenter: PROJEKT_AFKLARING.venter[0], naeste: { trin: 'mockup_3d', status: 'venter_paa_dig', dato: '2026-12-21', uge: false } });
});

test('projektsiden: rejsen som seks pile med fasen i gang markeret', () => {
  const h = renderProjekt({ projekt: PROJEKT_AFKLARING, sprog: 'da' });
  const pile = h.match(/<li class="rejse-fase [a-z]+"/g);
  assert.equal(pile.length, 6);
  assert.equal((h.match(/aria-current="step"/g) || []).length, 1);
  // antallet på fasens længst fremme trin (ikke '2 af 5 trin') og fasens planlagte uge
  assert.ok(h.includes('<li class="rejse-fase igang" aria-current="step"><small>2 · Afklaring</small><b>I gang</b><span>9 af 14 produkter</span><span>Planlagt uge 5</span><em>Venter på jer</em>'));
  assert.ok(h.includes('<h1 id="side-h1" tabindex="-1">Eksempelskolen</h1>'));
  assert.ok(tekstAf(h).includes('Garderober og skabsvægge, 2. sal · 2400 København NV'));
});

test('Vi venter på jer: trinnets tekst, punktets kundetekst, fristen og dokumentet — og hvordan man svarer, uden formular', () => {
  const h = renderProjekt({ projekt: PROJEKT_AFKLARING, sprog: 'da' });
  const v = tekstAf(sektion(h, 'venter'));
  assert.ok(v.includes('Godkendelse af 3D-tegningen af prøveopstillingen Garderoben med bænk, som den skal stå i lokale 2.14 3D-tegning af prøveopstillingen, garderobe med bænk 21. december 2026'), v);
  assert.ok(v.includes('Placering af stikkontakter i skabsvæggen ved lærerværelset 8. januar 2027'), 'punkt hos kunden med projektlederens kundetekst');
  assert.ok(v.indexOf('3D-tegningen') < v.indexOf('stikkontakter'), 'tidligste frist først');
  assert.ok(v.includes('Svar jeres kontaktperson på mail eller telefon. Så går vi videre.'));
  assert.ok(!/<(form|input|textarea|select)\b/.test(h), 'ingen formular på projektsiden (spørgsmål på kundesiden, 30-11 og 16-12)');
  // intet at vente på: én linje, ingen tom tabel (Fable plan 2, fejl 3)
  const tom = sektion(renderProjekt({ projekt: PROJEKT_PRODUKTION, sprog: 'da' }), 'venter');
  assert.ok(tekstAf(tom).includes('Vi venter ikke på noget fra jer lige nu.'));
  assert.ok(!tom.includes('<table'));
});

test('det, vi venter på: teksten skrives af siden (tegninger med antal), ukendte trin og punkter uden tekst falder fra', () => {
  assert.deepEqual(VENTER_TRIN, ['tegninger', 'farveproever', 'budget', 'mockup_3d', 'mockup', 'punkt']);
  assert.equal(venterTekst({ trin: 'tegninger', antal: 4 }, 'da'), 'Tegninger til godkendelse: 4 stk.');
  assert.equal(venterTekst({ trin: 'tegninger' }, 'da'), 'Tegninger til godkendelse');
  assert.equal(venterTekst({ trin: 'budget' }, 'da'), 'Godkendelse af budgettet');
  assert.equal(venterTekst({ trin: 'punkt', titel: ' Adgang til 2. sal ' }, 'da'), 'Adgang til 2. sal');
  for (const sp of ['da', 'en']) for (const k of VENTER_TRIN.filter((x) => x !== 'punkt')) assert.ok(!venterTekst({ trin: k }, sp).includes('TODO'), `${sp} ${k}`);
  const v = venterAf({ venter: [{ trin: 'hemmelig' }, { trin: 'punkt' }, { trin: 'punkt', titel: '  ' }, { trin: 'mockup', frist: '2027-01-02' }, { trin: 'budget', frist: '2026-12-30' }] });
  assert.deepEqual(v.map((x) => x.trin), ['budget', 'mockup']);
});

test('linjen under overskriften svarer på "hvor står vi": det, vi venter på, først, så fasen og dens planlagte uge', () => {
  const x = (p) => /<p class="nu">(.*?)<\/p>/s.exec(renderProjekt({ projekt: p, sprog: 'da' }))?.[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
  assert.equal(x(PROJEKT_AFKLARING), 'Vi venter på 2 ting fra jer. Projektet er i fasen Afklaring, som er planlagt færdig i uge 5 (1.–5. februar 2027).');
  assert.equal(x(PROJEKT_PRODUKTION), 'Projektet er i fasen Produktion, som er planlagt færdig i uge 52 (21.–25. december 2026).');
  assert.equal(x({ ...PROJEKT_PRODUKTION, rejse: PROJEKT_PRODUKTION.rejse.map(({ plan_slut, ...r }) => r) }), 'Projektet er i fasen Produktion.');
  assert.equal(x({ ...PROJEKT_PRODUKTION, venter: [{ id: 't', trin: 'tegninger', antal: 2 }] }).startsWith('Vi venter på én ting fra jer.'), true);
  assert.equal(x({ ...PROJEKT_PRODUKTION, rejse: TRIN.map((t2) => ({ k: t2.k, status: 'naaet' })) }), 'Projektet er afleveret.');
});

test('Trin, der udgår (kundetrinene før kunde_trin findes): væk fra pile, forløb og næste trin; en tom fase er færdig, når en senere er i gang', () => {
  const KUNDE = ['farveproever', 'budget', 'mockup_3d', 'mockup'];
  const rejse = [{ k: 'tilbud_sendt', status: 'naaet' }, { k: 'aftale', status: 'naaet' }, ...KUNDE.map((k) => ({ k, status: 'udgaar' })),
    { k: 'afklaret', status: 'igang', antal: { naaet: 520, i_alt: 771, enhed: 'stk' } }];
  const r = rejseAf({ rejse });
  assert.equal(r.length, 12);
  assert.ok(!r.some((x) => KUNDE.includes(x.k)));
  assert.deepEqual(faserAf(r).find((f) => f.k === 'afklaring'), { k: 'afklaring', status: 'igang', naaet: 0, i_alt: 1, venter: 0, antal: { naaet: 520, i_alt: 771, enhed: 'stk' } });
  assert.deepEqual(naesteTrin(r), { trin: 'afklaret', status: 'igang', dato: null, uge: false });
  const h = renderProjekt({ projekt: { ...PROJEKT_AFKLARING, rejse, venter: [] }, sprog: 'da' });
  assert.equal((h.match(/<tr class="trin-/g) || []).length, 12);
  const forloeb = sektion(h, 'forloeb');
  for (const k of KUNDE) assert.ok(!forloeb.includes(t('da', `trin.${k}`)), k);
  // "0 af 1 trin" siger intet: pilen viser antallet (520 af 771 stk.)
  assert.ok(/<small>2 · Afklaring<\/small><b>I gang<\/b><span>520 af 771 stk\.<\/span>/.test(h));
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
  assert.deepEqual(naesteTrin(r), { trin: 'tegninger_godkendt', status: 'venter_paa_dig', dato: null, uge: false });
  // uden noget hos kunden: det første trin i fasen nu, der ikke er nået
  const uden = rejseAf({ rejse: rejse.map((x) => (x.status === 'venter_paa_dig' ? { ...x, status: 'igang' } : x)) });
  assert.deepEqual(naesteTrin(uden), { trin: 'leveret', status: 'igang', dato: null, uge: false });
  const h = renderProjekt({ projekt: { ...PROJEKT_AFKLARING, rejse, venter: [] }, sprog: 'da' });
  assert.equal((h.match(/aria-current="step"/g) || []).length, 1);
  assert.ok(/<li class="rejse-fase igang" aria-current="step"><small>5 · /.test(h));
  // en færdig fase med en, der ikke er startet, efter sig: fasen nu er den næste
  const f = faserAf(rejseAf({ rejse: [{ k: 'tilbud_sendt', status: 'naaet' }, { k: 'aftale', status: 'naaet' }] }));
  assert.equal(faseNu(f), 'afklaring');
});

test('Hele forløbet: 16 trin under seks faser (én tbody pr. fase), status, dato og antal; fasens planlagte uge står på fasen', () => {
  const h = sektion(renderProjekt({ projekt: PROJEKT_AFKLARING, sprog: 'da' }), 'forloeb');
  assert.equal((h.match(/<tbody><tr class="fase-r">/g) || []).length, 6);
  assert.equal((h.match(/<tr class="trin-/g) || []).length, 16);
  const x = tekstAf(h);
  assert.ok(x.includes('Budget godkendt Færdig 4. november 2026'));
  assert.ok(x.includes('3D-tegning af prøveopstillingen godkendt Garderoben med bænk, som den skal stå i lokale 2.14 Venter på jer Frist 21. december 2026'), x);
  assert.ok(x.includes('Prøveopstilling (mockup) godkendt Vi stiller den op på skolen, så I kan prøve den Kommer Planlagt 15. januar 2027'), 'kundetrinnets egen dato og linje står på trinnet');
  assert.ok(x.includes('Mål og detaljer afklaret I gang 9 af 14 produkter'));
  assert.ok(x.includes('Produktion Kommer · Planlagt færdig uge 10 (8.–12. marts 2027) Materialer klar hos os Kommer Produceret Kommer 0 af 212 stk.'), x);
});

test('fasens plandato står aldrig som dato på trinnene (Neat Nordic 16-12: fire trin med samme søndag) — og det næste trin uden plan får "Dato følger"', () => {
  const nn = { nr: '26035', navn: 'Kontor', rejse: [{ k: 'tilbud_sendt', status: 'naaet', dato: '2026-10-27' }, { k: 'aftale', status: 'naaet', dato: '2026-11-19' },
    ...['farveproever', 'budget', 'mockup_3d', 'mockup'].map((k) => ({ k, status: 'udgaar' })),
    { k: 'afklaret', status: 'igang', plan_slut: '2026-12-20' }, ...['tegninger_klar', 'tegninger_godkendt', 'produktionsklar'].map((k) => ({ k, status: 'kommer', plan_slut: '2026-12-20' }))] };
  const h = sektion(renderProjekt({ projekt: nn, sprog: 'da' }), 'forloeb');
  assert.ok(!/20\. december/.test(h), 'ingen søndagsdato pr. trin');
  assert.ok(tekstAf(h).includes('Afklaring I gang · Planlagt færdig uge 51 (14.–18. december 2026)'));
  // som Gregors garderobe 16-12: alt til og med leveret er nået, montagefasen i planen er passeret
  const gregor = { nr: '26047', navn: 'Garderobe', rejse: TRIN.map((x) => ({ k: x.k, status: ['monteret', 'afleveret'].includes(x.k) ? 'kommer' : 'naaet', dato: '2026-12-07' })) };
  const g = tekstAf(sektion(renderProjekt({ projekt: gregor, sprog: 'da' }), 'forloeb'));
  assert.ok(g.includes('Monteret Kommer Dato følger'), g);
  assert.ok(!g.includes('Gennemgået og afleveret Kommer Dato følger'), 'kun det næste trin');
  // listen siger det samme: "Monteret" alene i Næste kan læses som en status
  assert.ok(tekstAf(renderProjektListe([gregor], 'da')).includes('Monteret Dato følger'));
  // et trin, der venter på kunden, får aldrig "Dato følger" (det er os, der venter): fristen står i "Vi venter på jer"
  const venter = { nr: '26911', navn: 'Skole', rejse: TRIN.map((x, i) => ({ k: x.k, status: i < 6 ? 'naaet' : x.k === 'tegninger_godkendt' ? 'venter_paa_dig' : 'kommer' })) };
  const v = tekstAf(sektion(renderProjekt({ projekt: venter, sprog: 'da' }), 'forloeb'));
  assert.ok(v.includes('Tegninger godkendt Venter på jer'), v);
  assert.ok(!v.includes('Venter på jer Dato følger'), v);
});

test('tabellerne: rækkens første celle er dens overskrift, hver anden celle har sin kolonne som etiket (telefon), tomme celler siger "Ingen"', () => {
  for (const p of [...EKSEMPLER, { ...PROJEKT_PRODUKTION, rater: [{ titel: 'Rate', status: 'planlagt' }] }]) {
    const h = renderProjekt({ projekt: p, sprog: 'da' });
    const tb = h.slice(h.indexOf('<div class="tb">'));
    for (const raekke of tb.match(/<tr( class="trin-[a-z_]+")?>(?!<th scope="col")[\s\S]*?<\/tr>/g) ?? []) {
      assert.ok(/^<tr[^>]*><th scope="row">/.test(raekke), raekke.slice(0, 120));
      for (const td of raekke.match(/<td[^>]*>/g) ?? []) assert.ok(/data-label="[^"]+"/.test(td), td);
    }
    assert.ok(!/<td[^>]*>—<\/td>/.test(h), 'en tankestreg alene læses op som tegn');
  }
  const liste = renderProjektListe([...EKSEMPLER], 'da');
  for (const td of liste.match(/<td[^>]*>/g)) assert.ok(/data-label="[^"]+"/.test(td), td);
  assert.ok(liste.includes('<span aria-hidden="true">—</span><span class="sr">Ingen</span>'));
});

test('Åbne punkter: kun dem hos os (punkter hos kunden står i "Vi venter på jer"); Mangler, Dokumenter og Levering står kun, når der er noget', () => {
  const h = renderProjekt({ projekt: PROJEKT_AFKLARING, sprog: 'da' });
  const p = tekstAf(sektion(h, 'punkter'));
  assert.ok(p.includes('Endelige mål på væggene i lokale 2.14 og 2.15 efter opmåling 15. januar 2027'));
  assert.ok(!p.includes('stikkontakter'), 'kundens punkt står i "Vi venter på jer"');
  assert.equal(sektion(h, 'mangler'), null);
  assert.equal(sektion(h, 'lev'), null);
  const prod = renderProjekt({ projekt: PROJEKT_PRODUKTION, sprog: 'da' });
  assert.ok(tekstAf(sektion(prod, 'lev')).includes('Teknikskabe, første del 18. december 2026 11. januar 2027 — Ingen'));
  assert.equal(sektion(prod, 'rate'), null, 'ingen rater → ingen betalingsplan');
  assert.equal(sektion(prod, 'punkter'), null, 'ingen punkter hos os → ingen tom tabel');
  assert.equal(sektion(renderProjekt({ projekt: { ...PROJEKT_PRODUKTION, dokumenter: [] }, sprog: 'da' }), 'dok'), null);
});

test('kundetrinene (sql 03): hver status, projektlederens linje under trinnet og under det, vi venter på; udgået står ikke', () => {
  const p = PILOT_FORMER.find((x) => x.nr === '26915');
  const h = renderProjekt({ projekt: p, sprog: 'da' });
  const f = tekstAf(sektion(h, 'forloeb'));
  assert.ok(f.includes('Farveprøver modtaget og valgt Eg med hvid olie og mørkegrå linoleum Færdig 2. december 2026'), f);
  assert.ok(f.includes('Budget godkendt Budgettet ligger i jeres mail fra 14. december Venter på jer Frist 15. januar 2027'), f);
  assert.ok(f.includes('3D-tegning af prøveopstillingen godkendt Kommer Planlagt 20. januar 2027'), f);
  assert.ok(!f.includes('Prøveopstilling (mockup) godkendt'), 'et udgået trin står ikke i forløbet');
  const v = tekstAf(sektion(h, 'venter'));
  assert.ok(v.includes('Godkendelse af budgettet Budgettet ligger i jeres mail fra 14. december 15. januar 2027'), v);
  assert.ok(v.includes('Placering af stikkontakter i disken 8. januar 2027'), v);
  assert.ok(v.indexOf('stikkontakter') < v.indexOf('Godkendelse af budgettet'), 'tidligste frist først');
  assert.ok(tekstAf(renderProjektListe([p], 'da')).includes('2 ting'));
  // tidsplanen siger uge 51 for afklaring og tegning, men budgettet har frist i januar: ugen er forældet og står ikke
  assert.ok(f.includes('Afklaring I gang Farveprøver'), f);
  assert.ok(f.includes('Tegning Kommer Tegninger klar'), f);
  assert.ok(!tekstAf(h).includes('uge 51'), 'ingen forældet uge på siden');
  assert.ok(tekstAf(h).includes('Projektet er i fasen Afklaring.'), tekstAf(h).slice(0, 300));
  // en uge efter trinnenes egne datoer står stadig
  const senere = { ...p, rejse: p.rejse.map((r) => (r.plan_slut ? { ...r, plan_slut: '2027-01-29' } : r)) };
  assert.ok(tekstAf(sektion(renderProjekt({ projekt: senere, sprog: 'da' }), 'forloeb')).includes('Afklaring I gang · Planlagt færdig uge 4'));
  // næste trin: tegningen er i gang (plan uge 51), men prøveopstillingen i afklaringen er stadig åben med dato i januar
  const med = (mockup) => rejseAf({ rejse: [{ k: 'tilbud_sendt', status: 'naaet' }, { k: 'aftale', status: 'naaet' },
    ...['farveproever', 'budget', 'mockup_3d'].map((k) => ({ k, status: 'udgaar' })), { k: 'mockup', ...mockup },
    { k: 'afklaret', status: 'naaet' }, { k: 'tegninger_klar', status: 'igang', plan_slut: '2026-12-20' }] });
  assert.deepEqual(naesteTrin(med({ status: 'kommer', planlagt: '2027-01-20' })), { trin: 'tegninger_klar', status: 'igang', dato: null, uge: false });
  assert.deepEqual(naesteTrin(med({ status: 'naaet' })), { trin: 'tegninger_klar', status: 'igang', dato: '2026-12-20', uge: true });
  // linjen står kun på kundetrin: en tekst på et produktionstrin vises aldrig
  const x = renderProjekt({ projekt: { ...p, rejse: p.rejse.map((r) => (r.k === 'afklaret' ? { ...r, tekst: 'Intern note' } : r)) }, sprog: 'da' });
  assert.ok(!x.includes('Intern note'));
});

test('mangler (sql 03): rækkens første celle er manglen, status og dato; vises kun, når broen sender dem (fra levering)', () => {
  const p = PILOT_FORMER.find((x) => x.nr === '26911');
  const m = sektion(renderProjekt({ projekt: p, sprog: 'da' }), 'mangler');
  assert.ok(m.includes('<th scope="row">Skramme på lågen til skab 3 i rum 2.14</th>'), m);
  assert.ok(tekstAf(m).includes('Skramme på lågen til skab 3 i rum 2.14 Ikke udbedret Planlagt 12. januar 2027'), tekstAf(m));
  assert.ok(tekstAf(m).includes('Hængslet på højskabet ved trappen justeres Udbedret 10. december 2026'), tekstAf(m));
});

test('dokumenter nyeste øverst, betalingsplan uden beløb, kontaktperson med mail og telefon som links', () => {
  const h = renderProjekt({ projekt: PROJEKT_AFKLARING, sprog: 'da' });
  const d = tekstAf(sektion(h, 'dok'));
  assert.ok(d.indexOf('3D-tegning af prøveopstillingen') < d.indexOf('Tilbud på garderober'));
  const r = sektion(h, 'rate');
  assert.ok(tekstAf(r).includes('Første rate ved ordre 16. oktober 2026 Betalt 14. oktober 2026'));
  assert.ok(tekstAf(r).includes('Anden rate ved levering 31. marts 2027 Planlagt'));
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

// Teksten celle for celle (hver tekstnode for sig): sammensat tekst giver falske fund på tværs af celler ("ø 1" = mål i mm)
const noder = (html) => html.split(/<[^>]+>/).map((s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim()).filter(Boolean);

test('fri tekst escapes; ordvagten finder intet i eksemplerne eller på de renderede sider (pr. tekstnode)', () => {
  const h = renderProjekt({ projekt: { ...PROJEKT_AFKLARING, navn: '<script>alert(1)</script>' }, sprog: 'da' });
  assert.ok(!h.includes('<script>'));
  assert.ok(h.includes('&lt;script&gt;'));
  for (const p of EKSEMPLER) {
    for (const sp of ['da', 'en']) {
      const html = renderProjekt({ projekt: p, sprog: sp }) + renderProjektListe([p], sp);
      assert.ok(!html.includes('TODO-TEKST'), `${p.nr} ${sp}`);
      for (const n of noder(html)) {
        const fund = ordvagt(n);
        assert.equal(fund, null, `${p.nr} ${sp}: "${n}" → "${fund?.ord}" (${fund?.grund})`);
      }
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

test('projektlisten på Min side: link, fase nu, "n ting" vi venter på, og det næste — det, kunden skal, når vi venter på dem', () => {
  const h = renderProjektListe([...EKSEMPLER], 'da');
  assert.ok(h.includes('<th scope="row"><a class="lnk" href="/projekt/?nr=26901"><b>Eksempelskolen</b></a>'));
  const x = tekstAf(h);
  assert.ok(x.includes('Eksempelskolen Garderober og skabsvægge, 2. sal Afklaring 2 ting Godkendelse af 3D-tegningen af prøveopstillingen Frist 21. december 2026'), x);
  assert.ok(x.includes('Eksempel Kontorhus Teknikskabe og reception Produktion — Ingen Produceret Planlagt uge 52 (21.–25. december 2026)'), x);
  const afl = tekstAf(renderProjektListe([{ ...PROJEKT_PRODUKTION, rejse: TRIN.map((t2) => ({ k: t2.k, status: 'naaet' })) }], 'da'));
  assert.ok(afl.includes('Eksempel Kontorhus Teknikskabe og reception Færdig — Ingen Afleveret'), afl);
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
