// Produktfilen til Google Merchant Center: samme skabe, priser og datoer som siderne, bygget sammen med dem hver nat. Filen gør
// intet, før en konto i Merchant Center henter den. Private kan købe skabene og betale direkte (Joachim 23-12-2026), som Google kræver.
import type { APIRoute } from 'astro';
import { SKABE, TYPER, afsendesIso, billede, sti } from '../../lib/standardskabe';

export const GET: APIRoute = ({ site }) => {
  const fuld = (s: string) => new URL(import.meta.env.BASE_URL + s, site).href;
  const raekker = SKABE.map((s) => ({
    id: `NI-${s.id}`, item_group_id: `NI-${s.gruppe}`, title: s.titel,
    description: `${s.brug} ${s.maal.b} cm bredt, ${s.maal.h} cm højt og ${s.maal.d} cm dybt, i olieret fyrrekrydsfiner med nøglelås og fræset greb. Uden krog og hylder.`,
    link: fuld(sti(s)), image_link: fuld(billede(s).slice(1)),
    availability: 'backorder', availability_date: `${afsendesIso}T12:00+0100`, price: `${s.inkl.toFixed(2)} DKK`,
    shipping: `DK:::${s.lev.toFixed(2)} DKK`,
    brand: 'Nem Inventar', identifier_exists: 'no', condition: 'new', google_product_category: '5938',
    product_type: TYPER.find((t) => t.id === s.type)!.flertal, material: 'Fyrrekrydsfiner', color: s.farve, size: `${s.rum} rum`,
  }));
  const felter = Object.keys(raekker[0]) as (keyof (typeof raekker)[number])[];
  return new Response([felter.join('\t'), ...raekker.map((r) => felter.map((f) => r[f]).join('\t'))].join('\n') + '\n',
    { headers: { 'Content-Type': 'text/tab-separated-values; charset=utf-8' } });
};
