// Projektsiden (konto.neminventar.dk/projekt/?nr=<nr>) og projektlisten på Min side som HTML. Plan: Fable 16-12-2026,
// afsnit 2. Øverst rejsen som pile (OmNI's Engineering-flow, app.css .ef-flow), så tabeller: Vi venter på dig, Hele
// forløbet, Åbne punkter, Mangler, Dokumenter, Levering, Betalingsplan og Din kontaktperson. Ingen formularer: kunden
// svarer sin kontaktperson på mail eller telefon (beslutningen om spørgsmål på kundesiden, 30-11 og 16-12-2026).
import { datoTekst } from '../../vendor/webordre/datoer.mjs';
import { t, tHtml, esc, kolonner, sprogAf, delOverskrift, tekstMedLinks, bindMaal } from './tekst.mjs';
import { rejseAf, faserAf, faseNu, resume, erDato } from './projekt-rejse.mjs';
import { proevIgenHtml } from './ordre-visning.mjs';
import { projektAdresse, minSideAdresse } from './adresser.mjs';

const tekst = (x) => (typeof x === 'string' ? x.trim() : '');
const dato = (d, sp) => (erDato(d) ? bindMaal(esc(datoTekst(d, sp))) : '');
const thead = (sp, noegle, hoejre = []) => `<thead><tr>${kolonner(sp, noegle).map((k, i) => `<th scope="col"${hoejre.includes(i) ? ' class="n"' : ''}>${esc(k)}</th>`).join('')}</tr></thead>`;
const sektion = (id, sp, noegle, krop, under = '') => `<section aria-labelledby="h-${id}"><h2 class="sec-h" id="h-${id}">${esc(t(sp, noegle))}</h2>${krop}${under ? `<p class="under">${under}</p>` : ''}</section>`;
const tabel = (klasse, hoved, raekker) => `<div class="tb"><table class="${klasse}">${hoved}<tbody>${raekker}</tbody></table></div>`;
const tomRaekke = (n, html) => `<tr class="tom"><td colspan="${n}">${html}</td></tr>`;
const status = (k, sp) => `<span class="st st-${esc(k)}">${esc(t(sp, `status.${k}`))}</span>`;

function antalTekst(antal, sp) {
  if (!antal || !Number.isSafeInteger(antal.naaet) || !Number.isSafeInteger(antal.i_alt) || antal.i_alt <= 0) return '';
  const enhed = antal.enhed === 'stk' ? 'stk' : 'produkter';
  return t(sp, `antal.${enhed}`, { naaet: antal.naaet, i_alt: antal.i_alt });
}

// Datoen til et trin: hvornår det blev nået, fristen når vi venter på kunden, ellers hvornår det er planlagt
function trinDato(r, sp) {
  if (r.status === 'naaet') return dato(r.dato, sp);
  if (r.status === 'venter_paa_dig' && erDato(r.frist)) return bindMaal(esc(t(sp, 'trin.frist', { dato: datoTekst(r.frist, sp) })));
  if (erDato(r.planlagt)) return bindMaal(esc(t(sp, 'trin.planlagt', { dato: datoTekst(r.planlagt, sp) })));
  return '';
}

/** Rejsen som seks pile: fasens navn, status og hvor mange af dens trin der er nået. Kun fasen nu (faseNu) er markeret. */
export function renderRejse(faser, sp) {
  const nu = faser.length ? faseNu(faser) : null;
  return `<ol class="rejse" aria-label="${esc(t(sp, 'rejse.label'))}">${faser.map((f, i) => `<li class="rejse-fase ${f.status}"${f.status === 'igang' && f.k === nu ? ' aria-current="step"' : ''}>`
    + `<small>${i + 1} · ${esc(t(sp, `fase.${f.k}`))}</small>`
    + `<b>${esc(t(sp, `faseStatus.${f.status}`))}</b>`
    + (f.i_alt ? `<span>${esc(t(sp, 'rejse.trinTal', { naaet: f.naaet, i_alt: f.i_alt }))}</span>` : '')
    + (f.venter ? `<em>${esc(t(sp, 'rejse.venter'))}</em>` : '')
    + '</li>').join('')}</ol>`;
}

function venterHtml(p, dok, sp) {
  const v = (Array.isArray(p.venter) ? p.venter : []).filter((x) => tekst(x?.titel));
  const raekker = v.length
    ? v.map((x) => `<tr><td><b>${esc(tekst(x.titel))}</b></td><td class="nw">${dato(x.frist, sp)}</td><td>${esc(dok.get(x.dokument) ?? '—')}</td></tr>`).join('')
    : tomRaekke(3, `<p>${esc(t(sp, 'venter.tom'))}</p>`);
  return sektion('venter', sp, 'venter.h2', tabel('venter', thead(sp, 'venter.kol'), raekker), v.length ? tHtml(sp, 'venter.under') : '');
}

// Hele forløbet: én række pr. trin, grupperet under fasen (en underoverskrift pr. fase i samme tabel)
function forloebHtml(rejse, faser, sp) {
  // en fase, hvor hvert trin udgår, har ingen rækker i forløbet (pilen står stadig)
  const raekker = faser.filter((f) => f.i_alt > 0).map((f) => `<tr class="fase-r"><th scope="rowgroup" colspan="4">${esc(t(sp, `fase.${f.k}`))}<small>${esc(t(sp, `faseStatus.${f.status}`))}</small></th></tr>`
    + rejse.filter((r) => r.fase === f.k).map((r) => `<tr class="trin-${esc(r.status)}"><td>${esc(t(sp, `trin.${r.k}`))}</td>`
      + `<td class="nw">${status(r.status, sp)}</td><td class="nw">${trinDato(r, sp)}</td><td class="nw">${esc(antalTekst(r.antal, sp))}</td></tr>`).join('')).join('');
  return sektion('forloeb', sp, 'trin.h2', tabel('forloeb', thead(sp, 'trin.kol'), raekker));
}

function punkterHtml(p, sp) {
  const aabne = (Array.isArray(p.punkter) ? p.punkter : []).filter((x) => x?.status === 'aaben' && tekst(x.titel));
  // kundens punkter først, så de tidligste frister
  aabne.sort((a, b) => (a.hos === 'dig' ? 0 : 1) - (b.hos === 'dig' ? 0 : 1) || String(a.frist ?? '9').localeCompare(String(b.frist ?? '9')));
  const raekker = aabne.length
    ? aabne.map((x) => `<tr><td>${esc(tekst(x.titel))}</td><td class="nw">${esc(t(sp, x.hos === 'dig' ? 'punkter.hos.dig' : 'punkter.hos.os'))}</td><td class="nw">${dato(x.frist, sp)}</td></tr>`).join('')
    : tomRaekke(3, `<p>${esc(t(sp, 'punkter.tom'))}</p>`);
  return sektion('punkter', sp, 'punkter.h2', tabel('punkter', thead(sp, 'punkter.kol'), raekker));
}

function manglerHtml(p, sp) {
  const m = (Array.isArray(p.mangler) ? p.mangler : []).filter((x) => tekst(x?.tekst));
  if (!m.length) return '';
  const raekker = m.map((x) => `<tr><td>${esc(tekst(x.tekst))}</td><td class="nw">${esc(t(sp, x.status === 'udbedret' ? 'mangler.status.udbedret' : 'mangler.status.aaben'))}</td><td class="nw">${dato(x.dato, sp)}</td></tr>`).join('');
  return sektion('mangler', sp, 'mangler.h2', tabel('mangler', thead(sp, 'mangler.kol'), raekker));
}

const DOK_SLAGS = ['tilbud', 'aftale', 'tegning', 'andet'];
function dokumenterHtml(p, sp) {
  const d = (Array.isArray(p.dokumenter) ? p.dokumenter : []).filter((x) => tekst(x?.titel));
  d.sort((a, b) => String(b.dato ?? '').localeCompare(String(a.dato ?? '')));
  const raekker = d.length
    ? d.map((x) => `<tr><td>${esc(tekst(x.titel))}</td><td class="nw">${esc(t(sp, `dok.slags.${DOK_SLAGS.includes(x.slags) ? x.slags : 'andet'}`))}</td><td class="nw">${dato(x.dato, sp)}</td></tr>`).join('')
    : tomRaekke(3, `<p>${esc(t(sp, 'dok.tom'))}</p>`);
  return sektion('dok', sp, 'dok.h2', tabel('dok', thead(sp, 'dok.kol'), raekker));
}

function leveringHtml(p, sp) {
  const l = Array.isArray(p.levering) ? p.levering.filter(Boolean) : [];
  if (!l.length) return '';
  const raekker = l.map((x) => `<tr><td>${esc(tekst(x.titel))}</td><td class="nw">${dato(x.sendt, sp)}</td><td class="nw">${dato(x.leveres, sp)}</td><td class="nw">${erDato(x.leveret) ? dato(x.leveret, sp) : '—'}</td></tr>`).join('');
  return sektion('lev', sp, 'levering.h2', tabel('lev', thead(sp, 'levering.kol'), raekker));
}

const RATE_STATUS = ['planlagt', 'faktureret', 'betalt'];
function raterHtml(p, sp) {
  const r = (Array.isArray(p.rater) ? p.rater : []).filter((x) => tekst(x?.titel));
  if (!r.length) return '';
  const raekker = r.map((x) => `<tr><td>${esc(tekst(x.titel))}</td><td class="nw">${dato(x.forfald, sp)}</td><td class="nw">${esc(t(sp, `rate.status.${RATE_STATUS.includes(x.status) ? x.status : 'planlagt'}`))}</td></tr>`).join('');
  return sektion('rate', sp, 'rate.h2', tabel('rate', thead(sp, 'rate.kol'), raekker));
}

function kontaktHtml(p, sp) {
  const k = p.kontakt ?? {};
  const navn = tekst(k.navn);
  const email = /^[^\s@<>"]+@neminventar\.dk$/i.test(tekst(k.email)) ? tekst(k.email) : '';
  const tlf = /^\+?[\d ]{8,16}$/.test(tekst(k.telefon)) ? tekst(k.telefon) : '';
  if (!navn && !email && !tlf) return '';
  const rk = (noegle, v) => `<div class="rk"><span class="rk-k">${esc(t(sp, noegle))}</span><span class="rk-v">${v}</span><span></span></div>`;
  return sektion('kontakt', sp, 'kontakt.h2', '<div class="tb konto">'
    + (navn ? rk('kontakt.navn', esc(navn)) : '')
    + (email ? rk('kontakt.email', `<a class="lnk" href="mailto:${esc(email)}?subject=${esc(encodeURIComponent(`${tekst(p.navn)} (${p.nr ?? ''})`))}">${esc(email)}</a>`) : '')
    + (tlf ? rk('kontakt.telefon', `<a class="lnk nob" href="tel:${esc(tlf.replace(/ /g, ''))}">${esc(tlf)}</a>`) : '')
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

/**
 * Projekterne på Min side: én række pr. projekt (Fable afsnit 2: Projekt · Fase nu · Venter på dig · Næste).
 * projekter = [projekt] fra broen, eller {fejl:'nede'}. Listen regnes med resume(), så den siger det samme som siden.
 */
export function renderProjektListe(projekter, sprog = 'da') {
  const sp = sprogAf(sprog);
  let krop;
  if (projekter && !Array.isArray(projekter)) {
    krop = tomRaekke(4, `<p>${tHtml(sp, 'projekt.nede')}</p>${proevIgenHtml(sp)}`);
  } else if (!projekter?.length) {
    krop = tomRaekke(4, `<p>${esc(t(sp, 'projekt.tom'))}</p><p>${tHtml(sp, 'projekt.tomHjaelp')}</p>`);
  } else {
    krop = projekter.map(resume).filter((r) => r.nr).map((r) => {
      const naeste = r.naeste
        ? `${esc(t(sp, `trin.${r.naeste.trin}`))}${r.naeste.dato ? `<small>${bindMaal(esc(t(sp, r.naeste.status === 'venter_paa_dig' ? 'trin.frist' : 'trin.planlagt', { dato: datoTekst(r.naeste.dato, sp) })))}</small>` : ''}`
        : '—';
      return `<tr><td><a class="lnk" href="${esc(projektAdresse(r.nr))}" aria-label="${esc(t(sp, 'projekt.linkLabel', { navn: r.navn || r.nr }))}"><b>${esc(r.navn || r.nr)}</b></a>`
        + `${r.titel ? `<small>${esc(r.titel)}</small>` : ''}</td>`
        + `<td class="nw">${esc(t(sp, `fase.${r.fase}`))}</td>`
        + `<td class="n${r.venter ? ' venter' : ''}">${r.venter ? esc(String(r.venter)) : '—'}</td>`
        + `<td>${naeste}</td></tr>`;
    }).join('');
  }
  return `<section aria-labelledby="h-projekt"><h2 class="sec-h" id="h-projekt">${esc(t(sp, 'projekt.h2'))}</h2>`
    + tabel('projekter', thead(sp, 'projekt.kol', [2]), krop) + '</section>';
}
