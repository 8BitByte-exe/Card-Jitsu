# Emberfrost Dojo

A card duelling game in the browser. Fire beats snow, snow beats water, water beats fire.

Play the computer, share one device, or put it on a TV and duel a friend, with each player's cards on their own phone. Scan the QR code on the TV to join. No accounts needed.

## Working on it

Edit the files in `src/`, then run:

    python3 build.py
    node tests/rules.test.js

`index.html` is generated, so don't edit it by hand. GitHub Pages serves it from the root of `main`.

The background is `assets/dojo.webp`. Replace that file with another 16:9 picture to change it. The title on the home screen is `assets/title.webp`. The music is `assets/fight-music.mp3`.
