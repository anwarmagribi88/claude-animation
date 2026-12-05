# History of Mobile Processors — YouTube Short

Stickman toon style (egg head, stick limbs, thick outlines, cel shading, DOF blur, word-by-word captions).
1080x1920, 30 fps, ~51 s, with voiceover + music.

## Pipeline
1. `python3 tools/audio.py` — Piper TTS narration (voice in `voice/`, model file is gitignored) + synthesized music bed, whooshes, ducking.
   Writes `audio/mix.wav` and `src/timing.json` (scene lengths + caption word times). Edit `SCRIPT` here to change narration.
2. `node tools/render.mjs out/mobile_processors_short.mp4` — renders `src/main.js` (Three.js) in headless Chromium, frame by frame, muxes audio.
   Stills for preview: `node tools/render.mjs out/sheet 4 11 20.5`.

## Scenes
1970s brick phone · 1990s ARM chip · 2000s flip phone · 2007 touchscreen · 2010s core wars · today's AI chip · outro lineup.

---

# He Survived Hiroshima, Then Took the Train Home — YouTube Short (Tsutomu Yamaguchi)
1080x1920, 30 fps, 57 s. `out/hiroshima_to_nagasaki_short.mp4`, with upload-ready phrase captions in `out/yamaguchi_captions.srt`.
Same toon-stickman style, plus a shared `src/toon.js` (bandages, hard hat, fedora, mustache, mouth expressions).

1. `python3 tools/audio_yamaguchi.py` — Kokoro TTS (voice `am_michael`), synthesized somber score and sfx cued to specific words.
   Writes `audio/yamaguchi_mix.wav`, `src/yamaguchi.timing.json`, `out/yamaguchi_captions.srt`. Edit `SCRIPT` to change narration.
   Needs `kokoro-v1.0.onnx` + `voices-v1.0.bin` in `voice/` (or `KOKORO_DIR`), from the kokoro-onnx `model-files-v1.0` GitHub release (gitignored).
2. `PAGE=yamaguchi.html AUDIO=audio/yamaguchi_mix.wav node tools/render.mjs out/hiroshima_to_nagasaki_short.mp4` (~45 min on CPU).
   Stills: `PAGE=yamaguchi.html node tools/render.mjs out/still 12 24 40`.

Scenes: hook · Hiroshima · first blast · survived · the train · "Nagasaki." · boss disbelief · second flash · aftermath · paper cranes/memorial.

---

# The London Beer Flood (1814) — YouTube Short
1080x1920, 30 fps, 54.5 s. `out/london_beer_flood_short.mp4` + `out/beer_captions.srt`. User-supplied narration, animated with the same toon style
(new: top hat, nightcap, judge's wig, big-bellied owner). Comedic oompah score that drops to a quiet pad for the casualties line.

1. `python3 tools/audio_beer.py` — narration, score, sfx cued to words -> `audio/beer_mix.wav`, `src/beer.timing.json`.
2. `PAGE=beer.html AUDIO=audio/beer_mix.wav node tools/render.mjs out/london_beer_flood_short.mp4`

---

# Operation Mincemeat (1943) — YouTube Short
1080x1920, 30 fps, 53 s. `out/operation_mincemeat_short.mp4` + `out/mincemeat_captions.srt`. User-supplied narration; tense pizzicato spy score;
dynamic wall map (fake invasion arrow, German troops redirected, real target).

1. `python3 tools/audio_mincemeat.py` -> `audio/mincemeat_mix.wav`, `src/mincemeat.timing.json`.
2. `PAGE=mincemeat.html AUDIO=audio/mincemeat_mix.wav node tools/render.mjs out/operation_mincemeat_short.mp4`

---

# The Antikythera Mechanism — YouTube Short
1080x1920, 30 fps, 64.5 s. `out/antikythera_mechanism_short.mp4` + `out/antikythera_captions.srt`.
Uses the **supplied narration** (`audio/source/antikythera_narration.mp3`, untouched); word timing is derived from its speech segments
(silence detection + weighted spread + snap to energy dips), with a mysterious score and sfx cued to words underneath.

1. `python3 tools/audio_antikythera.py` -> `audio/antikythera_mix.wav`, `src/antikythera.timing.json`, `out/antikythera_captions.srt`.
2. `PAGE=antikythera.html AUDIO=audio/antikythera_mix.wav node tools/render.mjs out/antikythera_mechanism_short.mp4`

---

# The Cadaver Synod (897 AD) — YouTube Short
1080x1920, 30 fps, 54.2 s. `out/cadaver_synod_short.mp4` + `out/cadaver_captions.srt`.
Uses the **supplied narration** (`audio/source/cadaver_synod_narration.mp3`, untouched); word timing from its speech segments; gothic organ score + sfx cued to words.

1. `python3 tools/audio_cadaver.py` -> `audio/cadaver_mix.wav`, `src/cadaver.timing.json`, `out/cadaver_captions.srt`.
2. `PAGE=cadaver.html AUDIO=audio/cadaver_mix.wav node tools/render.mjs out/cadaver_synod_short.mp4`

---

# Stanislav Petrov — The Man Who Stopped Nuclear War (1983) — YouTube Short
1080x1920, 30 fps, 69 s. `out/stanislav_petrov_short.mp4` + `out/petrov_captions.srt`.
Uses the **supplied narration** (`audio/source/petrov_narration.mp3`, untouched); word timing from its speech segments; tense score that turns hopeful once the world is saved, plus sfx cued to words.

1. `python3 tools/audio_petrov.py` -> `audio/petrov_mix.wav`, `src/petrov.timing.json`, `out/petrov_captions.srt`.
2. `PAGE=petrov.html AUDIO=audio/petrov_mix.wav node tools/render.mjs out/stanislav_petrov_short.mp4`

---

# The Ghost Army (WWII) — YouTube Short
1080x1920, 30 fps, 68.6 s. `out/ghost_army_short.mp4` + `out/ghostarmy_captions.srt`.
Uses the **supplied narration** (`audio/source/ghost_army_narration.mp3`, untouched); word timing from its speech segments; playful marching score + sfx (pump, radio beeps, speaker blasts, vault slam) cued to words.

1. `python3 tools/audio_ghostarmy.py` -> `audio/ghostarmy_mix.wav`, `src/ghostarmy.timing.json`, `out/ghostarmy_captions.srt`.
2. `PAGE=ghostarmy.html AUDIO=audio/ghostarmy_mix.wav node tools/render.mjs out/ghost_army_short.mp4`
