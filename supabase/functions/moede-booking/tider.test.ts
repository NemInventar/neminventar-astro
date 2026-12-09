// deno test supabase/functions/moede-booking/tider.test.ts
import { assert, assertEquals } from "jsr:@std/assert@1";
import { erLedig, hvem, ledigeDage, lokal, starttider } from "./tider.ts";

const t = (s: string) => Date.parse(s);
const H = 3_600_000;

Deno.test("vinduet er 9.00-20.30 dansk tid, hver halve time", () => {
  const nu = t("2026-12-09T00:30:00Z");               // 01.30 dansk tid, vinter (UTC+1)
  const s = starttider(nu).map((x) => lokal(x));
  assert(s.every((l) => l.minutter >= 9 * 60 && l.minutter + 15 <= 21 * 60));
  const dag = s.filter((l) => l.dato === "2026-12-10").map((l) => l.tid);
  assertEquals(dag[0], "09:00");
  assertEquals(dag[dag.length - 1], "20:30");
  assertEquals(dag.length, 24);
});

Deno.test("tidligst 3 timer frem", () => {
  const nu = t("2026-12-09T09:10:00Z");               // 10.10 dansk tid
  assertEquals(lokal(starttider(nu)[0]).tid, "13:30"); // 13.10 rundet op
});

Deno.test("de næste 7 datoer med tider, også weekend", () => {
  const nu = t("2026-12-09T06:00:00Z");
  const datoer = new Set(starttider(nu).map((x) => lokal(x).dato));
  assert(datoer.has("2026-12-09") && datoer.has("2026-12-12") && datoer.has("2026-12-13"));   // i dag, lørdag og søndag
  assert(datoer.has("2026-12-15") && datoer.size === 7);
  assert(!datoer.has("2026-12-16"));
});

Deno.test("sommertid: 9.00 dansk tid er 07.00 UTC", () => {
  const nu = t("2027-06-01T00:00:00Z");
  const foerste = starttider(nu).find((x) => lokal(x).dato === "2027-06-02")!;
  assertEquals(new Date(foerste).toISOString(), "2027-06-02T07:00:00.000Z");
});

Deno.test("optaget overlapper 15 minutter", () => {
  const start = t("2026-12-10T13:00:00Z");
  assert(!erLedig(start, [{ start: t("2026-12-10T13:10:00Z"), slut: t("2026-12-10T14:00:00Z") }]));
  assert(erLedig(start, [{ start: t("2026-12-10T13:15:00Z"), slut: t("2026-12-10T14:00:00Z") }]));
  assert(erLedig(start, [{ start: t("2026-12-10T12:00:00Z"), slut: t("2026-12-10T13:00:00Z") }]));
});

Deno.test("hvem: den ledige, og på skift når begge er ledige", () => {
  const start = t("2026-12-10T13:00:00Z");
  const fri = { upn: "js@neminventar.dk", optaget: [] };
  const fri2 = { upn: "kontakt@neminventar.dk", optaget: [] };
  const travl = { upn: "kontakt@neminventar.dk", optaget: [{ start: start - H, slut: start + H }] };
  assertEquals(hvem(start, [fri, travl], "js@neminventar.dk"), "js@neminventar.dk");
  assertEquals(hvem(start, [fri, fri2], "js@neminventar.dk"), "kontakt@neminventar.dk");
  assertEquals(hvem(start, [fri, fri2], "kontakt@neminventar.dk"), "js@neminventar.dk");
  assertEquals(hvem(start, [fri, fri2], null), "js@neminventar.dk");
  assertEquals(hvem(start, [{ ...fri, optaget: travl.optaget }, travl], null), null);
});

Deno.test("ledigeDage: kun tider, hvor mindst én er ledig", () => {
  const nu = t("2026-12-09T00:30:00Z");
  const heleDagen = { start: t("2026-12-10T00:00:00Z"), slut: t("2026-12-11T00:00:00Z") };
  const dage = ledigeDage(nu, [{ upn: "a", optaget: [heleDagen] }, { upn: "b", optaget: [heleDagen] }]);
  assert(!dage.some((d) => d.dato === "2026-12-10"));
  const dage2 = ledigeDage(nu, [{ upn: "a", optaget: [heleDagen] }, { upn: "b", optaget: [] }]);
  assertEquals(dage2.find((d) => d.dato === "2026-12-10")!.tider.length, 24);
});
