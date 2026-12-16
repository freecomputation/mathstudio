# Math Studio

<img src="studio/preview/assets/wordmark.webp" width="310" alt="Math Studio">

Step into a pixel-art school, split a bar into fifths, balance an equation or explore a curve in the observatory. Math Studio has 12 lessons, 84 practice problems and six trophies. Each lesson starts with a worked example and gives you a hint, feedback and another problem to try.

## Play the game

Use Node.js 24 or newer and npm. In a fresh checkout, run the following commands.

```sh
npm ci
npm run dev
```

Open the local address Vite prints, usually [http://localhost:5173](http://localhost:5173/). Choose **Lessons → Fun with Fractions** to try the interactive board. Mark any two fifths, then solve a new question on your own. Select **Try another problem** in review to practice with different numbers.

- **Tools → Report card** shows solved problems and opens any lesson.
- **Sound → Jukebox** previews seven themes and lets you set music and effects separately. Sound starts after your first click or keypress.
- **Trophies** shows which pairs of lessons unlock each prize.

Your browser remembers the learner ID and the local server stores progress in `.data/profiles`. Return with the same browser profile and address to resume. Keep this folder private.

## Make an offline copy

```sh
npm run build
node tools/offline.cjs Math-Studio-Local.html
```

Open the resulting HTML file in a browser. It includes the lessons, grader, artwork and audio. It maintains a separate save in browser storage. For the production server, run `npm start` after building and open [http://127.0.0.1:3001](http://127.0.0.1:3001/).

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
