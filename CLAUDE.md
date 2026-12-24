# Emberfrost Dojo

Single-page browser game served by GitHub Pages from the root of `main`.

## Layout
- `src/shell.html` markup and CSS; `src/ui.js` screens and match flow; `src/mp.js` TV host and phone play
- `src/rules.js` pure rules engine; `src/data.js` card table; `src/art.js`, `src/av.js` art, sound, attacks
- `assets/dojo.webp` background picture (16:9), loaded by relative path. Replace the file to swap art; no build needed
- `assets/title.webp` home screen title (transparent background), swapped the same way
- `assets/fight-music.mp3` looping music for the TV lobby and matches (the owner's own temp track), swapped the same way
- `vendor/` PeerJS 1.5.4 and qrcode-generator 2.0.4 (both MIT), inlined by the build
- `build.py` writes `index.html`. Never edit `index.html` directly. Run `node tests/rules.test.js` after rule changes.

## Decisions so far
- Card rules follow the original Card-Jitsu. Don't invent new rules unless asked.
- Art, characters, names and music are original. Don't copy Disney or Club Penguin assets.
- All penguins share one drawing (`fighterSVG(color)` in `src/art.js`); colour and an optional hat are the only differences. Both eyes are one white shape with tiny pupils that changes form per mood (no eyebrows); arms rest at the sides; closed eyes are black lines; head and body are one rounded-cone shape in one colour; eyes sit flat on a round-tipped closed beak the same orange as the feet, with a mouth line only when attacking, hit or winning, white belt; two-tone cel shading with light from the front; no tuft, tail, scarf or blush. Players pick from `PENGUINS`, two players never share a colour, and Sensei has his own, plus a black belt, a conical straw hat, a long white beard and fluffy white eyebrows (his only other differences).
- Hats live in the closet (`HATS` in `src/art.js`; add an entry with `name`, `top` and `draw` and it shows up everywhere). Any player can wear any hat, both can wear the same one, and Sensei's straw hat is his alone.
- The TV page is the host and holds both hands; phones connect over WebRTC (PeerJS public broker) and only receive their own cards.
- A dropped player has 90 seconds to rejoin with the same name before forfeiting.
- Reloading the TV page ends the match.

- The duel is one 1600x900 canvas scaled to fit any screen (`fitDuel()` in `src/ui.js`), so size things in it in px, not vw/vh. Upright phones get a 900-wide column.

## Checking changes
- TV views should fit from 960x540 to 1920x1080; phone match views from 320x568, including sideways (844x340).
