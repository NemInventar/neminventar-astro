// Svensk light-udgave (/sv/, 25-12-2026): fire sider om lockers. Hvilken dansk side hver af dem svarer til (hreflang).
// /sv/skolskap/ har intet dansk modstykke. Svenske ord med å, ä og ö skrives uden i adressen.
export const SV_AF_DA: Record<string, string> = {
  lockers: 'sv/',
  omklaedningsskabe: 'sv/omkladningsskap/',
  'lockers-til-kontor': 'sv/kontorsskap/',
};
export const SV_SIDER: { sti: string; navn: string; tekst: string }[] = [
  { sti: 'sv/', navn: 'Lockers', tekst: 'Lockers och låsbara skåp efter mått i furuplywood, björkplywood och kompaktlaminat till skolor, idrottshallar och kontor, med pris per fack.' },
  { sti: 'sv/omkladningsskap/', navn: 'Omklädningsskåp', tekst: 'Omklädningsskåp och personalskåp till idrottshallar, simhallar, gym och arbetsplatser, i trä och i kompaktlaminat nära duscharna.' },
  { sti: 'sv/skolskap/', navn: 'Skolskåp', tekst: 'Skolskåp och elevskåp i trä efter mått, med bänk, skohylla och kodlås.' },
  { sti: 'sv/kontorsskap/', navn: 'Kontorsskåp', tekst: 'Kontorsskåp och personalskåp med kodlås till kontor med flexibla arbetsplatser.' },
];
