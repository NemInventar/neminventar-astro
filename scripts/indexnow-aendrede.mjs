// Fortæller Bing og de andre IndexNow-søgemaskiner, hvilke sider den nye udgivelse har ændret, og hvilke der er væk.
//   node scripts/indexnow-aendrede.mjs <bygget> [--vis]
// <bygget> er tidsstemplet i dist/sitemap-datoer.json (deploy.yml giver det videre). Scriptet venter, til det levende site har
// den udgave, og sender kun de sider, hvis indhold er nyt siden sidst. --vis skriver listen og sender intet.
// Google bruger ikke IndexNow. Nøglen er offentlig: den ligger som fil på sitet. En fejl her gør aldrig udgivelsen rød.
import { pathToFileURL } from 'node:url';

const SITE = 'https://neminventar.dk';
const NOEGLE = '9c4e2b7a51d84f6e8a3b0c7d1e5f9a26';

/** Adresserne, der skal sendes: ændret i netop dette build, og dem, der er væk siden sidste. */
export const aendrede = (j) => [
  ...Object.entries(j.sider).filter(([, [, dato]]) => dato === j.bygget).map(([sti]) => sti),
  ...(j.vaek ?? []),
].map((sti) => new URL(sti, SITE).href);

async function main() {
  const [bygget, ...flag] = process.argv.slice(2);
  if (!bygget) { console.log('Brug: node scripts/indexnow-aendrede.mjs <bygget> [--vis]'); return; }
  let j;
  for (let i = 0; i < 30; i++) {
    // GitHub Pages gemmer filer i 10 minutter, så hvert forsøg får sin egen adresse
    try { j = await (await fetch(`${SITE}/sitemap-datoer.json?v=${encodeURIComponent(bygget)}-${i}`)).json(); } catch { j = null; }
    if (j?.bygget === bygget) break;
    await new Promise((r) => setTimeout(r, 10_000));
  }
  if (j?.bygget !== bygget) { console.log(`::warning::det levende site har ikke udgaven ${bygget} endnu, intet sendt`); return; }
  const urlList = aendrede(j).slice(0, 10_000);
  console.log(`${urlList.length} adresser`, urlList.slice(0, 20));
  if (!urlList.length || flag.includes('--vis')) return;
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(SITE).host, key: NOEGLE, keyLocation: `${SITE}/${NOEGLE}.txt`, urlList }),
  });
  console.log(`IndexNow svarede ${r.status} (200 og 202 = modtaget)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => console.log(`::warning::IndexNow: ${e?.message ?? e}`));
}
