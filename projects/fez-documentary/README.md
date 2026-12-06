# How Fez Became a City Where the World Met

A procedurally generated 58-second vertical documentary (1080×1920, 30 fps, H.264 + AAC), with narration in Moroccan Darija.

```bash
python3 render.py                       # → out/fez_documentary.mp4 + out/fez_documentary.srt
python3 render.py --vo darija_vo.wav    # mix in a recorded Darija voice-over (auto-ducks the music)
python3 render.py --preview 6.8 28.5    # stills only, for checking frames
```

Requirements: Python 3 with numpy and Pillow (built with libraqm, for Arabic shaping), plus ffmpeg. The first run spends about 1 minute building the map rasters into `build/`. The full render takes about 15 minutes on 4 cores.

## Scenes and narration (record the voice-over to these timings)

| Time | Scene | Darija | English subtitle |
|---|---|---|---|
| 0.6–6.6 | 1 · World map → North Africa → Fez marker | فاس، كيفاش ولات مدينة تلاقى فيها العالم؟ | Fez... how did it become a city where the world met? |
| 7.6–14.6 | 2 · Parchment map: Oued Fes drawn in, Madinat Fas (789, east bank) | فآخر القرن الثامن، إدريس الأول بدا مستوطنة صغيرة على ضفة واد فاس | In the late 8th century, Idris I founded a small settlement on the Fez river. |
| 15.0–22.6 | 3 · al-Aliya (808, west bank), then links to Walila, Meknes, Taza, Tangier, Ceuta | ولدو إدريس الثاني وسّع المدينة، وردّها مركز سياسي ديال الدولة الإدريسية | His son Idris II expanded it into the political center of the Idrisid state. |
| 23.2–31.6 | 4 · Routes: Fez → Sijilmasa → Taghaza → Walata/Timbuktu; Tlemcen; Ceuta → Córdoba; Salé | الموقع ديالها كيربط الشمال بالجنوب، القوافل كتدوز من فاس لسجلماسة، ومن تما عبر الصحرا | Its position linked north and south: caravans ran from Fez to Sijilmasa, and across the Sahara. |
| 32.2–40.2 | 5 · Map dives into a 3D reconstruction of the medina; al-Qarawiyyin pinned | المدينة كبرات، جوامع، أسواق ودروب، وفي قلبها القرويين، اللي أسساتها فاطمة الفهرية عام ٨٥٩ | The city grew dense, and at its heart al-Qarawiyyin, founded by Fatima al-Fihri in 859. |
| 40.8–49.2 | 6 · Marinid era: timeline (789 → 1350) + madrasa blueprint drawing | مع المرينيين، فاس رجعات عاصمة، تبنات المدارس، وجاو ليها الطلبة والعلماء والتجار من بعيد | Under the Marinids Fez became a capital again; madrasas rose, and scholars and merchants came from afar. |
| 49.8–55.4 | 7 · Golden-hour aerial of the medina → pull back to Morocco, routes converge | فاس ما غزاتش العالم، ولكن العالم جا يتلاقى فيها | Fez did not conquer the world... but the world came to meet in Fez. |
| 55.4–58 | End title | فاس، مدينة تلاقى فيها العالم | Fez — A City Where the World Met |

## Accuracy notes

- Coastlines come from Natural Earth via `world-atlas` (10m/50m). No political borders are drawn, so modern borders never appear in medieval scenes.
- Relief is a synthetic height model built along the real ranges (Rif, Middle and High Atlas, Anti-Atlas, Tell/Saharan Atlas, Hoggar, Sierra Nevada). It is not a DEM.
- The Sebou and Niger are drawn as simplified courses. Oued Fes and the two foundation extents (Madinat Fas, 789, east bank; al-Aliya, 808, west bank) are schematic and labelled that way on screen.
- Routes follow documented corridors: the Sefrou–Ziz valley to Sijilmasa, Taghaza to Walata and Timbuktu, Taza to Tlemcen, the Strait to Córdoba, and Meknes to Salé. On screen they are marked "generalized from medieval sources".
- The 3D medina is labelled "artistic reconstruction". It contains no modern buildings.
- The Marinid madrasas (al-Attarine, 1323–25; Bou Inania, 1350–55) survive today. They are shown as an illustrative line drawing and labelled "surviving monuments".
- Dates used: Idris I 789; Idris II 808/809; al-Qarawiyyin 859; Marinid era 1248–1465; Fes el-Jdid 1276.

## Audio

The music bed and all sound effects are synthesized in `render.py`: a D-Hijaz drone, plucked motifs, whooshes on transitions, low hits on reveals, pen-scratch sounds while routes draw, chimes for gold highlights, and wind/city ambience. The Darija voice-over isn't generated. Pass a recording with `--vo` and it is mixed in with sidechain ducking.

`conv.js` rebuilds `assets/land-*.json` from the `world-atlas` npm package.
