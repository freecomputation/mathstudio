import type { FairGame } from './types.ts';

export const LEVELS = 12;
export const TOTAL = 3 * LEVELS;

export type FairProgress = {
  wins: Record<number, number[]>;
  drafts: Record<number, number[]>;
  last: number | null;
  daily: { day: number; stamps: number[] };
  tickets: number[];
};

export function dayNumber(now = new Date()) {
  // Use the learner's calendar day even across daylight saving changes.
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
}

export function dailyPuzzles(day: number) {
  // Each booth visits all twelve levels once every twelve local days.
  return [5, 7, 11].map((step, booth) =>
    booth * LEVELS + ((day * step + booth * 3) % LEVELS + LEVELS) % LEVELS);
}

export function freshFair(day: number): FairProgress {
  return { wins: {}, drafts: {}, last: null, daily: { day, stamps: [] }, tickets: [] };
}

export function fairKey(profile: string) {
  return 'mathstudio.fair.1:' + profile;
}

export function readFair(raw: string | null, games: FairGame[], day: number) {
  const clean = freshFair(day);
  if (!raw) return clean;
  let saved: Partial<FairProgress>;
  try { saved = JSON.parse(raw) } catch { return clean }
  if (!saved || typeof saved !== 'object') return clean;
  for (let id = 0; id < TOTAL; id++) {
    const game = games[Math.floor(id / LEVELS)];
    const level = id % LEVELS;
    for (const key of ['drafts', 'wins'] as const) {
      const moves = saved[key]?.[id];
      if (!Array.isArray(moves) || !moves.length || moves.length > 4096 ||
          !moves.every(Number.isSafeInteger) || !game.valid(level, moves)) continue;
      if (key === 'drafts' || game.solved(level, moves)) clean[key][id] = moves;
    }
  }
  if (typeof saved.last === 'number' && Number.isInteger(saved.last) && clean.drafts[saved.last]) clean.last = saved.last;
  if (Array.isArray(saved.tickets)) clean.tickets = [...new Set<number>(saved.tickets.filter(Number.isSafeInteger))];
  const daily = saved.daily;
  if (daily?.day === day && Array.isArray(daily.stamps)) {
    clean.daily.stamps = dailyPuzzles(day).filter(id => clean.wins[id] && daily.stamps.includes(id));
  }
  return clean;
}

export function saveMoves(state: FairProgress, id: number, moves: number[]): FairProgress {
  const drafts = { ...state.drafts };
  if (moves.length) drafts[id] = moves;
  else delete drafts[id];
  const last = moves.length ? id : state.last === id ? null : state.last;
  return { ...state, drafts, last };
}

export function credit(state: FairProgress, id: number, game: FairGame, day: number): FairProgress {
  const moves = state.drafts[id];
  if (!moves || !game.valid(id % LEVELS, moves) || !game.solved(id % LEVELS, moves)) return state;
  const next = saveMoves(state, id, []);
  next.wins = { ...state.wins, [id]: moves };
  const stamps = state.daily.day === day ? state.daily.stamps : [];
  next.daily = { day, stamps };
  if (dailyPuzzles(day).includes(id) && !stamps.includes(id)) {
    next.daily.stamps = [...stamps, id];
    if (next.daily.stamps.length === 3 && !state.tickets.includes(day)) {
      next.tickets = [...state.tickets, day];
    }
  }
  return next;
}
