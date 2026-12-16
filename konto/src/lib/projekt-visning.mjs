// Projektsiden (konto.neminventar.dk/projekt/?nr=<nr>) og projektlisten på Min side som HTML. Plan: Fable 16-12-2026,
// afsnit 2, og Fables gennemgang i plan 2 (samme dag). Øverst én linje, der svarer på "hvor står vi", så rejsen som pile
// (OmNI's Engineering-flow, app.css .ef-flow), så tabeller: Vi venter på jer, Hele forløbet, Åbne punkter, Mangler,
// Dokumenter, Levering, Betalingsplan og Jeres kontaktperson. Ingen formularer: kunden svarer sin kontaktperson på mail
// eller telefon (beslutningen om spørgsmål på kundesiden, 30-11 og 16-12-2026).
// Tabellerne: første celle er rækkens overskrift (th scope=row), hver anden celle har sin kolonne som data-label (på telefon
// står etiketten foran værdien, konto.css), og en tom celle siger "Ingen" til en skærmlæser i stedet for "tankestreg".
import { datoTekst, isoUge, ugeTekst } from '../../vendor/webordre/datoer.mjs';
import { t, tHtml, esc, kolonner, sprogAf, delOverskrift, tekstMedLinks, bindMaal } from './tekst.mjs';
import { rejseAf, faserAf, faseNu, naesteTrin, venterAf, resume, erDato } from './projekt-rejse.mjs';
import { proevIgenHtml } from './ordre-visning.mjs';
import { projektAdresse, minSideAdresse } from './adresser.mjs';

const tekst = (x) => (typeof x === 'string' ? x.trim() : '');
const dato = (d, sp) => (erDato(d) ? bindMaal(esc(datoTekst(d, sp))) : '');
const uge = (d, sp) => { const u = isoUge(d); return ugeTekst(u.aar, u.uge, sp); };
const ingen = (sp) => `<span aria-hidden="true">—</span><span class="sr">${esc(t(sp, 'ingen'))}</span>`;
const thead = (sp, noegle) => `<thead><tr>${kolonner(sp, noegle).map((k) => `<th scope="col">${esc(k)}</th>`).join('')}</tr></thead>`;
const sektion = (id, sp, noegle, krop, under = '') => `<section aria-labelledby="h-${id}"><h2 class="sec-h" id="h-${id}">${esc(t(sp, noegle))}</h2>${krop}${under ? `<p class="under">${under}</p>` : ''}</section>`;
const tabel = (klasse, hoved, kroppe) => `<div class="tb"><table class="${klasse}">${hoved}${kroppe}</table></div>`;
const tomRaekke = (n, html) => `<tr class="tom"><td colspan="${n}">${html}</td></tr>`;
const status = (k, sp) => `<span class="st st-${esc(k)}">${esc(t(sp, `status.${k}`))}</span>`;
// Rækkens overskrift og en celle med sin kolonne som etiket (kol = kolonnernes navne, i = cellens plads)
const rk = (html) => `<th scope="row">${html}</th>`;
const celle = (kol, i, html, klasse = 'nw') => `<td${klasse ? ` class="${klasse}"` : ''} data-label="${esc(kol[i])}">${html}</td>`;

function antalTekst(antal, sp) {
  if (!antal || !Number.isSafeInteger(antal.naaet) || !Number.isSafeInteger(antal.i_alt) || antal.i_alt <= 0) return '';
  const enhed = antal.enhed === 'stk' ? 'stk' : 'produkter';
  return t(sp, `antal.${enhed}`, { naaet: antal.naaet, i_alt: antal.i_alt });
}

/** Det, vi venter på, som tekst: projektlederens kundetekst på et punkt, ellers trinnets faste tekst (tekster venter.trin.*). */
export function venterTekst(x, sp) {
  if (x.trin === 'punkt') return tekst(x.titel);
  if (x.trin === 'tegninger' && Number.isSafeInteger(x.antal) && x.antal > 0) return t(sp, 'venter.trin.tegningerAntal', { antal: x.antal });
  return t(sp, `venter.trin.${x.trin}`);
}

// Datoen til et trin i "Hele forløbet": hvornår det blev nået, fristen når vi venter på kunden, trinnets egen planlagte
// dato — og på det næste trin uden dato i en fase uden plan "Dato følger". Tidsplanens fasedatoer står på fasen, ikke her.
function trinDato(r, sp, { naeste, fasePlan }) {
  if (r.status === 'naaet') return dato(r.dato, sp);
  if (r.status === 'venter_paa_dig' && erDato(r.frist)) return bindMaal(esc(t(sp, 'trin.frist', { dato: datoTekst(r.frist, sp) })));
  if (erDato(r.planlagt)) return bindMaal(esc(t(sp, 'trin.planlagt', { dato: datoTekst(r.planlagt, sp) })));
  if (r.k === naeste && r.status !== 'venter_paa_dig' && !fasePlan) return esc(t(sp, 'trin.datoFoelger'));
  return '';
}

/** Linjen under overskriften: hvad vi venter på fra kunden (først), og hvilken fase projektet er i, med fasens planlagte uge. */
export function statusLinje(p, faser, sp) {
  const n = venterAf(p).length;
  const venter = n ? `<b>${esc(t(sp, n === 1 ? 'projekt.venter1' : 'projekt.venterN', { n }))}</b> ` : '';
  if (faser.every((f) => f.status === 'faerdig')) return `<p class="nu">${venter}${esc(t(sp, 'projekt.afleveret'))}</p>`;
  const f = faser.find((x) => x.k === faseNu(faser));
  const fase = t(sp, `fase.${f.k}`);
  const linje = f.plan_slut ? t(sp, 'projekt.nuPlan', { fase, uge: uge(f.plan_slut, sp) }) : t(sp, 'projekt.nu', { fase });
  return `<p class="nu">${venter}${bindMaal(esc(linje))}</p>`;
}

/** Rejsen som seks pile: fasens navn, status, hvor langt den er (antal eller trin) og den planlagte uge. Kun fasen nu er markeret. */
export function renderRejse(faser, sp) {
  const nu = faser.length ? faseNu(faser) : null;
  return `<ol class="rejse" aria-label="${esc(t(sp, 'rejse.label'))}">${faser.map((f, i) => {
    const hvor = f.status !== 'igang' ? ''
      : f.antal ? antalTekst(f.antal, sp)
        : f.naaet > 0 && f.i_alt > 1 ? t(sp, 'rejse.trinTal', { naaet: f.naaet, i_alt: f.i_alt }) : '';
    return `<li class="rejse-fase ${f.status}"${f.status === 'igang' && f.k === nu ? ' aria-current="step"' : ''}>`
      + `<small>${i + 1} · ${esc(t(sp, `fase.${f.k}`))}</small>`
      + `<b>${esc(t(sp, `faseStatus.${f.status}`))}</b>`
      + (hvor ? `<span>${esc(hvor)}</span>` : '')
      + (f.plan_slut ? `<span>${esc(t(sp, 'rejse.uge', { uge: isoUge(f.plan_slut).uge }))}</span>` : '')
      + (f.venter ? `<em>${esc(t(sp, 'rejse.venter'))}</em>` : '')
      + '</li>';
  }).join('')}</ol>`;
}

// Projektlederens linje til kunden på et kundetrin (sql 03 tekst_kunde, gennem broens ordvagt): under trinnet i forløbet og
// under det, vi venter på
const kundeLinje = (r) => (r?.kunde && tekst(r.tekst) ? `<small>${esc(tekst(r.tekst))}</small>` : '');

function venterHtml(p, dok, sp) {
  const v = venterAf(p);
  if (!v.length) return sektion('venter', sp, 'venter.h2', `<p class="tom-linje">${esc(t(sp, 'venter.tom'))}</p>`);
  const kol = kolonner(sp, 'venter.kol');
  const trin = new Map(rejseAf(p).map((r) => [r.k, r]));
  const raekker = v.map((x) => `<tr>${rk(`<b>${esc(venterTekst(x, sp))}</b>${kundeLinje(trin.get(x.trin))}${dok.has(x.dokument) ? `<small>${esc(dok.get(x.dokument))}</small>` : ''}`)}`
    + `${celle(kol, 1, erDato(x.frist) ? dato(x.frist, sp) : ingen(sp))}</tr>`).join('');
  return sektion('venter', sp, 'venter.h2', tabel('venter', thead(sp, 'venter.kol'), `<tbody>${raekker}</tbody>`), esc(t(sp, 'venter.under')));
}

// Hele forløbet: én tbody pr. fase med fasen som overskrift (status og planlagt uge) og ét trin pr. række
function forloebHtml(rejse, faser, sp) {
  const kol = kolonner(sp, 'trin.kol');
  const naeste = naesteTrin(rejse)?.trin ?? null;
  // en fase, hvor hvert trin udgår, har ingen rækker i forløbet (pilen står stadig)
  const kroppe = faser.filter((f) => f.i_alt > 0).map((f) => {
    const om = [t(sp, `faseStatus.${f.status}`), f.plan_slut ? t(sp, 'fase.planlagt', { uge: uge(f.plan_slut, sp) }) : ''].filter(Boolean).join(' · ');
    return `<tbody><tr class="fase-r"><th scope="rowgroup" colspan="4">${esc(t(sp, `fase.${f.k}`))}<small>${bindMaal(esc(om))}</small></th></tr>`
      + rejse.filter((r) => r.fase === f.k).map((r) => `<tr class="trin-${esc(r.status)}">${rk(esc(t(sp, `trin.${r.k}`)) + kundeLinje(r))}`
        + celle(kol, 1, status(r.status, sp)) + celle(kol, 2, trinDato(r, sp, { naeste, fasePlan: !!f.plan_slut }))
        + celle(kol, 3, esc(antalTekst(r.antal, sp))) + '</tr>').join('')
      + '</tbody>';
  }).join('');
  return sektion('forloeb', sp, 'trin.h2', tabel('forloeb', thead(sp, 'trin.kol'), kroppe));
}

// Åbne punkter, der ligger hos os. Punkter hos kunden står i "Vi venter på jer" (ét sted for alt, kunden skylder), så
// tabellen vises kun, når der er punkter hos os.
function punkterHtml(p, sp) {
  const aabne = (Array.isArray(p.punkter) ? p.punkter : []).filter((x) => x?.status === 'aaben' && x.hos !== 'dig' && tekst(x.titel));
  if (!aabne.length) return '';
  aabne.sort((a, b) => String(a.frist ?? '9').localeCompare(String(b.frist ?? '9')));
  const kol = kolonner(sp, 'punkter.kol');
  const raekker = aabne.map((x) => `<tr>${rk(esc(tekst(x.titel)))}${celle(kol, 1, erDato(x.frist) ? dato(x.frist, sp) : ingen(sp))}</tr>`).join('');
  return sektion('punkter', sp, 'punkter.h2', tabel('punkter', thead(sp, 'punkter.kol'), `<tbody>${raekker}</tbody>`));
}

function manglerHtml(p, sp) {
  const m = (Array.isArray(p.mangler) ? p.mangler : []).filter((x) => tekst(x?.tekst));
  if (!m.length) return '';
  const kol = kolonner(sp, 'mangler.kol');
  const raekker = m.map((x) => `<tr>${rk(esc(tekst(x.tekst)))}${celle(kol, 1, esc(t(sp, x.status === 'udbedret' ? 'mangler.status.udbedret' : 'mangler.status.aaben')))}`
    // en åben mangels dato er den planlagte udbedring (kunde_frist), en udbedrets er dagen, den blev udbedret
    + `${celle(kol, 2, !erDato(x.dato) ? ingen(sp) : x.status === 'udbedret' ? dato(x.dato, sp)
      : bindMaal(esc(t(sp, 'trin.planlagt', { dato: datoTekst(x.dato, sp) }))))}</tr>`).join('');
  return sektion('mangler', sp, 'mangler.h2', tabel('mangler', thead(sp, 'mangler.kol'), `<tbody>${raekker}</tbody>`));
}

const DOK_SLAGS = ['tilbud', 'aftale', 'tegning', 'andet'];
function dokumenterHtml(p, sp) {
  const d = (Array.isArray(p.dokumenter) ? p.dokumenter : []).filter((x) => tekst(x?.titel));
  if (!d.length) return '';
  d.sort((a, b) => String(b.dato ?? '').localeCompare(String(a.dato ?? '')));
  const kol = kolonner(sp, 'dok.kol');
  const raekker = d.map((x) => `<tr>${rk(esc(tekst(x.titel)))}${celle(kol, 1, esc(t(sp, `dok.slags.${DOK_SLAGS.includes(x.slags) ? x.slags : 'andet'}`)))}`
    + `${celle(kol, 2, erDato(x.dato) ? dato(x.dato, sp) : ingen(sp))}</tr>`).join('');
  return sektion('dok', sp, 'dok.h2', tabel('dok', thead(sp, 'dok.kol'), `<tbody>${raekker}</tbody>`));
}

function leveringHtml(p, sp) {
  const l = Array.isArray(p.levering) ? p.levering.filter((x) => tekst(x?.titel)) : [];
  if (!l.length) return '';
  const kol = kolonner(sp, 'levering.kol');
  const d = (x) => (erDato(x) ? dato(x, sp) : ingen(sp));
  const raekker = l.map((x) => `<tr>${rk(esc(tekst(x.titel)))}${celle(kol, 1, d(x.sendt))}${celle(kol, 2, d(x.leveres))}${celle(kol, 3, d(x.leveret))}</tr>`).join('');
  return sektion('lev', sp, 'levering.h2', tabel('lev', thead(sp, 'levering.kol'), `<tbody>${raekker}</tbody>`));
}

const RATE_STATUS = ['planlagt', 'faktureret', 'betalt'];
function raterHtml(p, sp) {
  const r = (Array.isArray(p.rater) ? p.rater : []).filter((x) => tekst(x?.titel));
  if (!r.length) return '';
  const kol = kolonner(sp, 'rate.kol');
  const st = (x) => (x.status === 'betalt' && erDato(x.betalt)
    ? bindMaal(esc(t(sp, 'rate.betaltDato', { dato: datoTekst(x.betalt, sp) })))
    : esc(t(sp, `rate.status.${RATE_STATUS.includes(x.status) ? x.status : 'planlagt'}`)));
  const raekker = r.map((x) => `<tr>${rk(esc(tekst(x.titel)))}${celle(kol, 1, erDato(x.forfald) ? dato(x.forfald, sp) : ingen(sp))}${celle(kol, 2, st(x))}</tr>`).join('');
  return sektion('rate', sp, 'rate.h2', tabel('rate', thead(sp, 'rate.kol'), `<tbody>${raekker}</tbody>`));
}

function kontaktHtml(p, sp) {
  const k = p.kontakt ?? {};
  const navn = tekst(k.navn);
  const email = /^[^\s@<>"]+@neminventar\.dk$/i.test(tekst(k.email)) ? tekst(k.email) : '';
  const tlf = /^\+?[\d ]{8,16}$/.test(tekst(k.telefon)) ? tekst(k.telefon) : '';
  if (!navn && !email && !tlf) return '';
  const linje = (noegle, v) => `<div class="rk"><span class="rk-k">${esc(t(sp, noegle))}</span><span class="rk-v">${v}</span><span></span></div>`;
  return sektion('kontakt', sp, 'kontakt.h2', '<div class="tb konto">'
    + (navn ? linje('kontakt.navn', esc(navn)) : '')
    + (email ? linje('kontakt.email', `<a class="lnk" href="mailto:${esc(email)}?subject=${esc(encodeURIComponent(`${tekst(p.navn)} (${p.nr ?? ''})`))}">${esc(email)}</a>`) : '')
    + (tlf ? linje('kontakt.telefon', `<a class="lnk nob" href="tel:${esc(tlf.replace(/ /g, ''))}">${esc(tlf)}</a>`) : '')
    + '</div>');
}

/** Hele projektsiden. demo = eksemplet på /projekt/?nr=demo (en linje øverst siger, at det er opdigtet). */
export function renderProjekt({ projekt, sprog = 'da', demo = false }) {
  const sp = sprogAf(sprog);
  const p = projekt ?? {};
  const rejse = rejseAf(p);
  const faser = faserAf(rejse);
  const dok = new Map((Array.isArray(p.dokumenter) ? p.dokumenter : []).filter((d) => d?.id && tekst(d.titel)).map((d) => [d.id, tekst(d.titel)]));
  const sted = [tekst(p.adresse?.postnr), tekst(p.adresse?.by)].filter(Boolean).join(' ');
  const under = [tekst(p.titel), sted].filter(Boolean).join(' · ');
  return '<div class="projekt">'
    + `<p class="label"><a class="lnk" href="${esc(minSideAdresse(sp))}">${esc(t(sp, 'projekt.tilbage'))}</a></p>`
    + (demo ? `<p class="form-msg ok demo" role="note">${esc(t(sp, 'projekt.demo'))}</p>` : '')
    + `<h1 id="side-h1" tabindex="-1">${esc(tekst(p.navn) || t(sp, 'projekt.label', { nr: p.nr ?? '' }))}</h1>`
    + (under ? `<p class="sub">${esc(under)}</p>` : '')
    + statusLinje(p, faser, sp)
    + renderRejse(faser, sp)
    + venterHtml(p, dok, sp)
    + forloebHtml(rejse, faser, sp)
    + punkterHtml(p, sp)
    + manglerHtml(p, sp)
    + dokumenterHtml(p, sp)
    + leveringHtml(p, sp)
    + raterHtml(p, sp)
    + kontaktHtml(p, sp)
    + '</div>';
}

/** Projektet kan ikke vises: ukendt (eller ikke dit), nede, lukket. Første sætning er overskriften (som Min side). */
export function renderProjektFejl(fejl, sprog = 'da') {
  const sp = sprogAf(sprog);
  const noegle = fejl === 'ukendt' ? 'projekt.ukendt' : fejl === 'lukket' ? 'lukket' : 'side.nede';
  const [h1, rest] = delOverskrift(t(sp, noegle));
  return `<div class="projekt"><p class="label"><a class="lnk" href="${esc(minSideAdresse(sp))}">${esc(t(sp, 'projekt.tilbage'))}</a></p>`
    + `<h1 id="side-h1" tabindex="-1">${esc(h1)}</h1>${rest ? `<p class="sub">${tekstMedLinks(rest)}</p>` : ''}`
    + (fejl === 'ukendt' || fejl === 'lukket' ? '' : proevIgenHtml(sp)) + '</div>';
}

// "Næste" på Min side: det, vi venter på fra kunden (med fristen), ellers det næste trin med dato eller planlagt uge
function naesteHtml(r, sp) {
  if (r.foersteVenter) {
    const v = r.foersteVenter;
    return `<b class="venter">${esc(venterTekst(v, sp))}</b>${erDato(v.frist) ? `<small>${bindMaal(esc(t(sp, 'trin.frist', { dato: datoTekst(v.frist, sp) })))}</small>` : ''}`;
  }
  if (r.afleveret || !r.naeste) return esc(t(sp, 'projekt.afleveretKort'));
  const n = r.naeste;
  // uden dato står "Dato følger" under trinnet, ellers kan "Monteret" alene læses som en status (som i forløbet)
  const naar = !n.dato ? (n.status === 'venter_paa_dig' ? '' : t(sp, 'trin.datoFoelger'))
    : n.uge ? t(sp, 'trin.planlagtUge', { uge: uge(n.dato, sp) })
    : t(sp, n.status === 'venter_paa_dig' ? 'trin.frist' : 'trin.planlagt', { dato: datoTekst(n.dato, sp) });
  return `${esc(t(sp, `trin.${n.trin}`))}${naar ? `<small>${bindMaal(esc(naar))}</small>` : ''}`;
}

/**
 * Projekterne på Min side: én række pr. projekt (Fable afsnit 2: Projekt · Fase nu · Venter på jer · Næste).
 * projekter = [projekt] fra broen, eller {fejl:'nede'}. Listen regnes med resume(), så den siger det samme som siden.
 */
export function renderProjektListe(projekter, sprog = 'da') {
  const sp = sprogAf(sprog);
  const kol = kolonner(sp, 'projekt.kol');
  let krop;
  if (projekter && !Array.isArray(projekter)) {
    krop = tomRaekke(4, `<p>${tHtml(sp, 'projekt.nede')}</p>${proevIgenHtml(sp)}`);
  } else if (!projekter?.length) {
    krop = tomRaekke(4, `<p>${esc(t(sp, 'projekt.tom'))}</p><p>${tHtml(sp, 'projekt.tomHjaelp')}</p>`);
  } else {
    krop = projekter.map(resume).filter((r) => r.nr).map((r) => `<tr>${rk(`<a class="lnk" href="${esc(projektAdresse(r.nr))}"><b>${esc(r.navn || r.nr)}</b></a>`
      + `${r.titel ? `<small>${esc(r.titel)}</small>` : ''}`)}`
      + celle(kol, 1, esc(t(sp, r.afleveret ? 'faseStatus.faerdig' : `fase.${r.fase}`)))
      + celle(kol, 2, r.venter ? `<span class="venter">${esc(t(sp, r.venter === 1 ? 'projekt.ting1' : 'projekt.tingN', { n: r.venter }))}</span>` : ingen(sp))
      + celle(kol, 3, naesteHtml(r, sp), '') + '</tr>').join('');
  }
  return `<section aria-labelledby="h-projekt"><h2 class="sec-h" id="h-projekt">${esc(t(sp, 'projekt.h2'))}</h2>`
    + tabel('projekter', thead(sp, 'projekt.kol'), `<tbody>${krop}</tbody>`) + '</section>';
}
