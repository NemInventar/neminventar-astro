// Tjeklisten "6 ting, der skal med, når I beder om pris på fast inventar" som én A4-side på dansk og engelsk.
// Teksten: src/data/tjekliste.json, som kun gengiver guiden /forespoergsel-paa-fast-inventar/ (og /en/guides/joinery-quote/).
// Rettes tabellen i guiden, rettes den også dér, og filerne laves igen:
//   node scripts/tjekliste.mjs   (kræver playwright, lokalt eller globalt: npm i -g playwright)
// Skriver public/<fil>. Titel og filnavn står også i supabase/functions/contact-form/mail.ts (TJEKLISTE).
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const rod = fileURLToPath(new URL('..', import.meta.url));
const krav = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = krav('playwright')); } catch { ({ chromium } = krav(`${execSync('npm root -g').toString().trim()}/playwright`)); }

const DATA = JSON.parse(readFileSync(`${rod}src/data/tjekliste.json`, 'utf8'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const font = (navn, vaegt, stil = 'normal') => {
  const b = readFileSync(krav.resolve(`@fontsource/${navn}/files/${navn}-latin-${vaegt}-${stil}.woff2`)).toString('base64');
  return `@font-face{font-family:${navn};font-weight:${vaegt};font-style:${stil};src:url(data:font/woff2;base64,${b})}`;
};
const FONTE = [font('inter', 400), font('inter', 600), font('archivo', 600)].join('');

const side = (lang, d) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${esc(d.titel)}</title><style>${FONTE}
@page{size:A4;margin:0}
*{margin:0;padding:0;box-sizing:border-box}
body{width:210mm;height:297mm;padding:15mm 17mm 13mm;font:400 10.2pt/1.45 inter,sans-serif;color:#17140E;background:#fff;display:flex;flex-direction:column}
a{color:inherit;text-decoration:none}
.top{display:flex;justify-content:space-between;align-items:center;font-size:9pt}
.logo{font:600 13pt archivo;letter-spacing:.04em}.logo b{color:#A2652A}
.maerke{font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#A2652A;font-size:8.5pt}
h1{font:600 23pt/1.12 archivo;letter-spacing:-.02em;margin:9mm 0 3.5mm;max-width:155mm;text-wrap:balance}
.intro{color:#5F594C;max-width:160mm}
.felter{display:grid;grid-template-columns:2fr 1fr;gap:8mm;margin:7mm 0 5mm}
.felter span{border-bottom:.3mm solid #B9B09D;padding-bottom:1mm;color:#5F594C;font-size:9pt}
ol{list-style:none;flex:1;display:flex;flex-direction:column}
li{flex:1;display:grid;grid-template-columns:7mm 1fr 68mm;gap:0 4.5mm;align-items:center;border-top:.25mm solid #E5DFD2;break-inside:avoid}
li:last-child{border-bottom:.25mm solid #E5DFD2}
.boks{width:6mm;height:6mm;border:.45mm solid #17140E;border-radius:1mm}
h2{font:600 12pt/1.25 archivo;letter-spacing:-.005em;margin-bottom:.8mm}
.husk{color:#17140E}
dl{font-size:9pt;line-height:1.4}dt{color:#A2652A;font-weight:600;font-size:8pt}dd+dt{margin-top:1.2mm}
.send{margin-top:7mm;background:#F1EDE3;border-radius:3mm;padding:5mm 6mm}
.send b{font:600 13pt archivo}.send p{margin-top:1mm}
.bund{margin-top:4mm;display:flex;justify-content:space-between;font-size:8.3pt;color:#5F594C}
</style></head><body>
<div class="top"><a class="logo" href="https://neminventar.dk/${lang === 'en' ? 'en/' : ''}">NEM<b>·</b>INVENTAR</a><span class="maerke">${esc(d.maerke)}</span></div>
<h1>${esc(d.titel).replace("når I beder", "når I&nbsp;beder")}</h1>
<p class="intro">${esc(d.intro)}</p>
<div class="felter"><span>${esc(d.projekt)}</span><span>${esc(d.dato)}</span></div>
<ol>${d.punkter.map((p) => `<li><span class="boks"></span><div><h2>${esc(p.t)}</h2><p class="husk">${esc(p.husk)}</p></div>
<dl><dt>${esc(d.brugT)}</dt><dd>${esc(p.brug)}</dd><dt>${esc(d.manglerT)}</dt><dd>${esc(p.mangler)}</dd></dl></li>`).join('')}</ol>
<div class="send"><b>${esc(d.sendH)} <a href="mailto:tilbud@neminventar.dk">tilbud@neminventar.dk</a></b><p>${esc(d.sendP)}</p></div>
<div class="bund"><span>${esc(d.laes)} <a href="https://${d.guide}">${esc(d.guide)}</a></span><span>+45 42 42 26 84</span></div>
</body></html>`;

const browser = await chromium.launch();
try {
  for (const [lang, d] of Object.entries(DATA)) {
    const p = await browser.newPage();
    await p.setContent(side(lang, d), { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await p.pdf({ path: `${rod}public/${d.fil}`, format: 'A4', printBackground: true, preferCSSPageSize: true, tagged: true });
    console.log(`public/${d.fil}`);
  }
} finally {
  await browser.close();
}
