// node --test src/lib/tjekliste.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { TJEKLISTE } from '../../supabase/functions/contact-form/mail.ts';

const las = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const DATA = las('../data/tjekliste.json') as Record<'da' | 'en', { da_slug: string; fil: string; titel: string; punkter: Record<'t' | 'husk' | 'brug' | 'mangler', string>[] }>;

test('titlen siger det rigtige antal, PDF\'en findes, og mailen linker til samme fil med samme titel', () => {
  for (const lang of ['da', 'en'] as const) {
    const d = DATA[lang];
    assert.equal(Number(d.titel.match(/^\d+/)?.[0]), d.punkter.length);
    assert.ok(existsSync(new URL(`../../public/${d.fil}`, import.meta.url)), `public/${d.fil} mangler: kør node scripts/tjekliste.mjs`);
    assert.deepEqual(TJEKLISTE[lang], { titel: d.titel, url: `https://neminventar.dk/${d.fil}` });
  }
});

test('den engelske tjekliste er rækkerne i den engelske guides tabel, ord for ord', () => {
  const guide = (las('../data/guides-i18n.en.json') as { da_slug: string; body: string }[]).find((g) => g.da_slug === DATA.en.da_slug)!;
  const rk = guide.body.split('\n\n').find((a) => a.startsWith('|'))!.split('\n').slice(2).map((l) => l.slice(1, -1).split('|').map((c) => c.trim()));
  assert.deepEqual(DATA.en.punkter.map((p) => [p.t, p.brug, p.mangler]), rk.map(([t, b, m]) => [t.replace(/^(\w)/, (c) => c.toUpperCase()), b, m]));
});
