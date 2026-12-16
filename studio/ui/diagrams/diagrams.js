/* Math Studio | chalkboard figures. Use as a classic script or CommonJS. */
(function (global) {
  'use strict';
  const chalk = '#fff9df', gold = '#ffda28', amber = '#f69b1b', mint = '#97f4c7',
        sky = '#7edbff', ocean = '#378bda', pink = '#ff887f', ink = '#072f30';
  const round = n => +n.toFixed(3);
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const num = n => String(n).replace(/^-/, '−');
  function integer(v, low, high, field) {
    if (!Number.isInteger(v) || v < low || v > high) {
      throw new RangeError(field + ' must be an integer in [' + low + ', ' + high + ']');
    }
  }
  const line = (d, color = chalk, w = 4, attrs = '') =>
    '<path d="' + d + '" stroke="' + color + '" stroke-width="' + w + '" fill="none"' + attrs + '/>';
  const shape = (d, fill, stroke = 'none', w = 0) =>
    '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + w + '"/>';
  const dot = (x, y, r, c, stroke = 'none', w = 0) =>
    '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '" stroke="' + stroke + '" stroke-width="' + w + '"/>';
  const rect = (x, y, w, h, c, r = 0, stroke = 'none', sw = 0) =>
    '<rect x="' + round(x) + '" y="' + round(y) + '" width="' + round(w) + '" height="' + round(h) +
    '" rx="' + r + '" fill="' + c + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>';
  const label = (x, y, text, size = 28, color = chalk, halo = false, anchor = 'middle') =>
    '<text x="' + x + '" y="' + y + '" fill="' + color + '" font-family="Verdana,DejaVu Sans,sans-serif" ' +
    'font-weight="bold" text-anchor="' + anchor + '" font-size="' + size + '"' +
    (halo ? ' paint-order="stroke" stroke="' + ink + '" stroke-width="4"' : '') + '>' + text + '</text>';
  const at = (x, y, s, art) => '<g transform="translate(' + round(x) + ' ' + round(y) + ') scale(' + round(s) + ')">' + art + '</g>';
  const dashed = ' stroke-dasharray="5 7"';

  // Tiny classroom objects. Reuse the same silhouette in every row or group.
  const apple = line('M0 -12 Q-2 -23 -9 -26', chalk, 4) +
    shape('M0 -16 Q3 -30 18 -27 Q16 -15 0 -16Z', mint, ink, 1.5) +
    shape('M0 -12 C14 -21 27 -10 22 6 S10 26 0 22 C-12 27 -20 16 -22 4 C-25 -11 -13 -20 0 -12Z', '#ff5650', chalk, 2.5) +
    shape('M-17 7 Q-4 20 18 0 Q14 21 0 18 Q-11 22 -17 7Z', '#ce2d4c') +
    line('M-15 0 Q-14 -7 -9 -7', '#fffada', 4);
  function counting({ left = 4, right = 3 }) {
    integer(left, 1, 6, 'left');
    integer(right, 1, 6, 'right');
    const s = Math.min(1.25, 232 / (54 * Math.max(left, right)));
    const group = (center, count) => seq(count, i => at(center + (i - (count - 1) / 2) * 54 * s, 87, s, apple));
    return ['Two groups of red apples. ' + left + ' on the left plus ' + right + ' on the right.',
      group(153, left) + line('M284 85H316 M300 69V101', chalk, 8) + group(447, right)];
  }

  const star = shape('M0 -22 L6 -7 22 -6 10 5 14 21 0 13 -14 21 -10 5 -22 -6 -6 -7Z', gold, chalk, 2.4) +
    shape('M0 2 L20 -5 9 5 12 18 0 11 -12 18 -3 7Z', amber) +
    line('M-11 -3 L-4 -4 -1 -11', '#fffad2', 3);
  function arithmetic({ rows = 3, columns = 5 }) {
    integer(rows, 1, 5, 'rows');
    integer(columns, 1, 10, 'columns');
    const dx = Math.min(64, 540 / columns), dy = Math.min(78, 156 / rows);
    const s = Math.min(dx, dy) / 54;
    return ['An array of gold stars in ' + rows + ' horizontal rows and ' + columns + ' columns.',
      seq(rows, r => seq(columns, c =>
        at(300 + dx * (c - (columns - 1) / 2), 85 + dy * (r - (rows - 1) / 2), s, star)))];
  }

  function strip({ filled, total }, decimal) {
    if (total === undefined) total = decimal ? 10 : 4;
    if (filled === undefined) filled = decimal ? 6 : 3;
    integer(total, 2, 16, 'total');
    integer(filled, 0, total, 'filled');
    const w = 540 / total, y = 32, h = 106, gap = total > 10 ? 5 : 7;
    const fill = seq(filled, i => {
      const x = 30 + i * w + gap;
      return rect(x, y + gap, w - 2 * gap, h - 2 * gap, gold, 1.25) +
        rect(x + 1, y + gap + 1, w - 2 * gap - 2, 4, '#ffed77') +
        rect(x, y + h - gap - 5, w - 2 * gap, 5, '#ffbe1b');
    });
    const bars = seq(total - 1, i => 'M' + round(30 + (i + 1) * w) + ' 32v106');
    const state = !filled ? 'No parts are shaded.' : filled === total ? 'Every part is shaded yellow.' :
      filled === 1 ? 'Only the leftmost part is shaded yellow.' : 'The first ' + filled + ' parts from the left are shaded yellow.';
    return ['A strip divided into ' + total + ' equal parts. ' + state,
      fill + rect(30, 32, 540, 106, 'none', 1, chalk, 6) + line(bars, chalk, total > 10 ? 3 : 5)];
  }

  function triangle({ factor = 1 }, trig) {
    integer(factor, 1, 9, 'factor');
    const h = 126, w = trig ? h * Math.sqrt(3) : h * 4 / 3;
    const a = -w / 2 - 8, b = a + w;
    const path = 'M' + round(a) + ' 136H' + round(b) + 'V10Z';
    const drawing = shape(path, '#105447', chalk, 5) +
      line('M' + round(b - 18) + ' 136v-18h18', mint, 4) +
      line('M' + round(a) + ' 136L' + round(b) + ' 10', trig ? chalk : gold, 5) +
      label(-21, 53, trig ? 10 * factor : '?', 33, trig ? chalk : gold) +
      label(round(b + 29), 86, trig ? '?' : factor * 3, 33, trig ? gold : chalk) +
      (trig ?
        line('M' + round(a + 43) + ' 136a43 43 0 0 0 -5.761 -21.5', gold, 4) +
          label(round(a + 94), 124, '30°', 25, gold)
        : label(-8, 165, factor * 4, 29));
    return [trig ?
      'Right triangle. The angle at the left is 30 degrees. The hypotenuse is ' + (10 * factor) + '. The side opposite that angle is unknown.' :
      'Right triangle. The vertical leg is ' + (3 * factor) + ' and the horizontal leg is ' + (4 * factor) + '. The hypotenuse is unknown.',
      at(300, 0, 1, drawing)];
  }

  function algebra({ boxes = 2, units = 1, other = 7 }) {
    integer(boxes, 1, 4, 'boxes');
    integer(units, 0, 8 - boxes, 'units');
    integer(other, units + 1, 8, 'other');
    const block = x =>
      rect(-15, 0, 30, 38, x ? sky : gold, 3, chalk, 2) +
      rect(-14, 31, 28, 6, x ? ocean : amber, 1) +
      line('M-11 9V4H7', chalk, 2.5) + label(0, 28, x ? 'x' : '1', 25, ink);
    const pan = (cx, n, unknown) => at(cx, 29, 1,
      seq(n, i => at((i - (n - 1) / 2) * 34, 0, 1, block(i < unknown))) +
      shape('M-138 41H138L123 55H-123Z', '#249983', chalk, 3) +
      rect(-13, 56, 26, 15, mint, 1, chalk, 3));
    return ['Level balance. Left side, ' + boxes + ' blue blocks marked x and ' + units + ' yellow unit blocks. Right side, ' + other + ' yellow unit blocks.',
      pan(148, boxes + units, boxes) + pan(452, other, 0) +
      shape('M300 104L337 151H263Z', '#249983', chalk, 4) +
      rect(243, 148, 114, 10, mint, 3, chalk, 3) +
      rect(126, 99, 348, 13, mint, 5, chalk, 3) +
      dot(300, 105, 16, '#ffad2e', chalk, 4) + dot(300, 105, 6, ink)];
  }

  function integers({ center = 0, point = -3 }) {
    integer(center, -4, 4, 'center');
    integer(point, center - 5, center + 5, 'point');
    const index = point - center + 5, xc = 50 + 50 * index;
    const ticks = seq(11, i => {
      const x = 50 + 50 * i, n = center + i - 5;
      return line('M' + x + ' 69v26', chalk, 4) + label(x, 131, i === index ? '?' : num(n), 26, i === index ? gold : chalk);
    });
    const clue = index ? index + (index === 1 ? ' step' : ' steps') + ' to the right of ' + (center - 5) : 'one step to the left of ' + (center - 4);
    return ['A number line in steps of one. The hidden number is marked ' + clue + '.',
      line('M12 82H588M27 68L12 82 27 96M573 68L588 82 573 96', chalk, 5) + ticks +
      at(xc, 82, 1, shape('M-12 -45L0 -26 12 -45Z', gold) + dot(0, 0, 14, gold, ink, 3) + dot(-4, -5, 4, chalk))];
  }

  function probability({ parts = 8, yellow = 3 }) {
    integer(parts, 2, 12, 'parts');
    integer(yellow, 1, parts - 1, 'yellow');
    const turn = 2 * Math.PI / parts;
    const polar = (i, r) => [round(r * Math.sin(turn * i)), round(-r * Math.cos(turn * i))];
    const slices = seq(parts, i => {
      const marked = Math.floor(i * yellow / parts) !== Math.floor((i - 1) * yellow / parts);
      const [cx, cy] = polar(i, 52);
      return shape('M0 0L' + polar(i - 0.5, 70).join(' ') + 'A70 70 0 0 1 ' + polar(i + 0.5, 70).join(' ') + 'Z',
        marked ? gold : sky, ink, 3) +
        (marked ? at(cx, cy, 1, shape('M0 -7L7 0 0 7 -7 0Z', ink)) : '');
    });
    return ['A fair spinner divided into ' + parts + ' equal sectors. ' + yellow + ' are yellow with diamonds and ' + (parts - yellow) + ' are blue.',
      at(300, 85, 1, dot(0, 0, 75, ink, chalk, 4) + slices +
        shape('M-5 17L-5 -25H-14L0 -43 14 -25H5V17Z', pink, ink, 3) + dot(0, 0, 8, chalk, ink, 3))];
  }

  function statistics({ values = [3, 5, 8, 4] }) {
    if (!Array.isArray(values) || values.length !== 4) throw new RangeError('values must have four entries');
    const colors = [sky, mint, gold, pink], names = ['A', 'B', 'C', 'D'];
    const facts = [];
    for (let i = 0; i < 4; i++) {
      integer(values[i], 1, 99, 'value');
      facts.push(names[i] + ' is ' + values[i]);
    }
    const max = Math.max(...values);
    const bars = seq(4, i => {
      const x = 129 + i * 114, y = round(124 - 88 * values[i] / max);
      return rect(x - 35, y, 70, 124 - y, colors[i], 1) +
        (y < 115 ? line('M' + (x - 33) + ' ' + round(y + 2) + 'h66', chalk, 4) : '') +
        label(x, round(y - 7), values[i], 27) + label(x, 157, names[i], 27);
    });
    return ['Bar chart. ' + facts.join(', ') + '.', bars + line('M65 125H535', chalk, 4)];
  }

  // Both axes have the same scale, with one grid square per unit.
  function graph({ slope = 2, intercept = 1, contact = 1 }, tangent) {
    if (tangent) integer(contact, -1, 1, 'contact');
    else {
      integer(slope, -2, 2, 'slope');
      integer(intercept, -1, 1, 'intercept');
    }
    const step = 23;
    const ymin = !tangent && slope < 0 ? -4 : -2;
    const x = u => round(300 + u * step), y = v => round(154 - step * (v - ymin));
    const grid = seq(11, i => 'M' + x(i - 5) + ' 16V154') + seq(7, i => 'M185 ' + y(i + ymin) + 'H415');
    const axes = line(grid, '#9af6ce', 1.4, ' opacity=".46"') +
      at(0, y(0), 1, line('M177 0H429M421 -8L429 0 421 8', chalk, 3.2)) +
      line('M300 158V8M292 16L300 8 308 16', chalk, 3.2) +
      label(446, y(0) + 8, 'x', 24) + label((tangent ? contact <= 0 : slope < 0) ? 321 : 279, 24, 'y', 24);
    const pair = (a, b) => '(' + num(a) + ', ' + num(b) + ')';
    function pin(u, v, side, base, color) {
      const edge = side < 0 ? 160 : 440;
      return line('M' + x(u) + ' ' + y(v) + 'L' + (x(u) + side * 27) + ' ' + base + 'H' + edge, color, 2.5, dashed) +
        dot(x(u), y(v), 6.8, color, ink, 2.5) + label(edge + side * 12, base + 9, pair(u, v), 28, color, false, side < 0 ? 'end' : 'start');
    }
    function chartLine(m, b, color) {
      let lo = -5, hi = 5;
      if (m !== 0) {
        const a = (ymin + 6 - b) / m, c = (ymin - b) / m;
        lo = Math.max(lo, Math.min(a, c));
        hi = Math.min(hi, Math.max(a, c));
      }
      return line('M' + x(lo) + ' ' + y(m * lo + b) + 'L' + x(hi) + ' ' + y(m * hi + b), color, 5);
    }
    if (tangent) {
      const p = contact, q = p * p;
      // Quadratic Bezier from (-2,4) to (2,4) via (0,-4) traces y = x² exactly.
      const curve = 'M' + x(-2) + ' ' + y(4) + 'Q' + x(0) + ' ' + y(-4) + ' ' + x(2) + ' ' + y(4);
      return ['On a unit grid, a yellow line touches the blue parabola y equals x squared at ' + pair(p, q) + '.',
        axes + line(curve, sky, 5) + chartLine(2 * p, -q, gold) + pin(p, q, p < 0 ? -1 : 1, 67, gold)];
    }
    const baseAt = v => Math.max(31, Math.min(141, y(v) + (v === 0 ? -30 : (v > 0 ? -8 : 8))));
    return ['On a unit grid, a straight line passes through ' + pair(0, intercept) + ' and ' + pair(1, intercept + slope) + '.',
      axes + chartLine(slope, intercept, gold) + pin(0, intercept, -1, baseAt(intercept), mint) +
        pin(1, intercept + slope, 1, baseAt(intercept + slope), pink)];
  }

  const makers = Object.freeze({
    counting, arithmetic, fractions: o => strip(o, false), decimals: o => strip(o, true),
    geometry: o => triangle(o, false), algebra, integers, probability, statistics,
    functions: o => graph(o, false), calculus: o => graph(o, true), trigonometry: o => triangle(o, true)
  });
  function build(name, options) {
    if (typeof name !== 'string' || !Object.prototype.hasOwnProperty.call(makers, name)) throw new RangeError('Unknown figure');
    return makers[name](options);
  }
  function describe(name, options = {}) { return build(name, options)[0]; }
  function draw(name, options = {}) {
    const [description, body] = build(name, options);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 170" width="600" height="170" role="img" aria-label="' +
      description + '" stroke-linecap="round" stroke-linejoin="round">\n<title>' + description + '</title>\n' + body + '\n</svg>\n';
  }
  const api = Object.freeze({ names: Object.freeze(Object.keys(makers)), describe, draw });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else global.MathStudioDiagrams = api;
})(typeof globalThis === 'object' ? globalThis : this);
