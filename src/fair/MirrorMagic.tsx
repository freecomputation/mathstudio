import type { CSSProperties, KeyboardEvent } from 'react';
import type { FairBoardProps, FairGame } from './types.ts';
import './mirror.css';

// Each row starts at the left edge. Coordinates in the rules start at zero.
const rules = {
  across: {
    task: 'Flip the pattern left to right. Tap squares to turn lights on or off.',
    map: (x, y, end) => [end - x, y],
    why: 'Each light stayed in its row and switched sides.',
  },
  down: {
    task: 'Flip the pattern top to bottom. Light the matching squares.',
    map: (x, y, end) => [x, end - y],
    why: 'Each column stayed in place as its lights flipped top to bottom.',
  },
  half: {
    task: 'Turn the pattern halfway around its center (180°). Light the result.',
    map: (x, y, end) => [end - x, end - y],
    why: 'A half turn reverses both the row order and the column order.',
  },
  right: {
    task: 'Turn the pattern a quarter turn clockwise (90°). Light the result.',
    map: (x, y, end) => [end - y, x],
    why: 'A clockwise quarter turn takes the top edge to the right edge.',
  },
  left: {
    task: 'Turn the pattern a quarter turn counterclockwise (90°). Light the result.',
    map: (x, y, end) => [y, end - x],
    why: 'A counterclockwise quarter turn takes the top edge to the left edge.',
  },
  main: {
    task: 'Reflect the lights across the diagonal from A1 to D4. Keep lights on that line.',
    map: (x, y) => [y, x],
    why: 'A reflection across this diagonal swaps row and column positions.',
  },
  other: {
    task: 'Reflect the lights across the diagonal from E1 to A5. Keep lights on that line.',
    map: (x, y, end) => [end - y, end - x],
    why: 'Rows from the top became columns counted from the right.',
  },
} satisfies Record<string, {
  task: string;
  map: (x: number, y: number, end: number) => [number, number];
  why: string;
}>;

function puzzle(name: string, rule: keyof typeof rules, rows: string[]) {
  const size = rows.length;
  const { map, task, why } = rules[rule];
  const pattern = [...rows.join('')].flatMap((pixel, i) => pixel === '#' ? [i] : []);
  const answer = pattern.map(i => {
    const [x, y] = map(i % size, Math.floor(i / size), size - 1);
    return y * size + x;
  });
  const label = (i: number) => 'ABCDE'[i % size] + (1 + Math.floor(i / size));
  const sample = answer.findIndex((i, k) => i !== pattern[k]);
  return { name, rule, task, size, pattern, answer, label,
    explanation: `${why} ${label(pattern[sample])} moved to ${label(answer[sample])}.` };
}

const levels = [
  puzzle('Corner Lights', 'across', ['##.', '#..', '...']),
  puzzle('Upside Down', 'down', ['#..', '#..', '##.']),
  puzzle('Lightning Bolt', 'across', ['..##', '.##.', '##..', '.#..']),
  puzzle('High Dive', 'down', ['#...', '###.', '..#.', '...#']),
  puzzle('Half a Wheel', 'half', ['.##', '#.#', '...']),
  puzzle('Clock Hands', 'right', ['.#.', '.##', '...']),
  puzzle('Weather Vane', 'right', ['..#.', '####', '..##', '..#.']),
  puzzle('Back in Time', 'left', ['.##.', '#...', '#.##', '.#..']),
  puzzle('Comet Trail', 'half', ['##...', '###..', '.#.#.', '....#', '..#..']),
  puzzle('Across the River', 'main', ['#.##', '..#.', '#...', '..##']),
  puzzle('Spiral Shell', 'left', ['.###.', '#...#', '#.###', '#....', '.##..']),
  puzzle('Falling Stars', 'other', ['..#.#', '.###.', '..#..', '.#.##', '#...#']),
];

function lights(moves: number[]) {
  const lit = new Set<number>();
  for (const i of moves) {
    if (!lit.delete(i)) lit.add(i);
  }
  return lit;
}

function valid(level: number, moves: number[]) {
  const size = levels[level]?.size;
  return !!size && Array.isArray(moves) &&
    moves.every(i => Number.isInteger(i) && i >= 0 && i < size * size);
}

function solved(level: number, moves: number[]) {
  if (!valid(level, moves)) return false;
  const lit = lights(moves);
  const { answer } = levels[level];
  return lit.size === answer.length && answer.every(i => lit.has(i));
}

function hint(level: number, moves: number[]) {
  const { pattern, answer, label } = levels[level];
  const lit = lights(moves);
  for (const i of lit) {
    if (!answer.includes(i)) return `Switch off ${label(i)}. No light in the pattern lands there.`;
  }
  const k = answer.findIndex(i => !lit.has(i));
  if (k < 0) return 'Every light lines up. Press Check to finish.';
  const source = label(pattern[k]);
  const target = label(answer[k]);
  return source === target
    ? `${source} stays in place. Turn on ${target} in your grid.`
    : `Follow the light at ${source}. It lands on ${target} in your grid.`;
}

function feedback(level: number, moves: number[]) {
  const { answer, size } = levels[level];
  const lit = lights(moves);
  if (!lit.size) return 'Tap the dark squares in your grid to switch on the lights.';
  const missing = answer.filter(i => !lit.has(i));
  const extra = [...lit].filter(i => !answer.includes(i));
  if (!missing.length && !extra.length) return 'Every light lines up!';
  const row = 1 + Math.floor((extra[0] ?? missing[0]) / size);
  return extra.length
    ? `Row ${row} has a light in the wrong place. Tap the extra light to switch it off.`
    : `All your lights are in the right places. Look for a missing light in row ${row}.`;
}

function moveFocus(event: KeyboardEvent<HTMLButtonElement>, i: number, size: number) {
  const step: Record<string, number> = {
    ArrowLeft: i % size ? -1 : 0,
    ArrowRight: i % size < size - 1 ? 1 : 0,
    ArrowUp: -size,
    ArrowDown: size,
  };
  if (!Object.hasOwn(step, event.key)) return;
  event.preventDefault();
  event.stopPropagation();
  event.currentTarget.parentElement?.querySelectorAll('button')[i + step[event.key]]?.focus();
}

// Show the axis and direction of the transformation, independent of the puzzle's solution.
function Direction({ rule }: { rule: keyof typeof rules }) {
  const turn = rule === 'left' || rule === 'right' || rule === 'half';
  const angle = rule === 'down' ? 90 : rule === 'main' ? -45 : rule === 'other' ? 45 : 0;
  return (
    <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
      {turn ? (
        <g transform={rule === 'left' ? 'translate(48 0) scale(-1 1)' : undefined}>
          <path d={rule === 'half' ? 'M8 24a16 16 0 0 1 32 0' : 'M24 8a16 16 0 0 1 16 16'} />
          <path d="M32 19l8 7 6-10" />
          <path d="M24 22v4" />
        </g>
      ) : (
        <g transform={`rotate(${angle} 24 24)`}>
          <path d="M24 2v44" strokeDasharray="6 4" strokeWidth="3" />
          <path d="M18 24H4l8-8M4 24l8 8M30 24h14l-8-8M44 24l-8 8" />
        </g>
      )}
    </svg>
  );
}

function Board({ level, moves, onChange, locked }: FairBoardProps) {
  const { size, label, pattern, rule } = levels[level];
  const lit = lights(moves);
  const cells = Array.from({ length: size * size }, (_, i) => i);
  const axis = Array.from({ length: size }, (_, i) => i);
  const labels = (
    <>
      <div className="mm-across" aria-hidden="true">{axis.map(i => <span key={i}>{'ABCDE'[i]}</span>)}</div>
      <div className="mm-down" aria-hidden="true">{axis.map(i => <span key={i}>{i + 1}</span>)}</div>
    </>
  );
  return (
    <div className="mm-board" style={{ '--mm-size': size } as CSSProperties}>
      <div className="mm-pattern" role="img"
        aria-label={`Pattern on a ${size} by ${size} grid. Lights at ${pattern.map(label).join(', ')}.`}>
        Pattern
        <div className="mm-frame">
          {labels}
          <div className="mm-grid">
            {cells.map(i => <span key={i} className="mm-tile" data-lit={pattern.includes(i)} />)}
          </div>
        </div>
      </div>
      <div className="mm-rule" aria-hidden="true">
        <Direction rule={rule} />
        <span>{lit.size}/{pattern.length}</span>
      </div>
      <div className="mm-player" role="group" aria-label="Your lights. Move with the arrow keys and toggle with Space.">
        Your lights
        <div className="mm-frame">
          {labels}
          <div className="mm-grid">
            {cells.map(i => (
              <button key={i} type="button" className="mm-tile" data-lit={lit.has(i)}
                aria-pressed={lit.has(i)} aria-label={label(i)} disabled={locked}
                onKeyDown={event => moveFocus(event, i, size)}
                onClick={() => onChange([...moves, i])} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export const mirrorMagic: FairGame = {
  Board,
  describe(level) {
    const { name, task } = levels[level];
    return { name, task };
  },
  valid, solved, hint, feedback,
  explain(level) { return levels[level].explanation; },
};
