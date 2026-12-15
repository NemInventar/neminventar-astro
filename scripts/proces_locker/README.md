# Lockeren i "Fra skærm til byggeplads"

`src/components/ProcessSteps.astro` viser fire trin. Trin 1 (3D-filmen) og trin 2 (tegningen) er lavet af én model,
så teksten "Tegning til godkendelse og stykliste kommer fra samme model" passer. Trin 3 og 4 er prøveemnet og lågen fra
leverancen, og lockeren er tegnet i samme stil: perforerede låger, kodelås ved lukkekanten, hængsler i højre side og
skohylde forneden.

Alle mål er antaget til formålet (`WEB.LOCKER.001_kilder.json`). Det er ikke en sags produktionsgrundlag.

## Kør igen

```bash
# 1. model, STL pr. del, STEP, A3-tegning (PDF, da+en) og webarkene  (FreeCAD 1.1.x portable)
"C:/dev/freecad/FreeCAD_1.1.3-Windows-x86_64-py311/bin/freecadcmd.exe" scripts/proces_locker/locker_model.py
# 2. filmen: kontrolbilleder, derefter 8 s mp4 + plakat (Blender 4.5, ca. 20 min)
"C:/dev/blender/blender-4.5.16-windows-x64/blender.exe" -b -noaudio --python scripts/proces_locker/locker_film.py -- C:/tmp/proces_locker stills
"C:/dev/blender/blender-4.5.16-windows-x64/blender.exe" -b -noaudio --python scripts/proces_locker/locker_film.py -- C:/tmp/proces_locker final
# 3. tegningen til sitet (4:5-udsnit) og plakaten som JPG (systemets Python: pypdfium2 + Pillow)
python scripts/proces_locker/web_billeder.py
```

Udmappen er `C:/tmp/proces_locker` (`PL_OUT`). Kopiér derefter til `public/`:

| Fra | Til |
|---|---|
| `locker_3d.mp4` | `public/video/3d-model-locker.mp4` |
| `locker_3d.jpg` | `public/video/3d-model-locker.jpg` |
| `tegning-locker-da.jpg` | `public/billeder/proces/tegning-locker.jpg` |
| `tegning-locker-en.jpg` | `public/billeder/proces/tegning-locker-en.jpg` |

Modellen bruger FreeCAD-stakken i `99. Hjemmesider/Projektportal/scripts/freecad/` (`regler/lib.py`, `tegning/views.py`,
`tegning/sheet.py`; sti i `NI_FREECAD`). Hvor Windows' programkontrol blokerer FreeCADs `TechDraw`-, `Import`- eller
Pillow-DLL'er, projicerer scriptet med OpenCascades HLR i `Part`, og JPG'en laves i systemets Python.
