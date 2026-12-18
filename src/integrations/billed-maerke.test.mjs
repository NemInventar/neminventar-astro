// node --test src/integrations/billed-maerke.test.mjs
// Beskrivende filnavne, billed-sitemap og IPTC DigitalSourceType (12-12-2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { maerkAi, laesKildeType, AI_KILDE_TYPE } from './billed-xmp.mjs';
import { billederPaaSide } from './billed-sitemap.mjs';
import { altVed, beskrivStem, beskrivelser, medStem, sideNavn, lokaliser, findUrler, kildeAf, idAfKilde, navneFraSitemap, laasNavne, lokaltFilnavn } from './lokale-billeder.mjs';

const S = 'https://guhbrpektblabndqttgp.supabase.co';
const R = (navn, w) => `${S}/storage/v1/render/image/public/quote-renders/a/${navn}?width=${w}&resize=contain&quality=72`;
const ENKEL = AI_KILDE_TYPE; // 'http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia'
const billede = (w, h, fmt, opt = {}) => sharp({ create: { width: w, height: h, channels: opt.alfa ? 4 : 3, background: opt.alfa ? { r: 170, g: 51, b: 51, alpha: 0.5 } : '#a33' } }).toFormat(fmt, opt.enc).toBuffer();
const maal = async (buf) => { const m = await sharp(buf).metadata(); return [m.format, m.width, m.height]; };

test('DigitalSourceType-værdien er IPTC\'s trainedAlgorithmicMedia', () => {
  assert.equal(ENKEL, 'http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia');
});

for (const [navn, fmt, type, opt] of [
  ['jpeg', 'jpeg', 'image/jpeg', {}],
  ['webp (lossy, VP8 → VP8X sættes)', 'webp', 'image/webp', { enc: { quality: 70 } }],
  ['webp (lossless, VP8L med alfa)', 'webp', 'image/webp', { enc: { lossless: true }, alfa: true }],
  ['png', 'png', 'image/png', {}],
]) {
  test(`maerkAi: ${navn} — mærket kan læses tilbage (egen læser og libvips), billedet er uændret, idempotent`, async () => {
    const org = await billede(120, 80, fmt, opt);
    const [fmt0, w0, h0] = await maal(org);
    const m = maerkAi(org, type);
    assert.equal(laesKildeType(org), null);
    assert.equal(laesKildeType(m), ENKEL);
    assert.deepEqual(await maal(m), [fmt0, w0, h0]);
    const meta = await sharp(m).metadata();
    assert.ok(meta.xmp?.toString('utf8').includes(`Iptc4xmpExt:DigitalSourceType="${ENKEL}"`), 'libvips læser XMP-pakken');
    if (opt.alfa) assert.equal(meta.hasAlpha, true);
    // pixlerne er de samme (ingen genkodning)
    const a = await sharp(org).raw().toBuffer(), b = await sharp(m).raw().toBuffer();
    assert.ok(a.equals(b));
    // anden gang giver samme resultat (pakken erstattes, ikke fordoblet)
    const to = maerkAi(m, type);
    assert.equal(to.toString('latin1').split('DigitalSourceType=').length - 1, 1);
    assert.ok(to.equals(m));
  });
}

test('maerkAi: jpeg med Exif og JFIF beholder dem, og andre formater røres ikke', async () => {
  const jpg = await sharp({ create: { width: 40, height: 40, channels: 3, background: '#333' } }).jpeg().withExif({ IFD0: { Copyright: 'NI' } }).toBuffer();
  const m = maerkAi(jpg, 'image/jpeg');
  const meta = await sharp(m).metadata();
  assert.ok(meta.exif, 'Exif er der stadig');
  assert.equal(laesKildeType(m), ENKEL);
  const svg = Buffer.from('<svg/>');
  assert.equal(maerkAi(svg, 'image/svg+xml'), svg);
  const mp4 = Buffer.from('xxxx');
  assert.equal(maerkAi(mp4, 'video/mp4'), mp4);
});

test('alt-tekst, beskrivende stem og sidenavn', () => {
  const html = `<div><img class="x" src="U1" alt="Lockers blå &amp; olierede låger, birkekanter" loading="lazy"><img src="U2"></div>`;
  assert.equal(altVed(html, html.indexOf('U1'), html.indexOf('U1') + 2), 'Lockers blå & olierede låger, birkekanter');
  assert.equal(altVed(html, html.indexOf('U2'), html.indexOf('U2') + 2), null);
  assert.equal(altVed('<meta content="U3">', 15, 17), null);
  assert.equal(beskrivStem('Lockers blå & olierede låger, birkekanter'), 'lockers-blaa-olierede-laager-birkekanter');
  assert.ok(beskrivStem('x'.repeat(30) + ' ' + 'y'.repeat(60)).length <= 60);
  assert.ok(!beskrivStem('abc '.repeat(30)).endsWith('-'));
  assert.equal(sideNavn('garderobeskab/index.html'), 'garderobeskab');
  assert.equal(sideNavn('en/lockers/index.html'), 'en-lockers');
  assert.equal(sideNavn('index.html'), 'forside');
  assert.equal(medStem('gammelt-navn-6532f585-w1200.webp', 'nyt-navn'), 'nyt-navn-6532f585-w1200.webp');
  assert.equal(medStem('x-6532f585-w800-1a2b3c.jpg', 'nyt'), 'nyt-6532f585-w800-1a2b3c.jpg');
  assert.equal(medStem('x-6532f585-orig.png', 'nyt'), 'nyt-6532f585-orig.png');
  assert.equal(medStem('uden-id.png', 'nyt'), 'uden-id.png');
});

test('beskrivelser: dansk alt vinder over engelsk alt og sidenavn; stabilt uanset rækkefølge af kandidater', () => {
  const u = R('x.jpg', 800), u2 = R('x.jpg', 1200);
  const side = (rel, tag) => ({ rel, tekst: tag, fund: findUrler(tag, '.html') });
  const filer = [
    side('en/lockers/index.html', `<img src="${u}" alt="Plywood lockers with blue doors">`),
    side('garderobeskab/index.html', `<img src="${u2}" alt="Garderobeskab i krydsfiner, blå låger">`),
    side('aaa/index.html', `<img src="${u}" alt="x">`), // for kort alt → sidenavn (rang 2), taber
    side('zzz/index.html', `<meta property="og:image" content="${R('kun-meta.jpg', 1200)}">`),
  ];
  const b = beskrivelser(filer);
  assert.equal(b.get(kildeAf(u)), 'garderobeskab-i-krydsfiner-blaa-laager');
  assert.equal(b.get(kildeAf(R('kun-meta.jpg', 1200))), 'zzz');
  assert.deepEqual([...beskrivelser([...filer].reverse())].sort(), [...b].sort(), 'rang, ikke rækkefølge, afgør');
});

test('billederPaaSide: ét pr. kilde-id (bredeste), kun /_b/, absolutte adresser', () => {
  const html = '<img src="/_b/lockers-blaa-6532f585-w480.webp"><img src="/_b/lockers-blaa-6532f585-w1200.webp"><img src="/_b/andet-aaaaaaaa-w800.webp">' +
    '<img src="/billeder/foto.jpg"><img src="https://eksempel.dk/_b/x-bbbbbbbb-w800.webp">';
  const b = billederPaaSide(html, 'https://neminventar.dk', '/');
  assert.deepEqual(b.map((x) => x.url), ['https://neminventar.dk/_b/lockers-blaa-6532f585-w1200.webp', 'https://neminventar.dk/_b/andet-aaaaaaaa-w800.webp']);
});

test('billederPaaSide: den største udgave, siden henviser til (srcset, data-stor), kommer i sitemappet', () => {
  const html = '<img src="/_b/lockers-blaa-6532f585-w600.webp" srcset="/_b/lockers-blaa-6532f585-w600.webp 600w, /_b/lockers-blaa-6532f585-w1600.webp 1600w">' +
    '<button data-stor="/_b/kun-knap-cccccccc-w1600.webp"></button>' +
    '<meta property="og:image" content="https://neminventar.dk/_b/lockers-blaa-6532f585-w2000.jpg">' +
    '<a href="https://eksempel.dk/_b/lockers-blaa-6532f585-w3000.webp">x</a>' +
    '<figure data-lb="/_b/andet-aaaaaaaa-w1600.webp"><img src="/_b/andet-aaaaaaaa-w800.webp"></figure>';
  const b = billederPaaSide(html, 'https://neminventar.dk', '/');
  assert.deepEqual(b, [
    { url: 'https://neminventar.dk/_b/lockers-blaa-6532f585-w1600.webp', bredde: 1600 },
    { url: 'https://neminventar.dk/_b/andet-aaaaaaaa-w1600.webp', bredde: 1600 },
  ], 'ikke jpg fra meta, ikke et fremmed domæne, ikke et billede uden <img>');
});

test('låste navne: et billede beholder sit udgivne filnavn, selv om alt-teksten rettes', () => {
  const u = R('9bbf66ed_1794344779048.jpg', 800);
  const html = `<img src="${u}" alt="Helt ny alt-tekst til billedet">`;
  const filer = [{ rel: 'garderobeskab/index.html', tekst: html, fund: findUrler(html, '.html') }];
  const id = idAfKilde(kildeAf(u));
  assert.match(id, /^[0-9a-f]{8}$/);
  const laas = navneFraSitemap(`<image:loc>https://neminventar.dk/_b/lockers-blaa-olierede-laager-${id}-w1600.webp</image:loc><image:loc>https://neminventar.dk/_b/andet-navn-${id}-w600.webp</image:loc>`);
  assert.equal(laas.get(id), 'lockers-blaa-olierede-laager', 'første navn i sitemappet gælder');
  const b = laasNavne(beskrivelser(filer), laas);
  assert.equal(b.get(kildeAf(u)), 'lockers-blaa-olierede-laager');
  assert.equal(laasNavne(beskrivelser(filer), new Map()).get(kildeAf(u)), 'helt-ny-alt-tekst-til-billedet', 'uden lås: alt-teksten');
  assert.equal(idAfKilde('lokal:billeder/morkhoj/foto.jpg'), lokaltFilnavn('billeder/morkhoj/foto.jpg', 800, 72, 'webp').match(/-([0-9a-f]{8})-w800/)[1]);
});

test('lokaliser: beskrivende navne, gamle navne består, AI-mærke i begge, billed-sitemap, lokale AI-billeder mærkes', async (t) => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'lb-'));
  const dist = path.join(tmp, 'dist');
  await fs.mkdir(path.join(dist, 'garderobeskab'), { recursive: true });
  await fs.mkdir(path.join(dist, 'billeder', 'designer-eksempler'), { recursive: true });
  await fs.mkdir(path.join(dist, 'billeder', 'morkhoj'), { recursive: true });
  const u8 = R('9bbf66ed_1794344779048.jpg', 800).replaceAll('&', '&amp;'), u12 = R('9bbf66ed_1794344779048.jpg', 1200).replaceAll('&', '&amp;');
  await fs.writeFile(path.join(dist, 'garderobeskab', 'index.html'),
    `<meta property="og:image" content="${u12}"><img src="${u8}" alt="Lockers blå olierede låger, birkekanter">`);
  await fs.writeFile(path.join(dist, 'sitemap-0.xml'),
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' +
    '<url><loc>https://neminventar.dk/garderobeskab/</loc></url><url><loc>https://neminventar.dk/</loc></url></urlset>');
  await fs.writeFile(path.join(dist, 'index.html'), '<p>ingen billeder</p>');
  const jpg = await billede(1600, 800, 'jpeg');
  await fs.writeFile(path.join(dist, 'billeder', 'designer-eksempler', 'a.jpg'), jpg);
  await fs.writeFile(path.join(dist, 'billeder', 'morkhoj', 'foto.jpg'), jpg);
  const ægte = globalThis.fetch;
  t.after(() => { globalThis.fetch = ægte; });
  globalThis.fetch = async () => new Response(jpg, { status: 200, headers: { 'content-type': 'image/jpeg', etag: '"e"' } });
  const r = await lokaliser({ dist, cache: path.join(tmp, 'cache'), site: 'https://neminventar.dk', log: { info() {}, warn() {} } });
  assert.equal(r.fejl, 0);

  const html = await fs.readFile(path.join(dist, 'garderobeskab', 'index.html'), 'utf8');
  const ny = html.match(/<img src="\/_b\/([^"]+)"/)[1];
  assert.match(ny, /^lockers-blaa-olierede-laager-birkekanter-[0-9a-f]{8}-w800\.webp$/);
  const og = html.match(/content="https:\/\/neminventar\.dk\/_b\/([^"]+)"/)[1];
  assert.match(og, /^lockers-blaa-olierede-laager-birkekanter-[0-9a-f]{8}-w1200\.jpg$/);
  const filer = (await fs.readdir(path.join(dist, '_b'))).sort();
  assert.equal(filer.length, 4);
  const gammel = filer.filter((f) => f.startsWith('9bbf66ed_1794344779048-'));
  assert.equal(gammel.length, 2, 'de gamle navne <originalnavn>-<id>-<bredde> findes stadig');
  for (const f of filer) {
    const buf = await fs.readFile(path.join(dist, '_b', f));
    assert.equal(laesKildeType(buf), ENKEL, `${f} bærer DigitalSourceType`);
    const meta = await sharp(buf).metadata();
    assert.ok(meta.xmp?.toString('utf8').includes(ENKEL), `${f}: libvips læser mærket`);
  }
  // samme bytes under begge navne
  assert.ok((await fs.readFile(path.join(dist, '_b', ny))).equals(await fs.readFile(path.join(dist, '_b', gammel.find((g) => g.endsWith('-w800.webp'))))));
  // lokale AI-renders mærkes; rigtige fotos røres ikke
  assert.equal(laesKildeType(await fs.readFile(path.join(dist, 'billeder', 'designer-eksempler', 'a.jpg'))), ENKEL);
  assert.equal(laesKildeType(await fs.readFile(path.join(dist, 'billeder', 'morkhoj', 'foto.jpg'))), null);
  assert.equal(r.lokaleAi, 1);

  const sm = await fs.readFile(path.join(dist, 'sitemap-0.xml'), 'utf8');
  assert.ok(sm.includes(`<url><loc>https://neminventar.dk/garderobeskab/</loc><image:image><image:loc>https://neminventar.dk/_b/${ny}</image:loc></image:image></url>`));
  assert.ok(sm.includes('<url><loc>https://neminventar.dk/</loc></url>'), 'siden uden billeder er uændret');
  assert.deepEqual(r.sitemap, { filer: 1, sider: 1, billeder: 1 });
  await fs.rm(tmp, { recursive: true, force: true });
});
