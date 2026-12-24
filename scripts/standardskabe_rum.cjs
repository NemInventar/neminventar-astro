// Billede nr. 2 af hvert standardskab: skabet i et lokale, regnet af designerens egen 3D (samme mål, låger, huller og lås som
// skabet, ikke AI). Bruges på skabets side og som additional_image_link i Google-filen.
//   node scripts/standardskabe_rum.cjs <ni-apps-mappe> [del/antal]     laver kun de manglende (del/antal: 0/2 og 1/2 i hver sin proces)
//   … --aaben                                                          klar olie med åbne låger (<id>-aaben.webp)
// Kræver playwright og ffmpeg. Ca. 10 sekunder pr. billede uden grafikkort. Se billederne igennem bagefter.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const NI = path.resolve(process.argv[2] || '../ni-apps'), [del, antal] = (/^\d+\/\d+$/.test(process.argv[3] || '') ? process.argv[3] : '0/1').split('/').map(Number);
const AABEN = process.argv.includes('--aaben');
const ROD = path.join(NI, 'public'), CORE = path.join(ROD, 'prisbog/designer/core');
const UD = path.join(__dirname, '../public/billeder/standardskabe-rum');
const S = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/data/standardskabe.json'), 'utf8')).skabe
  .filter((s) => !AABEN || s.farve === 'Natur').filter((_, i) => i % antal === del).filter((s) => !fs.existsSync(path.join(UD, `${s.id}${AABEN ? '-aaben' : ''}.webp`)));
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
(async () => {
  fs.mkdirSync(UD, { recursive: true });
  const srv = http.createServer((q, r) => {
    const f = path.join(ROD, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!f.startsWith(ROD) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(9110 + del + (AABEN ? 10 : 0), '127.0.0.1');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 }, reducedMotion: 'reduce' })).newPage();
  p.setDefaultTimeout(170000);
  const ret = (f, g) => p.route(`**/core/${f}`, (x) => x.fulfill({ contentType: 'text/javascript', body: g(fs.readFileSync(path.join(CORE, f), 'utf8')) }));
  await ret('stage.js', (t) => t.replace('o.omgivelser ? 144 : 72', '32').replace('cur.door = 0; enkelt.cur.clear(); skuf', `cur.door = ${AABEN ? 1.75 : 0}; enkelt.cur.clear(); skuf`));
  await ret('stillebillede.js', (t) => t.replace('LANGSOM_MS = 130', 'LANGSOM_MS = 1e9').replace('if (n < PROEVER) {', 'if (n < 2) {'));
  await ret('ui.js', (t) => t.replace('frit: true });', 'frit: true }); window.__stage = stage;'));
  await p.route(/^https:/, (x) => x.abort());
  await p.goto(`http://127.0.0.1:${srv.address().port}/prisbog/designer/designer.html?p=locker&fremvis=0&kvalitet=1`);
  await p.waitForSelector('body.ready');
  for (const s of S) {
    const t0 = Date.now(), afvist = await p.evaluate(async (st) => {
      // saet() retter kun det, den får, så hvert skab begynder forfra fra standarden. Ellers arver det huller og bænk fra det forrige
      const P = (await import('/prisbog/designer/produkter/locker/produkt.js')).default, { rens } = await import('/prisbog/designer/core/permalink.js'), { PALETTER } = await import('/prisbog/designer/core/katalog.js');
      const vil = rens(P, st, { paletter: PALETTER }).st, afv = window.designer.saet(vil);
      const er = window.designer.tilstand;
      return [...afv, ...Object.keys(vil).filter((k) => typeof vil[k] !== 'object' && er[k] !== vil[k])];
    }, s.st);
    if (afvist.length) throw new Error(`${s.id}: designeren viser ikke skabet: ${JSON.stringify(afvist)}`);
    await p.waitForTimeout(1500);
    const u = await p.evaluate(() => window.__stage.snapshot(1200, null, 'helhed', { omgivelser: true, bred: true }));
    const png = path.join(require('os').tmpdir(), `rum-${process.pid}.png`), ud = path.join(UD, `${s.id}${AABEN ? '-aaben' : ''}.webp`);
    fs.writeFileSync(png, Buffer.from(u.split(',')[1], 'base64'));
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-vf', 'scale=1200:-1', '-c:v', 'libwebp', '-quality', '80', ud]);
    fs.unlinkSync(png);
    console.log(s.id, Date.now() - t0, 'ms');
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
