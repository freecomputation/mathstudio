# Math Studio • Antigravity handoff

## First implementation task

Build the first saved lesson in the existing application. Keep the reference preview runnable. Begin by opening [the interactive fifths board](studio/preview/fifths.html) from the checkout. Split the whole, mark any two pieces, check the bar and follow the practice link. The standalone board demonstrates the transition into the existing preview. In the application, make that sequence accessible directly from Lessons → Fractions.

| State | What the learner sees | What to persist |
| --- | --- | --- |
| Introduce | One whole and a question about five friends | Lesson ID and revision |
| Explore | Five equal buttons with tick marks and live fraction | Selected positions, including nonadjacent marks |
| Practice | A fresh four-part bar and three answers | Activity ID, revision and last confirmed attempt |
| Review | Explanation, replay and decimals link | Completed activity IDs and earned prize IDs |

Port the board into a scoped component. Keep its global CSS and page reload out of the application. Reset only the example. On phones allow the controls to wrap. Use the classroom background and teaching pose around the component on wide screens. Keep each target at least 44 CSS pixels wide and high.

The reference dispatches `mathstudio:guided` on its own document when the learner checks two marked pieces. Its detail is `{lessonId: "fractions.equal-parts", filled: 2, total: 5}`. In the application, advance once to practice and focus the question heading. Treat this event as navigation only. Award credit on checked independent responses. Ignore duplicate transitions and remove listeners on unmount.

**Regression test.** Exercise all 32 subsets of five pieces. Exactly ten subsets enable checking. Include the first and last pieces together. Marking a third must hide the check action, and removing it must restore the action. Verify keyboard activation, reset and return from practice.

## Start here

You own the application and learning logic. Use the Math Studio art in this repository to build a playable mathematics course. The visual reference is a cartoon classroom in a 1990s educational CD-ROM, with an expressive professor, a real lesson on the board, and chunky desktop controls. Keep the learning experience inside that world.

**First milestone.** Make one complete lesson, Fun with Fractions, work from the title screen through saved progress and resume. Show the learner how a fraction works before asking them to solve one. Keep the original visual preview available for comparison.

1. Inspect the current branch, working tree, project instructions, existing application and tests. Preserve other contributors’ changes. Use the established stack if one exists.
2. Read [the asset map](studio/manifest.json) and [art direction](studio/docs/ART.md). Look at the [approved concept](studio/reference/Approved-Classroom.png).
3. Open [the working preview](studio/preview/index.html) directly, or run the following from the repository root.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [the title screen](http://127.0.0.1:8080/studio/preview/) and [the reference fractions lesson](http://127.0.0.1:8080/studio/preview/#fractions). Test the book, an incorrect choice, Hint, the enlarged figure, the calculator, a correct choice and the trophy case. Direct links also support `#book`, `#cabinet` and any of the twelve figure IDs.

## What exists

| Resource | Use |
| --- | --- |
| [Art masters](studio/art/) | Full-resolution PNG environments, wordmark and sprite sheets. Keep their canvas sizes. |
| [Web assets](studio/preview/assets/) | Matched WebP copies for the browser. Each has the same dimensions as its master. |
| [Screen layout](studio/preview/studio.css) | Reuse the bevels, typography, sprite placement, menu and toolbar proportions, and portrait layout. |
| [Preview behavior](studio/preview/studio.js) | Reference for state changes, input, feedback, sound cues, speech and navigation. |
| [Example questions](studio/preview/examples.js) | Twelve local examples to compare visual states. Their answer indices are intentionally visible in this demo. |
| [Diagram drawing library](studio/ui/diagrams/README.md) | Twelve parametric, accessible SVG illustrations. Use it for the learner’s actual numbers. |
| [Calculator](studio/preview/calculator.js) | Open a native dialog and call `window.studioCalculator(container)` on its content node. |
| [Icons](studio/ui/icons/README.md) and [type](studio/ui/type/pixel/README.md) | Local files. Preserve the Caveat [font notice](studio/ui/type/chalk/OFL.txt) in redistributed builds. |

The preview runs without a backend. It uses a small local progress record, generated sound effects and browser speech when available. No accounts, remote database, production progress service, course engine or full curriculum are implemented here.

## Build the first playable lesson

1. **Open the book.** Show the two-page desktop book or a single-column phone list. Read ordered topics from a catalog. Each entry needs a stable ID, display title, room, icon, activity list and progress state. Resume the most recent unfinished activity. Let a returning learner review completed lessons.
2. **Introduce the idea.** Use the classroom and the professor’s teaching pose. Display a blank bar, divide it into five equal parts, then let the learner fill two. Label the denominator and numerator in separate short steps. Let keyboard users do the same with buttons. Show the resulting 2/5 before the independent question.
3. **Ask a fresh question.** Render the four-part bar from [the example exchange](studio/docs/fractions-contract.json). Use one diagram specification for drawing and narration. Give every answer its own selectable button. Keep the controls in place after a wrong choice. Let the learner retry without a countdown or penalty.
4. **Explain each result.** Selecting 1/4 may mean the learner counted unshaded parts. Point out the difference and ask them to count the yellow parts. Selecting 1/2 calls for grouping the four parts into two pairs and comparing. On success, explain why 3/4 fits and let the learner advance. The hint and the worked example remain available.
5. **Save and resume.** Track the activity ID, revision, attempts, completion and most recent place. Restore the position after reload. Replaying an answer must not grant a second trophy. A failed save should leave the learner’s answer visible and offer a retry. Show progress as saved only after persistence succeeds.
6. **Add a companion activity.** Show six tenths as 0.6. Unlock the cherry pie when both fraction and decimal goals are met. Make its cabinet entry explain how it was earned. Allow review from the cabinet.

The guided board and the independent question are separate preview pages. Integrating them into the course and implementing the service exchange are application work.

## Connect data to the art

Resolve manifest paths from the `studio/` directory. Load only the room in view and the art needed for its next state. Cache the professor sheet. Keep visual layers separate in this order.

1. Room or portrait panorama.
2. Professor pose anchored at the lower left of the desktop stage, or at the left of the portrait header.
3. HTML headings, prompt, SVG diagram and native answer buttons.
4. Feedback, then the application toolbar and any modal dialog.

Use `MathStudioDiagrams.names` as the figure allowlist. Pass validated numeric parameters. The library rejects invalid parameters, so catch the error and offer recovery. For localized or service-supplied text use DOM text nodes. The preview interpolates fixed, trusted examples into HTML. Do not feed external strings into those templates.

```js
const spec = lesson.practice.figure;
const api = window.MathStudioDiagrams;
if (!api.names.includes(spec.id)) throw new RangeError("Unsupported figure");
heading.textContent = lesson.lessonTitle;
promptElement.textContent = lesson.practice.question;
figureElement.innerHTML = api.draw(spec.id, spec.options);
const spokenDescription = api.describe(spec.id, spec.options);
```

The sample JSON shows three separate messages. Serve the `lesson` object for display. Submit an activity ID, revision, stable choice ID and unique attempt ID for checking. Return the outcome, explanation, and any newly earned rewards. If the application grades remotely, keep correct choices on the checking side and deduplicate retries by attempt ID. Do not ship the entire example exchange as a live lesson.

The reference preview groups adjacent items in pairs and uses fixed menu positions. For a growing catalog, move order, prerequisites and trophy requirements to explicit IDs. Bind menu entries and the book to the same catalog. Keep lesson identity independent of array index and translated title. Use a separate application save namespace from the demo key `mathstudio.art-preview.1`.

## Preserve the soundtrack and effects

Read [Chalk & Chimes](studio/docs/AUDIO.md) before wiring the production lesson states. Reuse the existing audio controller, its script dependencies and the eight MP3 files in [the audio folder](studio/preview/audio/). Keep the Sound mixer available in every room. Start audio in response to the learner and keep the controls usable if browser audio or storage is unavailable.

- Call `MathStudioAudio.room(lesson.room)` when entering a lesson. Use `campus`, `book` and `cabinet` for their other screens. Avoid a second player or a restart inside the same classroom.
- In the guided bar, use `split`, `mark` with the zero-based part position, `unmark` and `erase`. Use `correct` when the learner checks two fifths. Award no trophy for the demonstration.
- Play `retry` for a checked incorrect response. For a checked success choose exactly one of `correct` or `trophy` according to the new prize IDs. Reserve `finish` for the completion screen.
- Send speech start, end, error and cancellation to `MathStudioAudio.speaking(boolean)`. Preserve written alternatives. Keep music, effects and mute preferences separate from lesson saves.
- Run `node studio/tools/test_audio.cjs` and the playback checks in the audio guide. Verify the standalone build after moving any scripts or assets.

## Exercise the preview from code

```js
MathStudioPreview.screen('book');
MathStudioPreview.open('fractions');
MathStudioPreview.screen('cabinet');
```

| Document event | Detail fields | Meaning |
| --- | --- | --- |
| `mathstudio:view` | scene, lesson | Current screen. Lesson is null outside the board. |
| `mathstudio:hint` | lesson | A clue was requested. |
| `mathstudio:response` | lesson, choice, correct | Local demo selection, with a zero-based choice index. |
| `mathstudio:prize` | index, name | First completion of a demo pair. |

These are hooks for preview inspection. The application should derive progress from its own checked attempts. In the final interface support pointer, touch, Tab, Enter, Escape and answer keys 1–3. H requests a hint. Arrow keys switch lessons when no dialog or menu owns focus. A user who disables audio should still see all explanations. Prefer a local speech voice when available and show the equivalent text if speech fails.

## Expand the course

Use this proposed order once the first lesson is reliable. The preview pairs two samples per trophy to show the artwork. Use prerequisite order for actual teaching.

| Room | Teaching sequence | Visuals to reuse |
| --- | --- | --- |
| Classroom | Counting, place value, four operations, fractions, decimals, percentages | Apples, star arrays, partition bars |
| Clock tower | Signed numbers, simple equations, geometry, similarity, trigonometry | Number line, balance, right triangles |
| Fairground | Data displays, averages, probability | Bar charts, equal-sector spinner |
| Observatory | Coordinates, linear functions, rate of change, introductory calculus | Coordinate grid, line, curve, tangent |

Build short explanations, worked examples, guided practice, independent questions and review into each topic. Test generated variants against their exact mathematical models. Reduce equivalent fractions before comparing answer options. Handle zero denominators, repeated choices and invalid bounds. Use text and pattern cues alongside colors.

## Acceptance checks

- Start from an empty learner profile, complete the fractions lesson, reload, resume and revisit it. Check one wrong choice, a hint, a successful retry and a repeated submission.
- Verify 3 of 4 visible equal parts, the spoken description, feedback and grading agree. Vary the fractions and confirm the drawing changes without replacing a background.
- Confirm only one pie trophy appears after both requirements. Check progress survives a failed request and a retry.
- Compare the desktop and portrait layouts against the preview. Test a narrow phone, landscape phone, tablet and desktop. Keep answer labels fully visible, figures enlargeable, and the professor clear of the answer keys.
- Test keyboard-only play, reduced motion, muted sound, unavailable speech and unavailable storage. Keep a readable recovery path.
- Run the existing application tests and the preview smoke test in [the studio README](studio/README.md). Report changed paths, exact run commands, test results and remaining gaps. Preserve the current license and font notices. Keep deployment separate from implementation.

If a new illustration is needed, specify the topic, scene, intended dimensions, foreground layers, pose, and the clear area for live content in the handoff back to the art team.
