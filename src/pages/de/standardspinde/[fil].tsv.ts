// Den tyske produktfil til Google Merchant Center. UDKAST: bygges kun med NI_DE_UDKAST=1 (lib/standardspinde-de.ts).
import type { APIRoute } from 'astro';
import { SKABE } from '../../../lib/standardskabe';
import { tsv } from '../../../lib/google-produkter';
import { googleZeile } from '../../../lib/google-produkte-de';
import { UDKAST } from '../../../lib/standardspinde-de';

export const getStaticPaths = () => (UDKAST ? [{ params: { fil: 'google-produkte' } }] : []);
export const GET: APIRoute = ({ site }) => new Response(
  tsv(SKABE.map((s) => googleZeile(s, (x) => new URL(import.meta.env.BASE_URL + x, site).href))),
  { headers: { 'Content-Type': 'text/tab-separated-values; charset=utf-8' } });
