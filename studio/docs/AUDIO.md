# Chalk & Chimes

Math Studio has seven original stereo themes and 31 banked sound cues, plus a synthesized glove tap. The score uses a small ensemble of tuned wood, glass, keys, plucked strings, winds, bass and brushed percussion. The same instruments play short answers to the learner’s actions.

In the React game choose **Sound → Jukebox**. In the art preview choose **Sound → Sound mixer**. Music and effects have separate sliders. Set either to zero for silence on that channel. **Mute** retains the levels. **Test** plays a sample effect. If you turn both channels down to zero, **Restore** returns to 36% music and 60% effects. **Listen** is independent and always requires a deliberate request.

## Mouse tap

The [glove controller](../preview/glove.js) calls `MathStudioAudio.gloveTap()` once per primary mouse press. The player generates a 72 ms tap with a low, falling thump and a soft cloth sound. Four small pitch changes vary repeated taps. It uses the effects channel, respects mute and suppresses a duplicate plain click within 200 ms. The lesson, navigation and reward cues keep their usual timing. This sound needs no additional download.

## Room score

| Scene ID | Theme | Meter | Tempo | Loop |
| --- | --- | --- | --- | --- |
| campus | The Eight O’Clock Bell | 4/4 | 114 | 67.37 s |
| book | Notes in the Margin | 3/4 | 91 | 63.30 s |
| classroom | Sunlight on the Abacus | 4/4 | 84 | 91.43 s |
| workshop | The Clockmaker’s Compass | 3/4 | 108 | 53.33 s |
| arcade | One More Spin | 4/4 | 112 | 68.57 s |
| observatory | The Quiet Side of Pi | 4/4 | 68 | 112.94 s |
| cabinet | Six Little Victories | 4/4 | 100 | 76.80 s |

Each loop is 32 measures. The classroom leaves space for thinking. In the clock tower, pairs of off-center ticks mark the swing of the pendulum. The observatory stretches the melody over sustained strings. Keep the score running between lessons in the same room.

## Integration for Antigravity

Keep the script order in [index.html](../preview/index.html). Load the controller once for the whole game. Mounting a new controller per lesson would multiply the audio contexts and gesture handlers. If you move the application, resolve the MP3 folder relative to the new HTML entry point or update the URL in [audio.js](../preview/audio.js).

```js
const sound = window.MathStudioAudio;
sound.room('classroom');       // Safe before the first gesture
sound.cue('mark', 2);          // Zero-based part index on the fifths board
sound.cue('hint');
sound.speaking(true);          // Lower the score under narration
sound.speaking(false);         // On end, cancel, navigation and error
sound.set({music: 36, effects: 60, muted: false});
console.log(sound.status());
```

Call the matching cue once from the action handler shared by pointer and keyboard input. Keep textual feedback, focus changes and the professor pose independent of audio. A new trophy supersedes the ordinary correct-answer cue. Use the checked result and newly awarded prize IDs to decide. Retrying a network submission should never replay a reward.

| Interaction | Cue IDs |
| --- | --- |
| Interface | tap, menu, close, help, flip |
| Travel | start, home, book, cabinet, next, previous, lesson |
| Study | hint, zoom, correct, retry |
| Prizes | trophy, finish, award, locked |
| Calculator | calculator, digit, operator, equals, clear |
| Guided example | split, mark, unmark, erase, confirm |
| Mixer | test |

Music and effects default to on at 36% and 60%. The controller tries to start the theme on load. If the browser suspends audio, a pointer release, click or keypress retries playback on the same context. A hidden page waits until it is visible. It crossfades rooms, remembers the playhead for this visit, pauses in the background and stores preferences under `mathstudio.app.1:mix` in the app and `mathstudio.audio.1` in the preview. The previous preview mute flag migrates on first use. Storage failure leaves session controls usable. Master mute silences music and game effects. Read-aloud remains available on explicit request.

## Source and export

- [score.js](../preview/score.js) contains the melodies, changes, voicings, rhythm and orchestration. A cell is an eighth note. Hyphens sustain the preceding note and dots are rests.
- [instruments.js](../preview/instruments.js) synthesizes each instrument, paper movement, chalk, switches and drum sounds. Its stereo room simulation wraps the score tail into the opening.
- [effects.js](../preview/effects.js) defines the individual effects and fanfares.
- [audio-map.js](../preview/audio-map.js) stores 32 kHz sample offsets. The music MP3s each have a quarter second of audio before and after the loop. Respect the offsets to keep encoder padding outside the music. The effects file is a bank of separate sounds with additional minor-key variants.

For the score and reference preview, use Node 18 or newer, FFmpeg with libmp3lame, and Python 3.10 or newer. No npm packages are required.

```sh
node studio/tools/render_audio.cjs
node studio/tools/test_audio.cjs
python3 studio/tools/standalone.py Math-Studio.html
```

For seven individual listening tracks with short endings and 31 stereo WAV effects, run `node studio/tools/render_audio.cjs /tmp/Math-Studio-Audio`. This also regenerates the game bank. Keep the listening tracks outside the game asset folder.

Build the playable React edition separately with `npm run build` and `node tools/offline.cjs Math-Studio-Local.html`. Both standalone editions embed all eight MP3s. The HTTP preview requests the effects bank and the current track. If decoding fails or the multi-file preview is opened directly from disk, the engine renders the same score locally. That first render can take several seconds on slower devices. Use the standalone build or serve the folder over HTTP for quicker music startup.

## Playback checks

1. Test a fresh launch with autoplay permitted and again with it blocked. Check for one theme after pressing Start. Open Sound, test one effect, set Music to zero and change rooms. Confirm clicks still play. Set Effects to zero and bring Music back up.
2. Use the keyboard to try an incorrect answer, a hint and a successful retry. Earn a trophy and replay the pair. Check the trophy fanfare happens only once.
3. Switch rooms rapidly and return. Verify the last selected track wins. Hide the tab and return. Check for a single score.
4. Use Listen. Check the score lowers, then returns on speech completion, cancellation and navigation. With speech unavailable, confirm the written description appears.
5. Reload with mute on. Clear preview progress and ensure audio preferences survive. Repeat with storage blocked and check that lessons still work.
