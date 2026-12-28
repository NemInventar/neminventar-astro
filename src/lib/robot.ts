// Bot-kontrollen (Cloudflare Turnstile) foran betalingen, samme nøgle og regler som designeren (ni-apps core/robot.js). Usynlig,
// medmindre Cloudflare er i tvivl. Serveren siger selv, om den er slået til (GET → turnstile = den offentlige nøgle).
import { ORDRE_API } from './skabskurv.ts';
type Ts = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id: string) => void };
const vindue = () => window as unknown as { turnstile?: Ts; __niTs?: () => void };

/** tokenAf(): null = kontrollen er slået fra, '' = intet svar i tide, ellers tokenet (gælder ét kald). */
/** vedKlik(ja): Cloudflare beder om et klik (boksen er rullet frem), eller klikket er givet. */
export function lavKontrol(boks: HTMLElement, vedKlik: (ja: boolean) => void = () => {}) {
  let idP: Promise<string | null> | null = null, token = '', klik = false, venter = false;
  const frem = () => boks.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const klar = () => (idP ??= (async () => {
    const d = await fetch(ORDRE_API).then((r) => r.json()).catch(() => null);
    const sitekey = typeof d?.turnstile === 'string' ? d.turnstile : '';
    if (!sitekey) return null;
    if (!vindue().turnstile) await new Promise<void>((ok) => {
      vindue().__niTs = () => ok();
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__niTs'; s.async = true; s.onerror = () => ok();
      document.head.appendChild(s);
    });
    return vindue().turnstile?.render(boks, { sitekey, appearance: 'interaction-only', language: 'da',
      callback: (t: string) => { token = t; if (klik) { klik = false; vedKlik(false); } }, 'expired-callback': () => { token = ''; }, 'error-callback': () => { token = ''; },
      'before-interactive-callback': () => { klik = true; vedKlik(true); if (venter) frem(); } }) ?? null;
  })().catch(() => null));
  async function tokenAf(): Promise<string | null> {
    const id = await klar();
    if (id == null) return null;
    const start = Date.now();
    venter = true;
    if (klik && !token) frem();
    // En langsom telefon kan være længe om det. Kontrollen er startet, da siden åbnede, så de fleste venter slet ikke.
    while (!token && Date.now() - start < (klik ? 120_000 : 30_000)) await new Promise((r) => setTimeout(r, 200));
    venter = false;
    const t = token; token = '';
    try { vindue().turnstile?.reset(id); } catch { /* valgfri */ }
    return t;
  }
  return { klar, tokenAf };
}
