// Rigtige fotos står kun på sagssiderne og på de kort, der fører til en sag (projektkortene). Alle andre sider viser
// visualiseringer: landingssider, typesider, forsiden, om os og siderne på engelsk, tysk, svensk og norsk (25-12-2026).
// Reglen håndhæves her, hvor data hentes (lib/supabase.ts), og i lib/foto.test.ts for det, der står direkte i koden.
// Fotos af skader på andres møbler i materialeguiden (kind 'eksempelfoto') er dokumentation og er ikke med i reglen.
// Ingen imports: testes med node --test.

// Mapperne i public/, hvor fotos fra vores leverancer ligger. Resten af public/billeder er visualiseringer og tegninger.
const FOTOMAPPER = /\/billeder\/(?:morkhoj|sundby|mobil-lockers)\//;
export const erLeverancefoto = (src: string | null | undefined): boolean => !!src && FOTOMAPPER.test(src);

export const udenFotos = <T extends { src: string; kind: string }>(billeder: T[] | null | undefined): T[] =>
  (billeder ?? []).filter((b) => b.kind !== 'foto' && !erLeverancefoto(b.src));

// En kulør, som kun har et foto, får en visualisering af den samme udgave i stedet, så kuløren bliver ved med at kunne vælges.
const I_STEDET: Record<string, string> = {
  '/billeder/mobil-lockers/mobil-lockers-krydsfiner-foto.jpg': '/billeder/designer-eksempler/mobil-lockers.jpg',
};
type Produkt = { primary_image: string | null; images: string[] | null; images_meta: { url: string; color: string | null }[] | null };
export function produktUdenFotos<P extends Produkt>(p: P): P {
  const byt = (u: string) => I_STEDET[u] ?? u;
  const images = (p.images ?? []).map(byt).filter((u) => !erLeverancefoto(u));
  const images_meta = (p.images_meta ?? []).map((m) => ({ ...m, url: byt(m.url) })).filter((m) => !erLeverancefoto(m.url));
  const primaer = p.primary_image && byt(p.primary_image);
  return { ...p, images, images_meta, primary_image: primaer && !erLeverancefoto(primaer) ? primaer : (images_meta[0]?.url ?? images[0] ?? null) };
}
