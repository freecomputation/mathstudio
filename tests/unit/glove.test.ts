// @vitest-environment node
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, expect, test, vi } from 'vitest';

const source = readFileSync('studio/preview/glove.js', 'utf8');
function setup(reduced = false) {
  vi.useFakeTimers();
  const tap = vi.fn();
  const dataset: { glove?: string } = {};
  const window = Object.assign(new EventTarget(), { MathStudioAudio: { gloveTap: tap } });
  const document = Object.assign(new EventTarget(), {
    documentElement: { dataset, hasAttribute: () => false },
  });
  runInNewContext(source, {
    window, document, setTimeout, clearTimeout, performance,
    matchMedia: () => ({ matches: reduced }),
  });
  const send = (name: string, extra = {}) => {
    const target = ['pointerdown', 'pointerout', 'visibilitychange'].includes(name) ? document : window;
    const event = Object.assign(new Event(name, {cancelable: true}), {
      pointerId: 9, pointerType: 'mouse', button: 0, isPrimary: true, ...extra,
    });
    expect(target.dispatchEvent(event)).toBe(true);
  };
  return { tap, send, pose: () => dataset.glove };
}
afterEach(() => vi.useRealTimers());

test('a quick tap gets a visible press and rebound without intercepting input', () => {
  const {tap, send, pose} = setup();
  expect(pose()).toBe('idle');
  send('pointerdown');
  send('pointerup');
  expect(pose()).toBe('press');
  vi.advanceTimersByTime(80);
  expect(pose()).toBe('rebound');
  vi.advanceTimersByTime(80);
  expect(pose()).toBe('idle');
  expect(tap).toHaveBeenCalledOnce();
});

test('holding and quickly tapping again cannot leave a stale release timer', () => {
  const {tap, send, pose} = setup();
  send('pointerdown');
  vi.advanceTimersByTime(200);
  expect(pose()).toBe('down');
  send('pointerup', {pointerId: 5});
  expect(pose()).toBe('down');
  send('pointerup');
  vi.advanceTimersByTime(20);
  send('pointerdown');
  vi.advanceTimersByTime(200);
  expect(pose()).toBe('down');
  expect(tap).toHaveBeenCalledTimes(2);
  send('pointerup');
  vi.runAllTimers();
  expect(pose()).toBe('idle');
});

test.each(['pointercancel','pointerout','blur','visibilitychange','pagehide'])('%s releases the glove', name => {
  const {send, pose} = setup();
  send('pointerdown');
  send(name);
  vi.runAllTimers();
  expect(pose()).toBe('idle');
});

test('touch, pen and secondary input leave the game controls alone', () => {
  const {send, tap, pose} = setup();
  for (const extra of [{pointerType: 'touch'}, {pointerType: 'pen'}, {button: 2}, {isPrimary: false}]) {
    send('pointerdown', extra);
    expect(pose()).toBe('idle');
  }
  expect(tap).not.toHaveBeenCalled();
});

test('reduced motion keeps the static glove and audible feedback', () => {
  const {send, tap, pose} = setup(true);
  send('pointerdown');
  expect(pose()).toBe('idle');
  send('pointerup');
  expect(vi.getTimerCount()).toBe(0);
  expect(tap).toHaveBeenCalledOnce();
});
