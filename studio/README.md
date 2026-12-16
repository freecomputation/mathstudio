# Math Studio art and preview

The reference screen is [Fun with Fractions](reference/Approved-Classroom.png). The working version uses separate backgrounds, character frames, text, diagrams and controls. [ANTIGRAVITY.md](../ANTIGRAVITY.md) is the developer brief.

## Play

Open [preview/index.html](preview/index.html) directly. All visible assets load locally. For a stable browser origin, serve the repository from the root with `python3 -m http.server 8080 --bind 127.0.0.1` and open [Math Studio](http://127.0.0.1:8080/studio/preview/).

Choose Start or use the book to jump to a topic. Choose the picture to enlarge it. Answers use keys 1, 2 and 3. H requests a hint. Left and right move between lessons. Escape dismisses a dialog or returns to the book. A star on a trophy label marks an earned award. Open a trophy to see its requirements.

Open **Sound → Sound mixer** to adjust the seven room themes and 31 effects separately. The title-screen speaker mutes both. Music and effects are enabled by default. Click Start if the browser waits for a gesture. See [Chalk & Chimes](docs/AUDIO.md) for the cue list, audio source, playback checks and soundtrack export. Listen is an explicit request for browser speech, which can depend on installed voices and connectivity. A written description is available through the figure. When browser storage is unavailable, the preview still works during the session. Its reset command only clears preview progress.

## Files and build

All commands below run from the repository root. Python 3.10 or newer can assemble a single HTML file without external dependencies.

```sh
python3 studio/tools/standalone.py Math-Studio.html
```

If the PNG masters change, rebuild the browser copies with ImageMagick 7 and regenerate the asset map. The encoder keeps dimensions and transparency. Check the room and atlas coordinates manually if a composition changes.

```sh
sh studio/preview/encode.sh
python3 studio/tools/manifest.py
```

[Studio Pixel](ui/type/pixel/README.md) includes an editable generator. [Caveat Bold](ui/type/chalk/OFL.txt) supplies the chalk lettering. Core UI assets use local fonts and SVGs. The [generation record](docs/art-prompts.json) links each illustration to its reference. Keep the source PNGs as the visual masters.

## QA

With Python Playwright installed and its Chromium browser available, run the following. Set the `CHROMIUM` environment variable to an alternate Chromium executable if needed.

```sh
python3 studio/tools/test_preview.py
python3 studio/tools/test_preview.py Math-Studio.html
```

The tests check six viewport sizes, pointer and touch input, lesson menus, zoom, calculator input, an incorrect attempt, hints, all twelve correct answers, all trophies, reload, reset and control overflow. These are Chromium checks. Test other target browsers and real speech voices before release.

## Adding an illustration

Preserve the edge of the board, toolbar and professor anchor when drawing a new room. Give it a matching portrait panorama. Add both sources to the inventory and define the portrait crop. Reuse the existing UI and diagram components. The [art notes](docs/ART.md) describe the placement and the [example exchange](docs/fractions-contract.json) shows how the application can request a particular figure.
