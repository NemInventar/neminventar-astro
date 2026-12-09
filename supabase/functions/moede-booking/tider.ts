// Ledige tider til 15-minutters møder (moede-booking). Rene funktioner uden netværk, så de kan testes (tider.test.ts).
// Joachim 09-12-2026: "9 til 9 7 dage om ugen". Tiderne regnes i dansk tid (Europe/Copenhagen) og sendes som UTC.

export const TZ = "Europe/Copenhagen";
export const FRA_TIME = 9;          // første møde kl. 9.00
export const TIL_TIME = 21;         // sidste møde slutter senest kl. 21.00
export const STEP_MIN = 30;         // et møde kan starte hver halve time
export const VARIGHED_MIN = 15;
export const DAGE = 7;              // så mange dage frem
export const FORSPRING_MIN = 180;   // tidligst 3 timer frem, så vi kan nå at se henvendelsen

export type Interval = { start: number; slut: number };   // ms siden epoch
export type Person = { upn: string; optaget: Interval[] };

const fmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

// Dansk dato og klokkeslæt for et tidspunkt: { dato: "2026-12-10", tid: "14:00", minutter: 840 }
export function lokal(ms: number): { dato: string; tid: string; minutter: number } {
  const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  const t = Number(p.hour), m = Number(p.minute);
  return { dato: `${p.year}-${p.month}-${p.day}`, tid: `${p.hour}:${p.minute}`, minutter: t * 60 + m };
}

// Alle starttider på de næste DAGE datoer med tider (i dag tæller med, hvis der er tider tilbage). Dansk tid skifter med
// hele timer, så halve timer i UTC er også halve timer i dansk tid, og sommertid regnes rigtigt uden særregler.
export function starttider(nu: number): number[] {
  const step = STEP_MIN * 60_000;
  const foerste = Math.ceil((nu + FORSPRING_MIN * 60_000) / step) * step;
  const sidste = nu + (DAGE + 1) * 86_400_000;
  const ud: number[] = [];
  const datoer = new Set<string>();
  for (let t = foerste; t <= sidste; t += step) {
    const l = lokal(t);
    if (l.minutter < FRA_TIME * 60 || l.minutter + VARIGHED_MIN > TIL_TIME * 60) continue;
    if (!datoer.has(l.dato)) { if (datoer.size === DAGE) break; datoer.add(l.dato); }
    ud.push(t);
  }
  return ud;
}

export const overlapper = (a: Interval, b: Interval) => a.start < b.slut && b.start < a.slut;

export function erLedig(start: number, optaget: Interval[]): boolean {
  const m = { start, slut: start + VARIGHED_MIN * 60_000 };
  return !optaget.some((o) => overlapper(m, o));
}

// Hvem tager mødet: den ledige. Er begge ledige, går det på skift: den, der ikke fik det sidste møde.
export function hvem(start: number, folk: Person[], sidste: string | null): string | null {
  const ledige = folk.filter((p) => erLedig(start, p.optaget)).map((p) => p.upn);
  if (!ledige.length) return null;
  if (ledige.length > 1 && sidste && ledige.includes(sidste)) return ledige.find((u) => u !== sidste)!;
  return ledige[0];
}

// Tiderne grupperet pr. dansk dato, kun dem hvor mindst én er ledig.
export function ledigeDage(nu: number, folk: Person[]): { dato: string; tider: { start: string; tid: string }[] }[] {
  const dage = new Map<string, { start: string; tid: string }[]>();
  for (const t of starttider(nu)) {
    if (!folk.some((p) => erLedig(t, p.optaget))) continue;
    const l = lokal(t);
    if (!dage.has(l.dato)) dage.set(l.dato, []);
    dage.get(l.dato)!.push({ start: new Date(t).toISOString(), tid: l.tid });
  }
  return [...dage.entries()].map(([dato, tider]) => ({ dato, tider }));
}
