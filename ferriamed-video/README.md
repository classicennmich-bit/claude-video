# FerriaMed MENA — "Why does hair loss happen?"

45 s · 1080×1920 · 30 fps · Saudi Arabic voice-over · Remotion + React Three Fiber.

## Run

```bash
npm install
npm run studio                 # preview / edit in Remotion Studio
npm run render                 # → out/ferriamed-hairloss.mp4
python3 tools/build_audio.py   # rebuild the audio stems (needs ffmpeg + numpy)
```

Use `--gl=angle` when rendering headless; it is already in the `render` script.

## Structure

| Path | What it is |
|------|------|
| `src/theme.ts` | Design tokens: palette, font and the scene timeline (seconds) |
| `src/anim.ts` | Shared easing, interpolation and floating helpers |
| `src/three/Character.tsx` | The single permanent character. Scenes change only his pose |
| `src/three/Anatomy.tsx` | Follicle (hair shaft, follicle sheath, bulb/root, dermal papilla, sebaceous gland), the layered scalp block and the DHT molecule |
| `src/three/Stage.tsx` | Shared lighting, camera rig and shadow catcher |
| `src/three/Label3D.tsx` | Billboard medical labels with leader lines |
| `src/ui/Kinetic.tsx` | Kinetic headline words and small notes. These are not subtitles |
| `src/scenes/S1…S6` | One component per sequence |
| `src/Film.tsx` | Scene sequencing, crossfades, vignette and the three audio layers |
| `public/brand/` | Supplied FerriaMed MENA logo, cut out to a transparent PNG without redrawing. `ferriamed-symbol.png` is the F mark |
| `public/audio/` | `vo_full.mp3` is the raw ElevenLabs take. `vo.wav`, `music.wav` and `sfx.wav` are the separate stems |
| `public/fonts/` | Poppins (OFL) |
| `tools/build_audio.py` | Places the VO lines on the timeline, then synthesises the original ambient score and the SFX, ducked under the voice |

## Timeline

| Scene | Seconds | Content |
|---|---|---|
| 01 The first signs | 0–6 | Miniature bedroom, mirror, falling strands, camera dives into the scalp |
| 02 Inside the scalp | 6–13 | Cross-section with labels for hair shaft, follicle and root (bulb) |
| 03 The role of DHT | 13–24 | Healthy follicle compared with a progressively miniaturised one, with DHT molecules. Marked "androgenetic hair loss · simplified illustration" |
| 04 Every case is different | 24–31 | Multiple causes, then an orbiting scalp map with illustrative density, follicle and hairline indicators |
| 05 The right approach | 31–38.5 | Consultation → Assessment → Treatment plan → Follow-up journey, the FerriaMed logo and a teal brand wipe |
| 06 Brand reveal | 38.5–45 | Elements converge, the logo is revealed, then the tagline and the CTA |

## Voice

- Voice: ElevenLabs "Fahad – Saudi Professional & Warm", model `eleven_v4`, script as briefed.
- Line split points live in `tools/build_audio.py`. If you change the scene times in `src/theme.ts`, update the `VO` table there as well.

## Compliance notes

- The film contains no statistics, success rates or guarantees.
- Scene 4 figures are labelled as illustrative and are not patient data.
- The DHT scene is explicitly scoped to androgenetic hair loss, and the voice-over states that hair loss has several causes.
- The logo pixels come from the supplied artwork, and only the background was removed.
