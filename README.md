# Math Studio

<img src="studio/preview/assets/wordmark.webp" width="310" alt="Math Studio">

Explore a pixel-art school with 12 lessons, 84 practice problems, 36 fair puzzles, seven original themes and six collectible trophies.

## Play on a Mac

**Already built the game?** In Finder, open your Math Studio folder and double-click **Math-Studio-Local.html**. If your Mac opens a code editor, Control-click the file and choose **Open With → Safari**. You can also open it from Terminal.

```sh
open -a Safari "$HOME/mathstudio/Math-Studio-Local.html"
```

That command assumes you cloned the project into your home folder. If the file is missing or you want the newest version, use the launcher below.

### First time

Install [Node.js 24 or newer](https://nodejs.org/) with npm if needed. The first run needs an internet connection to download dependencies.

1. Download the [source ZIP](https://github.com/freecomputation/mathstudio/archive/refs/heads/main.zip) and unzip it, or use an existing checkout.
2. In Finder, open the project folder containing `package.json`. Double-click **Play-Math-Studio.command**. Keep the launcher in that folder.
3. Wait for Terminal to finish building. Safari opens **Math-Studio-Local.html** and shows the Math Studio title screen. Choose **Start** or **Continue** for lessons, or **Puzzle Fair** for games.
4. Close Terminal. For future play, reopen the same HTML file in Safari. Press **⌘D** to bookmark it.

If you prefer Terminal and have Git installed, run this once for a new copy.

```sh
git clone https://github.com/freecomputation/mathstudio.git "$HOME/mathstudio"
cd "$HOME/mathstudio" && ./Play-Math-Studio.command
```

### Update an existing Git checkout

Run this in Terminal if your checkout is in `~/mathstudio`. It downloads the update, rebuilds the game in the same location and opens Safari.

```sh
cd "$HOME/mathstudio" && git pull --ff-only && ./Play-Math-Studio.command
```

For another folder, type `cd` followed by a space, drag the project folder from Finder into Terminal, and press Return. Then run `git pull --ff-only && ./Play-Math-Studio.command`. If Git reports conflicting files, keep your local edits and use a separate checkout for testing.

### Music and sound effects

Music starts at **36%** and effects at **60%** by default. The title theme plays as soon as the browser allows it. If the title screen is quiet, click **Start** or press a key. **Sound on** shows the current setting. Clicking it mutes the game.

Open **Sound → Jukebox** to preview themes or change the levels. Choose **Test** to hear an effect. If you see **Unmute** or **Restore**, select it to bring the sound back. Math Studio remembers your mix and mute setting.

### Glove cursor

Click with the left mouse button to tap the [white glove](studio/reference/Approved-Glove.png). The finger bends while you hold the button and springs back when you let go. The tip stays on the same pixel. Adjust the tap with **Sound → Jukebox → Effects**. The system’s Reduce Motion setting keeps the glove still. Touch and keyboard controls work as before.

## Quick fixes

| What you see | What to do |
| --- | --- |
| Terminal finished but nothing opened | Run `open -a Safari Math-Studio-Local.html` from the project folder. The build command alone only creates the compiled assets. |
| Blank page after opening `index.html` | Open **Math-Studio-Local.html** instead. The two index files need a running server. |
| Finder cannot run the launcher | In the project folder, run `npm ci --include=dev && npm run play:mac` in Terminal. |
| `npm: command not found` or an unsupported Node version | Install Node.js 24 or newer, reopen Terminal and check `node -v` and `npm -v`. |
| `Missing script: play:mac` | Check that you are in the folder containing the current `package.json` and follow the update instructions above. |
| Safari still shows the old game | Press **⌘R** on the game tab after rebuilding. Check that the tab points to the file you just built. |
| Music is still quiet after pressing Start | Check the Safari tab's speaker icon, Mac output volume and both Jukebox sliders. |

## Play with a local server

Use this mode for development or server-backed progress. From the project folder, run `npm ci` on a fresh checkout, then start the game.

```sh
npm run dev
```

Vite opens the game in your default browser. If it doesn't, click the **Local** URL printed by Vite, usually [http://localhost:5173](http://localhost:5173/). The second address on port 3001 is the course API during development. Keep Terminal open while playing and press **Control-C** to stop both services.

For a production server, stop the dev server, run `npm run build && npm start` and open [http://127.0.0.1:3001](http://127.0.0.1:3001/). To create a standalone file on any platform, run `npm run build && node tools/offline.cjs Math-Studio-Local.html`, then open that file in your browser.

**Keep your progress.** The standalone game saves in the browser. Use the same browser profile and file location. The local server stores separate profiles under `.data/profiles`. Return to the same browser and address for server saves. Keep the profiles private.

## Your first lesson

Choose **Lessons → Fun with Fractions**. Split the bar into fifths and mark any two pieces. Check your bar and try a new question. Choose **Try another problem** in review for more practice. **Tools → Report card** shows your solved problems. Open **Trophies** to see which pairs of lessons earn each prize.

## Play the Puzzle Fair

Select **Puzzle Fair** on the title screen or choose **File → Puzzle Fair** during a lesson. Choose a booth and any numbered puzzle. There’s no time limit.

| Game | How to play |
| --- | --- |
| Target Toss | Pick a number, then a sign and another number. Each operation changes your running score. Use every tile once and hit the target with whole numbers. |
| Pie Shop | Choose slices to match the order. Watch the stock and the amount on your plate. Later orders ask for a precise slice count or a mix of flavors. |
| Mirror Magic | Tap squares on the right to reflect or rotate the lights on the left. You can also move with the arrow keys and press Space to switch a light. |

Press **Check** to see how you did. **Undo** reverses a move and **Clear** starts that puzzle over. **Hint** or **H** gives a clue based on your moves. **Esc** steps back. A pencil marks unfinished puzzles. **Resume** picks up a saved board.

Each puzzle earns one star the first time you solve it. Collect all 12 stars in a booth to earn its ribbon. **Daily Triple** offers one puzzle from each booth. Solve all three that day to earn a ticket, even when you already have their stars. See your tickets in **Ribbons** and your total stars in **Tools → Report card**.

**Saves** stay with the learner in the current browser and address, including when you use a local server. The fair keeps its own move history, separate from your lesson bookmark. Keep reopening the same file for offline play. Confirming **File → Reset progress** clears both lesson and fair progress for the current learner.

## Development

Run `npm test` for the unit and API tests. See [LOCAL-GAME.md](LOCAL-GAME.md) for test options and [ANTIGRAVITY.md](ANTIGRAVITY.md) for how the course, artwork and audio fit together.

The [art preview](studio/preview/index.html) also opens directly in a browser. It has its own sample questions and progress.

| Explore | Contents |
| --- | --- |
| [Chalk & Chimes](studio/docs/AUDIO.md) | Seven room themes, 31 sound effects, mixer and editable score |
| [Studio guide](studio/README.md) | Run the preview, rebuild the standalone version and run browser tests |
| [Art direction](studio/docs/ART.md) | Layout, typography, professor expressions, mobile scenes and collection items |
| [Asset manifest](studio/manifest.json) | Paths, image sizes, atlas frames and file checksums |
| [PNG masters](studio/art/) | Full-resolution source art for the interface |
| [Diagrams](studio/ui/diagrams/README.md) | Draw accurate math figures from lesson parameters |
| [Toolbar](studio/ui/icons/) | Individual editable pixel icons |

![Math Studio school exterior](studio/preview/assets/campus.webp)

See [LICENSE](LICENSE) and the [Caveat font license](studio/ui/type/chalk/OFL.txt).
