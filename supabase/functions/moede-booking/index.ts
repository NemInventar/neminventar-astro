// moede-booking v1 (09-12-2026): et 15-minutters Teams-møde, booket på takkesiden efter "Send" på neminventar.dk.
// Joachim 08-12-2026: "når de har sendt tegningerne skal vi prøve at få dem til at booke et 15 minutters møde".
// Joachim 09-12-2026: fælles kalender ("kan vi lave en fælles"), Teams, "9 til 9 7 dage om ugen".
//
// Flow: contact-form v15 giver en engangsnøgle (web_henvendelser.moede_token), når henvendelsen er blevet et lead.
//   action "ledige" {token}         → tiderne de næste 7 dage, hvor mindst én af Joachim og Milot er ledig (tider.ts)
//   action "book"   {token, start}  → mødet lægges i kalenderen hos den ledige (er begge ledige: på skift) med Teams-link,
//                                     kunden og fælleskalenderen moede@neminventar.dk inviteres, rækken får `moede`,
//                                     leadet får en linje, og chatten Henvendelser får besked
//   action "status"                 → app-id og om kalenderne kan nås (til opsætningen af adgangen)
// dry_run på "book" regner alt ud uden at oprette mødet.
// v2 (17-12-2026, Joachim: "lav 1" = bookingen efter "Få et tilbud" i designeren): designeren må kalde funktionen
//   (designer.neminventar.dk, reserven ni-designer.pages.dev og den lokale server på 4417). Designerens kilde:
//   ni-apps public/prisbog/designer/core/moede.js. Ellers uændret.
// Adgang: Graph-appen fra MS_GRAPH_* (samme som contact-form). Kalenderadgangen gives i Exchange med RBAC for Applications,
// afgrænset til moede@, js@ og kontakt@ (Joachim 09-12-2026: Teams kræver, at mødet ligger i jeres egne kalendere).
// verify_jwt=false (offentligt endpoint; nøglen er adgangen). Deployes via Supabase MCP: index.ts + tider.ts.
import { createClient } from "npm:@supabase/supabase-js@2";
import { DAGE, hvem, ledigeDage, lokal, starttider, VARIGHED_MIN, type Interval, type Person } from "./tider.ts";

const VERSION = 2;
const FAELLES = "moede@neminventar.dk";
const FOLK = ["js@neminventar.dk", "kontakt@neminventar.dk"];
const NAVN: Record<string, string> = { "js@neminventar.dk": "Joachim", "kontakt@neminventar.dk": "Milot" };
const TABLE = "web_henvendelser_2026_10_04";
const DEALS = "crm_deals_2026_04_12";
const TOKEN_TIMER = 48;
const TEAMS_CHAT = "henvendelser";
const HENVENDELSE_URL = "https://ni-apps.pages.dev/henvendelser/";

const TENANT_ID = Deno.env.get("MS_GRAPH_TENANT_ID") || "";
const CLIENT_ID = Deno.env.get("MS_GRAPH_CLIENT_ID") || "";
const CLIENT_SECRET = Deno.env.get("MS_GRAPH_CLIENT_SECRET") || "";

const ALLOWED_ORIGINS = new Set([
  "https://neminventar.dk", "https://www.neminventar.dk", "http://localhost:4321", "http://127.0.0.1:4321",
  // designeren (v2): offentlig, reserve og lokal server under udvikling (den interne sender dry_run og får ingen nøgle)
  "https://designer.neminventar.dk", "https://ni-designer.pages.dev", "http://localhost:4417", "http://127.0.0.1:4417",
]);
const PREVIEW_ORIGIN = /^https:\/\/[a-z0-9-]+\.neminventar-preview\.pages\.dev$/;
function corsHeaders(origin: string | null) {
  const allow = origin && (ALLOWED_ORIGINS.has(origin) || PREVIEW_ORIGIN.test(origin)) ? origin : "https://neminventar.dk";
  return { "Access-Control-Allow-Origin": allow, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type", "Vary": "Origin" };
}
const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const esc = (s: string) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ---------- Graph ----------
let cached: { token: string; exp: number } | null = null;
async function graphToken(): Promise<string> {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  if (!TENANT_ID || !CLIENT_ID || !CLIENT_SECRET) throw new Error("Graph credentials not configured.");
  const r = await fetch(`https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: CLIENT_ID, client_secret: CLIENT_SECRET, scope: "https://graph.microsoft.com/.default" }),
  });
  if (!r.ok) throw new Error(`Graph token ${r.status}`);
  const d = await r.json();
  cached = { token: d.access_token, exp: Date.now() + d.expires_in * 1000 };
  return d.access_token;
}
async function graph(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`https://graph.microsoft.com/v1.0${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${await graphToken()}`, "Content-Type": "application/json", Prefer: 'outlook.timezone="UTC"', ...(init.headers ?? {}) },
  });
}
const utc = (ms: number) => new Date(ms).toISOString().slice(0, 19);
const fraGraph = (d: { dateTime: string }) => Date.parse(d.dateTime.replace(/(\.\d+)?$/, "") + "Z");

// Hvornår Joachim og Milot er optaget (fri/optaget, intet indhold). Kan en kalender ikke læses, regnes den som optaget hele perioden.
async function optaget(fra: number, til: number): Promise<Person[]> {
  const r = await graph(`/users/${FAELLES}/calendar/getSchedule`, {
    method: "POST",
    body: JSON.stringify({ schedules: FOLK, startTime: { dateTime: utc(fra), timeZone: "UTC" }, endTime: { dateTime: utc(til), timeZone: "UTC" }, availabilityViewInterval: 15 }),
  });
  if (!r.ok) throw new Error(`getSchedule ${r.status} ${(await r.text()).slice(0, 300)}`);
  const d = await r.json();
  return FOLK.map((upn) => {
    const s = (d.value ?? []).find((x: { scheduleId: string }) => x.scheduleId?.toLowerCase() === upn);
    if (!s || s.error) return { upn, optaget: [{ start: fra, slut: til }] };
    const items: Interval[] = (s.scheduleItems ?? [])
      .filter((i: { status: string }) => i.status !== "free" && i.status !== "workingElsewhere")
      .map((i: { start: { dateTime: string }; end: { dateTime: string } }) => ({ start: fraGraph(i.start), slut: fraGraph(i.end) }));
    return { upn, optaget: items };
  });
}

// ---------- tekster til kunden ----------
type Sprog = "da" | "en" | "de";
const TXT: Record<Sprog, { emne: string; krop: (fornavn: string, hos: string) => string }> = {
  da: {
    emne: "Nem Inventar: 15 minutter om dit projekt",
    krop: (f, h) => `<p>Hej ${esc(f)},</p><p>Tak for din henvendelse. Vi tager 15 minutter på Teams og gennemgår projektet sammen. Linket til mødet står i invitationen.</p><p>Passer tidspunktet ikke, så svar på invitationen med et nyt forslag, eller ring på +45 42 42 26 84.</p><p>Mvh<br>${esc(h)}<br>Nem Inventar</p>`,
  },
  en: {
    emne: "Nem Inventar: 15 minutes about your project",
    krop: (f, h) => `<p>Hi ${esc(f)},</p><p>Thank you for getting in touch. We will take 15 minutes on Teams to go through the project together. The link to the meeting is in the invitation.</p><p>If the time does not suit you, reply to the invitation with a new time, or call +45 42 42 26 84.</p><p>Best regards<br>${esc(h)}<br>Nem Inventar</p>`,
  },
  de: {
    emne: "Nem Inventar: 15 Minuten zu Ihrem Projekt",
    krop: (f, h) => `<p>Hallo ${esc(f)},</p><p>Vielen Dank für Ihre Anfrage. Wir nehmen uns 15 Minuten auf Teams und gehen das Projekt gemeinsam durch. Den Link zum Meeting finden Sie in der Einladung.</p><p>Passt der Termin nicht, antworten Sie bitte mit einem neuen Vorschlag auf die Einladung oder rufen Sie +45 42 42 26 84 an.</p><p>Mit freundlichen Grüßen<br>${esc(h)}<br>Nem Inventar</p>`,
  },
};
const DAGNAVN = ["søn", "man", "tir", "ons", "tor", "fre", "lør"];
function danskTid(ms: number) {
  const l = lokal(ms);
  const [y, m, d] = l.dato.split("-").map(Number);
  const dag = DAGNAVN[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${dag} ${d}/${m} kl. ${l.tid}`;
}

// ---------- nøglen ----------
type Raekke = { id: string; name: string; company: string | null; email: string | null; crm_deal_id: string | null; created_at: string; moede: unknown };
async function hentRaekke(token: string): Promise<Raekke | null> {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  const { data } = await admin().from(TABLE).select("id, name, company, email, crm_deal_id, created_at, moede").eq("moede_token", token).maybeSingle();
  if (!data) return null;
  if (Date.parse(data.created_at) < Date.now() - TOKEN_TIMER * 3_600_000) return null;
  return data as Raekke;
}

// Den, der fik det seneste møde (til "på skift")
async function sidsteHos(): Promise<string | null> {
  const { data } = await admin().from(TABLE).select("moede").not("moede", "is", null).order("created_at", { ascending: false }).limit(5);
  for (const r of data ?? []) { const h = (r.moede as { hos?: string })?.hos; if (h) return h; }
  return null;
}

// ---------- Teams til os (samme vej som contact-form) ----------
async function teamsTilOs(dealId: string, title: string, lines: string[]) {
  const sb = admin();
  const { data: s } = await sb.from("api_secrets").select("api_key").eq("service_name", "teams_post_key").eq("environment", "PROD").limit(1).single();
  if (!s?.api_key) throw new Error("teams_post_key mangler");
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/post-teams`, {
    method: "POST", headers: { "x-ni-key": s.api_key, "Content-Type": "application/json" },
    body: JSON.stringify({ chat: TEAMS_CHAT, title: title.slice(0, 200), lines: [...lines, `<${HENVENDELSE_URL}?id=${dealId}|Se henvendelsen>`] }),
  });
  const j = await r.json().catch(() => ({}));
  if (!j?.ok) throw new Error(j?.error ?? `post-teams ${r.status}`);
}
const teamsTekst = (s: string, n: number) => {
  const t = String(s ?? "").replace(/[<>*_`]/g, "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
};

Deno.serve(async (req: Request) => {
  const json = { ...corsHeaders(req.headers.get("origin")), "Content-Type": "application/json" };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: json });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "POST" }), { status: 405, headers: json });
  const svar = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: json });
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { return svar({ error: "Ugyldig forespørgsel." }, 400); }
  const action = String(body.action ?? "");

  try {
    if (action === "status") {
      const tok = await graphToken();
      const claims = JSON.parse(atob(tok.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      const tjek: Record<string, number> = {};
      for (const upn of [FAELLES, ...FOLK]) tjek[upn] = (await graph(`/users/${upn}/calendar?$select=id`)).status;
      const nu = Date.now();
      let schedule = "ok";
      try { await optaget(nu, nu + 86_400_000); } catch (e) { schedule = String((e as Error).message).slice(0, 120); }
      return svar({ success: true, version: VERSION, appid: claims.appid, kalendere: tjek, getSchedule: schedule });
    }

    const token = String(body.token ?? "");
    const raekke = await hentRaekke(token);
    if (!raekke) return svar({ error: "Linket til booking er udløbet." }, 404);
    if (raekke.moede) return svar({ error: "Mødet er allerede booket.", moede: raekke.moede }, 409);
    if (!raekke.email) return svar({ error: "Linket til booking er udløbet." }, 404);

    const nu = Date.now();
    if (action === "ledige") {
      const folk = await optaget(nu, nu + (DAGE + 1) * 86_400_000);
      return svar({ success: true, dage: ledigeDage(nu, folk) });
    }

    if (action === "book") {
      const start = Date.parse(String(body.start ?? ""));
      if (!starttider(nu).includes(start)) return svar({ error: "Tidspunktet kan ikke bookes.", kode: "ugyldig" }, 400);
      const slut = start + VARIGHED_MIN * 60_000;
      const folk = await optaget(start - 3_600_000, slut + 3_600_000);
      const upn = hvem(start, folk, await sidsteHos());
      if (!upn) return svar({ error: "Tiden er netop blevet taget. Vælg en anden.", kode: "optaget" }, 409);
      const sprog: Sprog = body.lang === "en" || body.lang === "de" ? body.lang : "da";
      const fornavn = (raekke.name || "").split(" ")[0] || raekke.name;
      const event = {
        subject: TXT[sprog].emne,
        body: { contentType: "HTML", content: TXT[sprog].krop(fornavn, NAVN[upn]) },
        start: { dateTime: utc(start), timeZone: "UTC" },
        end: { dateTime: utc(slut), timeZone: "UTC" },
        attendees: [
          { emailAddress: { address: raekke.email, name: raekke.name }, type: "required" },
          { emailAddress: { address: FAELLES, name: "Møde med Nem Inventar" }, type: "optional" },
        ],
        isOnlineMeeting: true, onlineMeetingProvider: "teamsForBusiness", allowNewTimeProposals: true,
        transactionId: `moede-${token}`,
      };
      if (body.dry_run === true) return svar({ success: true, dry_run: true, hos: NAVN[upn], upn, tid: danskTid(start), event });

      // Tag nøglen, før mødet oprettes, så et dobbeltklik ikke giver to møder
      const sb = admin();
      const { data: taget } = await sb.from(TABLE).update({ moede: { status: "booker", start: new Date(start).toISOString() } })
        .eq("id", raekke.id).is("moede", null).select("id");
      if (!taget?.length) return svar({ error: "Mødet er allerede booket." }, 409);
      const r = await graph(`/users/${upn}/events`, { method: "POST", body: JSON.stringify(event) });
      if (!r.ok) {
        await sb.from(TABLE).update({ moede: null }).eq("id", raekke.id);
        console.error("moede-booking: event fejlede", r.status, (await r.text()).slice(0, 500));
        return svar({ error: "Mødet kunne ikke bookes. Ring på +45 42 42 26 84." }, 502);
      }
      const ev = await r.json();
      const moede = { start: new Date(start).toISOString(), slut: new Date(slut).toISOString(), hos: upn, event_id: ev.id, teams: ev.onlineMeeting?.joinUrl ?? null, booked_at: new Date().toISOString() };
      await sb.from(TABLE).update({ moede }).eq("id", raekke.id);
      const linje = `Møde booket: ${danskTid(start)}, 15 min på Teams med ${NAVN[upn]}.`;
      if (raekke.crm_deal_id) {
        try {
          const { data: d } = await sb.from(DEALS).select("description").eq("id", raekke.crm_deal_id).single();
          await sb.from(DEALS).update({ description: [d?.description, linje].filter(Boolean).join("\n") }).eq("id", raekke.crm_deal_id);
        } catch (e) { console.error("moede-booking: leadet blev ikke opdateret", e); }
        try {
          const who = raekke.company && raekke.company !== "Privatkunde" ? `${raekke.name} · ${raekke.company}` : raekke.name;
          await teamsTilOs(raekke.crm_deal_id, `📅 Møde booket: ${teamsTekst(who, 140)}`, [`${danskTid(start)}, 15 min på Teams hos ${NAVN[upn]}`]);
        } catch (e) { console.error("moede-booking: teams fejlede", e); }
      }
      return svar({ success: true, start: moede.start, hos: NAVN[upn] });
    }
    return svar({ error: "Ukendt handling." }, 400);
  } catch (e) {
    console.error("moede-booking:", e);
    return svar({ error: "Der opstod en fejl. Ring på +45 42 42 26 84." }, 500);
  }
});
