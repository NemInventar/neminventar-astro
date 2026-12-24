// Produktfilen til Google Merchant Center (hentes hver nat): samme skabe, priser og datoer som siderne, bygget sammen med dem.
// Felterne står i src/lib/google-produkter.ts. Private kan købe skabene og betale direkte (Joachim 23-12-2026), som Google kræver.
import type { APIRoute } from 'astro';
import { SKABE } from '../../lib/standardskabe';
import { googleRaekke, tsv } from '../../lib/google-produkter';

export const GET: APIRoute = ({ site }) => new Response(
  tsv(SKABE.map((s) => googleRaekke(s, (x) => new URL(import.meta.env.BASE_URL + x, site).href))),
  { headers: { 'Content-Type': 'text/tab-separated-values; charset=utf-8' } });
