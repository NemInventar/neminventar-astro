-- Teksterne til marketingplanens rettelser på neminventar.dk (nr. 5, 14, 15 og 21 og ét billede). IKKE KØRT, da filen blev skrevet.
-- 24 UPDATE, hver på én tekst. Den gamle tekst står i WHERE: er den ændret siden 30-12-2026, ændrer sætningen 0 rækker, og
-- den nyere tekst bliver stående. Hver UPDATE skal ændre 1 række. Kør filen FØR branchen merges, så bygger udgivelsen med de
-- nye tekster (ellers kommer de med nattens build kl. 04). Tilbage igen: 2026-12-30-marketingplan-tekster-rollback.sql.
-- Tjek bagefter: python scripts/engelsk_status.py (de engelske fingeraftryk i branchen er sat til de nye tekster).

BEGIN;

-- 1. /garderober/ · faq (planens nr. 5)
UPDATE landing_web_2026_09_24 SET faq = (SELECT jsonb_agg(CASE WHEN e = $ni${"a": "Bunden kan gøres dybere end resten af modulet og få en skorist, så skoene drypper af over risten. Træet er olieret, så en flade, der er blevet slidt, kan friskes op på stedet.", "q": "Hvordan undgår vi, at våde sko og støvler skader garderoben?"}$ni$::jsonb THEN $ni${"a": "Bunden kan gøres dybere end resten af modulet og få en skorist, så skoene drypper af over risten. Vælger I olieret krydsfiner, kan en slidt flade slibes og få olie igen.", "q": "Hvordan undgår vi, at våde sko og støvler skader garderoben?"}$ni$::jsonb ELSE e END ORDER BY n) FROM jsonb_array_elements(faq) WITH ORDINALITY x(e, n)), updated_at = now()
WHERE slug = 'garderober' AND faq @> $ni$[{"a": "Bunden kan gøres dybere end resten af modulet og få en skorist, så skoene drypper af over risten. Træet er olieret, så en flade, der er blevet slidt, kan friskes op på stedet.", "q": "Hvordan undgår vi, at våde sko og støvler skader garderoben?"}]$ni$::jsonb;

-- 2. /lockers-til-arkitekter/ · lead (planens nr. 14)
UPDATE landing_web_2026_09_24 SET lead = $ni$Byg lockerne i vores 3D-designer, og hent IFC-objektet til Revit og ArchiCAD med det samme. Prisen til budgettet står ved siden af, og beskrivelsesteksten til udbuddet får I på mail. Teksten nævner vores lockers som referenceprodukt med "eller tilsvarende".$ni$, updated_at = now()
WHERE slug = 'lockers-til-arkitekter' AND lead = $ni$Byg lockerne i vores designer, og hent en beskrivelsestekst til udbuddet, et IFC-objekt til Revit og ArchiCAD og en pris til budgettet for konfigurationen. Teksten nævner vores lockers som referenceprodukt med "eller tilsvarende".$ni$;

-- 3. /lockers-til-arkitekter/ · seo_description (planens nr. 14)
UPDATE landing_web_2026_09_24 SET seo_description = $ni$Byg lockers i vores 3D-designer. Hent IFC til Revit og ArchiCAD, se prisen til budgettet, og få beskrivelsesteksten til udbuddet på mail.$ni$, updated_at = now()
WHERE slug = 'lockers-til-arkitekter' AND seo_description = $ni$Byg lockers i vores designer, og hent beskrivelsestekst til udbuddet, IFC til Revit og ArchiCAD og pris til budgettet for præcis denne konfiguration.$ni$;

-- 4. /lockers-til-arkitekter/ · body (planens nr. 14)
UPDATE landing_web_2026_09_24 SET body = replace(body, $ni$Under prisen står der "Til arkitekter", og dér henter I beskrivelsestekst, IFC-objekt og pris til budgettet med de mål og valg, I har foretaget.$ni$, $ni$Under prisen står der "Til arkitekter". Dér henter I IFC-objektet og ser prisen til budgettet, og beskrivelsesteksten får I på mail, alt sammen med de mål og valg, I har foretaget.$ni$), updated_at = now()
WHERE slug = 'lockers-til-arkitekter' AND strpos(body, $ni$Under prisen står der "Til arkitekter", og dér henter I beskrivelsestekst, IFC-objekt og pris til budgettet med de mål og valg, I har foretaget.$ni$) > 0;

-- 5. /lockers-til-arkitekter/ · body (planens nr. 14)
UPDATE landing_web_2026_09_24 SET body = replace(body, $ni$Prisen til budgettet står på arket sammen med beskrivelsen, og arket kan gemmes som PDF og bruges som datablad.$ni$, $ni$Prisen til budgettet står på arket. Når beskrivelsesteksten er sendt til jer, kan arket også gemmes som PDF og bruges som datablad.$ni$), updated_at = now()
WHERE slug = 'lockers-til-arkitekter' AND strpos(body, $ni$Prisen til budgettet står på arket sammen med beskrivelsen, og arket kan gemmes som PDF og bruges som datablad.$ni$) > 0;

-- 6. /lockers-til-arkitekter/ · body (planens nr. 14)
UPDATE landing_web_2026_09_24 SET body = replace(body, $ni$hvis I vil ændre mål eller lås og hente teksten selv.$ni$, $ni$hvis I vil ændre mål eller lås og få teksten på mail.$ni$), updated_at = now()
WHERE slug = 'lockers-til-arkitekter' AND strpos(body, $ni$hvis I vil ændre mål eller lås og hente teksten selv.$ni$) > 0;

-- 7. /lockers-til-arkitekter/ · faq (planens nr. 14)
UPDATE landing_web_2026_09_24 SET faq = (SELECT jsonb_agg(CASE WHEN e = $ni${"a": "Nem Inventar laver lockers i krydsfiner og kompaktlaminat efter arkitektens beskrivelse og producerer dem i vores egenproduktion. I [designeren](https://designer.neminventar.dk/designer?p=locker) henter I et IFC-objekt og en beskrivelsestekst for den konfiguration, I har bygget. Til Mørkhøj Skole leverer vi 342 lockers med kodelås og skohylder.", "q": "Hvilke producenter kan levere lockers i krydsfiner efter beskrivelse og en IFC-model?"}$ni$::jsonb THEN $ni${"a": "Nem Inventar laver lockers i krydsfiner og kompaktlaminat efter arkitektens beskrivelse og producerer dem i vores egenproduktion. I [designeren](https://designer.neminventar.dk/designer?p=locker) henter I et IFC-objekt for den konfiguration, I har bygget, og beskrivelsesteksten får I på mail. Til Mørkhøj Skole leverer vi 342 lockers med kodelås og skohylder.", "q": "Hvilke producenter kan levere lockers i krydsfiner efter beskrivelse og en IFC-model?"}$ni$::jsonb ELSE e END ORDER BY n) FROM jsonb_array_elements(faq) WITH ORDINALITY x(e, n)), updated_at = now()
WHERE slug = 'lockers-til-arkitekter' AND faq @> $ni$[{"a": "Nem Inventar laver lockers i krydsfiner og kompaktlaminat efter arkitektens beskrivelse og producerer dem i vores egenproduktion. I [designeren](https://designer.neminventar.dk/designer?p=locker) henter I et IFC-objekt og en beskrivelsestekst for den konfiguration, I har bygget. Til Mørkhøj Skole leverer vi 342 lockers med kodelås og skohylder.", "q": "Hvilke producenter kan levere lockers i krydsfiner efter beskrivelse og en IFC-model?"}]$ni$::jsonb;

-- 8. /inventar-til-faglokaler/ · seo_title (planens nr. 15)
UPDATE landing_web_2026_09_24 SET seo_title = $ni$Indretning af faglokaler: inventar på mål | Nem Inventar$ni$, updated_at = now()
WHERE slug = 'inventar-til-faglokaler' AND seo_title = $ni$Inventar til faglokaler og værksteder | Nem Inventar$ni$;

-- 9. /inventar-til-faglokaler/ · h1 (planens nr. 15)
UPDATE landing_web_2026_09_24 SET h1 = $ni$Indretning af faglokaler med inventar på mål$ni$, updated_at = now()
WHERE slug = 'inventar-til-faglokaler' AND h1 = $ni$Inventar til faglokaler og værksteder$ni$;

-- 10. /inventar-til-faglokaler/ · seo_description (planens nr. 15)
UPDATE landing_web_2026_09_24 SET seo_description = $ni$Indretning af faglokaler: bordplader valgt efter det, der bliver spildt i faget, og skabe, der gør oprydningen hurtig. Tegnet i 3D efter lokalet.$ni$, updated_at = now()
WHERE slug = 'inventar-til-faglokaler' AND seo_description = $ni$Inventar til faglokaler og værksteder: bordplader valgt efter det, der bliver spildt i faget, og opbevaring, der gør oprydningen hurtig.$ni$;

-- 11. /siddenicher-og-baenke/ · seo_title (planens nr. 21)
UPDATE landing_web_2026_09_24 SET seo_title = $ni$Siddenicher til skoler, og lockers med bænk | Nem Inventar$ni$, updated_at = now()
WHERE slug = 'siddenicher-og-baenke' AND seo_title = $ni$Siddenicher og bænke til skoler | Nem Inventar$ni$;

-- 12. /siddenicher-og-baenke/ · seo_description (planens nr. 21)
UPDATE landing_web_2026_09_24 SET seo_description = $ni$Polstrede siddenicher bygget ind i skoler og fællesarealer, og lockers med bænk, hvor man kan sætte sig og tage sko på.$ni$, updated_at = now()
WHERE slug = 'siddenicher-og-baenke' AND seo_description = $ni$Polstrede siddenicher, bænke og siddepladser bygget ind som fast inventar i skoler og fællesarealer, med stof og træ valgt efter brugen.$ni$;

-- 13. /siddenicher-og-baenke/ · h1 (planens nr. 21)
UPDATE landing_web_2026_09_24 SET h1 = $ni$Siddenicher til skoler, og bænke bygget sammen med lockers$ni$, updated_at = now()
WHERE slug = 'siddenicher-og-baenke' AND h1 = $ni$Siddenicher og bænke til skoler og fællesarealer$ni$;

-- 14. /siddenicher-og-baenke/ · lead (planens nr. 21)
UPDATE landing_web_2026_09_24 SET lead = $ni$En siddeniche giver et sted at sidde lidt for sig selv i et åbent rum. Bænken bygger vi sammen med lockers, så der er et sted at sidde, mens skoene kommer af.$ni$, updated_at = now()
WHERE slug = 'siddenicher-og-baenke' AND lead = $ni$En siddeniche giver et sted at sidde lidt for sig selv i et åbent rum, og en bænk i garderoben giver et sted at sidde, mens skoene kommer af.$ni$;

-- 15. /siddenicher-og-baenke/ · body (planens nr. 21)
UPDATE landing_web_2026_09_24 SET body = replace(body, $ni$Vi bygger siddenicher og bænke som fast inventar til skoler og fællesarealer.$ni$, $ni$Vi bygger siddenicher som fast inventar til skoler og fællesarealer, og bænke bygger vi sammen med [lockers](/lockers).$ni$), updated_at = now()
WHERE slug = 'siddenicher-og-baenke' AND strpos(body, $ni$Vi bygger siddenicher og bænke som fast inventar til skoler og fællesarealer.$ni$) > 0;

-- 16. /siddenicher-og-baenke/ · body (planens nr. 21)
UPDATE landing_web_2026_09_24 SET body = replace(body, $ni$## Bænke i massivt træ eller krydsfiner$ni$, $ni$## Bænken bygges sammen med lockerne$ni$), updated_at = now()
WHERE slug = 'siddenicher-og-baenke' AND strpos(body, $ni$## Bænke i massivt træ eller krydsfiner$ni$) > 0;

-- 17. /siddenicher-og-baenke/ · body (planens nr. 21)
UPDATE landing_web_2026_09_24 SET body = replace(body, $ni$En bænk i en omklædning får vådt badetøj og tunge tasker. Massiv fyr kan tage det, for træet er det samme hele vejen igennem, så mærker kan slibes væk og olien lægges på igen. I Sundby Idrætspark sætter vi 150 meter bænke i massiv fyr op, bænke langs væggene og fritstående bænke midt i rummene. Læs mere om [omklædning](/omklaedning).$ni$, $ni$Bænken kan sidde foran lågerne med plads til sko under sædet, eller den kan stå mellem to lockerskabe. Så kan man sætte sig og tage sko på ved sit eget rum. I vores 3D-designer kan I bygge [lockers med bænk](https://designer.neminventar.dk/designer?p=locker&t=eyJzb2trZWwiOiJiYWVuayIsImgiOjYwfQ) og se prisen plus moms. Læs mere om [omklædning](/omklaedning).$ni$), updated_at = now()
WHERE slug = 'siddenicher-og-baenke' AND strpos(body, $ni$En bænk i en omklædning får vådt badetøj og tunge tasker. Massiv fyr kan tage det, for træet er det samme hele vejen igennem, så mærker kan slibes væk og olien lægges på igen. I Sundby Idrætspark sætter vi 150 meter bænke i massiv fyr op, bænke langs væggene og fritstående bænke midt i rummene. Læs mere om [omklædning](/omklaedning).$ni$) > 0;

-- 18. /siddenicher-og-baenke/ · body (planens nr. 21)
UPDATE landing_web_2026_09_24 SET body = replace(body, ($ni$En bænk med ryg og knagerække kan bygges som ét element langs væggen. Knagerne sidder i en skinne af stål, der er bygget ind i ryggen, så de ikke kan skrues løs.$ni$ || chr(10) || $ni$$ni$ || chr(10) || $ni$## Siddepladsen kan bygges$ni$), $ni$## Siddepladsen kan bygges$ni$), updated_at = now()
WHERE slug = 'siddenicher-og-baenke' AND strpos(body, ($ni$En bænk med ryg og knagerække kan bygges som ét element langs væggen. Knagerne sidder i en skinne af stål, der er bygget ind i ryggen, så de ikke kan skrues løs.$ni$ || chr(10) || $ni$$ni$ || chr(10) || $ni$## Siddepladsen kan bygges$ni$)) > 0;

-- 19. /siddenicher-og-baenke/ · body (planens nr. 21)
UPDATE landing_web_2026_09_24 SET body = replace(body, $ni$I vores 3D-designer kan I bygge [en garderobevæg med bænken mellem to skabe]$ni$, $ni$I designeren kan I også bygge [en garderobevæg med bænken mellem to skabe]$ni$), updated_at = now()
WHERE slug = 'siddenicher-og-baenke' AND strpos(body, $ni$I vores 3D-designer kan I bygge [en garderobevæg med bænken mellem to skabe]$ni$) > 0;

-- 20. /siddenicher-og-baenke/ · highlights (planens nr. 21)
UPDATE landing_web_2026_09_24 SET highlights = (SELECT jsonb_agg(CASE WHEN e = $ni${"k": "Bænke i omklædning", "v": "Massiv fyr, der kan slibes op"}$ni$::jsonb THEN $ni${"k": "Bænk", "v": "Bygget sammen med lockers"}$ni$::jsonb ELSE e END ORDER BY n) FROM jsonb_array_elements(highlights) WITH ORDINALITY x(e, n)), updated_at = now()
WHERE slug = 'siddenicher-og-baenke' AND highlights @> $ni$[{"k": "Bænke i omklædning", "v": "Massiv fyr, der kan slibes op"}]$ni$::jsonb;

-- 21. /siddenicher-og-baenke/ · highlights (planens nr. 21)
UPDATE landing_web_2026_09_24 SET highlights = (SELECT jsonb_agg(e ORDER BY n) FROM jsonb_array_elements(highlights) WITH ORDINALITY x(e, n) WHERE e <> $ni${"k": "Knagerække", "v": "Bygget ind i bænkens ryg"}$ni$::jsonb), updated_at = now()
WHERE slug = 'siddenicher-og-baenke' AND highlights @> $ni$[{"k": "Knagerække", "v": "Bygget ind i bænkens ryg"}]$ni$::jsonb;

-- 22. /siddenicher-og-baenke/ · faq (planens nr. 21)
UPDATE landing_web_2026_09_24 SET faq = (SELECT jsonb_agg(CASE WHEN e = $ni${"a": "Massiv fyr til bænke, der står for sig selv og får vand og hårdt brug, fordi mærker kan slibes væk. Krydsfiner, når bænken er en del af et møbel, fx oven på en række skohylder eller mellem to skabe.", "q": "Hvilket træ bruger I til bænke?"}$ni$::jsonb THEN $ni${"a": "Ja. Bænken bygger vi i krydsfiner sammen med lockerne, på mål til jeres væg. Den kan sidde foran lågerne med plads til sko under sædet eller stå mellem to lockerskabe.", "q": "Kan vi få en bænk sammen med vores lockers?"}$ni$::jsonb ELSE e END ORDER BY n) FROM jsonb_array_elements(faq) WITH ORDINALITY x(e, n)), updated_at = now()
WHERE slug = 'siddenicher-og-baenke' AND faq @> $ni$[{"a": "Massiv fyr til bænke, der står for sig selv og får vand og hårdt brug, fordi mærker kan slibes væk. Krydsfiner, når bænken er en del af et møbel, fx oven på en række skohylder eller mellem to skabe.", "q": "Hvilket træ bruger I til bænke?"}]$ni$::jsonb;

-- 23. /siddenicher-og-baenke/ · faq (planens nr. 21)
UPDATE landing_web_2026_09_24 SET faq = (SELECT jsonb_agg(CASE WHEN e = $ni${"a": "Olieret træ kan friskes op med olie dér, hvor det er slidt, uden at hele bænken skal slibes ned. På en bænk i massiv fyr kan mærker slibes væk, før der olieres.", "q": "Hvordan vedligeholdes bænkene?"}$ni$::jsonb THEN $ni${"a": "Olieret træ kan friskes op med olie dér, hvor det er slidt, uden at hele bænken skal slibes ned.", "q": "Hvordan vedligeholdes bænkene?"}$ni$::jsonb ELSE e END ORDER BY n) FROM jsonb_array_elements(faq) WITH ORDINALITY x(e, n)), updated_at = now()
WHERE slug = 'siddenicher-og-baenke' AND faq @> $ni$[{"a": "Olieret træ kan friskes op med olie dér, hvor det er slidt, uden at hele bænken skal slibes ned. På en bænk i massiv fyr kan mærker slibes væk, før der olieres.", "q": "Hvordan vedligeholdes bænkene?"}]$ni$::jsonb;

-- 24. /inventar-til-idraetshaller/ · images (billedet af en bænk alene)
UPDATE landing_web_2026_09_24 SET images = (SELECT jsonb_agg(e ORDER BY n) FROM jsonb_array_elements(images) WITH ORDINALITY x(e, n) WHERE e <> $ni${"alt": "Omklædningsrum med lange bænke i massiv fyr og knagerække med hylde", "src": "https://guhbrpektblabndqttgp.supabase.co/storage/v1/object/public/quote-renders/42adeb65-7bc0-46eb-96f3-29d8bdbaef3f/9bbf66ed-64d6-475c-836b-27881626198f_1796505337009.jpg", "kind": "visualisering", "afsnit": 2, "caption": "Bænke i massiv fyr"}$ni$::jsonb), updated_at = now()
WHERE slug = 'inventar-til-idraetshaller' AND images @> $ni$[{"alt": "Omklædningsrum med lange bænke i massiv fyr og knagerække med hylde", "src": "https://guhbrpektblabndqttgp.supabase.co/storage/v1/object/public/quote-renders/42adeb65-7bc0-46eb-96f3-29d8bdbaef3f/9bbf66ed-64d6-475c-836b-27881626198f_1796505337009.jpg", "kind": "visualisering", "afsnit": 2, "caption": "Bænke i massiv fyr"}]$ni$::jsonb;

COMMIT;
