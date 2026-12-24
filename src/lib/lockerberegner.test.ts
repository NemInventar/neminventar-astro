// node --test src/lib/lockerberegner.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beregn, laesValg, skrivValg, designerUrl, vaegBreddeCm, opstilling, overslagTekst, beloeb, vaegTekst, RUM_VALG, MAT_VALG, LAAS_VALG, type Data } from './lockerberegner.ts';
import DATA from '../data/locker-beregner.json' with { type: 'json' };

const data: Data = {
  rum: {
    elev: { b: 30, h: 40, d: 40, raekker: 3, soejler: 6 },
    standard: { b: 30, h: 50, d: 45, raekker: 2, soejler: 6 },
    hoej: { b: 30, h: 90, d: 50, raekker: 2, soejler: 6 },
    personale: { b: 40, h: 90, d: 50, raekker: 2, soejler: 4 },
  },
  vaeg: { 'standard/kryds': { tyk: 0.018, plade: 2.44, fuge: 0.002 }, 'elev/kryds': { tyk: 0.018, plade: 2.44, fuge: 0.002 } },
  priser: { 'standard/kryds/noegle': { inkl: 2875, ex: 2300 }, 'elev/kryds/kode': { inkl: 2800, ex: 2240 } },
};
const decode = (url: string) => JSON.parse(Buffer.from(url.split('&t=')[1], 'base64url').toString('utf8'));

test('antal rum rundes op, så søjlerne fyldes', () => {
  const r = beregn({ brugere: 24, rum: 'elev', mat: 'kryds', laas: 'kode' }, data)!;
  assert.equal(r.soejler, 8); assert.equal(r.raekker, 3); assert.equal(r.antalRum, 24);
  const s = beregn({ brugere: 25, rum: 'elev', mat: 'kryds', laas: 'kode' }, data)!;
  assert.equal(s.soejler, 9); assert.equal(s.antalRum, 27);
  assert.equal(opstilling(8, 3), '8 søjler i 3 rækker');
  assert.equal(opstilling(1, 2), '1 søjle i 2 rækker');
});

test('prisen er pris pr. rum × antal rum', () => {
  const r = beregn({ brugere: 25, rum: 'standard', mat: 'kryds', laas: 'noegle' }, data)!;
  assert.equal(r.antalRum, 26);
  assert.equal(r.inkl, 2875 * 26); assert.equal(r.ex, 2300 * 26);
  assert.equal(beregn({ brugere: 10, rum: 'hoej', mat: 'birk', laas: 'kode' }, data), null);
});

test('linket koder den rigtige tilstand', () => {
  const r = beregn({ brugere: 24, rum: 'elev', mat: 'kryds', laas: 'kode' }, data)!;
  const url = designerUrl(r.tilstand);
  assert.match(url, /^https:\/\/designer\.neminventar\.dk\/designer\.html\?p=locker&t=/);
  assert.deepEqual(decode(url), { soejler: 8, raekker: 3, b: 30, h: 40, d: 40, mat: 'kryds', laas: 'kode', haengsel: 'standard' });
});

test('væglængden følger designerens formel (elementer højst én plade lange)', () => {
  // 8 søjler à 30 cm: kmax = ⌊(2,44 − 0,018) ÷ 0,30⌋ = 8 → ét element: 240 + 1,8 = 241,8 cm
  assert.equal(vaegBreddeCm(8, 30, data.vaeg['standard/kryds']), 242);
  // 9 søjler: to elementer: 270 + 3,6 + 0,2 = 273,8 cm
  assert.equal(vaegBreddeCm(9, 30, data.vaeg['standard/kryds']), 274);
  assert.equal(beregn({ brugere: 18, rum: 'standard', mat: 'kryds', laas: 'noegle' }, data)!.elementer, 2);
});

test('adressen: valgene læses og skrives, ukendt falder tilbage til standarden', () => {
  const v = laesValg('?brugere=40&rum=elev&mat=birk&laas=kode');
  assert.deepEqual(v, { brugere: 40, rum: 'elev', mat: 'birk', laas: 'kode' });
  assert.deepEqual(laesValg(skrivValg(v)), v);
  assert.deepEqual(laesValg('?brugere=-3&rum=x&mat=y&laas=z'), { brugere: 24, rum: 'standard', mat: 'kryds', laas: 'noegle' });
  assert.equal(laesValg('?brugere=999999').brugere, 5000);
});

test('overslaget som tekst til mailen: valgene, rummene, væggen og prisen som på siden', () => {
  const v = { brugere: 23, rum: 'standard', mat: 'kryds', laas: 'noegle' } as const;
  const t = overslagTekst(v, beregn(v, data)!);
  const linjer = t.split('\n');
  assert.equal(linjer[0], 'Overslag fra lockerberegneren');
  assert.equal(linjer[1], 'Antal brugere: 23');
  assert.equal(linjer[2], 'Rumtype: Standard, 30 × 50 × 45 cm');
  assert.equal(linjer[3], 'Materiale: Krydsfiner');
  assert.equal(linjer[4], 'Lås: Nøglelås');
  assert.equal(linjer[5], 'Antal rum: 24, 12 søjler i 2 rækker (1 ekstra, så søjlerne er fyldt)');
  assert.match(linjer[6], /^Væg: ca\. [\d.]+ cm(, \d elementer)?$/);
  // 24 rum × 2.875 kr. og × 2.300 kr. (testdataene ovenfor)
  assert.equal(linjer[7], 'Prisoverslag: 55.200 kr. plus moms');
  assert.equal(linjer.at(-1), 'Efter designerens priser med standardhængsel og fræset greb, ekskl. levering og montage.');
  // uden væg-data: ingen væglinje, og intet "ekstra", når brugerne fylder søjlerne
  const e = { brugere: 24, rum: 'elev', mat: 'kryds', laas: 'kode' } as const;
  const te = overslagTekst(e, beregn(e, { ...data, vaeg: {} })!);
  assert.doesNotMatch(te, /Væg:|ekstra/);
  assert.match(te, /Antal rum: 24, 8 søjler i 3 rækker\n/);
});

test('engelsk: samme tal som på dansk, skrevet på engelsk', () => {
  const v = { brugere: 23, rum: 'standard', mat: 'kryds', laas: 'noegle' } as const;
  const r = beregn(v, data)!;
  assert.deepEqual(overslagTekst(v, r, 'en').split('\n'), [
    'Estimate from the locker calculator',
    'Number of users: 23',
    'Locker type: Standard, 30 × 50 × 45 cm',
    'Material: Pine plywood',
    'Lock: Key lock',
    'Number of lockers: 24, 12 columns and 2 tiers (1 extra, so the columns are full)',
    'Wall: approx. 360 cm, 2 units',
    'Price estimate: DKK 55,200 excl. VAT',
    'Based on the prices in our designer with standard hinges and a milled finger grip, excluding delivery and installation.',
  ]);
  assert.equal(opstilling(1, 3, 'en'), '1 column and 3 tiers');
  assert.equal(beloeb(1234567, 'en'), 'DKK 1,234,567');
  assert.equal(beloeb(1234567), '1.234.567 kr.');
  assert.equal(vaegTekst({ vaegCm: 242, elementer: 1 }, 'en'), 'approx. 240 cm');
  assert.equal(vaegTekst({ vaegCm: 242, elementer: 1 }), 'ca. 240 cm');
});

test('engelsk: hver kombination har samme beløb som på dansk, og intet dansk i teksten', () => {
  for (const rum of RUM_VALG) for (const mat of MAT_VALG) for (const laas of LAAS_VALG) {
    const v = { brugere: 41, rum: rum.v, mat: mat.v, laas: laas.v };
    const r = beregn(v, DATA as unknown as Data)!;
    const cifre = (t: string, linje: RegExp) => t.split('\n').find((l) => linje.test(l))!.replace(/\D/g, '');
    const en = overslagTekst(v, r, 'en');
    assert.equal(cifre(en, /^Price estimate:/), cifre(overslagTekst(v, r), /^Prisoverslag:/));
    assert.doesNotMatch(en, /[æøåÆØÅ—]|moms|\bkr\b/);
  }
});

test('engelsk: linket åbner samme væg i designeren på engelsk', () => {
  const r = beregn({ brugere: 24, rum: 'elev', mat: 'kryds', laas: 'kode' }, data)!;
  assert.equal(designerUrl(r.tilstand, 'en'), `${designerUrl(r.tilstand)}&lang=en`);
});
