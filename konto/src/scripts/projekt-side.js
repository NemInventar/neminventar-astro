// /projekt/?nr=<nr> — projektsiden (B2B-portalen, Fable 16-12-2026). Kræver login; uden session sendes kunden til log ind
// og tilbage hertil bagefter (sikkerRetur beholder query). ?nr=demo viser det opdigtede eksempel uden API-kald.
import { cfg, api, spor, lager, SESSION, vis, fokusVedFoldUd } from './faelles.js';
import { renderProjekt, renderProjektFejl } from '../lib/projekt-visning.mjs';
import { PROJEKT_AFKLARING } from '../lib/projekt-eksempel.mjs';
import { loginAdresse, projektAdresse } from '../lib/adresser.mjs';
import { t, esc } from '../lib/tekst.mjs';

const sp = cfg.sprog;
const rod = document.getElementById('rod');
let spores = true;

async function start() {
  const nr = new URLSearchParams(location.search).get('nr') ?? '';
  if (spores) spor();
  spores = false;
  if (nr === 'demo') {
    vis(rod, renderProjekt({ projekt: PROJEKT_AFKLARING, sprog: sp, demo: true }));
    return;
  }
  if (!/^\d{5}$/.test(nr)) {
    vis(rod, renderProjektFejl('ukendt', sp));
    return;
  }
  const r = await api('/projekt', { nr });
  if (r.status === 401) {
    const havde = lager.hent(SESSION) === '1';
    lager.slet(SESSION);
    location.replace(loginAdresse(projektAdresse(nr), { sprog: sp, udloebet: havde }));
    return;
  }
  if (!r.data?.projekt) {
    vis(rod, renderProjektFejl(r.data?.fejl === 'ukendt' || r.status === 404 ? 'ukendt' : r.data?.fejl, sp));
    return;
  }
  lager.gem(SESSION, '1');
  vis(rod, renderProjekt({ projekt: r.data.projekt, sprog: sp }));
  document.title = `${r.data.projekt.navn || nr} · Nem Inventar`;
}

fokusVedFoldUd(rod);

// "Prøv igen": linjen "Henter projektet …" mens der hentes, og bagefter fokus på overskriften, så en skærmlæser hører,
// hvad der kom (Fable plan 2, fejl 10). Ikke ved første indlæsning: dér starter man øverst på siden.
rod.addEventListener('click', async (e) => {
  const knap = e.target instanceof Element ? e.target.closest('[data-handling="igen"]') : null;
  if (!knap) return;
  e.preventDefault();
  rod.setAttribute('aria-busy', 'true');
  rod.innerHTML = `<p class="henter" role="status">${esc(t(sp, 'projekt.henter'))}</p>`;
  await start();
  document.getElementById('side-h1')?.focus();
});

start();
