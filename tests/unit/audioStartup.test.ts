// @vitest-environment node
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';

const source = readFileSync('studio/preview/audio.js', 'utf8');

// Use the actual browser controller. Record source starts and model the browser
// leaving the initial resume request pending until the user interacts.
function player(options: { blocked?: boolean; muted?: boolean; hidden?: boolean } = {}) {
  let allowed = !options.blocked;
  let contexts = 0;
  const started: string[] = [];
  const doc = Object.assign(new EventTarget(), {
    hidden: !!options.hidden,
    getElementById: () => ({}),
  });
  const connect = (to: unknown) => to;
  class Context extends EventTarget {
    state = 'suspended';
    currentTime = 0;
    constructor() { super(); contexts++; }
    createGain() { return { connect, gain: { value: 1, setTargetAtTime() {} } }; }
    createBuffer() { return { duration: 1, getChannelData: () => new Float32Array(1) }; }
    createBufferSource() {
      return { connect, loop: false, stop() {}, start() { started.push(this.loop ? 'music' : 'effect'); } };
    }
    resume() {
      if (!allowed) return new Promise<void>(() => {});
      this.state = 'running';
      this.dispatchEvent(new Event('statechange'));
      return Promise.resolve();
    }
  }
  const sample = { left: [0], right: [0], rate: 32000 };
  const sandbox = {
    document: doc, window: new EventTarget(), AudioContext: Context, location: {protocol: 'file:'},
    localStorage: {
      getItem: (key: string) => options.muted && key.endsWith(':mix') ? '{"muted":true}' : null,
      setItem() {},
    },
    StudioScore: {tracks: {campus: {title: 'Campus'}}},
    StudioEffects: {cues: {start: true}, effect: () => sample},
    StudioInstruments: {render: function* () { return sample; }},
    performance, setTimeout: (fn: () => void) => fn(), clearTimeout, console,
  };
  runInNewContext(source, sandbox);
  const audio = (sandbox as typeof sandbox & {MathStudioAudio: {
    status(): { muted: boolean; music: number; effects: number };
    set(values: {muted: boolean}): void;
    cue(name: string): void;
  }}).MathStudioAudio;
  return {
    audio, started, contexts: () => contexts,
    interact(type: string) { allowed = true; doc.dispatchEvent(new Event(type)); },
    show() { doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange')); },
  };
}

test('a fresh game enables both channels and starts title music immediately when allowed', () => {
  const p = player();
  expect(p.audio.status()).toMatchObject({ music: 36, effects: 60, muted: false });
  expect(p.started).toEqual(['music']);
  p.audio.cue('start');
  expect(p.started).toEqual(['music', 'effect']);
});

test.each(['pointerup', 'click', 'keydown'])('blocked autoplay recovers on %s without losing the first effect', type => {
  const p = player({blocked: true});
  expect(p.started).toEqual([]);
  p.interact(type);
  p.audio.cue('start');
  p.interact('click');
  expect(p.contexts()).toBe(1);
  expect(p.started).toEqual(['music', 'effect']);
});

test('a saved mute stays silent until explicitly unmuted', () => {
  const p = player({muted: true});
  p.interact('click');
  p.audio.cue('start');
  expect(p.contexts()).toBe(0);
  expect(p.started).toEqual([]);
  p.audio.set({ muted: false });
  expect(p.started).toEqual(['music']);
});

test('a background launch waits for the tab to become visible', () => {
  const p = player({hidden: true});
  expect(p.contexts()).toBe(0);
  p.show();
  expect(p.started).toEqual(['music']);
});
