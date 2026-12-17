# Min side → B2B-projektportal — plan (Fable, 16-12-2026)

Joachim 16-12-2026: "nu hvor vi er lavet til business to business og ikke sælger til private længere ... omdanne siden til at handle mere om kundernes projekt ... de kan se deres kommende kunderejse og den information de har givet os ... modtage og vælge farveprøver, godkendt budget ... godkende 3D-tegninger til mockup, så godkende den leverede mockup ... åbne spørgsmål, mangler, hvor deres ting er ... stjæle noget design fra OmNI". Planen er Fables (read-only), kildetjekket af Claude samme dag.

**Status:** skive 1 (kundefladen på eksempeldata) er bygget i PR #154. Joachim godkendte alle 12 beslutninger i afsnit 7 den 16-12-2026. Skive 2 (rigtige data, kun læsning) er bygget samme dag: ERP-funktionen `fn_konto_projekt_data`, broen (`konto-bro-staging` v14) og Workerens `/api/projekt` bag `PROJEKT_AKTIV` (kun staging).

## Fund der styrer planen (16-12-2026)

- Milepæle pr. produkt i `variant_milestone` findes kun på to sager: Mørkhøj (25001) og Gregors garderobe (26047). Andre sager vises på faseniveau.
- `tidsplan_faser.status` vedligeholdes ikke (344 af 350 = `planlagt`): brug datoerne.
- `v_afklaring_punkt`: næsten alle punkter har intern ansvarlig; der er ingen kilde til "venter på kunden".
- Farveprøver, budget og mockup har ingen tabel.
- `konto.yml` udgiver kun fra `main`; produktion bygger udgivelse 1 (ingen `/projekt/`).

## 1. Kunderejsen

Seks faser: Tilbud · Afklaring · Tegning · Produktion · Levering og montage · Aflevering. 16 trin, se `konto/src/lib/projekt-rejse.mjs` (`TRIN`, med ERP-kilden pr. trin). Trin 3–6 (farveprøver, budget, 3D af mockup, mockup) kræver en ny kilde: tabel `kunde_trin_2026_12_16 (project_id, trin, status, frist, naaet_at, dokument_id, tekst_kunde)`.

## 2. Hvad kunden ser

Min side: "Projekter" (Projekt · Fase nu · Venter på jer · Næste) + Konto. Projektsiden: rejsen som pile, Vi venter på jer, Hele forløbet, Åbne punkter, Mangler (kun efter levering), Dokumenter, Levering, Betalingsplan (uden beløb), Jeres kontaktperson.
Vises aldrig: produktionssted, speditør/told/grænse, kost og DB, interne koder og kommentarer, interne mails ud over kontaktpersonen, interne dokumenttyper, QC-fund før levering.

## 3. Adgang

ERP-tabel `kunde_adgang_2026_12_16 (id, project_id, contact_id, email, inviteret_af, inviteret_at, tilbagekaldt_at, sidst_set_at)`, unik på (project_id, email). RLS-fælden: `ALTER POLICY adgang_login … USING (false)`. Projektlederen inviterer pr. kontakt pr. sag. B2C-delene skjules, slettes ikke.

## 4. Data-kontrakt

Broen `konto-bro`: `projekter_for_email {email}` og `projekt_for_email {email, nr}` → `{fejl:'ukendt'}` ved forkert e-mail. Projektets form = `konto/src/lib/projekt-eksempel.mjs`. Worker: `POST /api/projekt {nr}` + `projekter` i `GET /api/min-side`, nyt flag `PROJEKT_AKTIV`. `filtrerProjekt` hvidlister felterne, `ordvagt` på al fri tekst.

## 5. Hvor hvert trin kommer fra (skive 2, 16-12-2026)

ERP-funktionen `fn_konto_projekt_data(email, nr)` (ni-apps `sql/2026-12-16-projektportal-01-adgang.sql`) giver rådata uden beløb og interne noter, kun for en e-mail i `kunde_adgang`. Broen (ni-apps `supabase/functions/konto-bro/projekt.js`) laver formen:

- Tilbud sendt / aftale: første `sent_at` på et tilbud, også et der siden er arkiveret (sql 02), og accepteret tilbud (`contract_date` går forud, men aldrig en dato før tilbuddet). Aldrig "venter på jer" på aftalen.
- Trin 3–6 udgår (status `udgaar`, vises ikke), til `kunde_trin` findes.
- Afklaret → afleveret: milepælene i `v_family_milestone` (stk nået af stk i alt). `i_ferizaj` hedder trinnet "materialer". `slut_qc` vises ikke.
- Sager uden milepæle pr. enhed (alle andre end Mørkhøj og Gregors garderobe): faseniveau fra `tidsplan_faser`. En fase, der er slut, er nået uden dato (planen er ikke en kendsgerning); i fasen nu er kun dens første trin i gang; afleveret sættes aldrig af planen. Planen skal holdes ajour, ellers ser kunden planen, ikke virkeligheden.
- Tegninger klar, men ikke godkendt = "venter på jer" + en linje i "Vi venter på jer" (frist: `drawing_approval_deadline`).
- Planlagt dato: slutdatoen i `tidsplan_faser` for trinnets fase, kun fra i dag og frem.
- Betalingsplan: `project_milestones` uden beløb og annullerede. En titel, der ikke består ordvagten, bliver "Rate n".
- Levering: lastbiler `ks_to_dk` med sagen, kun datoer, "Levering n".
- Kontaktperson: projektlederen (`owner` → `employees`), kun med en @neminventar.dk-mail, ellers tilbud@. Telefon altid +45 42 42 26 84.
- Åbne punkter, mangler og dokumenter er tomme, til deres skiver kommer.

## 6. Næste skiver

1. ~~Rigtige data, læs~~ (16-12-2026): `kunde_adgang` + `fn_konto_projekt_data`, broen i `konto-bro-staging`, Worker-ruterne bag `PROJEKT_AKTIV` (true på staging, false i produktionen). Pilot: js@ på Mørkhøj, Gregors garderobe, Neat Nordic og JSP vindueskarme (Joachim: Mørkhøj er ikke nødvendigvis den bedste case — "en af de nye"). Broen udrulles til staging med Supabase MCP indtil videre (Joachim 16-12: GitHub-hemmelighederne til min-side-staging.yml er tomme).
   - Venter (Joachim 16-12: kan vente): "Hvor er jeres ting" — lastbilerne til Danmark har ingen sag koblet på (`projekter` tom), så leveringslisten er tom.
2. Kundetrin: `kunde_trin` for trin 3–6 og "hos kunden" på afklaringspunkter. Projektlederen sætter dem på ni-apps `/afklaringer/kundeportal/`, en side for sig i OmNI's udtryk (17-12-2026: ikke en blok i progress-appens panel og ikke i OmNI til at starte med; ni-apps PR #576). Kundens tekst går gennem kundetekst-vagten både dér og i broen.
3. Dokumenter: kortlivede links; 3D-kundesiden som dokument.
4. Første rigtige kunde: `PROJEKT_AKTIV=true`, én sag, én kontakt.

## 7. Beslutninger — Joachim sagde ja til alle 12 anbefalinger 16-12-2026 (anbefalingen i parentes)

1. Spørgsmål på kundesiden: forbuddet fra 30-11 og 16-12 står; siden viser "Vi venter på jer" og "Åbne punkter" som status uden formular (ja)
2. Godkend-knap på siden i stedet for mail (nej nu, efter skive 3)
3. Betalingsplan uden beløb; beløb pr. sag som `vis_priser` (ja)
4. Antal vises ("9 af 14 produkter", "21 af 40 stk.") (ja)
5. Mangler vises først fra levering (ja)
6. Trin 3–6 får egen tabel, som projektlederen sætter i ERP (ja)
7. "Hos kunden" på afklaringspunkter; kun de punkter vises (ja)
8. Invitation pr. kontakt pr. sag med almindelig mail og link (ja)
9. B2C-delene skjules, slettes ikke; "Slet konto" bliver (ja)
10. Pilot: Mørkhøj og Gregors garderobe (ja)
11. De 16 kvalitetsporte erstattes af tre automatiske tjek og små PR'er (ja)
12. Kun dansk i første omgang (ja)
