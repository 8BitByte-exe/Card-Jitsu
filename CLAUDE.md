# Emberfrost Dojo

Single-page browser game served by GitHub Pages from the root of `main`.

## Layout
- `src/shell.html` markup and CSS; `src/ui.js` screens and match flow; `src/mp.js` TV host and phone play
- `src/rules.js` pure rules engine; `src/data.js` card table; `src/art.js`, `src/av.js` art, sound, attacks
- `vendor/` PeerJS 1.5.4 and qrcode-generator 2.0.4 (both MIT), inlined by the build
- `build.py` writes `index.html`. Never edit `index.html` directly. Run `node tests/rules.test.js` after rule changes.

## Decisions so far
- Card rules follow the original Card-Jitsu. Don't invent new rules unless asked.
- Art, characters, names and music are original. Don't copy Disney or Club Penguin assets.
- The TV page is the host and holds both hands; phones connect over WebRTC (PeerJS public broker) and only receive their own cards.
- A dropped player has 90 seconds to rejoin with the same name before forfeiting.
- Reloading the TV page ends the match.

## Checking changes
- TV views should fit from 960x540 to 1920x1080; phone match views from 320x568, including sideways (844x340).
