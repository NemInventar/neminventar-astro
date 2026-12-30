// Efter astro build: Google-filen mod de byggede sider, skab for skab. Pris, dato, farve, titel og billeder skal være ens, ellers
// afviser Google varen. Felternes grænser er fra Googles produktspecifikation.
//   node scripts/google-fil-tjek.mjs [dist] [standardskabe/google-produkter.tsv]
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const MAKS = { id: 50, title: 150, description: 5000, link: 2000, color: 100, material: 200, size: 100, product_type: 750, brand: 70, item_group_id: 50 };
const KRAV = ['id', 'title', 'description', 'link', 'image_link', 'availability', 'availability_date', 'price', 'shipping', 'brand', 'condition'];
export function tjekRaekke(r, html, findes) {
  const f = [], ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1])).find((x) => x['@type'] === 'Product');
  for (const k of KRAV) if (!r[k]) f.push(`mangler ${k}`);
  for (const [k, n] of Object.entries(MAKS)) if ((r[k] || '').length > n) f.push(`${k} er over ${n} tegn`);
  if (!ld) return [...f, 'siden har ingen Product'];
  const [pris, valuta] = r.price.split(' '), o = ld.offers;
  if (Number(pris) !== o.price || valuta !== o.priceCurrency) f.push(`pris ${r.price} mod siden ${o.price} ${o.priceCurrency}`);
  const lev = r.shipping.split(':').at(-1).split(' ');
  if (Number(lev[0]) !== o.shippingDetails.shippingRate.value || lev[1] !== valuta || r.shipping.split(':')[0] !== o.shippingDetails.shippingDestination.addressCountry) f.push(`levering ${r.shipping}`);
  if (!/^\d{4}-\d\d-\d\dT12:00\+0[12]00$/.test(r.availability_date) || r.availability_date.slice(0, 10) !== o.availabilityStarts || !html.includes(`datetime="${o.availabilityStarts}"`)) f.push(`dato ${r.availability_date}`);
  // Search Console 26-12-2026: felterne om leveringstid og returnering manglede på siden
  const tid = o.shippingDetails.deliveryTime;
  for (const k of ['handlingTime', 'transitTime']) if (!(tid?.[k]?.minValue <= tid?.[k]?.maxValue) || tid[k].unitCode !== 'DAY') f.push(`leveringstid ${k}`);
  if (!o.hasMerchantReturnPolicy?.returnMethod) f.push('returnMethod');
  if (r.link !== o.url || ld.sku !== r.id || ld.color !== r.color || !r.title.startsWith(ld.name)) f.push('link, varenummer, farve eller titel');
  const kan = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (r.canonical_link && kan !== r.canonical_link) f.push(`canonical ${kan}`);
  const billeder = [r.image_link, ...(r.additional_image_link || '').split(',').filter(Boolean)];
  if (JSON.stringify(billeder) !== JSON.stringify([ld.image].flat()) || billeder.length > 11) f.push('billeder');
  for (const b of [...billeder, r.lifestyle_image_link].filter(Boolean)) if (!findes(new URL(b).pathname)) f.push(`billedet findes ikke: ${b}`);
  const h = r.product_highlight.split(',');
  if (h.length < 4 || h.length > 6 || h.some((x) => !x || x.length > 150)) f.push('product_highlight');
  for (const d of r['product_detail(section_name:attribute_name:attribute_value)'].split(',')) if (d.split(':').length !== 3 || d.split(':').some((x) => !x)) f.push(`product_detail ${d}`);
  return f;
}
// Alle sider: en Product uden offers, review eller aggregateRating er en kritisk fejl hos Google (12 sider i Search Console 29-12-2026)
export function tomProduct(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1])).filter((x) => x['@type'] === 'Product' && !x.offers && !x.review && !x.aggregateRating).map((x) => x.name);
}
export function laes(tekst) {
  const [hoved, ...linjer] = tekst.trimEnd().split('\n').map((l) => l.split('\t'));
  return linjer.map((l) => { if (l.length !== hoved.length) throw new Error(`${l[0]}: ${l.length} felter, ikke ${hoved.length}`); return Object.fromEntries(hoved.map((k, i) => [k, l[i]])); });
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dist = process.argv[2] || 'dist', fil = path.join(dist, process.argv[3] || 'standardskabe/google-produkter.tsv');
  const raekker = laes(readFileSync(fil, 'utf8')), findes = (p) => existsSync(path.join(dist, decodeURIComponent(p)));
  const fejl = raekker.flatMap((r) => tjekRaekke(r, readFileSync(path.join(dist, new URL(r.link).pathname, 'index.html'), 'utf8'), findes).map((x) => `${r.id}: ${x}`));
  const sider = readdirSync(dist, { recursive: true }).filter((p) => p.endsWith('.html'));
  for (const p of sider) for (const navn of tomProduct(readFileSync(path.join(dist, p), 'utf8'))) fejl.push(`${p}: Product uden offers (${navn})`);
  if (new Set(raekker.map((r) => r.id)).size !== raekker.length) fejl.push('to rækker har samme id');
  if (new Set(raekker.map((r) => r.title)).size !== raekker.length) fejl.push('to rækker har samme titel');
  if (fejl.length) { console.error(fejl.slice(0, 40).join('\n')); console.error(`${fejl.length} fejl i ${raekker.length} varer`); process.exit(1); }
  console.log(`Google-filen passer med siderne: ${raekker.length} varer, ${Object.keys(raekker[0]).length} felter. Ingen Product uden pris på ${sider.length} sider`);
}
