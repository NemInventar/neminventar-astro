// node --test src/integrations/lokale-billeder.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { findUrler, filnavn, erstat, lokaliser, slug, kildeAf, transformAf, skaler, findLokale, lokaltFilnavn } from './lokale-billeder.mjs';
import { laesKildeType, AI_KILDE_TYPE } from './billed-xmp.mjs';

const S = 'https://guhbrpektblabndqttgp.supabase.co';
const R = (navn, w) => `${S}/storage/v1/render/image/public/quote-renders/a/${navn}?width=${w}&resize=contain&quality=72`;
const FORM = `${S}/functions/v1/contact-form`;
const billede = (w, h, fmt = 'jpeg') => sharp({ create: { width: w, height: h, channels: 3, background: '#a33' } }).toFormat(fmt).toBuffer();
const maal = async (buf) => { const m = await sharp(buf).metadata(); return [m.format, m.width, m.height]; };

test('kildeAf og transformAf: render/image → originalen + parametrene', () => {
  assert.equal(kildeAf(R('x.jpg', 800)), `${S}/storage/v1/object/public/quote-renders/a/x.jpg`);
  const o = `${S}/storage/v1/object/public/b/c.png`;
  assert.equal(kildeAf(o), o);
  assert.equal(transformAf(o), null);
  assert.deepEqual(transformAf(R('x.jpg', 800)), { width: 800, height: undefined, resize: 'contain', quality: 72 });
  assert.deepEqual(transformAf(`${S}/storage/v1/render/image/public/a/b.jpg?width=480&height=322`),
    { width: 480, height: 322, resize: 'cover', quality: 80 });
});

test('skaler: som Supabase — contain, cover, aldrig større end originalen, webp eller originalformat', async () => {
  const jpg = await billede(1600, 800);
  assert.deepEqual(await maal((await skaler(jpg, 'image/jpeg', transformAf(R('x.jpg', 800)), 'web')).data), ['webp', 800, 400]);
  const cover = await skaler(jpg, 'image/jpeg', { width: 480, height: 322, resize: 'cover', quality: 70 }, 'web');
  assert.deepEqual(await maal(cover.data), ['webp', 480, 322]);
  assert.deepEqual(await maal((await skaler(jpg, 'image/jpeg', transformAf(R('x.jpg', 3000)), 'web')).data), ['webp', 1600, 800]);
  const org = await skaler(jpg, 'image/jpeg', transformAf(R('x.jpg', 1200)), 'org');
  assert.equal(org.type, 'image/jpeg');
  assert.deepEqual(await maal(org.data), ['jpeg', 1200, 600]);
  const png = await skaler(await billede(400, 400, 'png'), 'image/png', transformAf(R('x.png', 200)), 'org');
  assert.deepEqual(await maal(png.data), ['png', 200, 200]);
  // object-URL (ingen parametre), svg og video røres ikke
  assert.equal((await skaler(jpg, 'image/jpeg', null, 'web')).data, jpg);
  const svg = Buffer.from('<svg/>');
  assert.equal((await skaler(svg, 'image/svg+xml', transformAf(R('x.svg', 200)), 'web')).data, svg);
});

test('img, srcset og data-src: relativ webp; &amp; afkodes', () => {
  const u = R('x.jpg', 800).replaceAll('&', '&amp;');
  const html = `<img src="${u}"><img srcset="${u} 800w, ${u.replace('800', '1200')} 1200w"><a data-src="${u}">`;
  const f = findUrler(html, '.html');
  assert.equal(f.length, 4);
  assert.ok(f.every((x) => !x.absolut && x.format === 'web'));
  assert.equal(f[0].url, R('x.jpg', 800));
  assert.equal(html.slice(f[0].start, f[0].end), u);
});

test('og:image, twitter:image og JSON-LD: absolut og originalformat', () => {
  const html = `<meta property="og:image" content="${R('x.jpg', 1200).replaceAll('&', '&amp;')}">` +
    `<script type="application/ld+json">{"image":"${R('x.jpg', 1200)}"}</script><img src="${R('x.jpg', 800)}">`;
  const f = findUrler(html, '.html');
  assert.deepEqual(f.map((x) => [x.absolut, x.format]), [[true, 'org'], [true, 'org'], [false, 'web']]);
  assert.equal(f[0].url, f[1].url);
});

test('formular-endpointet og andre domæner røres ikke', () => {
  assert.equal(findUrler(`fetch("${FORM}"); <img src="https://example.com/a.jpg">`, '.html').length, 0);
});

test('astro-island-props (&quot;) og CSS url() afgrænses rigtigt', () => {
  const html = `<astro-island props="{&quot;img&quot;:[0,&quot;${R('x.jpg', 640).replaceAll('&', '&amp;')}&quot;]}">` +
    `<div style="background:url(${R('y.png', 400)})">`;
  const f = findUrler(html, '.html');
  assert.deepEqual(f.map((x) => x.url), [R('x.jpg', 640), R('y.png', 400)]);
});

test('json: absolut webp', () => {
  const f = findUrler(JSON.stringify({ img: R('x.jpg', 480) }), '.json');
  assert.equal(f.length, 1);
  assert.ok(f[0].absolut);
  assert.equal(f[0].format, 'web');
});

test('filnavn: samme kilde-id på tværs af bredder, læsbart navn, ext efter indholdstype', () => {
  const a = filnavn(R('33_Lockere røde.jpg', 800), 'image/webp');
  const b = filnavn(R('33_Lockere røde.jpg', 1200), 'image/jpeg');
  assert.match(a, /^33_lockere-roede-[0-9a-f]{8}-w800\.webp$/);
  assert.match(b, /^33_lockere-roede-[0-9a-f]{8}-w1200\.jpg$/);
  assert.equal(a.split('-w')[0], b.split('-w')[0]);
  // andre parametre end standard (quality=72, resize=contain) får et kort hash, så de ikke kolliderer
  assert.match(filnavn(R('x.jpg', 800).replace('quality=72', 'quality=60'), 'image/webp'), /-w800-[0-9a-f]{6}\.webp$/);
  assert.match(filnavn(`${S}/storage/v1/object/public/b/c/foto.png`, 'image/png'), /^foto-[0-9a-f]{8}-orig\.png$/);
  assert.equal(slug('Højskab Æble Å'), 'hoejskab-aeble-aa');
});

test('erstat: bagfra, så positionerne holder', () => {
  const t = 'a URL1 b URL2 c';
  const fund = [{ start: 2, end: 6, n: 1 }, { start: 9, end: 13, n: 2 }];
  assert.equal(erstat(t, fund, (f) => `/_b/${f.n}.webp`), 'a /_b/1.webp b /_b/2.webp c');
  assert.equal(erstat(t, fund, (f) => (f.n === 1 ? null : 'X')), 'a URL1 b X c');
});

test('lokaliser: 429 fra Supabase venter (Retry-After) og prøver igen', async (t) => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'lb-'));
  const dist = path.join(tmp, 'dist');
  await fs.mkdir(dist, { recursive: true });
  await fs.writeFile(path.join(dist, 'index.html'), `<img src="${R('travl.jpg', 640)}">`);
  let n = 0;
  const urler = [];
  const jpg = await billede(1280, 640);
  const ægte = globalThis.fetch;
  t.after(() => { globalThis.fetch = ægte; });
  globalThis.fetch = async (url) => (urler.push(url), ++n <= 2
    ? new Response('', { status: 429, headers: { 'retry-after': '1' } })
    : new Response(jpg, { status: 200, headers: { 'content-type': 'image/jpeg', etag: '"e"' } }));
  const r = await lokaliser({ dist, cache: path.join(tmp, 'cache'), site: 'https://neminventar.dk', log: { info() {}, warn() {} } });
  assert.equal(n, 3);
  assert.ok(urler.every((u) => u.includes('/storage/v1/object/public/') && !u.includes('?')), 'kun originalen hentes');
  assert.equal(r.hentet, 1);
  assert.match(await fs.readFile(path.join(dist, 'index.html'), 'utf8'), /src="\/_b\/forside-[0-9a-f]{8}-w640\.webp"/);
  await fs.rm(tmp, { recursive: true, force: true });
});

test('lokaliser: henter originalen, peger på originalen ved fejl, genbruger cache (304) og klarer Supabase nede', async (t) => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'lb-'));
  const dist = path.join(tmp, 'dist'), cache = path.join(tmp, 'cache');
  await fs.mkdir(path.join(dist, 'p'), { recursive: true });
  const god = R('god.jpg', 800), daarlig = R('mangler.jpg', 800);
  const side = `<meta property="og:image" content="${god.replaceAll('&', '&amp;')}"><img src="${god.replaceAll('&', '&amp;')}">` +
    `<img src="${daarlig.replaceAll('&', '&amp;')}"><script>fetch("${FORM}")</script>`;
  await fs.writeFile(path.join(dist, 'p', 'index.html'), side);
  await fs.writeFile(path.join(dist, 'data.json'), JSON.stringify({ img: god }));

  const kald = [];
  let tilstand = 'oppe';
  const jpg = await billede(1600, 800);
  const ægte = globalThis.fetch;
  t.after(() => { globalThis.fetch = ægte; });
  globalThis.fetch = async (url, { headers }) => {
    kald.push({ url, headers });
    if (tilstand === 'nede') throw new Error('ECONNRESET');
    if (url.includes('mangler')) return new Response('not found', { status: 404, headers: { 'content-type': 'application/json' } });
    if (headers['If-None-Match'] === '"e1"') return new Response(null, { status: 304 });
    return new Response(jpg, { status: 200, headers: { 'content-type': 'image/jpeg', etag: '"e1"' } });
  };
  const stille = { info() {}, warn() {} };
  const opts = { dist, cache, base: '/', site: 'https://neminventar.dk', log: stille };

  const r1 = await lokaliser(opts);
  assert.equal(r1.jobs, 3); // god som webp (img + json deler den) og som jpeg (og:image), mangler som webp
  assert.equal(r1.hentet, 2);
  assert.equal(r1.fejl, 1);
  assert.equal(kald.filter((k) => k.url.includes('mangler')).length, 1, '404 prøves ikke igen');
  const html = await fs.readFile(path.join(dist, 'p', 'index.html'), 'utf8');
  assert.match(html, /content="https:\/\/neminventar\.dk\/_b\/p-[0-9a-f]{8}-w800\.jpg"/);
  assert.match(html, /<img src="\/_b\/p-[0-9a-f]{8}-w800\.webp">/);
  assert.ok(html.includes(`<img src="${kildeAf(daarlig)}">`), 'fejlet billede peger på originalen, ikke render/image');
  assert.ok(!html.includes('/render/image/'), 'ingen render/image-URL tilbage på siden');
  assert.ok(html.includes(FORM), 'formular-endpointet er urørt');
  assert.ok(kald.every((k) => !k.url.includes('/render/image/')), 'buildet kalder aldrig render/image');
  const json = JSON.parse(await fs.readFile(path.join(dist, 'data.json'), 'utf8'));
  assert.match(json.img, /^https:\/\/neminventar\.dk\/_b\/p-[0-9a-f]{8}-w800\.webp$/);
  assert.deepEqual(await maal(await fs.readFile(path.join(dist, '_b', path.basename(json.img)))), ['webp', 800, 400]);
  const ogFil = html.match(/content="https:\/\/neminventar\.dk\/_b\/(p-[0-9a-f]{8}-w800\.jpg)"/)[1];
  assert.deepEqual(await maal(await fs.readFile(path.join(dist, '_b', ogFil))), ['jpeg', 800, 400]);

  // nyt build med samme dist-indhold og varm cache: 304, ingen nye bytes
  await fs.rm(path.join(dist, '_b'), { recursive: true });
  await fs.writeFile(path.join(dist, 'p', 'index.html'), side);
  const r2 = await lokaliser(opts);
  assert.equal(r2.uaendret, 2);
  assert.equal(r2.hentet, 0);
  assert.match(await fs.readFile(path.join(dist, 'p', 'index.html'), 'utf8'), /<img src="\/_b\/p-[0-9a-f]{8}-w800\.webp">/);

  // Supabase nede: gemt kopi bruges, buildet fortsætter
  await fs.rm(path.join(dist, '_b'), { recursive: true });
  await fs.writeFile(path.join(dist, 'p', 'index.html'), side);
  tilstand = 'nede';
  const r3 = await lokaliser(opts);
  assert.equal(r3.cacheUdenTjek, 2);
  assert.equal(r3.fejl, 1);
  const h3 = await fs.readFile(path.join(dist, 'p', 'index.html'), 'utf8');
  assert.match(h3, /<img src="\/_b\/p-[0-9a-f]{8}-w800\.webp">/);
  const filer = await fs.readdir(path.join(dist, '_b'));
  assert.equal(filer.length, 4, "to navne pr. billede: beskrivende + gammelt");
  await fs.rm(tmp, { recursive: true, force: true });
});

// ---- Lokale billeder i public/ (13-12-2026) ----

test('findLokale: ?w= på lokale stier; Supabase, andre domæner, /_b/ og stier uden ?w= røres ikke', () => {
  const html = '<img src="/billeder/morkhoj/20_lockere.jpg?w=800" alt="x">' +
    '<a data-lb="/billeder/morkhoj/20_lockere.jpg?w=1600"></a>' +
    '<img srcset="/billeder/a.png?w=400 400w, /billeder/a.png?w=800&amp;q=60 800w">' +
    `<img src="${R('x.jpg', 800)}">` + // Supabase: ?width=, ikke ?w=
    '<img src="https://designer.neminventar.dk/billeder/b.jpg?w=800">' + // andet domæne
    '<img src="/billeder/c.jpg"><img src="/_b/d-12345678-w800.webp?w=800"><img src="/billeder/e.svg?w=800">' +
    '<meta property="og:image" content="https://neminventar.dk/billeder/mobil-lockers/foto.jpg?w=1200">' +
    '<script type="application/ld+json">{"image":"https://neminventar.dk/billeder/mobil-lockers/foto.jpg?w=1200"}</script>';
  const f = findLokale(html, '.html', { site: 'https://neminventar.dk', base: '/' });
  assert.deepEqual(f.map((x) => [x.sti, x.width, x.quality, x.absolut, x.format]), [
    ['billeder/morkhoj/20_lockere.jpg', 800, 72, false, 'web'],
    ['billeder/morkhoj/20_lockere.jpg', 1600, 72, false, 'web'],
    ['billeder/a.png', 400, 72, false, 'web'],
    ['billeder/a.png', 800, 60, false, 'web'],
    ['billeder/mobil-lockers/foto.jpg', 1200, 72, true, 'org'],
    ['billeder/mobil-lockers/foto.jpg', 1200, 72, true, 'org'],
  ]);
  assert.equal(html.slice(f[3].start, f[3].end), '/billeder/a.png?w=800&amp;q=60');
  assert.equal(f[0].kilde, 'lokal:billeder/morkhoj/20_lockere.jpg');
  // json: absolut webp; base under en undermappe
  const j = findLokale('{"img":"https://neminventar.dk/billeder/x.jpg?w=800"}', '.json', { site: 'https://neminventar.dk' });
  assert.deepEqual(j.map((x) => [x.absolut, x.format]), [[true, 'web']]);
  assert.equal(findLokale('<img src="/site/billeder/x.jpg?w=800">', '.html', { site: 'https://a.dk', base: '/site/' })[0].sti, 'billeder/x.jpg');
  assert.equal(findLokale('<img src="/andet/billeder/x.jpg?w=800">', '.html', { site: 'https://a.dk', base: '/site/' }).length, 0);
  // ../ lægges sammen af URL-parseren inden for roden: stien kan ikke pege uden for dist
  assert.equal(findLokale('<img src="/billeder/../../x.jpg?w=800">', '.html', { site: 'https://a.dk' })[0].sti, 'x.jpg');
});

test('lokaltFilnavn: beskrivelse eller filnavn, id fra stien, kvalitet i navnet kun når den ikke er 72', () => {
  const a = lokaltFilnavn('billeder/morkhoj/20_lockere-roede.jpg', 800, 72, 'webp', 'roede-lockers-med-perforerede-laager');
  assert.match(a, /^roede-lockers-med-perforerede-laager-[0-9a-f]{8}-w800\.webp$/);
  const b = lokaltFilnavn('billeder/morkhoj/20_lockere-roede.jpg', 1600, 72, 'webp');
  assert.match(b, /^20-lockere-roede-[0-9a-f]{8}-w1600\.webp$/);
  assert.equal(a.split('-').at(-2), b.split('-').at(-2), 'samme id for alle bredder af ét billede');
  assert.match(lokaltFilnavn('billeder/x.png', 800, 60, 'png'), /^x-[0-9a-f]{8}-w800-[0-9a-f]{6}\.png$/);
});

test('lokaliser: lokale fotos skaleres til dist/_b, AI-renders mærkes, fotos ikke, cache genbruges, fejl beholder ?w=', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'lb-lokal-'));
  const dist = path.join(tmp, 'dist'), cache = path.join(tmp, 'cache');
  await fs.mkdir(path.join(dist, 'mobilskab'), { recursive: true });
  await fs.mkdir(path.join(dist, 'billeder', 'mobil-lockers'), { recursive: true });
  await fs.mkdir(path.join(dist, 'billeder', 'designer-eksempler'), { recursive: true });
  const foto = await billede(2400, 1600);
  await fs.writeFile(path.join(dist, 'billeder', 'mobil-lockers', 'foto.jpg'), foto);
  await fs.writeFile(path.join(dist, 'billeder', 'designer-eksempler', 'mobilskab-fern.jpg'), await billede(1200, 800));
  const side = '<meta property="og:image" content="https://neminventar.dk/billeder/mobil-lockers/foto.jpg?w=1200">' +
    '<img src="/billeder/mobil-lockers/foto.jpg?w=1200" alt="Lockerskab i krydsfiner med 30 små rum">' +
    '<figure data-lb="/billeder/mobil-lockers/foto.jpg?w=1600"></figure>' +
    '<img src="/billeder/designer-eksempler/mobilskab-fern.jpg?w=800" alt="">' +
    '<img src="/billeder/findes-ikke.jpg?w=800" alt="Mangler">';
  await fs.writeFile(path.join(dist, 'mobilskab', 'index.html'), side);
  // Supabase må ikke kaldes: der er ingen Supabase-billeder
  const ægte = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('fetch må ikke kaldes'); };
  const advarsler = [];
  const log = { info() {}, warn: (m) => advarsler.push(m) };
  try {
    const r = await lokaliser({ dist, cache, site: 'https://neminventar.dk', log });
    assert.equal(r.lokale.jobs, 5);
    assert.equal(r.lokale.skaleret, 4);
    assert.equal(r.lokale.fejl, 1);
    assert.ok(advarsler.some((m) => m.includes('/billeder/findes-ikke.jpg')));

    const html = await fs.readFile(path.join(dist, 'mobilskab', 'index.html'), 'utf8');
    const img = html.match(/<img src="\/_b\/([^"]+)" alt="Lockerskab/)[1];
    assert.match(img, /^lockerskab-i-krydsfiner-med-30-smaa-rum-[0-9a-f]{8}-w1200\.webp$/);
    const og = html.match(/og:image" content="https:\/\/neminventar\.dk\/_b\/([^"]+)"/)[1];
    assert.match(og, /^lockerskab-i-krydsfiner-med-30-smaa-rum-[0-9a-f]{8}-w1200\.jpg$/, 'meta: absolut og jpg');
    assert.match(html, /data-lb="\/_b\/lockerskab-i-krydsfiner-med-30-smaa-rum-[0-9a-f]{8}-w1600\.webp"/);
    assert.ok(html.includes('src="/billeder/findes-ikke.jpg?w=800"'), 'fejl: ?w=-adressen bliver stående');

    const b = (n) => fs.readFile(path.join(dist, '_b', n));
    assert.deepEqual(await maal(await b(img)), ['webp', 1200, 800]);
    assert.deepEqual(await maal(await b(og)), ['jpeg', 1200, 800]);
    assert.ok((await b(img)).length < foto.length);
    assert.equal(laesKildeType(await b(img)), null, 'rigtige fotos mærkes ikke som AI');
    const ai = html.match(/<img src="\/_b\/([^"]+)" alt="">/)[1];
    assert.match(ai, /^mobilskab-fern-[0-9a-f]{8}-w800\.webp$/, 'uden alt: filnavnet');
    assert.equal(laesKildeType(await b(ai)), AI_KILDE_TYPE, 'designerens renders bærer AI-mærket i den skalerede fil');
    // originalen ligger stadig på sin gamle adresse
    assert.ok((await fs.readFile(path.join(dist, 'billeder', 'mobil-lockers', 'foto.jpg'))).equals(foto));

    // andet build: alt fra cache
    await fs.writeFile(path.join(dist, 'mobilskab', 'index.html'), side);
    const r2 = await lokaliser({ dist, cache, site: 'https://neminventar.dk', log });
    assert.equal(r2.lokale.skaleret, 0);
    assert.equal(r2.lokale.fraCache, 4);
    assert.equal(await fs.readFile(path.join(dist, 'mobilskab', 'index.html'), 'utf8'), html, 'samme adresser mellem builds');
  } finally {
    globalThis.fetch = ægte;
    await fs.rm(tmp, { recursive: true, force: true });
  }
});
