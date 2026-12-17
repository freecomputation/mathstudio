# Math Studio • Antigravity handoff

## Start the local game

Open the project containing `package.json` with the package name `mathstudio-app`. Inspect the working tree and preserve local changes, including untracked app files. The game runs at the root route. Use [LOCAL-GAME.md](LOCAL-GAME.md) for start commands and save locations.

1. For offline play on a Mac, use `./Play-Math-Studio.command`. For server-backed play, run `npm run dev` and use the same browser profile and address as the learner used before. The production build runs with `npm start`.
2. Choose **Sound → Jukebox**. Play a track, set the two levels, then close the window. Check that the current room’s theme returns.
3. Choose **Lessons → Fun with Fractions**. Split the whole into five equal pieces, mark the first and last, and check the bar. Select an incorrect answer in practice, request a hint, enlarge the diagram and retry.
4. Open the review, choose **Try another problem** and reload. Resume the same variation. Check **Tools → Report card** for the new credit. Complete the main Tenths problem to earn the Cherry Pie once.

The app includes twelve lessons, seven problems per lesson, four teaching rooms, six trophies and seven original themes. The preview under [studio/preview](studio/preview/index.html) remains an art reference. Its demo progress is separate. Keep future features in the React app.

## Map of the game

| Area | Files | Contract |
| --- | --- | --- |
| Screens | [App.tsx](src/App.tsx), [LessonScene.tsx](src/components/LessonScene.tsx) | Keep the title screen, book, lesson and cabinet distinct. Focus the new question after a transition. Announce feedback once. |
| Art | [Manifest](studio/manifest.json), [art direction](studio/docs/ART.md), [manifest helper](src/lib/manifest.ts) | Keep the room, professor, live math and controls on separate layers. Keep sheet dimensions and crop coordinates consistent. |
| Course | [Curriculum](server/curriculum.ts), [math model](shared/mathModel.ts), [types](shared/types.ts) | Generate the figure, answer choices, grading rule and explanation from the same quantities. Retain stable lesson, activity, choice and trophy IDs. |
| Saves | [API](server/app.ts), [store](server/store.ts), [client](src/lib/api.ts) | Keep the old profile format readable. Preserve a pending attempt ID when retrying a write. |
| Sound | [Entry point](src/main.tsx), [audio adapter](src/lib/audio.ts), [Jukebox](src/components/Jukebox.tsx), [score guide](studio/docs/AUDIO.md) | Use the shared player and route all game cues through the audio adapter. |
| Progress | [StudyCard.tsx](src/components/StudyCard.tsx) | Count each solved activity once. Keep trophy rules tied to the main pair. |
| Offline | [Builder](tools/offline.cjs), [local transport](tools/backend.cjs) | Package the same curriculum and API handler. The HTML includes the grader and stores separate browser progress. Keep it for offline use. |

## Puzzle Fair

The [fair scene](src/fair/FairScene.tsx) uses the existing fairground, professor, prize atlas and arcade score. The title screen and File menu enter the fair. Use [the fair controller](src/fair/useFair.ts) to switch booths, check answers and route sound effects. Preserve the 12 stable puzzle slots in each booth. IDs 0–11 belong to Target Toss, 12–23 to Pie Shop and 24–35 to Mirror Magic.

Each [board](src/fair/types.ts) replays its own moves. A number records a tile or operation in Target Toss, a slice denominator in Pie Shop or a toggled cell in Mirror Magic. Undo removes one entry. Check validates and grades the complete history. [Fair progress](src/fair/progress.ts) stores drafts and verified wins in the browser under `mathstudio.fair.1:<profileId>` in both launch modes. The lesson service is unchanged. Keep the lesson bookmark intact when entering the fair. Only clear both records after a confirmed reset succeeds.

For a smoke test, open Pie Shop puzzle 1. Take one quarter, reload, choose Puzzle Fair and Resume, add another quarter and select Check. Replay for the same star count. Verify that Cancel in the reset dialog leaves both saves intact. Use a test profile to verify a complete reset. Check the Daily Triple after a local date change. An already solved puzzle must be played again to count on a new day. Test that the ribbon case awards a ribbon at 12 distinct stars per booth.

## Extending the course

Use the existing book order and room assignments. Teach with a worked example before asking an independent question. Derive each practice diagram using the [diagram library](studio/ui/diagrams/README.md). Check that the figure description, answer and explanation all refer to the same numbers. Keep the professor clear of the answers. Use the teaching, thinking, guiding and celebrating poses for distinct states.

For a new lesson, add one primary activity and six varied problems. Extend the catalog, revision data and rule lookup together. Maintain the existing variation ID pattern used by the report card. If the number of practice questions changes, update its denominators, readout and completion tests. A repeat visit must never remove earned credit. Persist the practice step, current stage and any guided marks. Offer an explicit retry on a failed save. Reset the learner only through the confirmed reset action.

The guided fifths exercise accepts exactly ten of the 32 possible subsets. Preserve nonadjacent selections and keyboard activation. A third mark disables the check until the learner returns to two marks. The exercise leads to independent practice. Count progress and grant trophies only after a confirmed answer.

The server grades attempts submitted with a revision and unique attempt ID. Retain deduplication for network retries. Keep the learner directory `.data/profiles` private. Use fresh temporary profiles in tests. The application and reference preview use separate preferences.

## Sound and accessibility

Keep music and effects enabled by default. Try the title theme on load and retry on the first gesture when autoplay is blocked. Respect saved mute and volume preferences. Use `setRoom` when the location changes and `playCue` for actions. Leave the theme running within a room. Keep the tab pause, mixer preferences, reduced-motion styling, speech ducking and written fallback intact. Cue a correct response or a newly earned trophy once per confirmed answer. A network failure should prompt a save retry.

Keep the seven room MP3s and effects bank under [studio/preview/audio](studio/preview/audio/). When editing the score or instruments, follow the [audio guide](studio/docs/AUDIO.md) to render the bank and test it. Preserve the import order in the entry point. Check the browser build, the Node server’s MP3 response and the standalone file after asset changes. Retain the [Caveat license](studio/ui/type/chalk/OFL.txt).

### Glove cursor

The [approved glove](studio/reference/Approved-Glove.png) is the master for each pose. Keep the original PNG unchanged. Run `node studio/tools/render_glove.cjs` to regenerate the [64 px and Retina 128 px frames](studio/ui/cursors/). Each uses the same fingertip at (5, 5) in [glove.css](studio/preview/glove.css). The app and art previews share [glove.js](studio/preview/glove.js). Preload the four images before hiding the native cursor. Keep one click-through glove above the active game or modal dialog. Never switch the native cursor URL on hover or press. Only primary mouse presses trigger the tap. Check short clicks, held presses, lost focus, dialogs, reduced motion, mute and effects at zero in the offline build.

Apply hover and press effects to buttons only. A CSS filter or transform on the dialog shifts the fixed glove and can clip it. In [the cursor test](tests/e2e/glove.spec.ts), compare the fingertip with the mouse coordinates on Reset and Cancel, including while the mouse button is down.

## Verification before handoff

Run these from the project root with the installed dependencies and a Node version that can run the project’s TypeScript directly.

```sh
npm test
npm run build
node tests/served-files.cjs
node studio/tools/test_audio.cjs
node tools/offline.cjs Math-Studio-Local.html
node tests/offline.cjs Math-Studio-Local.html
npm run test:e2e
```

The audio check uses FFmpeg. Browser tests require Playwright Chromium and a free test port. If local port binding is blocked, use `MATHSTUDIO_IN_PROCESS=1 npm test` for API tests and report live browser coverage separately.

- Verify a wrong answer, hint, correct retry, duplicate submission, failed save, reload and saved variation.
- Inspect 320 × 568, 844 × 390 and a desktop viewport. Keep the full lesson usable with 44-pixel answer controls, keyboard focus, readable feedback and an enlarged figure.
- Try all seven themes, silent music with effects, silent effects with music, mute and speech fallback. Change tabs and confirm that music resumes only when appropriate.
- Confirm the book and report agree on solved lessons and the cabinet grants a single trophy per completed pair. Check that unavailable storage gives a session-only warning.
- Report any remaining issues and tested commands. Keep local development separate from publishing.
