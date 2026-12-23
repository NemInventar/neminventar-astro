-- FORSLAG, IKKE KØRT: fra-priser på landingssiderne (Joachim 23-12-2026: "lav fra priser i stedet for max priser").
-- Køres SAMMEN med, at ni-apps-branchen beslagpriser (beslagene som tillæg) og denne branch (fra-priser-tekster) går live:
-- priserne er regnet med den prismodel, og linkene åbner væggen med standardhængsel. Tallene: node scripts/designer_priser.mjs.
-- Lockers står nu med standardhængsel og fræset greb ("fra"), og et eksempel med dyrere beslag har fra-prisen ved siden af.
-- Tilbage igen: sql/2026-12-23-fra-priser-landingssider-rollback.sql. Efter kørsel: build (natbygget eller deploy.yml),
-- scripts/lint-web-copy.py, og de engelske fingeraftryk er allerede sat i branchen (scripts/engelsk_status.py).
-- 71 erstatninger i 18 felter på 9 sider i landing_web_2026_09_24. Hver erstatning tjekker først, at den gamle tekst
-- står præcis det ventede antal gange; ellers stopper hele filen, og intet er ændret (én transaktion).
-- Intet andet end de nævnte tekststykker røres. Lavet af et script ud fra rækkerne, som de stod 23-12-2026.

BEGIN;

-- 1. hvad-koster-lockers.seo_description
DO $do$
DECLARE g text := $fra$koster 2.300 kr. pr. rum plus moms.$fra$; n text := $fra$koster fra 1.940 kr. pr. rum plus moms.$fra$; antal int;
BEGIN
  SELECT (length(seo_description) - length(replace(seo_description, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 1 (hvad-koster-lockers.seo_description): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET seo_description = replace(seo_description, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 2. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$med nøglelås koster [2.300 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) plus moms. Tallene$fra$; n text := $fra$med nøglelås koster fra [1.940 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) plus moms. Tallene$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 2 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 3. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$den 19. december 2026, og hver pris linker til præcis den væg, så I kan åbne den og ændre den.$fra$; n text := $fra$den 23. december 2026 med standardhængsel og fræset greb, og hver pris linker til præcis den væg, så I kan åbne den og ændre den.$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 3 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 4. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$45 cm dybt, med institutionshængsler og nøglelås. Materialet er det første valg$fra$; n text := $fra$45 cm dybt, med standardhængsel og nøglelås. Institutionshængsler og andre greb kan vælges til i designeren og lægger lidt til prisen. Materialet er det første valg$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 4 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 5. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| Fyrrekrydsfiner | [2.300 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) | 30 år | 77 kr. |$fra$; n text := $fra$| Fyrrekrydsfiner | [1.940 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) | 30 år | 65 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 5 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 6. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| Fyrrekrydsfiner med bejdsede låger | [2.540 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiYmxhYSJ9fQ) | 30 år | 85 kr. |$fra$; n text := $fra$| Fyrrekrydsfiner med bejdsede låger | [2.200 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiYmxhYSJ9fQ) | 30 år | 73 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 6 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 7. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| Birkekrydsfiner | [2.540 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJiaXJrIiwiaGFlbmdzZWwiOiJpbnN0aXR1dGlvbiIsImxhYXMiOiJub2VnbGUifQ) | 30 år | 85 kr. |$fra$; n text := $fra$| Birkekrydsfiner | [2.240 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJiaXJrIiwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJub2VnbGUifQ) | 30 år | 75 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 7 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 8. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| Kompaktlaminat | [2.640 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrb21wYWt0IiwiaGFlbmdzZWwiOiJpbnN0aXR1dGlvbiIsImxhYXMiOiJub2VnbGUifQ) | 20-50 år | 53-132 kr. |$fra$; n text := $fra$| Kompaktlaminat | [2.500 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrb21wYWt0IiwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJub2VnbGUifQ) | 20-50 år | 50-125 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 8 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 9. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$koster kompaktlaminat 340 kr. mere pr. rum end fyrrekrydsfiner.$fra$; n text := $fra$koster kompaktlaminat 560 kr. mere pr. rum end fyrrekrydsfiner.$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 9 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 10. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| Nøglelås | [2.300 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; n text := $fra$| Nøglelås | [1.940 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 10 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 11. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| Beslag til brugerens egen hængelås | [2.300 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoiaGFlbmdlbGFhcyJ9) |$fra$; n text := $fra$| Beslag til brugerens egen hængelås | [1.940 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoiaGFlbmdlbGFhcyJ9) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 11 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 12. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| Kodelås | [2.640 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoia29kZSJ9) |$fra$; n text := $fra$| Kodelås | [2.300 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoia29kZSJ9) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 12 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 13. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| Elektronisk lås med brik eller kort | [3.200 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoiZWxla3Ryb25pc2sifQ) |$fra$; n text := $fra$| Elektronisk lås med brik eller kort | [2.300 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoiZWxla3Ryb25pc2sifQ) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 13 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 14. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$tre rækker | [2.000 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjozLCJiIjozMCwiaCI6NDAsImQiOjQwLCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; n text := $fra$tre rækker | [1.700 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjozLCJiIjozMCwiaCI6NDAsImQiOjQwLCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 14 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 15. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$45 cm dybt, to rækker | [2.300 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; n text := $fra$45 cm dybt, to rækker | [1.940 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 15 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 16. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| 30 cm bredt, 90 cm højt og 50 cm dybt, to rækker | [3.180 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6OTAsImQiOjUwLCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; n text := $fra$| 30 cm bredt, 90 cm højt og 50 cm dybt, to rækker | [2.840 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6OTAsImQiOjUwLCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 16 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 17. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| 40 cm bredt, 90 cm højt og 50 cm dybt, to rækker | [3.780 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; n text := $fra$| 40 cm bredt, 90 cm højt og 50 cm dybt, to rækker | [3.420 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 17 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 18. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$En væg med 24 rum koster [2.300 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxMiwicmFla2tlciI6MiwiYiI6MzAsImgiOjUwLCJkIjo0NSwibWF0Ijoia3J5ZHMiLCJoYWVuZ3NlbCI6Imluc3RpdHV0aW9uIiwibGFhcyI6Im5vZWdsZSJ9), det samme som ved 12 rum, og en væg med 48 rum i tre rækker koster [2.240 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxNiwicmFla2tlciI6MywiYiI6MzAsImgiOjUwLCJkIjo0NSwibWF0Ijoia3J5ZHMiLCJoYWVuZ3NlbCI6Imluc3RpdHV0aW9uIiwibGFhcyI6Im5vZWdsZSJ9).$fra$; n text := $fra$En væg med 24 rum koster [1.940 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxMiwicmFla2tlciI6MiwiYiI6MzAsImgiOjUwLCJkIjo0NSwibWF0Ijoia3J5ZHMiLCJoYWVuZ3NlbCI6InN0YW5kYXJkIiwibGFhcyI6Im5vZWdsZSJ9), det samme som ved 12 rum, og en væg med 48 rum i tre rækker koster [1.900 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxNiwicmFla2tlciI6MywiYiI6MzAsImgiOjUwLCJkIjo0NSwibWF0Ijoia3J5ZHMiLCJoYWVuZ3NlbCI6InN0YW5kYXJkIiwibGFhcyI6Im5vZWdsZSJ9).$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 18 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 19. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$koster [65.160 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxMiwicmFla2tlciI6MiwiYiI6MzAsImgiOjUwLCJkIjo0NSwibWF0Ijoia3J5ZHMiLCJoYWVuZ3NlbCI6Imluc3RpdHV0aW9uIiwibGFhcyI6Im5vZWdsZSIsImJhZW5rZSI6ImVmdGVyIiwiYmxvayI6NiwiYmwiOjEyMH0) plus moms mod 55.200 kr. for de samme rum uden bænke.$fra$; n text := $fra$koster [56.520 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxMiwicmFla2tlciI6MiwiYiI6MzAsImgiOjUwLCJkIjo0NSwibWF0Ijoia3J5ZHMiLCJoYWVuZ3NlbCI6InN0YW5kYXJkIiwibGFhcyI6Im5vZWdsZSIsImJhZW5rZSI6ImVmdGVyIiwiYmxvayI6NiwiYmwiOjEyMH0) plus moms mod 46.560 kr. for de samme rum uden bænke.$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 19 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 20. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| Mobilskab med 30 små rum, kodelås | [40.800 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjozLCJyYWVra2VyIjoxMCwiYiI6MjYsImgiOjE2LCJkIjoyOCwibWF0Ijoia3J5ZHMiLCJzb2trZWwiOiJ1ZGVuIiwibGFhcyI6ImtvZGUifQ) | 1.360 kr. |$fra$; n text := $fra$| Mobilskab med 30 små rum, kodelås | [39.000 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjozLCJyYWVra2VyIjoxMCwiYiI6MjYsImgiOjE2LCJkIjoyOCwibWF0Ijoia3J5ZHMiLCJzb2trZWwiOiJ1ZGVuIiwibGFhcyI6ImtvZGUifQ) | 1.300 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 20 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 21. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| 8 personaleskabe, 40 cm brede og 90 cm høje, birkekrydsfiner med kodelås og krog | [38.240 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwibGFhcyI6ImtvZGUiLCJncmViIjoicnVzdGZyaSIsImtyb2ciOiJrcm9nIn0) | 4.780 kr. |$fra$; n text := $fra$| 8 personaleskabe, 40 cm brede og 90 cm høje, birkekrydsfiner med kodelås, rustfrie greb og krog. Med nøglelås og fræset greb fra 4.080 kr. pr. rum | [36.160 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwibGFhcyI6ImtvZGUiLCJncmViIjoicnVzdGZyaSIsImtyb2ciOiJrcm9nIn0) | 4.520 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 21 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 22. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| Kontorlockers, 16 rum i birkekrydsfiner med kodelås | [48.000 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo4LCJyYWVra2VyIjoyLCJiIjozNSwiaCI6NDUsImQiOjQ1LCJtYXQiOiJiaXJrIiwiaGFlbmdzZWwiOiJpbnN0aXR1dGlvbiIsImxhYXMiOiJrb2RlIn0) | 3.000 kr. |$fra$; n text := $fra$| Kontorlockers, 16 rum i birkekrydsfiner med kodelås. Med nøglelås fra 2.300 kr. pr. rum | [42.240 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo4LCJyYWVra2VyIjoyLCJiIjozNSwiaCI6NDUsImQiOjQ1LCJtYXQiOiJiaXJrIiwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJrb2RlIn0) | 2.640 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 22 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 23. hvad-koster-lockers.body
DO $do$
DECLARE g text := $fra$| Kontorlockers, 8 høje rum i birkekrydsfiner med elektronisk lås, designgreb og frakkekrog | [54.560 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiY2hhcmNvYWwifSwiZ3JlYiI6Imx1a3N1cyIsImhhZW5nc2VsIjoibHVrc3VzIiwibGFhcyI6ImVsZWt0cm9uaXNrIiwia3JvZyI6Imtyb2cifQ) | 6.820 kr. |$fra$; n text := $fra$| Kontorlockers, 8 høje rum i birkekrydsfiner med mørkegrå låger, elektronisk lås, bronzefarvet designgreb og frakkekrog. Med nøglelås og fræset greb fra 4.580 kr. pr. rum | [40.160 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiY2hhcmNvYWwifSwiZ3JlYiI6Imx1a3N1cyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoiZWxla3Ryb25pc2siLCJrcm9nIjoia3JvZyJ9) | 5.020 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 23 (hvad-koster-lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 24. hvad-koster-lockers.faq
DO $do$
DECLARE g text := $fra$med nøglelås [2.300 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) plus moms, uden levering. Rummene er 30 cm brede og 50 cm høje. Birkekrydsfiner koster 2.540 kr. og kompaktlaminat 2.640 kr. pr. rum plus moms.$fra$; n text := $fra$med nøglelås fra [1.940 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) plus moms, uden levering. Rummene er 30 cm brede og 50 cm høje. Birkekrydsfiner koster fra 2.240 kr. og kompaktlaminat fra 2.500 kr. pr. rum plus moms.$fra$; antal int;
BEGIN
  SELECT (length(faq::text) - length(replace(faq::text, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 24 (hvad-koster-lockers.faq): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET faq = replace(faq::text, g, n)::jsonb WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 25. hvad-koster-lockers.faq
DO $do$
DECLARE g text := $fra$med nøglelås koster [55.200 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxMiwicmFla2tlciI6MiwiYiI6MzAsImgiOjUwLCJkIjo0NSwibWF0Ijoia3J5ZHMiLCJoYWVuZ3NlbCI6Imluc3RpdHV0aW9uIiwibGFhcyI6Im5vZWdsZSJ9) plus moms i designeren, uden levering. En væg med lavere rum, 30 cm brede og 40 cm høje, koster [2.000 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjozLCJiIjozMCwiaCI6NDAsImQiOjQwLCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) plus moms.$fra$; n text := $fra$med nøglelås koster fra [46.560 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxMiwicmFla2tlciI6MiwiYiI6MzAsImgiOjUwLCJkIjo0NSwibWF0Ijoia3J5ZHMiLCJoYWVuZ3NlbCI6InN0YW5kYXJkIiwibGFhcyI6Im5vZWdsZSJ9) plus moms i designeren, uden levering. En væg med lavere rum, 30 cm brede og 40 cm høje, koster fra [1.700 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjozLCJiIjozMCwiaCI6NDAsImQiOjQwLCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) plus moms.$fra$; antal int;
BEGIN
  SELECT (length(faq::text) - length(replace(faq::text, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 25 (hvad-koster-lockers.faq): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET faq = replace(faq::text, g, n)::jsonb WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 26. hvad-koster-lockers.faq
DO $do$
DECLARE g text := $fra$koster [38.240 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwibGFhcyI6ImtvZGUiLCJncmViIjoicnVzdGZyaSIsImtyb2ciOiJrcm9nIn0) plus moms i designeren, 4.780 kr. pr. skab.$fra$; n text := $fra$koster [36.160 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwibGFhcyI6ImtvZGUiLCJncmViIjoicnVzdGZyaSIsImtyb2ciOiJrcm9nIn0) plus moms i designeren, 4.520 kr. pr. skab. Med nøglelås og fræset greb koster de fra 4.080 kr. pr. skab.$fra$; antal int;
BEGIN
  SELECT (length(faq::text) - length(replace(faq::text, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 26 (hvad-koster-lockers.faq): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET faq = replace(faq::text, g, n)::jsonb WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 27. hvad-koster-lockers.faq
DO $do$
DECLARE g text := $fra$koster kompaktlaminat 2.640 kr. pr. rum plus moms mod 2.300 kr. i fyrrekrydsfiner.$fra$; n text := $fra$koster kompaktlaminat fra 2.500 kr. pr. rum plus moms mod 1.940 kr. i fyrrekrydsfiner.$fra$; antal int;
BEGIN
  SELECT (length(faq::text) - length(replace(faq::text, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 27 (hvad-koster-lockers.faq): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET faq = replace(faq::text, g, n)::jsonb WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 28. hvad-koster-lockers.highlights
DO $do$
DECLARE g text := $fra$I designeren 19. december 2026$fra$; n text := $fra$I designeren 23. december 2026$fra$; antal int;
BEGIN
  SELECT (length(highlights::text) - length(replace(highlights::text, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$hvad-koster-lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 28 (hvad-koster-lockers.highlights): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET highlights = replace(highlights::text, g, n)::jsonb WHERE slug = $fra$hvad-koster-lockers$fra$;
END $do$;

-- 29. lockers.body
DO $do$
DECLARE g text := $fra$Priserne er fra vores 3D-designer, uden levering og montage.$fra$; n text := $fra$Priserne er fra vores 3D-designer, uden levering og montage, og de er regnet med standardhængsel og fræset greb, hvor der ikke står andet.$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 29 (lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers$fra$;
END $do$;

-- 30. lockers.body
DO $do$
DECLARE g text := $fra$| Fyrrekrydsfiner, nøglelås | [2.300 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; n text := $fra$| Fyrrekrydsfiner, nøglelås | [1.940 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 30 (lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers$fra$;
END $do$;

-- 31. lockers.body
DO $do$
DECLARE g text := $fra$| Birkekrydsfiner, nøglelås | [2.540 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJiaXJrIiwiaGFlbmdzZWwiOiJpbnN0aXR1dGlvbiIsImxhYXMiOiJub2VnbGUifQ) |$fra$; n text := $fra$| Birkekrydsfiner, nøglelås | [2.240 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJiaXJrIiwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJub2VnbGUifQ) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 31 (lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers$fra$;
END $do$;

-- 32. lockers.body
DO $do$
DECLARE g text := $fra$| Kompaktlaminat, nøglelås | [2.640 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrb21wYWt0IiwiaGFlbmdzZWwiOiJpbnN0aXR1dGlvbiIsImxhYXMiOiJub2VnbGUifQ) |$fra$; n text := $fra$| Kompaktlaminat, nøglelås | [2.500 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrb21wYWt0IiwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJub2VnbGUifQ) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 32 (lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers$fra$;
END $do$;

-- 33. lockers.body
DO $do$
DECLARE g text := $fra$| Fyrrekrydsfiner, kodelås | [2.640 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoia29kZSJ9) |$fra$; n text := $fra$| Fyrrekrydsfiner, kodelås | [2.300 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoia29kZSJ9) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 33 (lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers$fra$;
END $do$;

-- 34. lockers.body
DO $do$
DECLARE g text := $fra$| Fyrrekrydsfiner, elektronisk lås | [3.200 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoiZWxla3Ryb25pc2sifQ) |$fra$; n text := $fra$| Fyrrekrydsfiner, elektronisk lås | [2.300 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoiZWxla3Ryb25pc2sifQ) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 34 (lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers$fra$;
END $do$;

-- 35. lockers.body
DO $do$
DECLARE g text := $fra$| 12 elevskabe, 30 cm brede og 40 cm høje | Fyrrekrydsfiner, nøglelås | [2.000 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjozLCJiIjozMCwiaCI6NDAsImQiOjQwLCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; n text := $fra$| 12 elevskabe, 30 cm brede og 40 cm høje | Fyrrekrydsfiner, nøglelås | [1.700 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjozLCJiIjozMCwiaCI6NDAsImQiOjQwLCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 35 (lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers$fra$;
END $do$;

-- 36. lockers.body
DO $do$
DECLARE g text := $fra$| Birkekrydsfiner, kodelås, rustfrie greb og krog | [4.780 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwibGFhcyI6ImtvZGUiLCJncmViIjoicnVzdGZyaSIsImtyb2ciOiJrcm9nIn0) |$fra$; n text := $fra$| Birkekrydsfiner, kodelås, rustfrie greb og krog. Med nøglelås og fræset greb fra 4.080 kr. | [4.520 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwibGFhcyI6ImtvZGUiLCJncmViIjoicnVzdGZyaSIsImtyb2ciOiJrcm9nIn0) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 36 (lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers$fra$;
END $do$;

-- 37. lockers.body
DO $do$
DECLARE g text := $fra$| Birkekrydsfiner, mørkegrå bejdsede låger, designgreb i bronze, krog og elektronisk lås | [6.820 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiY2hhcmNvYWwifSwiZ3JlYiI6Imx1a3N1cyIsImhhZW5nc2VsIjoibHVrc3VzIiwibGFhcyI6ImVsZWt0cm9uaXNrIiwia3JvZyI6Imtyb2cifQ) |$fra$; n text := $fra$| Birkekrydsfiner, mørkegrå bejdsede låger, bronzefarvet designgreb, krog og elektronisk lås. Med nøglelås og fræset greb fra 4.580 kr. | [5.020 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiY2hhcmNvYWwifSwiZ3JlYiI6Imx1a3N1cyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoiZWxla3Ryb25pc2siLCJrcm9nIjoia3JvZyJ9) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 37 (lockers.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers$fra$;
END $do$;

-- 38. lockers.faq
DO $do$
DECLARE g text := $fra$med nøglelås koster [2.300 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) plus moms i vores designer$fra$; n text := $fra$med nøglelås koster fra [1.940 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) plus moms i vores designer$fra$; antal int;
BEGIN
  SELECT (length(faq::text) - length(replace(faq::text, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 38 (lockers.faq): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET faq = replace(faq::text, g, n)::jsonb WHERE slug = $fra$lockers$fra$;
END $do$;

-- 39. omklaedningsskabe.body
DO $do$
DECLARE g text := $fra$Priserne herunder er regnet i designeren, og beløbet$fra$; n text := $fra$Priserne herunder er regnet i designeren med standardhængsel og fræset greb, hvor der ikke står andet, og beløbet$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$omklaedningsskabe$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 39 (omklaedningsskabe.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$omklaedningsskabe$fra$;
END $do$;

-- 40. omklaedningsskabe.body
DO $do$
DECLARE g text := $fra$50 cm høje, med nøglelås | [2.300 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; n text := $fra$50 cm høje, med nøglelås | [1.940 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$omklaedningsskabe$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 40 (omklaedningsskabe.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$omklaedningsskabe$fra$;
END $do$;

-- 41. omklaedningsskabe.body
DO $do$
DECLARE g text := $fra$| Samme væg i kompaktlaminat | [2.640 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrb21wYWt0IiwiaGFlbmdzZWwiOiJpbnN0aXR1dGlvbiIsImxhYXMiOiJub2VnbGUifQ) |$fra$; n text := $fra$| Samme væg i kompaktlaminat | [2.500 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrb21wYWt0IiwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJub2VnbGUifQ) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$omklaedningsskabe$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 41 (omklaedningsskabe.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$omklaedningsskabe$fra$;
END $do$;

-- 42. omklaedningsskabe.body
DO $do$
DECLARE g text := $fra$med kodelås, rustfrie greb og krog | [4.780 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwibGFhcyI6ImtvZGUiLCJncmViIjoicnVzdGZyaSIsImtyb2ciOiJrcm9nIn0) |$fra$; n text := $fra$med kodelås, rustfrie greb og krog. Med nøglelås og fræset greb fra 4.080 kr. | [4.520 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwibGFhcyI6ImtvZGUiLCJncmViIjoicnVzdGZyaSIsImtyb2ciOiJrcm9nIn0) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$omklaedningsskabe$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 42 (omklaedningsskabe.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$omklaedningsskabe$fra$;
END $do$;

-- 43. omklaedningsskabe.body
DO $do$
DECLARE g text := $fra$| De samme 8 personaleskabe med mørkegrå bejdsede låger, designgreb i bronze, krog og elektronisk lås | [6.820 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiY2hhcmNvYWwifSwiZ3JlYiI6Imx1a3N1cyIsImhhZW5nc2VsIjoibHVrc3VzIiwibGFhcyI6ImVsZWt0cm9uaXNrIiwia3JvZyI6Imtyb2cifQ) |$fra$; n text := $fra$| De samme 8 personaleskabe med mørkegrå bejdsede låger, bronzefarvet designgreb, krog og elektronisk lås. Med nøglelås og fræset greb fra 4.580 kr. | [5.020 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiY2hhcmNvYWwifSwiZ3JlYiI6Imx1a3N1cyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoiZWxla3Ryb25pc2siLCJrcm9nIjoia3JvZyJ9) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$omklaedningsskabe$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 43 (omklaedningsskabe.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$omklaedningsskabe$fra$;
END $do$;

-- 44. omklaedningsskabe.body
DO $do$
DECLARE g text := $fra$| 12 skabe til fitness i kompaktlaminat, 30 cm brede og 90 cm høje, med kodelås | [4.380 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6OTAsImQiOjUwLCJtYXQiOiJrb21wYWt0IiwiZmFydmUiOnsia29tcGFrdCI6ImNoaWNhZ28tY29uY3JldGUifSwiaGFlbmdzZWwiOiJpbnN0aXR1dGlvbiIsImxhYXMiOiJrb2RlIn0) |$fra$; n text := $fra$| 12 skabe til fitness i kompaktlaminat, 30 cm brede og 90 cm høje, med kodelås. Med nøglelås fra 3.840 kr. | [4.140 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6OTAsImQiOjUwLCJtYXQiOiJrb21wYWt0IiwiZmFydmUiOnsia29tcGFrdCI6ImNoaWNhZ28tY29uY3JldGUifSwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJrb2RlIn0) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$omklaedningsskabe$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 44 (omklaedningsskabe.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$omklaedningsskabe$fra$;
END $do$;

-- 45. omklaedningsskabe.faq
DO $do$
DECLARE g text := $fra$med nøglelås koster [2.300 kr. pr. skab](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24iLCJsYWFzIjoibm9lZ2xlIn0) plus moms$fra$; n text := $fra$med nøglelås koster fra [1.940 kr. pr. skab](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0) plus moms$fra$; antal int;
BEGIN
  SELECT (length(faq::text) - length(replace(faq::text, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$omklaedningsskabe$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 45 (omklaedningsskabe.faq): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET faq = replace(faq::text, g, n)::jsonb WHERE slug = $fra$omklaedningsskabe$fra$;
END $do$;

-- 46. lockers-til-kontor.seo_description
DO $do$
DECLARE g text := $fra$Se prisen i designeren: 3.000 kr. pr. rum plus moms.$fra$; n text := $fra$Se prisen i designeren: fra 2.300 kr. pr. rum plus moms.$fra$; antal int;
BEGIN
  SELECT (length(seo_description) - length(replace(seo_description, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers-til-kontor$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 46 (lockers-til-kontor.seo_description): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET seo_description = replace(seo_description, g, n) WHERE slug = $fra$lockers-til-kontor$fra$;
END $do$;

-- 47. lockers-til-kontor.body
DO $do$
DECLARE g text := $fra$Priserne er regnet i vores designer, uden levering og montage. Priserne er plus moms.$fra$; n text := $fra$Priserne er regnet i vores designer med standardhængsel, uden levering og montage. Priserne er plus moms.$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers-til-kontor$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 47 (lockers-til-kontor.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers-til-kontor$fra$;
END $do$;

-- 48. lockers-til-kontor.body
DO $do$
DECLARE g text := $fra$| 16 rum, 35 cm brede og 45 cm høje, birkekrydsfiner med kodelås | [3.000 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo4LCJyYWVra2VyIjoyLCJiIjozNSwiaCI6NDUsImQiOjQ1LCJtYXQiOiJiaXJrIiwiaGFlbmdzZWwiOiJpbnN0aXR1dGlvbiIsImxhYXMiOiJrb2RlIn0) | 48.000 kr. |$fra$; n text := $fra$| 16 rum, 35 cm brede og 45 cm høje, birkekrydsfiner med kodelås. Med nøglelås fra 2.300 kr. pr. rum | [2.640 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo4LCJyYWVra2VyIjoyLCJiIjozNSwiaCI6NDUsImQiOjQ1LCJtYXQiOiJiaXJrIiwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJrb2RlIn0) | 42.240 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers-til-kontor$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 48 (lockers-til-kontor.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers-til-kontor$fra$;
END $do$;

-- 49. lockers-til-kontor.body
DO $do$
DECLARE g text := $fra$birkekrydsfiner med mørkegrå låger, designgreb, frakkekrog og elektronisk lås | [6.820 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiY2hhcmNvYWwifSwiZ3JlYiI6Imx1a3N1cyIsImhhZW5nc2VsIjoibHVrc3VzIiwibGFhcyI6ImVsZWt0cm9uaXNrIiwia3JvZyI6Imtyb2cifQ) | 54.560 kr. |$fra$; n text := $fra$birkekrydsfiner med mørkegrå låger, bronzefarvet designgreb, frakkekrog og elektronisk lås. Med nøglelås og fræset greb fra 4.580 kr. pr. rum | [5.020 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiY2hhcmNvYWwifSwiZ3JlYiI6Imx1a3N1cyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoiZWxla3Ryb25pc2siLCJrcm9nIjoia3JvZyJ9) | 40.160 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers-til-kontor$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 49 (lockers-til-kontor.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers-til-kontor$fra$;
END $do$;

-- 50. lockers-til-kontor.faq
DO $do$
DECLARE g text := $fra$koster [6.820 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiY2hhcmNvYWwifSwiZ3JlYiI6Imx1a3N1cyIsImhhZW5nc2VsIjoibHVrc3VzIiwibGFhcyI6ImVsZWt0cm9uaXNrIiwia3JvZyI6Imtyb2cifQ) plus moms i designeren.$fra$; n text := $fra$koster [5.020 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiY2hhcmNvYWwifSwiZ3JlYiI6Imx1a3N1cyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoiZWxla3Ryb25pc2siLCJrcm9nIjoia3JvZyJ9) plus moms i designeren. Med nøglelås og fræset greb koster de samme rum fra 4.580 kr. pr. rum.$fra$; antal int;
BEGIN
  SELECT (length(faq::text) - length(replace(faq::text, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers-til-kontor$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 50 (lockers-til-kontor.faq): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET faq = replace(faq::text, g, n)::jsonb WHERE slug = $fra$lockers-til-kontor$fra$;
END $do$;

-- 51. lockers-til-kontor.faq
DO $do$
DECLARE g text := $fra$koster [3.000 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo4LCJyYWVra2VyIjoyLCJiIjozNSwiaCI6NDUsImQiOjQ1LCJtYXQiOiJiaXJrIiwiaGFlbmdzZWwiOiJpbnN0aXR1dGlvbiIsImxhYXMiOiJrb2RlIn0) plus moms, i alt 48.000 kr. plus moms og levering.$fra$; n text := $fra$koster [2.640 kr. pr. rum](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo4LCJyYWVra2VyIjoyLCJiIjozNSwiaCI6NDUsImQiOjQ1LCJtYXQiOiJiaXJrIiwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJrb2RlIn0) plus moms, i alt 42.240 kr. plus moms og levering. Med nøglelås koster de fra 2.300 kr. pr. rum.$fra$; antal int;
BEGIN
  SELECT (length(faq::text) - length(replace(faq::text, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers-til-kontor$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 51 (lockers-til-kontor.faq): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET faq = replace(faq::text, g, n)::jsonb WHERE slug = $fra$lockers-til-kontor$fra$;
END $do$;

-- 52. lockers-til-hotel-spa-og-fitness.body
DO $do$
DECLARE g text := $fra$Priserne er regnet i vores designer den 16. december 2026 og er inklusive levering, indbæring og montage. Priserne er plus moms.$fra$; n text := $fra$Priserne er regnet i vores designer den 23. december 2026 med standardhængsel og er inklusive levering, indbæring og montage. Priserne er plus moms. Linket åbner skabene i designeren, hvor prisen står uden levering og montage, og dem vælger I til i kurven.$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 52 (lockers-til-hotel-spa-og-fitness.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
END $do$;

-- 53. lockers-til-hotel-spa-og-fitness.body
DO $do$
DECLARE g text := $fra$| Eksempel | Leveret og monteret plus moms |
|---|---|$fra$; n text := $fra$| Eksempel | Leveret og monteret plus moms | De samme skabe med nøglelås |
|---|---|---|$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 53 (lockers-til-hotel-spa-og-fitness.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
END $do$;

-- 54. lockers-til-hotel-spa-og-fitness.body
DO $do$
DECLARE g text := $fra$elektronisk lås og krog | [63.876 kr.](https://designer.neminventar.dk/designer?p=locker&soejler=6&raekker=2&bredde=30&hoejde=90&dybde=50&materiale=kompakt&farve=black&laas=elektronisk&haengsel=institution&krog=krog) |$fra$; n text := $fra$elektronisk lås og krog | [54.996 kr.](https://designer.neminventar.dk/designer?p=locker&soejler=6&raekker=2&bredde=30&hoejde=90&dybde=50&materiale=kompakt&farve=black&laas=elektronisk&haengsel=standard&krog=krog) | fra 50.676 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 54 (lockers-til-hotel-spa-og-fitness.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
END $do$;

-- 55. lockers-til-hotel-spa-og-fitness.body
DO $do$
DECLARE g text := $fra$hængelås og krog | [53.076 kr.](https://designer.neminventar.dk/designer?p=locker&soejler=6&raekker=2&bredde=30&hoejde=90&dybde=50&materiale=kompakt&laas=haengelaas&haengsel=institution&krog=krog) |$fra$; n text := $fra$hængelås og krog | [51.396 kr.](https://designer.neminventar.dk/designer?p=locker&soejler=6&raekker=2&bredde=30&hoejde=90&dybde=50&materiale=kompakt&laas=haengelaas&haengsel=standard&krog=krog) | fra 50.676 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 55 (lockers-til-hotel-spa-og-fitness.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
END $do$;

-- 56. lockers-til-hotel-spa-og-fitness.body
DO $do$
DECLARE g text := $fra$90 cm høje, elektronisk lås og krog | [43.927 kr.](https://designer.neminventar.dk/designer?p=locker&soejler=4&raekker=2&bredde=40&hoejde=90&dybde=50&materiale=birk&laas=elektronisk&krog=krog) |$fra$; n text := $fra$90 cm høje, elektronisk lås og krog | [39.127 kr.](https://designer.neminventar.dk/designer?p=locker&soejler=4&raekker=2&bredde=40&hoejde=90&dybde=50&materiale=birk&laas=elektronisk&krog=krog) | fra 36.407 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 56 (lockers-til-hotel-spa-og-fitness.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
END $do$;

-- 57. lockers-til-hotel-spa-og-fitness.faq
DO $do$
DECLARE g text := $fra$koster [63.876 kr.](https://designer.neminventar.dk/designer?p=locker&soejler=6&raekker=2&bredde=30&hoejde=90&dybde=50&materiale=kompakt&farve=black&laas=elektronisk&haengsel=institution&krog=krog) plus moms leveret og monteret.$fra$; n text := $fra$koster [54.996 kr.](https://designer.neminventar.dk/designer?p=locker&soejler=6&raekker=2&bredde=30&hoejde=90&dybde=50&materiale=kompakt&farve=black&laas=elektronisk&haengsel=standard&krog=krog) plus moms leveret og monteret. Med nøglelås koster de samme skabe fra 50.676 kr.$fra$; antal int;
BEGIN
  SELECT (length(faq::text) - length(replace(faq::text, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 57 (lockers-til-hotel-spa-og-fitness.faq): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET faq = replace(faq::text, g, n)::jsonb WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
END $do$;

-- 58. lockers-til-hotel-spa-og-fitness.faq
DO $do$
DECLARE g text := $fra$koster [43.927 kr.](https://designer.neminventar.dk/designer?p=locker&soejler=4&raekker=2&bredde=40&hoejde=90&dybde=50&materiale=birk&laas=elektronisk&krog=krog) plus moms leveret og monteret.$fra$; n text := $fra$koster [39.127 kr.](https://designer.neminventar.dk/designer?p=locker&soejler=4&raekker=2&bredde=40&hoejde=90&dybde=50&materiale=birk&laas=elektronisk&krog=krog) plus moms leveret og monteret. Med nøglelås koster de fra 36.407 kr.$fra$; antal int;
BEGIN
  SELECT (length(faq::text) - length(replace(faq::text, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 58 (lockers-til-hotel-spa-og-fitness.faq): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET faq = replace(faq::text, g, n)::jsonb WHERE slug = $fra$lockers-til-hotel-spa-og-fitness$fra$;
END $do$;

-- 59. omklaedningsskabe-til-fitnesscentre.body
DO $do$
DECLARE g text := $fra$Priserne er regnet i vores 3D-designer den 18. december 2026. De er plus moms$fra$; n text := $fra$Priserne er regnet i vores 3D-designer den 23. december 2026 med standardhængsel. De er plus moms$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$omklaedningsskabe-til-fitnesscentre$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 59 (omklaedningsskabe-til-fitnesscentre.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$omklaedningsskabe-til-fitnesscentre$fra$;
END $do$;

-- 60. omklaedningsskabe-til-fitnesscentre.body
DO $do$
DECLARE g text := $fra$35 cm brede og 60 cm høje, med greb og elektronisk lås | [5.560 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxMCwicmFla2tlciI6MiwiYiI6MzUsImgiOjYwLCJkIjo1MCwibWF0Ijoia3J5ZHMiLCJmcm9udCI6ImZhcnZlIiwiZmFydmUiOnsibGFhZ2UiOiJkYXJrLXJvYXN0In0sImdyZWIiOiJsdWtzdXMiLCJoYWVuZ3NlbCI6Imx1a3N1cyIsImxhYXMiOiJlbGVrdHJvbmlzayIsImJsb2siOjUsInJhbW1lIjoicmFtbWUifQ) |$fra$; n text := $fra$35 cm brede og 60 cm høje, med bronzefarvet designgreb og elektronisk lås. Med nøglelås og fræset greb fra 3.260 kr. | [3.720 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxMCwicmFla2tlciI6MiwiYiI6MzUsImgiOjYwLCJkIjo1MCwibWF0Ijoia3J5ZHMiLCJmcm9udCI6ImZhcnZlIiwiZmFydmUiOnsibGFhZ2UiOiJkYXJrLXJvYXN0In0sImdyZWIiOiJsdWtzdXMiLCJoYWVuZ3NlbCI6InN0YW5kYXJkIiwibGFhcyI6ImVsZWt0cm9uaXNrIiwiYmxvayI6NSwicmFtbWUiOiJyYW1tZSJ9) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$omklaedningsskabe-til-fitnesscentre$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 60 (omklaedningsskabe-til-fitnesscentre.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$omklaedningsskabe-til-fitnesscentre$fra$;
END $do$;

-- 61. omklaedningsskabe-til-fitnesscentre.body
DO $do$
DECLARE g text := $fra$skorum under skabene og kodelås | [4.320 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6ODAsImQiOjQwLCJtYXQiOiJrcnlkcyIsImh1bGxlciI6InRvcCIsImh5bGRlciI6InRvIiwic29ra2VsIjoic2tvaHlsZGUiLCJza29oeWxkZXIiOiJlbiIsImRhZWtzaWRlIjoiYmVnZ2UiLCJoYWVuZ3NlbCI6Imluc3RpdHV0aW9uIiwibGFhcyI6ImtvZGUifQ) |$fra$; n text := $fra$skorum under skabene og kodelås. Med nøglelås fra 3.620 kr. | [3.920 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6ODAsImQiOjQwLCJtYXQiOiJrcnlkcyIsImh1bGxlciI6InRvcCIsImh5bGRlciI6InRvIiwic29ra2VsIjoic2tvaHlsZGUiLCJza29oeWxkZXIiOiJlbiIsImRhZWtzaWRlIjoiYmVnZ2UiLCJoYWVuZ3NlbCI6InN0YW5kYXJkIiwibGFhcyI6ImtvZGUifQ) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$omklaedningsskabe-til-fitnesscentre$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 61 (omklaedningsskabe-til-fitnesscentre.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$omklaedningsskabe-til-fitnesscentre$fra$;
END $do$;

-- 62. omklaedningsskabe-til-fitnesscentre.body
DO $do$
DECLARE g text := $fra$uden greb og med elektronisk lås | [5.520 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxOCwicmFla2tlciI6MiwiYiI6NDAsImgiOjkwLCJkIjo1MCwibWF0Ijoia29tcGFrdCIsImZhcnZlIjp7ImtyeWRzIjoibmF0dXIiLCJiaXJrIjoibmF0dXIiLCJrb21wYWt0IjoiYmxhY2siLCJsYWFnZSI6ImJsYWEifSwibGFhZ2VyIjoibWVkIiwiZnJvbnQiOiJzb20iLCJsYWFnZWZhcnZlciI6ImVuIiwicGxhY2VyaW5nIjoidWRlbnBhYSIsInNva2tlbCI6Im1lZCIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJzaWRlIjoidiIsImdyZWIiOiJpbmdlbiIsImxhYXMiOiJlbGVrdHJvbmlzayIsImxhYXNQbGFkcyI6InRvcCIsImh1bGxlciI6ImluZ2VuIiwia3JvZyI6ImluZ2VuIiwiZGFla3NpZGUiOiJpbmdlbiIsImh5bGRlciI6ImluZ2VuIiwic2tvaHlsZGVyIjoiZW4iLCJzYWVkZSI6MzUsImJhZW5rZSI6ImluZ2VuIiwiYmxvayI6MCwiYmwiOjEwMCwiaHluZGUiOiJ1ZGVuIiwicmFtbWUiOiJpbmdlbiJ9) |$fra$; n text := $fra$uden greb og med elektronisk lås. Med nøglelås og fræset greb fra 4.580 kr. | [4.920 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxOCwicmFla2tlciI6MiwiYiI6NDAsImgiOjkwLCJkIjo1MCwibWF0Ijoia29tcGFrdCIsImZhcnZlIjp7ImtyeWRzIjoibmF0dXIiLCJiaXJrIjoibmF0dXIiLCJrb21wYWt0IjoiYmxhY2siLCJsYWFnZSI6ImJsYWEifSwibGFhZ2VyIjoibWVkIiwiZnJvbnQiOiJzb20iLCJsYWFnZWZhcnZlciI6ImVuIiwicGxhY2VyaW5nIjoidWRlbnBhYSIsInNva2tlbCI6Im1lZCIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJzaWRlIjoidiIsImdyZWIiOiJpbmdlbiIsImxhYXMiOiJlbGVrdHJvbmlzayIsImxhYXNQbGFkcyI6InRvcCIsImh1bGxlciI6ImluZ2VuIiwia3JvZyI6ImluZ2VuIiwiZGFla3NpZGUiOiJpbmdlbiIsImh5bGRlciI6ImluZ2VuIiwic2tvaHlsZGVyIjoiZW4iLCJzYWVkZSI6MzUsImJhZW5rZSI6ImluZ2VuIiwiYmxvayI6MCwiYmwiOjEwMCwiaHluZGUiOiJ1ZGVuIiwicmFtbWUiOiJpbmdlbiJ9) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$omklaedningsskabe-til-fitnesscentre$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 62 (omklaedningsskabe-til-fitnesscentre.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$omklaedningsskabe-til-fitnesscentre$fra$;
END $do$;

-- 63. omklaedningsskabe-til-fitnesscentre.body
DO $do$
DECLARE g text := $fra$| 12 rum i kompaktlaminat i lys beton, 30 cm brede og 90 cm høje, med kodelås | [4.380 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6OTAsImQiOjUwLCJtYXQiOiJrb21wYWt0IiwiZmFydmUiOnsia29tcGFrdCI6ImNoaWNhZ28tY29uY3JldGUifSwiaGFlbmdzZWwiOiJpbnN0aXR1dGlvbiIsImxhYXMiOiJrb2RlIn0) |$fra$; n text := $fra$| 12 rum i kompaktlaminat i lys beton, 30 cm brede og 90 cm høje, med kodelås. Med nøglelås fra 3.840 kr. | [4.140 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6OTAsImQiOjUwLCJtYXQiOiJrb21wYWt0IiwiZmFydmUiOnsia29tcGFrdCI6ImNoaWNhZ28tY29uY3JldGUifSwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJrb2RlIn0) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$omklaedningsskabe-til-fitnesscentre$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 63 (omklaedningsskabe-til-fitnesscentre.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$omklaedningsskabe-til-fitnesscentre$fra$;
END $do$;

-- 64. omklaedningsskabe-til-fitnesscentre.faq
DO $do$
DECLARE g text := $fra$De fire eksempler på siden koster fra [4.320 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6ODAsImQiOjQwLCJtYXQiOiJrcnlkcyIsImh1bGxlciI6InRvcCIsImh5bGRlciI6InRvIiwic29ra2VsIjoic2tvaHlsZGUiLCJza29oeWxkZXIiOiJlbiIsImRhZWtzaWRlIjoiYmVnZ2UiLCJoYWVuZ3NlbCI6Imluc3RpdHV0aW9uIiwibGFhcyI6ImtvZGUifQ) til [5.560 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxMCwicmFla2tlciI6MiwiYiI6MzUsImgiOjYwLCJkIjo1MCwibWF0Ijoia3J5ZHMiLCJmcm9udCI6ImZhcnZlIiwiZmFydmUiOnsibGFhZ2UiOiJkYXJrLXJvYXN0In0sImdyZWIiOiJsdWtzdXMiLCJoYWVuZ3NlbCI6Imx1a3N1cyIsImxhYXMiOiJlbGVrdHJvbmlzayIsImJsb2siOjUsInJhbW1lIjoicmFtbWUifQ) pr. rum plus moms, uden levering og montage.$fra$; n text := $fra$Med nøglelås og fræset greb koster de fire eksempler på siden fra 3.260 kr. pr. rum plus moms, uden levering og montage. Med de låse og greb, der står i tabellen, koster de fra [3.720 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxMCwicmFla2tlciI6MiwiYiI6MzUsImgiOjYwLCJkIjo1MCwibWF0Ijoia3J5ZHMiLCJmcm9udCI6ImZhcnZlIiwiZmFydmUiOnsibGFhZ2UiOiJkYXJrLXJvYXN0In0sImdyZWIiOiJsdWtzdXMiLCJoYWVuZ3NlbCI6InN0YW5kYXJkIiwibGFhcyI6ImVsZWt0cm9uaXNrIiwiYmxvayI6NSwicmFtbWUiOiJyYW1tZSJ9) til [4.920 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjoxOCwicmFla2tlciI6MiwiYiI6NDAsImgiOjkwLCJkIjo1MCwibWF0Ijoia29tcGFrdCIsImZhcnZlIjp7ImtyeWRzIjoibmF0dXIiLCJiaXJrIjoibmF0dXIiLCJrb21wYWt0IjoiYmxhY2siLCJsYWFnZSI6ImJsYWEifSwibGFhZ2VyIjoibWVkIiwiZnJvbnQiOiJzb20iLCJsYWFnZWZhcnZlciI6ImVuIiwicGxhY2VyaW5nIjoidWRlbnBhYSIsInNva2tlbCI6Im1lZCIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJzaWRlIjoidiIsImdyZWIiOiJpbmdlbiIsImxhYXMiOiJlbGVrdHJvbmlzayIsImxhYXNQbGFkcyI6InRvcCIsImh1bGxlciI6ImluZ2VuIiwia3JvZyI6ImluZ2VuIiwiZGFla3NpZGUiOiJpbmdlbiIsImh5bGRlciI6ImluZ2VuIiwic2tvaHlsZGVyIjoiZW4iLCJzYWVkZSI6MzUsImJhZW5rZSI6ImluZ2VuIiwiYmxvayI6MCwiYmwiOjEwMCwiaHluZGUiOiJ1ZGVuIiwicmFtbWUiOiJpbmdlbiJ9) pr. rum.$fra$; antal int;
BEGIN
  SELECT (length(faq::text) - length(replace(faq::text, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$omklaedningsskabe-til-fitnesscentre$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 64 (omklaedningsskabe-til-fitnesscentre.faq): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET faq = replace(faq::text, g, n)::jsonb WHERE slug = $fra$omklaedningsskabe-til-fitnesscentre$fra$;
END $do$;

-- 65. garderobeskab.body
DO $do$
DECLARE g text := $fra$med institutionshængsler og nøglelås$fra$; n text := $fra$med standardhængsler og nøglelås$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$garderobeskab$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 65 (garderobeskab.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$garderobeskab$fra$;
END $do$;

-- 66. garderobeskab.body
DO $do$
DECLARE g text := $fra$| Kompaktlaminat | [4.820 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJiIjo0MCwiaCI6OTAsImQiOjUwLCJyYWVra2VyIjoyLCJzb2VqbGVyIjo0LCJtYXQiOiJrb21wYWt0IiwibGFhcyI6Im5vZWdsZSIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24ifQ) |$fra$; n text := $fra$| Kompaktlaminat | [4.680 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJiIjo0MCwiaCI6OTAsImQiOjUwLCJyYWVra2VyIjoyLCJzb2VqbGVyIjo0LCJtYXQiOiJrb21wYWt0IiwibGFhcyI6Im5vZWdsZSIsImhhZW5nc2VsIjoic3RhbmRhcmQifQ) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$garderobeskab$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 66 (garderobeskab.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$garderobeskab$fra$;
END $do$;

-- 67. garderobeskab.body
DO $do$
DECLARE g text := $fra$| Birkekrydsfiner | [4.280 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJiIjo0MCwiaCI6OTAsImQiOjUwLCJyYWVra2VyIjoyLCJzb2VqbGVyIjo0LCJtYXQiOiJiaXJrIiwibGFhcyI6Im5vZWdsZSIsImhhZW5nc2VsIjoiaW5zdGl0dXRpb24ifQ) |$fra$; n text := $fra$| Birkekrydsfiner | [3.920 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJiIjo0MCwiaCI6OTAsImQiOjUwLCJyYWVra2VyIjoyLCJzb2VqbGVyIjo0LCJtYXQiOiJiaXJrIiwibGFhcyI6Im5vZWdsZSIsImhhZW5nc2VsIjoic3RhbmRhcmQifQ) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$garderobeskab$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 67 (garderobeskab.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$garderobeskab$fra$;
END $do$;

-- 68. garderobeskab.body
DO $do$
DECLARE g text := $fra$| Fyrrekrydsfiner | [3.780 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJiIjo0MCwiaCI6OTAsImQiOjUwLCJyYWVra2VyIjoyLCJzb2VqbGVyIjo0LCJtYXQiOiJrcnlkcyIsImxhYXMiOiJub2VnbGUiLCJoYWVuZ3NlbCI6Imluc3RpdHV0aW9uIn0) |$fra$; n text := $fra$| Fyrrekrydsfiner | [3.420 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJiIjo0MCwiaCI6OTAsImQiOjUwLCJyYWVra2VyIjoyLCJzb2VqbGVyIjo0LCJtYXQiOiJrcnlkcyIsImxhYXMiOiJub2VnbGUiLCJoYWVuZ3NlbCI6InN0YW5kYXJkIn0) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$garderobeskab$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 68 (garderobeskab.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$garderobeskab$fra$;
END $do$;

-- 69. mobilskab.body
DO $do$
DECLARE g text := $fra$| Kodelås | 1.360 kr. | [40.800 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjozLCJyYWVra2VyIjoxMCwiYiI6MjYsImgiOjE2LCJkIjoyOCwibWF0Ijoia3J5ZHMiLCJzb2trZWwiOiJ1ZGVuIiwibGFhcyI6ImtvZGUifQ) |$fra$; n text := $fra$| Kodelås | 1.300 kr. | [39.000 kr.](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2VqbGVyIjozLCJyYWVra2VyIjoxMCwiYiI6MjYsImgiOjE2LCJkIjoyOCwibWF0Ijoia3J5ZHMiLCJzb2trZWwiOiJ1ZGVuIiwibGFhcyI6ImtvZGUifQ) |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$mobilskab$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 69 (mobilskab.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$mobilskab$fra$;
END $do$;

-- 70. akustikpaneler.body
DO $do$
DECLARE g text := $fra$[36.600 kr.](https://designer.neminventar.dk/designer?p=akustik&t=eyJiIjo1NDQsImgiOjI0MCwibWF0Ijoia3J5ZHMiLCJmYXJ2ZSI6eyJrcnlkcyI6Im5hdHVyIn19) | 2.824 kr. |$fra$; n text := $fra$[36.560 kr.](https://designer.neminventar.dk/designer?p=akustik&t=eyJiIjo1NDQsImgiOjI0MCwibWF0Ijoia3J5ZHMiLCJmYXJ2ZSI6eyJrcnlkcyI6Im5hdHVyIn19) | 2.821 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$akustikpaneler$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 70 (akustikpaneler.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$akustikpaneler$fra$;
END $do$;

-- 71. akustikpaneler.body
DO $do$
DECLARE g text := $fra$[39.900 kr.](https://designer.neminventar.dk/designer?p=akustik&t=eyJiIjo1NDQsImgiOjI0MCwibWF0Ijoia3J5ZHMiLCJmYXJ2ZSI6eyJrcnlkcyI6ImJsYWEifX0) | 3.079 kr. |$fra$; n text := $fra$[39.960 kr.](https://designer.neminventar.dk/designer?p=akustik&t=eyJiIjo1NDQsImgiOjI0MCwibWF0Ijoia3J5ZHMiLCJmYXJ2ZSI6eyJrcnlkcyI6ImJsYWEifX0) | 3.083 kr. |$fra$; antal int;
BEGIN
  SELECT (length(body) - length(replace(body, g, ''))) / length(g) INTO antal FROM landing_web_2026_09_24 WHERE slug = $fra$akustikpaneler$fra$;
  IF antal IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'nr. 71 (akustikpaneler.body): teksten findes % gange, ventede 1. Intet er ændret.', coalesce(antal::text, 'ingen række'); END IF;
  UPDATE landing_web_2026_09_24 SET body = replace(body, g, n) WHERE slug = $fra$akustikpaneler$fra$;
END $do$;

-- Kontrol: felterne skal have disse fingeraftryk bagefter (md5 af teksten, jsonb som ::text)
DO $do$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ($fra$akustikpaneler$fra$, $fra$body$fra$, 'e4fe6d6f826c1c2a10147a8d4513dcc2'),
    ($fra$garderobeskab$fra$, $fra$body$fra$, 'cecd6011c2d49ad8910d67a5fe0e8ec2'),
    ($fra$hvad-koster-lockers$fra$, $fra$body$fra$, 'fa44750baac0c99071622ead4eca418a'),
    ($fra$hvad-koster-lockers$fra$, $fra$faq$fra$, '572ff867d5728c479ce3be3bcbb4a836'),
    ($fra$hvad-koster-lockers$fra$, $fra$highlights$fra$, '04a6c8524ff4f2baa52373f4e7eba879'),
    ($fra$hvad-koster-lockers$fra$, $fra$seo_description$fra$, '2022cdab86955f783fba828c2567438f'),
    ($fra$lockers$fra$, $fra$body$fra$, 'e9bee3591acee5ac853141b34bf43a27'),
    ($fra$lockers$fra$, $fra$faq$fra$, '6475157db2fbb4c1c17928cb545ff995'),
    ($fra$lockers-til-hotel-spa-og-fitness$fra$, $fra$body$fra$, '3993fd7073746b5315cd3d99c8bdfb25'),
    ($fra$lockers-til-hotel-spa-og-fitness$fra$, $fra$faq$fra$, 'dda29b55defd353b86a899ae2e850182'),
    ($fra$lockers-til-kontor$fra$, $fra$body$fra$, '5c96f9942b56a79104140fe175c5de02'),
    ($fra$lockers-til-kontor$fra$, $fra$faq$fra$, 'c5a5afebccc1ba40db0806afa176d689'),
    ($fra$lockers-til-kontor$fra$, $fra$seo_description$fra$, '615639f5546c46b909687b8acdee3fd4'),
    ($fra$mobilskab$fra$, $fra$body$fra$, '86c0aa1bfe4ada3e754d3ea7f4e2d0c5'),
    ($fra$omklaedningsskabe$fra$, $fra$body$fra$, 'e70ba63a49b92e8a789eeded25eff2ef'),
    ($fra$omklaedningsskabe$fra$, $fra$faq$fra$, 'b3c90221e7f50c518ae03d4c2637a642'),
    ($fra$omklaedningsskabe-til-fitnesscentre$fra$, $fra$body$fra$, '62984d71fbe588bc51c272f871418549'),
    ($fra$omklaedningsskabe-til-fitnesscentre$fra$, $fra$faq$fra$, '6e822cc24f0780176fcb03448ea0bf63')
  ) AS v(slug, felt, md5) LOOP
    IF (SELECT md5(CASE r.felt WHEN 'body' THEN body WHEN 'seo_description' THEN seo_description WHEN 'faq' THEN faq::text WHEN 'highlights' THEN highlights::text END)
        FROM landing_web_2026_09_24 WHERE slug = r.slug) IS DISTINCT FROM r.md5 THEN
      RAISE EXCEPTION '%.% har ikke det ventede indhold efter rettelserne. Intet er ændret.', r.slug, r.felt;
    END IF;
  END LOOP;
END $do$;

COMMIT;
