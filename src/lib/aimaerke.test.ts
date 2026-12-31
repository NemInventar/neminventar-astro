// Visualiseringsmærket: alle visualiseringer får den samme tekst, "Visualisering · kan afvige fra det leverede" (AI_MAERKE,
// besluttet 15-12-2026), i en lille pille (components/AiMaerke.astro). aria-label, title og lysboksens tekst er den samme.
// Fotos, tegninger og video får det ikke. Ingen tekst brændt ind: billeder med indbrændt tekst vises som deres rene kopi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
// catalog.ts importerer uden filendelse og kan ikke indlæses direkte af node --test: de små konstanter hentes ud af kilden.

const kilde = (sti: string) => readFileSync(new URL(sti, import.meta.url), 'utf8');
const cat = kilde('./catalog.ts');
const obj = (navn: string) => new Function(`return ${cat.match(new RegExp(`export const ${navn} = (\\{[^}]*\\})`))![1]}`)() as Record<string, string>;
const AI_MAERKE = obj('AI_MAERKE');
const AI_KORT = obj('AI_KORT');
const erAi = new Function(`return (kind) => ${cat.match(/export const erAi = \(kind[^)]*\) => ([^;]+);/)![1].replace(/ as const/, '')}`)() as (k?: string | null) => boolean;

test('erAi: kun visualiseringer; foto, eksempelfoto, tegning og video er det ikke', () => {
  assert.equal(erAi('visualisering'), true);
  assert.equal(erAi('foto'), false);
  assert.equal(erAi('eksempelfoto'), false);
  assert.equal(erAi('tegning'), false);
  assert.equal(erAi('video'), false);
});

test('samme tekst på alle visualiseringer, på fire sprog, og aldrig "AI-illustration" eller "AI-genereret"', () => {
  assert.deepEqual(AI_MAERKE, {
    da: 'Visualisering · kan afvige fra det leverede',
    en: 'Visualisation · may differ from what is delivered',
    de: 'Visualisierung · kann vom Gelieferten abweichen',
    sv: 'Visualisering · kan avvika från det levererade',
    nb: 'Visualisering · kan avvike fra det leverte',
  });
  assert.deepEqual(AI_KORT, { da: 'Visualisering', en: 'Visualisation', de: 'Visualisierung', sv: 'Visualisering', nb: 'Visualisering' });
  for (const s of ['da', 'en', 'de', 'sv', 'nb']) assert.ok(AI_MAERKE[s].startsWith(AI_KORT[s] + ' · '), s);
  // tilgængeligt navn og lysboksens tekst = den samme tekst
  assert.match(cat, /export const AI_TITEL = AI_MAERKE;/);
  assert.match(cat, /AI_TITEL\.en\s*\n?\s*:\s*kind === 'foto' \? 'Foto fra leverancen'/);
  assert.match(cat, /: kind === 'video' \? 'Video' : AI_TITEL\.da/);
  for (const f of ['./catalog.ts', '../components/AiMaerke.astro', '../components/HeroPaths.astro', '../components/sider/Typeside.astro',
    '../components/sider/Landingsside.astro', '../components/DesignerEksempler.astro', '../layouts/Base.astro']) {
    assert.doesNotMatch(kilde(f).replace(/\/\/.*$/gm, ''), /AI-illustration|AI-genereret|AI-generated|KI-generierte/, f);
  }
});

test('AiMaerke.astro: hele teksten i en lille pille med role, aria-label, title og den korte form', () => {
  const k = kilde('../components/AiMaerke.astro');
  assert.match(k, /class="ptag ai-mark"/);
  assert.match(k, /role="img" aria-label=\{titel\} title=\{titel\}/);
  assert.match(k, /data-kort=\{AI_KORT\[lang\]\}>\{AI_MAERKE\[lang\]\}<\/span>/);
  // Joachim 13-12-2026: "lidt mindre": pillen er mindre end den gamle .ptag-boks og uden versaler
  const css = kilde('../styles/site.css');
  const ai = css.match(/^\.ptag\.ai-mark\{([^}]*)\}/m)![1];
  assert.match(ai, /text-transform:none/);
  assert.ok(parseFloat(ai.match(/font-size:([\d.]+)px/)![1]) < 11, ai);
  // mærker, der skifter mellem foto og visualisering, har også den korte form
  for (const g of ['../components/HeroPaths.astro', '../components/sider/Typeside.astro']) {
    const s = kilde(g);
    assert.doesNotMatch(s, /=== 'AI'|\? 'AI' :|AI_TAG = 'AI'/, g);
    assert.match(s, /data-ai-maerke=\{[^}]+\} data-kort=\{AI_KORT\[lang\]\}/, g);
  }
});

test('smalle billeder: første ord, de mindste "AI" — altid synlig, og aria-label har hele teksten', () => {
  // Joachim 13-12-2026: "Det skal bare ikke fylde hele billedet når det er de der mini ikoner" — mærket bliver mindre, aldrig væk
  const css = kilde('../styles/site.css');
  assert.match(css, /^\.ai-mark\.ai-mellem,\.ai-mark\.ai-smal\{font-size:0!important/m);
  assert.match(css, /^\.ai-mark\.ai-mellem::after\{content:attr\(data-kort\)/m);
  assert.match(css, /^\.ai-mark\.ai-smal::after\{content:'AI';font-size:9px/m);
  assert.match(css, /^:lang\(de\) \.ai-mark\.ai-smal::after\{content:'KI'\}/m);
  assert.doesNotMatch(css, /\.ai-(smal|mellem)\{[^}]*(display:none|visibility:hidden|opacity:0)/);
  const base = kilde('../layouts/Base.astro');
  assert.match(base, /const HEL = 280, SMAL = 100;/);
  assert.match(base, /querySelectorAll<HTMLElement>\('\.ai-mark, \[data-ai-titel\]'\)/);
  assert.match(base, /classList\.toggle\('ai-smal', w < SMAL\)/);
  assert.match(base, /classList\.toggle\('ai-mellem', w >= SMAL && w < HEL\)/);
});

test('mærket står på miniaturerne, eksemplerne og kortene på emnesiderne', () => {
  const lp = kilde('../components/sider/Landingsside.astro');
  // miniaturerne under hovedbilledet
  assert.match(lp, /<img src=\{cdn\(im\.src, 1600\)\} srcset=\{`\$\{cdn\(im\.src, 240\)\} 1x`\}[^>]*\/>\s*\{erAi\(im\.kind\) && <AiMaerke lang=\{lang\} \/>\}\s*<\/button>/);
  // eksemplerne fra designeren i båndet er visualiseringer
  assert.match(lp, /cta: `\$\{T\.bygVidere\} →`, ai: true, tag: label\('visualisering'\)/);
  // kortene med eksempler (/design-det-selv/ og "Byg den selv")
  assert.match(kilde('../components/DesignerEksempler.astro'), /<img src=\{billede\(e\.id\)\}[^>]*\/>\s*<AiMaerke lang=\{lang\} \/>/);
});

test('ingen tekst brændt ind: -maerket-filerne vises som rene kopier, og kopien findes', () => {
  const R = JSON.parse(kilde('../data/rene-billeder.json')).rene as Record<string, string>;
  assert.ok(Object.keys(R).length >= 8);
  for (const [fra, til] of Object.entries(R)) {
    assert.match(fra, /-maerket\.jpg$/, fra);
    assert.match(til, /^\/billeder\/rene\/[0-9a-f-]+\.jpg$/, til);
    assert.ok(existsSync(new URL(`../../public${til}`, import.meta.url)), til);
  }
  assert.match(cat, /export const renKopi = /);
  assert.match(kilde('../components/sider/Landingsside.astro'), /const rens = \(im: Billede\): Billede => \(RENT\.has\(im\.src\) \? \{ \.\.\.im, src: RENT\.get\(im\.src\)! \} : renKopi\(im\)\);[\s\S]*\.filter\(\(im\) => im\.kind !== 'video'\)\.map\(rens\)[\s\S]*forrest\.map\(rens\)/);
  assert.match(kilde('../components/GuideI18nPage.astro'), /\.filter\(\(im\) => im\.kind !== 'video'\)\.map\(renKopi\)/);
  // eksempelbillederne får ikke længere tekst brændt ind
  assert.doesNotMatch(kilde('../../scripts/eksempelbillede_fra_forslag.py'), /rounded_rectangle|AI-illustration/);
});

test('den store "Visualisering"-boks er væk: ingen side skriver teksten som ptag eller img-tag-mærke for en visualisering', () => {
  for (const f of ['../components/ProductCard.astro', '../components/ProjectCard.astro', '../components/sider/Typeside.astro',
    '../components/sider/Landingsside.astro', '../components/sider/Sagsside.astro', '../pages/en/lockers.astro']) {
    const k = kilde(f);
    assert.doesNotMatch(k, /'Visualisering'|'Visualisation'|3D visualisation<\/b>|'3D-visualisering'/, f);
  }
  assert.doesNotMatch(kilde('./catalog.ts').replace(/\/\/.*$/gm, ''), /: '3D-visualisering'|: '3D visualisation'/);
});

test('eksempelfoto: mærket "Foto"/"Photo", aldrig "fra leverancen", og guidens fotos ligger i public/billeder', () => {
  assert.match(cat, /kind === 'eksempelfoto' \? 'Foto' :/);
  assert.match(cat, /kind === 'eksempelfoto' \? 'Photo' :/);
  for (const f of ['laminat-sluppet-spaanplade-bar', 'baenk-laminat-hjoerner-slaaet-af', 'skabe-og-baenke-laminat-garderobe', 'hjoerne-afslag-laminat'])
    assert.ok(existsSync(new URL(`../../public/billeder/laminat-paa-spaanplade/${f}.jpg`, import.meta.url)), f);
});
