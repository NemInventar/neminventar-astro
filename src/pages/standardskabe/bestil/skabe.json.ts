// Skabene, som bestillingssiden slår op i: titel, pris, levering og designerens kode for skabet. Samme datafil som produktsiderne.
import { SKABE, tilstand } from '../../../lib/standardskabe';
export const GET = () => new Response(JSON.stringify(Object.fromEntries(SKABE.map((s) => [s.id, { titel: s.titel, inkl: s.inkl, lev: s.lev, t: tilstand(s) }]))), { headers: { 'Content-Type': 'application/json' } });
