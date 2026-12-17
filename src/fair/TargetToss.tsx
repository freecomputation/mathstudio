import type { FairGame, FairBoardProps } from './types.ts';
import './target.css';

// Each turn starts with one of the original tile indices (0–3) and then
// alternates between a sign (4–7) and another unused tile.
const signs = ['+', '−', '×', '÷'];
const names = ['Add', 'Subtract', 'Multiply', 'Divide'];
const rounds = [
  { name: 'Opening Toss', tiles: [3, 5], goal: 8, tip: 'What total do you get if you put both numbers together?' },
  { name: 'Ring the Bell', tiles: [4, 13], goal: 9, tip: 'Start with the larger number. How far is it above the target?' },
  { name: 'Bottle Stack', tiles: [6, 3, 5], goal: 8, tip: 'Try adding the two largest tiles. How much do you need to take away?' },
  { name: 'Close Shave', tiles: [8, 12, 3], goal: 1, tip: 'The two smaller numbers add up to 11. What if you take each away from 12?' },
  { name: 'Ticket Booth', tiles: [5, 8], goal: 40, tip: 'Imagine 5 rolls of 8 tickets. Which sign makes equal groups?' },
  { name: 'Rocket Stand', tiles: [4, 6, 3], goal: 30, tip: 'Three groups of 10 make 30. Can you build 10 first?' },
  { name: 'Lucky Ladder', tiles: [2, 9, 5], goal: 43, tip: 'A multiple of 9 is just 2 above the target. Aim for it first.' },
  { name: 'Fair Shares', tiles: [4, 20], goal: 5, tip: 'Share 20 prizes among 4 players. How many does each get?' },
  { name: 'Triple Treat', tiles: [3, 7, 11], goal: 6, tip: 'Three groups of 6 need 18 treats. Make 18 before you split them.' },
  { name: 'High Striker', tiles: [3, 8, 15, 4], goal: 28, tip: 'Save 8 for the last toss. Can you turn 15 into 5 first?' },
  { name: 'Big Top', tiles: [2, 5, 11, 15], goal: 39, tip: 'Think of 39 as 13 groups of 3. Save the 15 and 5 for the last two tosses.' },
  { name: 'Grand Finale', tiles: [3, 7, 12, 15], goal: 32, tip: 'If the last toss divides by 3, the score just before it must be 96.' },
];

function apply(score: number, sign: number, tile: number) {
  switch (sign) {
    case 4: return score + tile;
    case 5: return score - tile;
    case 6: return score * tile;
    case 7: return score / tile;
    default: return NaN;
  }
}

// Every throw acts on the current score. Never round a quotient or leave a
// sign in the save that cannot be followed by a legal whole-number throw.
function replay(level: number, moves: number[]) {
  const round = rounds[level];
  if (!round || !Number.isInteger(level) || !Array.isArray(moves) ||
      moves.length >= round.tiles.length * 2) return null;
  const { tiles } = round;
  let available = tiles.map((_, index) => index);
  const operations = level < 4 ? [4, 5] : level < 7 ? [4, 5, 6] : [4, 5, 6, 7];
  let options = available;
  let score = 0;
  let equation = '';
  const steps: string[] = [];
  const legal = (op: number) => available.filter(i => {
    const n = apply(score, op, tiles[i]);
    return n >= 0 && Number.isInteger(n);
  });
  for (let index = 0; index < moves.length; index++) {
    const move = moves[index];
    if (!options.includes(move)) return null;
    if (index % 2) {
      if (index > 1) equation = '(' + equation + ')';
      equation += ' ' + signs[move - 4] + ' ';
      options = legal(move);
    } else {
      const tile = tiles[move];
      equation += tile;
      if (index === 0) score = tile;
      else {
        const op = moves[index - 1];
        const value = apply(score, op, tile);
        steps.push(`${score} ${signs[op - 4]} ${tile} = ${value}`);
        score = value;
      }
      available = available.filter(i => i !== move);
      options = operations.filter(op => legal(op).length > 0);
    }
  }
  const finished = available.length === 0;
  return { available, operations, score, equation, steps, options, finished, hit: finished && score === round.goal };
}

// The tree has at most four tiles. Search the actual player's position so
// hints support every valid ordering, including ones not used in the examples.
function continuation(level: number, moves: number[]): number[] | null {
  const state = replay(level, moves)!;
  if (state.finished) return state.hit ? moves : null;
  for (const move of state.options) {
    const path = continuation(level, [...moves, move]);
    if (path) return path;
  }
  return null;
}

function hint(level: number, moves: number[]) {
  const round = rounds[level];
  if (!moves.length) return round.tip;
  if (replay(level, moves)?.hit) return 'Every tile is in play. Check your score!';
  for (let cut = moves.length; cut >= 0; cut--) {
    const path = continuation(level, moves.slice(0, cut));
    if (!path) continue;
    const undo = moves.length - cut;
    const first = undo ? `Undo ${undo === 1 ? 'once' : undo + ' times'}. ` : '';
    const next = path[cut];
    if (next < 4) return first + `Try the ${round.tiles[next]} tile ${cut ? 'next' : 'first'}.`;
    return first + `Try ${signs[next - 4]} next. Aim for a score of ${replay(level, path.slice(0, cut + 2))!.score}.`;
  }
  return round.tip;
}

function Board({ level, moves, onChange, locked }: FairBoardProps) {
  const { tiles, goal } = rounds[level];
  const { score, equation, available, operations, options, finished, hit } = replay(level, moves)!;
  const pending = moves.length > 0 && moves.length % 2 === 0;
  const prompt = finished ? (hit ? 'On target!' : 'All tiles used') :
    moves.length % 2 ? 'Pick a sign' : 'Pick a tile';
  const disabled = (move: number) => locked || !options.includes(move);
  const choose = (move: number) => { if (!disabled(move)) onChange([...moves, move]); };
  return (
    <div className="tt-board" role="group" aria-label="Target Toss">
      <div className="tt-marquee">
        <div className="tt-goal">Target <span>{goal}</span></div>
        <div className="tt-score" aria-live="polite" aria-atomic="true">
          <span>Score</span> <strong>{moves.length ? score : '–'}</strong>
          <span className="sr">{prompt}</span>
        </div>
      </div>
      <div className="tt-strip" data-hit={hit}>
        <span className="tt-equation">{equation}{pending ? '?' : ''}</span>
        <span className="tt-prompt">{prompt}</span>
      </div>
      <div className="tt-rack" role="group" aria-label="Number tiles">
        {tiles.map((tile, i) => (
          <button key={i} type="button" className="tt-tile" data-tt-move={i}
            data-used={!available.includes(i)} disabled={disabled(i)} onClick={() => choose(i)}
            aria-label={`Tile ${tile}${available.includes(i) ? '' : ', used'}`}>{tile}</button>
        ))}
      </div>
      <div className="tt-rack tt-signs" role="group" aria-label="Operations">
        {operations.map(op => (
          <button key={op} type="button" className="tt-sign" data-tt-move={op}
            data-selected={pending && moves.at(-1) === op} disabled={disabled(op)}
            aria-label={names[op - 4]} onClick={() => choose(op)}>{signs[op - 4]}</button>
        ))}
      </div>
    </div>
  );
}

export const targetToss: FairGame = {
  Board,
  describe(level) {
    const { name, goal } = rounds[level];
    return { name, task: `Use each tile once to reach ${goal}. Each sign acts on your score. Whole numbers only.` };
  },
  valid: (level, moves) => replay(level, moves) !== null,
  solved: (level, moves) => replay(level, moves)?.hit ?? false,
  hint,
  feedback(level, moves) {
    if (!moves.length) return 'Pick a number to start your score. Then choose a sign and another number.';
    const { score, finished, available, hit } = replay(level, moves)!;
    if (hit) return 'On target with every tile used!';
    if (finished) {
      const gap = rounds[level].goal - score;
      return `You landed ${Math.abs(gap)} ${gap > 0 ? 'below' : 'above'} the target. Use Undo or try a hint.`;
    }
    if (moves.length % 2 === 0) return 'Pick a lit number to finish the toss. Only whole numbers are allowed.';
    return `${available.length} ${available.length === 1 ? 'tile left' : 'tiles left'}. Pick a sign, then a number to change your score.`;
  },
  explain(level, moves) {
    return replay(level, moves)!.steps.join('. ') + '.';
  },
};
