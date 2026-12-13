// Rewriter en Supabase storage object-URL til render/image-transform-endpointet
// (resizer + auto-webp via browserens Accept-header). Reducerer payload markant.
// Lader ikke-Supabase-URLs være urørte.
// Stier i public/ ('/billeder/...') gøres base-bevidste, så de også virker på en projekt-side.
// Et lokalt jpg/png/webp får ?w=<bredde> (13-12-2026): buildet (integrations/lokale-billeder.mjs) laver en webp i den
// bredde i dist/_b/ og skriver adressen om. Uden det trin (npm run dev, LOKALE_BILLEDER=0) ignorerer serveren ?w=, og
// originalen vises. Før blev fotos i public/ serveret i fuld størrelse (mobilskabets topbillede var 715 KB).
// resize=contain er nødvendig: med kun width beholder Supabase originalens højde og skærer
// en midterstrimmel ud (1024x1024 → 220x1024), så miniaturer blev et zoomet udsnit.
const LOKAL_RASTER = /\.(?:jpe?g|png|webp)$/i;
export function cdn(url: string | null | undefined, width = 1000, quality = 72): string {
  if (!url) return '';
  if (url.startsWith('/')) {
    const sti = import.meta.env.BASE_URL + url.slice(1);
    return LOKAL_RASTER.test(url) ? `${sti}?w=${width}${quality === 72 ? '' : `&q=${quality}`}` : sti;
  }
  if (!url.includes('/storage/v1/object/public/')) return url;
  const t = url.replace('/storage/v1/object/public/', '/storage/v1/render/image/public/');
  const sep = t.includes('?') ? '&' : '?';
  return `${t}${sep}width=${width}&resize=contain&quality=${quality}`;
}
