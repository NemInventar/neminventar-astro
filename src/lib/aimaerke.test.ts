// AI-mærket (12-12-2026, ordet 13-12-2026): visualiseringer er AI-renders og får en lille pille med ordet "Visualisering" (AI_MAERKE, components/AiMaerke.astro) med
// aria-label/title "AI-genereret visualisering". Fotos, tegninger og video får det ikke.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// catalog.ts importerer uden filendelse og kan ikke indlæses direkte af node --test: de to små funktioner hentes ud af kilden.

const kilde = (sti: string) => readFileSync(new URL(sti, import.meta.url), 'utf8');
const cat = kilde('./catalog.ts');
const AI_TITEL = new Function(`return ${cat.match(/export const AI_TITEL = (\{[^}]*\})/)![1]}`)() as Record<string, string>;
const erAi = new Function(`return (kind) => ${cat.match(/export const erAi = \(kind[^)]*\) => ([^;]+);/)![1].replace(/ as const/, '')}`)() as (k?: string | null) => boolean;

test('erAi: kun visualiseringer; foto, tegning og video er det ikke', () => {
  assert.equal(erAi('visualisering'), true);
  assert.equal(erAi('foto'), false);
  assert.equal(erAi('tegning'), false);
  assert.equal(erAi('video'), false);
});

test('tilgængeligt navn på tre sprog, og lightboxens tekst bruger det', () => {
  assert.equal(AI_TITEL.da, 'AI-genereret visualisering');
  assert.equal(AI_TITEL.en, 'AI-generated visualisation');
  assert.match(cat, /AI_TITEL\.en\s*\n?\s*:\s*kind === 'foto' \? 'Foto fra leverancen'/);
  assert.match(cat, /: kind === 'video' \? 'Video' : AI_TITEL\.da/);
});

test('AiMaerke.astro: "Visualisering" (AI_MAERKE) i en lille pille med role, aria-label og title', () => {
  const k = kilde('../components/AiMaerke.astro');
  assert.match(k, /class="ptag ai-mark"/);
  assert.match(k, /role="img" aria-label=\{titel\} title=\{titel\}/);
  assert.match(k, />\{AI_MAERKE\[lang\]\}<\/span>/);
  const AI_MAERKE = new Function(`return ${cat.match(/export const AI_MAERKE = (\{[^}]*\})/)![1]}`)() as Record<string, string>;
  assert.deepEqual(AI_MAERKE, { da: 'Visualisering', en: 'Visualisation', de: 'Visualisierung' });
  // Joachim 13-12-2026: "lidt mindre": pillen er mindre end den gamle .ptag-boks og uden versaler
  const css = kilde('../styles/site.css');
  const ai = css.match(/^\.ptag\.ai-mark\{([^}]*)\}/m)![1];
  assert.match(ai, /text-transform:none/);
  assert.ok(parseFloat(ai.match(/font-size:([\d.]+)px/)![1]) < 11, ai);
  // ingen komponent skriver "AI" som synlig tekst på mærket
  for (const g of ['../components/HeroPaths.astro', '../components/sider/Typeside.astro']) assert.doesNotMatch(kilde(g), /=== 'AI'|\? 'AI' :|AI_TAG = 'AI'/, g);
});

test('små billeder (under 240 px): pillen viser kun "AI" (KI på tysk), men er altid synlig og har samme tilgængelige navn', () => {
  // Joachim 13-12-2026: "Det skal bare ikke fylde hele billedet når det er de der mini ikoner" — mærket bliver mindre, aldrig væk
  const css = kilde('../styles/site.css');
  assert.match(css, /^\.ai-mark\.ai-smal\{font-size:0!important/m);
  assert.match(css, /^\.ai-mark\.ai-smal::after\{content:'AI';font-size:9px/m);
  assert.match(css, /^:lang\(de\) \.ai-mark\.ai-smal::after\{content:'KI'\}/m);
  assert.doesNotMatch(css, /\.ai-smal\{[^}]*(display:none|visibility:hidden|opacity:0)/);
  const base = kilde('../layouts/Base.astro');
  assert.match(base, /const SMAL = 240;/);
  assert.match(base, /querySelectorAll<HTMLElement>\('\.ai-mark, \[data-ai-titel\]'\)/);
  assert.match(base, /classList\.toggle\('ai-smal', w < SMAL\)/);
});

test('den store "Visualisering"-boks er væk: ingen side skriver teksten som ptag eller img-tag-mærke for en visualisering', () => {
  for (const f of ['../components/ProductCard.astro', '../components/ProjectCard.astro', '../components/sider/Typeside.astro',
    '../components/sider/Landingsside.astro', '../components/sider/Sagsside.astro', '../pages/en/lockers.astro']) {
    const k = kilde(f);
    assert.doesNotMatch(k, /'Visualisering'|'Visualisation'|3D visualisation<\/b>|'3D-visualisering'/, f);
  }
  assert.doesNotMatch(kilde('./catalog.ts').replace(/\/\/.*$/gm, ''), /: '3D-visualisering'|: '3D visualisation'/);
});
