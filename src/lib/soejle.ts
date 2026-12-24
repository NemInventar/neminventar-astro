// "Pris pr. søjle" forklaret, dér hvor den nævnes første gang på en landingsside: hvor mange rum en søjle er, og hvad der er
// med i prisen. Teksten skrives ud fra den væg, linket ved prisen åbner (st = designerens tilstand, forside.ts tilstandAf),
// så den altid passer på netop det skab. Felter, der ikke står i tilstanden, har designerens standardvalg (låger, nøglelås,
// ingen bænk). Ingen Astro-imports: testes med node --test (soejle.test.ts).
type Vaeg = { raekker?: unknown; b?: unknown; h?: unknown; laager?: unknown; laas?: unknown; baenke?: unknown; sokkel?: unknown };

// [ét rum, flere rum]
const LAAS: Record<string, { da: [string, string]; en: [string, string] }> = {
  noegle: { da: ['nøglelås', 'nøglelås'], en: ['a key lock', 'key locks'] },
  haengelaas: { da: ['beslag til hængelås', 'beslag til hængelås'], en: ['a hasp for a padlock', 'hasps for padlocks'] },
  kode: { da: ['kodelås', 'kodelås'], en: ['a code lock', 'code locks'] },
  elektronisk: { da: ['elektronisk lås', 'elektronisk lås'], en: ['an electronic lock', 'electronic locks'] },
};
const liste = (dele: string[], og: string) => (dele.length < 2 ? dele.join('') : `${dele.slice(0, -1).join(', ')} ${og} ${dele[dele.length - 1]}`);

/** antal = false: uden antal rum og mål, til teksten lige under et billede (en visualisering kan vise flere eller færre rum). */
export function soejleTekst(st: Vaeg | null | undefined, lang: 'da' | 'en' = 'da', antal = true): string | null {
  const rum = Number(st?.raekker ?? 0);
  if (!st || !Number.isInteger(rum) || rum < 1) return null;
  const en = lang === 'en', flere = rum > 1 ? 1 : 0, aaben = st.laager === 'uden';
  const maal = Number(st.b) > 0 && Number(st.h) > 0 ? `${Number(st.b)} × ${Number(st.h)} cm` : null;
  const laas = LAAS[String(st.laas ?? 'noegle')];
  const baenk = !!(st.baenke && st.baenke !== 'ingen') || st.sokkel === 'baenk';
  const dele = [
    ...(aaben ? [] : [en ? ['a door', 'doors'][flere] : ['låge', 'låger'][flere]]),
    ...(baenk ? [en ? 'a bench' : 'bænk'] : []),
    ...(aaben || !laas ? [] : [laas[lang][flere]]),
  ];
  const med = dele.length ? `${flere ? ',' : ''} ${en ? 'with' : 'med'} ${liste(dele, en ? 'and' : 'og')}` : '';
  if (en) {
    const hvad = !flere ? `one ${aaben ? 'open ' : ''}compartment${antal && maal ? ` of ${maal}` : ''}`
      : antal ? `${rum} ${aaben ? 'open ' : ''}compartments${maal ? ` of ${maal}` : ''} on top of each other` : `the ${aaben ? 'open ' : ''}compartments on top of each other`;
    return `A column is ${hvad}${med}. Excl. delivery and installation.`;
  }
  const hvad = !flere ? `ét ${aaben ? 'åbent ' : ''}rum${antal && maal ? ` på ${maal}` : ''}`
    : antal ? `${rum} ${aaben ? 'åbne ' : ''}rum${maal ? ` på ${maal}` : ''} over hinanden` : `${aaben ? 'de åbne rum' : 'rummene'} over hinanden`;
  return `En søjle er ${hvad}${med}. Uden levering og montage.`;
}
