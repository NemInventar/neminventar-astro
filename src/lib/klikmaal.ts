// "Bestil et opkald" som mål i Google Ads (25-12-2026). Kom besøgeren fra en annonce, meldes klik-id'et til edge function
// google-konvertering (ni-apps), som designeren gør med "Lagt i kurv". Google henter det derfra som konverteringen
// "Bestil opkald". Kun klik-id'et sendes: intet navn, intet nummer, og intet gemmes på besøgerens enhed.
import { funktionFetch } from './api.ts';
import { kildeParametre } from './kilde.ts';

const GOOGLE_KLIK = ['gclid', 'gbraid', 'wbraid'] as const;

/** Googles klik-id fra sidens adresse (location.search), eller null. Meta (fbclid) er ikke Google. */
export function googleKlik(search: string): { klik_type: string; klik_id: string } | null {
  const k = kildeParametre(new URLSearchParams(search));
  const klik_type = GOOGLE_KLIK.find((t) => k[t]);
  return klik_type ? { klik_type, klik_id: k[klik_type] } : null;
}

/** Vores egne browsere (neminventar.dk/ikke-mig/) tæller ikke med, heller ikke her. */
const ikkeMig = () => { try { return localStorage.getItem('plausible_ignore') === 'true'; } catch { return false; } };

/** "Lagt i kurv" på et standardskab: lagt i kurven eller købt direkte. pris = varens pris inkl. moms; der sendes uden moms, som designeren. */
export async function meldKurv(search: string, inkl: number, intern: boolean = ikkeMig(), send: typeof funktionFetch = funktionFetch): Promise<void> {
  const klik = googleKlik(search);
  if (!klik || intern) return;
  try {
    await send('google-konvertering', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, keepalive: true,
      body: JSON.stringify({ navn: 'Lagt i kurv', ...klik, produkt: 'locker', pris: Math.round(inkl / 1.25) }) });
  } catch { /* målingen er valgfri */ }
}

/** Kaldes, når opkaldet ER bestilt. Fejler meldingen, mærker kunden det ikke. */
export async function meldOpkald(search: string, intern: boolean = ikkeMig(), send: typeof funktionFetch = funktionFetch): Promise<void> {
  const klik = googleKlik(search);
  if (!klik || intern) return;
  try {
    await send('google-konvertering', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, keepalive: true,
      body: JSON.stringify({ navn: 'Bestil opkald', ...klik }) });
  } catch { /* målingen er valgfri */ }
}
