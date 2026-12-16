# Running Math Studio locally

The course starts at the root of the local app. The separate reference artwork preview remains under `/studio/preview/`.

## Play

On macOS, double-click **Play-Math-Studio.command** in the checkout to build and open the standalone game in Safari. If you already installed dependencies, the equivalent command is `npm run play:mac`. Reopen **Math-Studio-Local.html** for future play. See the [README](README.md) for installation and troubleshooting.

### Server mode

Start with Node.js 24 or newer. Run `npm ci` from the project root on a fresh checkout.

Use the same browser profile and address as before so the game can find your learner ID. Close the existing development server before restarting it. Run `npm run dev` from the project folder for the Vite app and Node service. The default web port is 5173 and the API port is 3001. For a production build, run `npm run build`, then `npm start` and open [the course](http://127.0.0.1:3001/).

After editing the source, run `npm run build` again. The server reads course data directly from the project and saves progress in `.data/profiles`.

## What changed

- **Sound → Jukebox** lets you listen to all seven room themes, set music and effects separately, or mute them. The theme returns to the room when the dialog closes. Music and effects default to on. When the browser requires input, click Start or press a key to begin playback. Listen is a separate request for spoken text.
- **Tools → Report card** shows progress through all 84 questions. Each lesson has one main question and six more under **Try another problem** in review. Each solved question counts once. The six trophies still depend on pairs of main questions.
- Progress includes the current practice number. The server stores compact receipts to prevent duplicate credit when retrying a save. Existing profiles and main lesson IDs remain valid.
- The lesson strip shows the current stage and save state. The trophy case shows progress toward each trophy. A bookmark in the book and a title-screen label identify your current lesson.

## Standalone copy

Build with `node tools/offline.cjs Math-Studio-Local.html` after the production build. Open the HTML in a browser. It includes the curriculum, grading logic, music, pictures, icons and fonts. Keep this version for local play. The browser stores a separate learner record with local storage. Files moved to a different location or opened in a different browser may start a new record. If browser storage is blocked, progress lasts only until the page closes. The standalone edition never edits the Node profile files.

## Checks

- `npm test` runs the unit and server API suites. To use an in-process request transport on machines where listening on a port is unavailable, run `MATHSTUDIO_IN_PROCESS=1 npm test`.
- `node studio/tools/test_audio.cjs` checks audio levels and loop boundaries with FFmpeg.
- `npm run test:e2e` requires Playwright Chromium and a free port 4173. It uses isolated test profiles.
- The [audio guide](studio/docs/AUDIO.md) describes the editable score. The React app uses the Jukebox and its own application mixer settings. The simpler preview uses the Sound mixer described in that guide.
