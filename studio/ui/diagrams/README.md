# Math Studio • Chalkboard figures

The twelve transparent SVGs work as ordinary images offline. Each one uses a 600 × 170 viewBox. Keep the proportions intact and place it on a dark green or navy surface. At widths below 300 CSS pixels, offer a larger view of graphs and small labels.

## Include a single image

```html
<img src="ui/diagrams/fractions.svg" width="600" height="170"
     style="max-width:100%;height:auto"
     alt="A strip has four equal parts. The first three are shaded yellow.">
```

An external image needs its own alt text. Each inline figure already includes its own title, image role and accessible name. No custom font, image request or shared SVG ID is needed.

## Draw a variation

Load the classic script once. Use the same options object for the displayed image and for any narration.

```html
<div id="figure"></div>
<script src="ui/diagrams/diagrams.js"></script>
<script>
  const figure = document.querySelector('#figure');
  const options = { filled: 5, total: 8 };
  figure.innerHTML = MathStudioDiagrams.draw('fractions', options);
  const spokenDescription = MathStudioDiagrams.describe('fractions', options);
</script>
<style>
  #figure { background: #073e31; }
  #figure svg { display: block; max-width: 100%; height: auto; margin: auto; }
</style>
```

Use numeric options from lesson data. The generator rejects unknown figure names and out-of-range values with a RangeError. The renderer draws the exercise. The host application supplies its prompt, hints and answer validation.

## Figure index

All parameters are integers. Values in the middle column are the defaults used for the included files. The file name is the figure name followed by `.svg`.

| Figure | Default scene | Allowed changes |
| --- | --- | --- |
| counting | Two groups of red apples, left 4 and right 3 | `left` and `right` each 1–6 |
| arithmetic | 3 horizontal rows of 5 gold stars | `rows` 1–5 and `columns` 1–10 |
| fractions | 3 of 4 equal parts shaded from the left | `total` 2–16 and `filled` 0–total |
| decimals | 6 of 10 equal parts shaded from the left | Same as fractions. Keep `total` at 10 for tenths |
| geometry | Right triangle with legs 3 and 4, unknown hypotenuse | `factor` 1–9 multiplies both legs |
| algebra | Level scale with two x blocks and one unit on the left, seven units on the right | `boxes` 1–4, `units` 0 through 8 minus boxes, `other` greater than units and at most 8 |
| integers | Eleven ticks from −5 to 5 with a marker at −3 and the value hidden | `center` −4 to 4 and `point` within 5 of center |
| probability | Eight equal sectors, three yellow with diamond marks and five blue | `parts` 2–12 and `yellow` 1 through parts minus 1 |
| statistics | Four labeled bars A through D with heights 3, 5, 8 and 4 | `values` array of exactly four numbers, each 1–99 |
| functions | A straight line through (0, 1) and (1, 3) on a unit grid | `slope` −2 to 2 and `intercept` −1 to 1 |
| calculus | The curve y = x² and its tangent at (1, 1) on a unit grid | `contact` −1, 0 or 1 sets the x-coordinate of the tangent point |
| trigonometry | A 30° right triangle with hypotenuse 10, opposite side unknown | `factor` 1–9 multiplies the hypotenuse |

When reducing a total or moving the integer scale, also supply the dependent value if its default would fall outside the new range. For algebra with whole-number solutions, choose parameters where `(other - units) % boxes === 0`. For probability the pointer is decorative. A fair random result belongs to the host application.

## Regenerate the static examples

Run the following in this directory with Node.js after editing the drawing source. This rewrites all twelve default SVGs.

```sh
node -e "const fs=require('node:fs'), d=require('./diagrams.js'); for(const name of d.names) fs.writeFileSync(name+'.svg',d.draw(name))"
```
