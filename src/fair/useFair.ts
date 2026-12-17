import { useEffect, useState } from 'react';
import { playCue } from '../lib/audio.ts';
import { mirrorMagic } from './MirrorMagic.tsx';
import { pieShop } from './PieShop.tsx';
import { targetToss } from './TargetToss.tsx';
import { LEVELS, TOTAL, credit, dailyPuzzles, dayNumber, fairKey, freshFair, readFair, saveMoves, type FairProgress } from './progress.ts';

export const booths = [
  { title: 'Target Toss', topic: 'Arithmetic', game: targetToss, ribbon: 'Sharp Shooter' },
  { title: 'Pie Shop', topic: 'Fractions', game: pieShop, ribbon: 'Star Baker' },
  { title: 'Mirror Magic', topic: 'Symmetry', game: mirrorMagic, ribbon: 'Master of Mirrors' },
];
type Screen = 'hub' | 'levels' | 'play' | 'daily' | 'prizes';
type Notice = 'task' | 'hint' | 'retry' | 'win';

export function useFair(profileId: string) {
  const key = fairKey(profileId);
  const [state, setState] = useState(() => {
    try { return readFair(window.localStorage.getItem(key), booths.map(b=>b.game), dayNumber()) }
    catch { return freshFair(dayNumber()) }
  });
  const [temporary, setTemporary] = useState(false);
  const [screen, setScreen] = useState<Screen>('hub');
  const [id, setId] = useState(0);
  const [notice, setNotice] = useState<Notice>('task');
  const [dailyRun, setDailyRun] = useState(false);
  const [reward, setReward] = useState('');
  const [day, setDay] = useState(dayNumber);
  // Refresh the ticket when the game is left open overnight. Never discard a board in play.
  useEffect(()=>{
    if (screen !== 'daily' && screen !== 'play') return;
    const refresh = () => setDay(dayNumber());
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1);
    const timer = window.setTimeout(refresh, midnight.getTime() - now.getTime() + 100);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', refresh);
    };
  },[day,screen]);
  const group = Math.floor(id / LEVELS);
  const {game} = booths[group];
  const level = id % LEVELS;
  const won = notice === 'win';
  const moves = (won ? state.wins[id] : state.drafts[id]) ?? [];
  const stars = Object.keys(state.wins).length;
  const counts = booths.map((_,i)=>Object.keys(state.wins).filter(k=>Math.floor(Number(k)/LEVELS) === i).length);
  const picks = dailyPuzzles(day);
  const stamps = day === state.daily.day ? state.daily.stamps : [];
  const nextDaily = picks.find(p=>!stamps.includes(p));
  function save(updated: FairProgress) {
    setState(updated);
    try {
      window.localStorage.setItem(key, JSON.stringify(updated));
      setTemporary(false);
    } catch { setTemporary(true) }
  }
  function reset() {
    save(freshFair(dayNumber()));
    setScreen('hub');
    setNotice('task');
  }
  function show(view: Exclude<Screen,'play'>, index?: number) {
    if (index !== undefined) setId(index * LEVELS);
    setDay(dayNumber());
    setScreen(view);
    setNotice('task');
  }
  function go(view: Exclude<Screen,'play'>, index?: number) {
    playCue(view === 'prizes' ? 'cabinet' : 'flip');
    show(view,index);
  }
  function start(puzzle: number, daily = false) {
    setId(puzzle);
    setNotice('task');
    setDailyRun(daily);
    setScreen('play');
    playCue('next');
  }
  function back() {
    if (screen === 'play') go(dailyRun ? 'daily' : 'levels');
    else go('hub');
  }
  function update(next: number[], cue?: 'unmark'|'erase') {
    if (won || !game.valid(level, next)) return;
    save(saveMoves(state, id, next));
    setNotice('task');
    if (cue) playCue(cue);
    else if (game === targetToss) playCue(next.length % 2 ? 'digit' : 'operator');
    else if (game === pieShop) playCue('split');
    else playCue(next.filter(cell=>cell===next[next.length-1]).length % 2 ? 'mark' : 'unmark');
  }
  function hint() {
    if (won) return;
    playCue(notice === 'hint' ? 'close' : 'hint');
    setNotice(notice === 'hint' ? 'task' : 'hint');
  }
  function check() {
    if (won) return;
    const today = dayNumber();
    setDay(today);
    const updated = credit(state,id,game,today);
    if (updated === state) {
      setNotice('retry');
      playCue('retry');
      return;
    }
    const newStar = !state.wins[id];
    const ticket = updated.tickets.length > state.tickets.length;
    const ribbon = newStar && counts[group]+1 === LEVELS;
    const grand = newStar && stars+1 === TOTAL;
    const title = grand ? 'Fair champion!' : ribbon ? booths[group].ribbon + ' ribbon!' : newStar ? 'Star earned!' : 'Solved again!';
    setReward(ticket ? title + ' Daily ticket earned!' : title);
    setNotice('win');
    save(updated);
    playCue(grand ? 'finish' : ribbon || ticket ? 'trophy' : 'correct');
  }
  const remaining = Array.from({length:LEVELS},(_,i)=>group*LEVELS + (level+i+1)%LEVELS)
    .find(p=>!state.wins[p]);
  function next() {
    if (dailyRun) {
      if (nextDaily !== undefined) start(nextDaily,true);
      else go('daily');
    } else if (remaining !== undefined) start(remaining);
    else go('prizes');
  }
  return { state, screen, id, group, level, moves, game, notice, reward, won, temporary, stars,
    counts, picks, stamps, dailyRun, nextDaily, remaining, show, go, start, back, update, hint, check, next, reset };
}

export type Fair = ReturnType<typeof useFair>;
