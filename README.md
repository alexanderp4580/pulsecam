# PulseCam

PulseCam reads your pulse from your camera. It runs in the browser, and the video stays on your device.

**Open it: https://alexanderp4580.github.io/pulsecam/**

<img src="docs/start.png" alt="Start screen with red corner brackets and a red start button" width="240">

> PulseCam is an experiment, not a medical device. Do not use it for health decisions.

## Use it

1. Lean the phone on something and face a window or lamp.
2. Tap the red button and allow the camera.
3. Keep still while the squares fill. The number appears after about 15 seconds.

The screen uses icons for guidance:

| Icon | Meaning |
|---|---|
| Person | Put your face in the frame |
| Arrows left and right | Hold still |
| Sun, arrow up | Add light and keep still |
| Sun, arrow down | Reduce the light |
| Lock | Allow the camera in the browser settings |
| Crossed-out camera | No camera found |
| Triangle | The camera or the face finder did not start |

The first visit downloads about 18 MB, mostly the face finder.

## How it works

Each heartbeat changes the color of your skin by a small amount that a camera can measure.

1. MediaPipe Face Landmarker finds the face. It runs as WebAssembly.
2. The app averages the skin color of the forehead and of each cheek, on every frame.
3. The POS method combines red, green and blue into one pulse signal per region. This reduces the effect of light changes.
4. A filter keeps 45 to 180 beats per minute.
5. Two methods estimate the rate: the strongest frequency and the repeat time of the signal.

The app shows a number only when both methods agree, at least two skin regions show the same rhythm, and three estimates in a row are close. If not, it asks for better light or less movement.

## Accuracy

The app read the correct rate from test videos with a known artificial pulse of 58 and 96 beats per minute. It showed no number for a test video without a pulse. It has not been compared with a medical device or tested on a group of people.

Movement, low light, makeup, hair on the forehead and strong video compression can prevent a reading. The effect of skin tone on this app is not tested.

## Privacy

- The video is processed on your device. The app does not store or send it.
- The MediaPipe library tries to send usage metrics to Google. The published page has a content security policy that blocks requests to any other host.
- GitHub hosts the page and can log visits, as for any GitHub Pages site.

## Development

You need Node.js 24.

```sh
npm install
npm test
npm run dev
```

`npm run build` writes the site to `dist/`. The first build downloads the face model from Google and checks its SHA-256 hash.

Browsers allow the camera only on `localhost` or over HTTPS. To use a phone with `npm run serve`, put a certificate in `certs/cert.pem` and `certs/key.pem`.

`npm run publish-site` tests, builds and pushes the site to the `gh-pages` branch. It needs the GitHub CLI.

To check the full app without a person, make a video from a portrait photo that you may use. This needs FFmpeg.

```sh
node scripts/make-test-video.mjs photo.png test.mjpeg 72 0.01
node scripts/check-browser.mjs http://localhost:8446/ "$PWD/test.mjpeg" 20
```

The last two values of the first command are the pulse rate and its strength. `check-browser.mjs` uses the Chromium that Playwright installs, or the one in `CHROMIUM_PATH`.

## Credits

- [webcam-pulse-detector](https://github.com/thearn/webcam-pulse-detector) by Tristan Hearn and contributors (Apache 2.0) gave the idea for this project. PulseCam is new code and does not include its source.
- The POS method is from W. Wang, A. C. den Brinker, S. Stuijk and G. de Haan, "Algorithmic Principles of Remote PPG", *IEEE Transactions on Biomedical Engineering* 64(7), 1479–1491, 2017. [doi:10.1109/TBME.2016.2609282](https://doi.org/10.1109/TBME.2016.2609282)
- [MediaPipe](https://github.com/google-ai-edge/mediapipe) Tasks Vision and the Face Landmarker model by Google (Apache 2.0).
- [MiniBPM](https://github.com/breakfastquay/minibpm) by Particular Programs Ltd. (GPL) finds the tempo of music from its repeat time. That idea led to the second estimate here. PulseCam does not include its source.
- [Carbon icons](https://github.com/carbon-design-system/carbon) by IBM (Apache 2.0).
- [Chakra Petch](https://github.com/m4rc1e/Chakra-Petch) by the Chakra Petch Project Authors (SIL Open Font License 1.1).
- [Vite](https://vite.dev), [Vitest](https://vitest.dev), [TypeScript](https://www.typescriptlang.org) and [Playwright](https://playwright.dev) build and test the app.

The license texts are in [`public/licenses`](public/licenses) and [`public/fonts`](public/fonts). The build adds the MediaPipe license and notices to the site.
