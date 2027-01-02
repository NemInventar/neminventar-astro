// v24: tjeklisten på mail (src/components/TjeklistePaaMail.tsx, spor 'tjekliste'). Indholdet er det, guiden
// /forespoergsel-paa-fast-inventar/ allerede siger. Sproget følger siden: /en/… er engelsk, alt andet dansk.
// Kundens navn kommer ind som ren tekst og escapes her.
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

const TEKST = {
  da: {
    emne: '4 ting, der skal med, når I beder om pris på fast inventar',
    hej: 'Hej', ind: 'Her er tjeklisten. Jo mere der er med, jo færre forbehold får I i tilbuddet.',
    punkter: [
      ['Tegninger', 'Plan, opstalter og snit, gerne med postnumre.'],
      ['Hele beskrivelsen', 'Også de generelle afsnit, for krav til overflader og beslag står tit dér.'],
      ['Tilbudslisten', 'Så får I en pris pr. post, som listen er sat op.'],
      ['Tidsplanen', 'Med datoen for montage og eventuelle etaper.'],
    ],
    ogsaa: 'Skriv også, hvis der er krav om Svanemærket, FSC eller PEFC, og hvordan adgangsforholdene er på pladsen.',
    mangler: 'Mangler I noget af det, så send det, I har. Vi skriver i tilbuddet, hvad vi har antaget.',
    send: 'Send materialet som svar på denne mail, eller læs mere i guiden:', guide: 'Sådan beder I om pris på fast inventar',
    url: 'https://neminventar.dk/forespoergsel-paa-fast-inventar/', hilsen: 'Mvh', land: '',
  },
  en: {
    emne: '4 things to include when you ask for a price on built-in joinery',
    hej: 'Hi', ind: 'Here is the checklist. The more you include, the fewer reservations you get in the offer.',
    punkter: [
      ['Drawings', 'Plans, elevations and sections, ideally with item numbers.'],
      ['The full specification', 'Including the general sections, because requirements for finishes and fittings are often found there.'],
      ['The bill of quantities', 'Then you get a price per item, as the list stands.'],
      ['The schedule', 'With the installation date and any stages.'],
    ],
    ogsaa: 'Please also say if the Nordic Swan Ecolabel, FSC or PEFC is required, and what the site access is like.',
    mangler: 'If something is missing, send what you have. We state in the offer what we have assumed.',
    send: 'Send the material in reply to this email, or read more in the guide:', guide: 'What to send when you ask for a price on built-in joinery',
    url: 'https://neminventar.dk/en/guides/joinery-quote/', hilsen: 'Kind regards', land: ' · Denmark',
  },
};

export function tjeklisteMail({ name, side }: { name: string; side: string }): { subject: string; html: string } {
  const t = TEKST[side.startsWith('/en/') ? 'en' : 'da'];
  const html = `<div style="font-family:Inter,Arial,sans-serif;font-size:15px;color:#17140E;max-width:620px">` +
    `<p>${t.hej} ${esc(name.split(' ')[0])},</p><p>${t.ind}</p>` +
    `<ol style="padding-left:20px;margin:0 0 16px">${t.punkter.map(([h, p]) => `<li style="margin:0 0 8px"><strong>${h}</strong><br>${p}</li>`).join('')}</ol>` +
    `<p>${t.ogsaa}</p><p>${t.mangler}</p>` +
    `<p>${t.send} <a href="${t.url}">${t.guide}</a>.</p>` +
    `<p>${t.hilsen}<br>Nem Inventar<br><a href="tel:+4542422684">+45 42 42 26 84</a></p>` +
    `<p style="margin-top:20px;color:#9a917f;font-size:13px">Nem Inventar ApS · Mågevej 73, st., 2400 København NV${t.land} · tilbud@neminventar.dk</p></div>`;
  return { subject: t.emne, html };
}
