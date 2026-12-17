import { useId } from 'react';
import type { FairBoardProps, FairGame } from './types.ts';
import './pie.css';

interface Order {
  name: string;
  goal: [number, number];
  tray: [denominator: number, quantity: number][];
  rule?: number | 'mix';
}

const orders: Order[] = [
  { name: 'Half for Two', goal: [1, 2], tray: [[4, 3], [8, 1]] },
  { name: 'Picnic Basket', goal: [3, 4], tray: [[2, 1], [4, 2]] },
  { name: 'Sixth Street', goal: [2, 3], tray: [[3, 1], [6, 3]] },
  { name: 'The Whole Pie', goal: [1, 1], tray: [[2, 1], [3, 2], [6, 2]] },
  { name: 'Three for Tea', goal: [5, 8], tray: [[2, 1], [4, 2], [8, 2]], rule: 3 },
  { name: 'Tenths to Go', goal: [7, 10], tray: [[2, 1], [5, 3], [10, 3]], rule: 3 },
  { name: 'Lunch Rush', goal: [7, 12], tray: [[3, 1], [4, 2], [6, 2]], rule: 3 },
  { name: 'Table for Four', goal: [5, 6], tray: [[3, 1], [4, 3], [12, 3]], rule: 4 },
  { name: 'Fruit Medley', goal: [11, 20], tray: [[4, 2], [5, 2], [10, 3]], rule: 'mix' },
  { name: 'Sunset Sampler', goal: [17, 24], tray: [[3, 2], [4, 2], [8, 3]], rule: 'mix' },
  { name: 'Festival Feast', goal: [19, 20], tray: [[4, 3], [8, 3], [5, 4]], rule: 'mix' },
  { name: 'Last Call', goal: [29, 30], tray: [[6, 4], [5, 4], [10, 3]], rule: 'mix' },
];

// Each move stores the denominator of one unit slice. All tray sizes divide
// 120, so addition, the one-pie limit and answer checks use exact integers.
const WHOLE = 120;
const total = (moves: number[]) => moves.reduce((sum, d) => sum + WHOLE / d, 0);
const target = ({goal: [n, d]}: Order) => n * WHOLE / d;
const count = (moves: number[], d: number) => moves.filter(x => x === d).length;
const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a;
function fraction(units: number) {
  const factor = gcd(units, WHOLE);
  return factor === WHOLE ? String(units / WHOLE) : units / factor + '/' + WHOLE / factor;
}

function valid(level: number, moves: number[]) {
  if (!Number.isInteger(level) || !orders[level] || !Array.isArray(moves)) return false;
  const {tray} = orders[level];
  if (moves.length > tray.reduce((sum, [, n]) => sum + n, 0)) return false;
  for (const d of moves) {
    const slot = tray.find(([size]) => d === size);
    if (!slot || count(moves, d) > slot[1]) return false;
  }
  return total(moves) <= WHOLE;
}

function meetsRule({rule}: Order, moves: number[]) {
  if (rule === 'mix') return new Set(moves).size === 3;
  return !rule || moves.length === rule;
}

// Try combinations of remaining slices, once per combination. This also
// keeps a hint from recommending a move that would violate a later rule.
function canFinish(order: Order, moves: number[], start = 0): boolean {
  const left = target(order) - total(moves);
  if (!left) return meetsRule(order, moves);
  if (left < 0 || (typeof order.rule === 'number' && moves.length >= order.rule)) return false;
  return order.tray.some(([d, n], i) =>
    i >= start && count(moves, d) < n && canFinish(order, [...moves, d], i));
}

function feedback(level: number, moves: number[]) {
  const order = orders[level];
  const left = target(order) - total(moves);
  if (!left) {
    if (meetsRule(order, moves)) return 'That matches the order!';
    return order.rule === 'mix'
      ? 'Right amount! Trade some slices so the plate has all three flavors.'
      : `Right amount! You served ${moves.length} slices. Make it with exactly ${order.rule}.`;
  }
  if (left < 0) return `You have ${fraction(-left)} too much. Use Undo to take slices off the plate.`;
  if (!canFinish(order, moves)) return `You need ${fraction(left)} more. The slices left cannot finish this order. Use Undo.`;
  return `You need ${fraction(left)} more. Which slices could fill that gap?`;
}

function hint(level: number, moves: number[]) {
  const order = orders[level];
  if (target(order) === total(moves) && meetsRule(order, moves)) return 'That matches the order!';
  const kept = [...moves];
  while (kept.length && !canFinish(order, kept)) kept.pop();
  const undo = moves.length - kept.length;
  const steps = undo === 1 ? 'once' : undo + ' times';
  if (total(kept) === target(order)) return `Undo ${steps} to get the exact order.`;
  const common = order.tray.reduce((a, [d]) => a * d / gcd(a, d), 1);
  const left = (target(order) - total(kept)) * common / WHOLE;
  const [next] = order.tray.find(([d, n]) =>
    count(kept, d) < n && canFinish(order, [...kept, d]))!;
  if (undo) return `Undo ${steps}. Then try 1/${next}. That covers ${common / next} of ${common} equal parts.`;
  const equivalent = common === next ? 'one part' : `${common / next} parts`;
  return `Think of ${common} equal parts. You need ${left} more. A 1/${next} slice gives ${equivalent}.`;
}

function explain(level: number, moves: number[]) {
  const common = moves.reduce((a, d) => a * d / gcd(a, d), 1);
  const parts = moves.map(d => common / d).join(' + ');
  const sum = total(moves) * common / WHOLE;
  const reduced = fraction(target(orders[level]));
  const answer = `${sum}/${common}`;
  return `In ${common} equal parts, ${parts} = ${sum}. That's ${answer}${answer === reduced ? '' : ' = ' + reduced}.`;
}

const flavors = [
  { name: 'cherry', jam: '#bd123f', fruit: '#ff4838', glint: '#ffcab0' },
  { name: 'blueberry', jam: '#40268d', fruit: '#6662ee', glint: '#c8eaff' },
  { name: 'peach', jam: '#d1570b', fruit: '#ff9e1a', glint: '#ffff99' },
];

// Draw clockwise from the twelve o'clock mark in exact fractions of a turn.
function point(at: number, radius: number) {
  const angle = 2 * Math.PI * at / WHOLE;
  return [radius * Math.sin(angle), -radius * Math.cos(angle)];
}

function arc(at: number, units: number, r: number) {
  return `M${point(at, r)} A${r} ${r} 0 ${units > WHOLE / 2 ? 1 : 0} 1 ${point(at + units, r)}`;
}

function Plate({ order, moves }: { order: Order; moves: number[] }) {
  const id = useId();
  const goal = target(order);
  let start = 0;
  return (
    <svg className="pie-plate" viewBox="-120 -118 240 240" role="img"
      aria-label={`Pie slices on the plate: ${moves.map(d => '1/' + d).join(', ') || 'none'}. Gold edge marks the order.`}>
      <defs>
        <pattern id={id + '-guide'} width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 8L8 0" stroke="#cd8432" strokeWidth="2" opacity=".32" />
        </pattern>
        {flavors.map(({jam, fruit, glint}, i) => (
          <pattern key={jam} id={id + i} width="26" height="26" patternUnits="userSpaceOnUse">
            <path fill={jam} d="M0 0H26V26H0Z" />
            <path fill={fruit} d="M4 2H12V5H15V12H12V15H4V12H1V5H4ZM18 14H23V16H25V22H22V24H16V21H14V17H18Z" />
            <path fill={glint} d="M4 5H9V7H6V10H4ZM17 17H21V19H17ZM20 4H23V7H20Z" />
          </pattern>
        ))}
      </defs>
      <circle cy="4" r="115" fill="#37407d" stroke="#161433" strokeWidth="3" />
      <circle r="115" fill="#fff7db" stroke="#161433" strokeWidth="3" />
      <circle r="110" fill="#819ecb" stroke="#3e598d" strokeWidth="2" />
      <circle r="104" fill="#fff6db" stroke="#e1f6ff" strokeWidth="4" />
      <circle r="94" fill="#ecdfc9" stroke="#9d8d81" strokeWidth="1.5" />
      {/* The pale striped guide is always visible before adding slices. */}
      {goal === WHOLE ? <circle r="94" fill={`url(#${id}-guide)`} />
        : <path d={arc(0, goal, 94) + 'L0 0Z'} fill={`url(#${id}-guide)`} />}
      {Array.from({length: order.goal[1]}, (_, i) =>
        <path key={i} d={`M0 0 L${point(i * WHOLE / order.goal[1], 94)}`}
          stroke="#958578" strokeWidth="1.25" strokeDasharray="4 3" />)}
      {moves.map((d, i) => {
        const units = WHOLE / d;
        const from = start;
        start += units;
        const [x, y] = point(from + units / 2, 62);
        const index = order.tray.findIndex(([size]) => size === d);
        return (
          <g key={i} className="pie-piece">
            <path d={arc(from, units, 99) + 'L0 0Z'} fill={`url(#${id + index})`} stroke="#42142c" strokeWidth="2.5" />
            <path d={arc(from, units, 93)} fill="none" stroke="#8f390b" strokeWidth="12" />
            <path d={arc(from, units, 94)} fill="none" stroke="#ffb128" strokeWidth="9" />
            <path d={arc(from, units, 94)} fill="none" stroke="#ffed8e" strokeWidth="7" strokeDasharray="4 5" />
            <text x={x} y={y + 5} fill="white" stroke="#241434" strokeWidth="4" paintOrder="stroke"
              fontSize={d >= 10 ? 13 : 16} textAnchor="middle">1/{d}</text>
          </g>
        );
      })}
      {goal === WHOLE ? <circle r="108" stroke="#ffc61c" strokeWidth="7" fill="none" />
        : <path d={arc(0, goal, 108)} fill="none" stroke="#ffc61c" strokeWidth="7" />}
      <path transform={`rotate(${goal * 360 / WHOLE})`} stroke="#3d1d17" strokeWidth="2"
        fill="#ffe23d" d="M-7 -116H7V-108H5V-105H3V-102H-3V-105H-5V-108H-7Z" />
    </svg>
  );
}

function Board({ level, moves, onChange, locked }: FairBoardProps) {
  const order = orders[level];
  const served = total(moves);
  const mix = order.rule === 'mix';
  const ruleCount = mix ? new Set(moves).size : moves.length;
  return (
    <div className="pie-board">
      <Plate order={order} moves={moves} />
      <div className="pie-tally" role="status" aria-atomic="true">
        <span>Order <b>{fraction(target(order))}</b></span>
        <span>On plate <b>{fraction(served)}</b></span>
        <span>{ruleCount}{order.rule ? ' of ' + (mix ? 3 : order.rule) : ''}{mix ? ' flavors' : ruleCount === 1 && !order.rule ? ' slice' : ' slices'}</span>
      </div>
      <div className="pie-tray" role="group" aria-label="Add a slice">
        {order.tray.map(([d, stock], i) => {
          const left = stock - count(moves, d);
          const fits = served + WHOLE / d <= WHOLE;
          const label = !left ? 'Sold out' : !fits ? 'Too big' : left + ' left';
          return (
            <button className="pie-slice" key={d} type="button" data-pie-slice={d}
              aria-label={`Add 1/${d} ${flavors[i].name} slice, ${label}`}
              disabled={locked || !left || !fits} onClick={() => onChange([...moves, d])}>
              <svg viewBox="-26 -26 52 52" aria-hidden="true">
                <circle r="23" fill="#f1c181" stroke="#65382a" strokeWidth="2" />
                <circle r="20" fill="#ffefbf" stroke="#b3501b" strokeWidth="1.5" />
                {Array.from({length: d}, (_, k) =>
                  <path key={k} d={`M0 0 L${point(k * WHOLE / d, 19)}`} stroke="#b08264" strokeWidth="1" />)}
                <path d={arc(0, WHOLE / d, 23) + 'L0 0Z'} fill={flavors[i].fruit} stroke={flavors[i].jam} strokeWidth="2.5" />
              </svg>
              <span>1/{d}</span>
              <small>{label}</small>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const pieShop: FairGame = {
  Board,
  describe(level) {
    const order = orders[level];
    const amount = target(order) === WHOLE ? 'one whole pie' : fraction(target(order)) + ' of a pie';
    const extra = order.rule === 'mix' ? ' using all three flavors'
      : order.rule ? ` using exactly ${order.rule} slices` : '';
    return {name: order.name, task: `Choose slices to serve ${amount}${extra}.`};
  },
  valid,
  solved(level, moves) {
    return valid(level, moves) && total(moves) === target(orders[level]) && meetsRule(orders[level], moves);
  },
  hint,
  feedback,
  explain,
};
