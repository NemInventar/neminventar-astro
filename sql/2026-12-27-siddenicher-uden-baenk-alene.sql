-- Joachim 27-12-2026: "bænken kun med lockers ... tag den også af neminventar.dk"
-- Teksten på /siddenicher-og-baenke/ linkede til bænken alene i designeren. Køres sammen med merge af claude/baenk-kun-med-lockers.
update landing_web_2026_09_24
set body = replace(body, '[en bænk med skuffer og hynde](https://designer.neminventar.dk/designer?p=baenk) eller ', ''),
    designer_eksempler = array_remove(designer_eksempler, 'baenk')
where slug = 'siddenicher-og-baenke';
