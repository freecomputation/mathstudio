import { afterEach, expect, test, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { credit, dailyPuzzles, dayNumber, fairKey, freshFair, readFair, saveMoves } from '../../src/fair/progress.ts';
import { booths, useFair } from '../../src/fair/useFair.ts';

const games = booths.map(b=>b.game);
const toss = [0,4,1];
const day = 12;

afterEach(()=>vi.unstubAllGlobals());

test('a learner can leave mid-move, resume after a reload, and replay for a single star', () => {
  const storage = new Map<string,string>();
  vi.stubGlobal('localStorage', {
    getItem: (k:string) => storage.get(k) ?? null,
    setItem: (k:string, value:string) => storage.set(k,value),
  });
  const profile = 'fair-reload';
  const first = renderHook(()=>useFair(profile));
  const use = first.result;
  act(()=>use.current.start(0));
  act(()=>use.current.update([0,4]));
  first.unmount();
  const second = renderHook(()=>useFair(profile));
  const restored = second.result;
  expect(restored.current.state.last).toBe(0);
  act(()=>restored.current.start(0));
  expect(restored.current.moves).toEqual([0,4]);
  act(()=>restored.current.check());
  expect(restored.current.notice).toBe('retry');
  expect(restored.current.stars).toBe(0);
  for (let i=0; i<2; i++) {
    act(()=>restored.current.start(0));
    act(()=>restored.current.update(toss));
    act(()=>restored.current.check());
    expect(restored.current.won).toBe(true);
    expect(restored.current.stars).toBe(1);
    expect(restored.current.state.last).toBeNull();
  }
  const stored = window.localStorage.getItem(fairKey(profile));
  expect(readFair(stored,games,dayNumber()).wins[0]).toEqual(toss);
  expect(window.localStorage.getItem(fairKey('other-learner'))).toBeNull();
  act(()=>restored.current.reset());
  expect(JSON.parse(window.localStorage.getItem(fairKey(profile))!).wins).toEqual({});
  second.unmount();
});

test('each daily set offers one challenge per booth and rotates through all 36', () => {
  const all = new Set<number>();
  for (let d=0; d<12; d++) {
    const picks = dailyPuzzles(d);
    expect(picks.map(n=>Math.floor(n/12))).toEqual([0,1,2]);
    picks.forEach(n=>all.add(n));
  }
  expect(all.size).toBe(36);
  expect(dayNumber(new Date(2026,2,9,0,1))-dayNumber(new Date(2026,2,8,23,59))).toBe(1);
});

test('only three distinct daily wins grant a ticket, and tickets survive a change of day', () => {
  let state = freshFair(day);
  expect(dailyPuzzles(day)).toEqual([0,15,30]);
  const submit = (id:number,moves:number[])=>{
    const game = games[Math.floor(id/12)];
    state = credit(saveMoves(state,id,moves),id,game,day);
  };
  submit(0,toss);
  submit(0,toss);
  submit(15,[2,3,6]);
  expect(state.tickets).toEqual([]);
  submit(30,[11,2,6,10,14,9,13,8]);
  submit(15,[2,3,6]);
  expect(state.tickets).toEqual([day]);
  expect(state.daily.stamps).toEqual([0,15,30]);
  const tomorrow = readFair(JSON.stringify(state),games,day+1);
  expect(tomorrow.daily.stamps).toEqual([]);
  expect(tomorrow.tickets).toEqual([day]);
  expect(tomorrow.wins).toEqual(state.wins);
});

test('discard invalid boards and unsolved credits while keeping valid drafts', () => {
  const saved = {wins:{0:[0,5,1],1:[1],12:[4,4],24:[-1],55:[4]},drafts:{2:[0,5],12:[2],24:[9]},last:12};
  const restored = readFair(JSON.stringify(saved),games,day);
  expect(restored.wins).toEqual({12:[4,4]});
  expect(restored.drafts).toEqual({2:[0,5]});
  expect(restored.last).toBeNull();
  expect(readFair('bad json',games,day)).toEqual(freshFair(day));
});

test('unavailable storage keeps the puzzle playable during the current session', ()=>{
  vi.stubGlobal('localStorage',{getItem:()=>null, setItem:()=>{throw Error('storage disabled')}});
  const {result,unmount} = renderHook(()=>useFair('fair-private'));
  act(()=>result.current.start(0));
  act(()=>result.current.update(toss));
  act(()=>result.current.check());
  expect(result.current.temporary).toBe(true);
  expect(result.current.stars).toBe(1);
  unmount();
});
