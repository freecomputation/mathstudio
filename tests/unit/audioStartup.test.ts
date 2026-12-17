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
  let now = 0;
  const started: string[] = [];
  const presses: { waveform: Float32Array; rate: number; stopped: boolean }[] = [];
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
    createBuffer(channels: number, length: number) {
      const data = Array.from({length: channels}, () => new Float32Array(length));
      return { duration: 1, channels, getChannelData: (index: number) => data[index] };
    }
    createBufferSource() {
      let press: typeof presses[number] | undefined;
      return {
        connect, loop: false, playbackRate: { value: 1 },
        buffer: null as ReturnType<Context['createBuffer']> | null,
        stop() { if (press) press.stopped = true; },
        start() {
          started.push(this.loop ? 'music' : 'effect');
          if (this.buffer?.channels === 1) {
            press = { waveform: this.buffer.getChannelData(0), rate: this.playbackRate.value, stopped: false };
            presses.push(press);
          }
        },
      };
    }
    async suspend() { this.state = 'suspended'; }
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
    StudioScore: {tracks: {campus: {title: 'Campus'}}, random: () => () => 0.5},
    StudioEffects: {cues: {start: true, tap: true, menu: true, correct: true}, effect: () => sample},
    StudioInstruments: {render: function* () { return sample; }},
    performance: {now: () => now}, setTimeout: (fn: () => void) => fn(), clearTimeout, console,
  };
  runInNewContext(source, sandbox);
  const audio = (sandbox as typeof sandbox & {MathStudioAudio: {
    status(): { muted: boolean; music: number; effects: number };
    set(values: {muted?: boolean; music?: number; effects?: number}): void;
    cue(name: string): void;
    gloveTap(): void;
  }}).MathStudioAudio;
  return {
    audio, started, presses, contexts: () => contexts,
    advance(ms: number) { now += ms; },
    interact(type: string) { allowed = true; doc.dispatchEvent(new Event(type)); },
    show() { doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange')); },
    hide() { doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange')); },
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

test('a glove press unlocks audio and suppresses only the duplicate plain click', () => {
  const p = player({blocked: true});
  p.interact('pointerdown');
  p.audio.gloveTap();
  p.interact('pointerup');
  p.interact('click');
  p.audio.cue('tap');
  expect(p.started).toEqual(['music', 'effect']);
  p.audio.cue('menu');
  p.audio.cue('correct');
  p.advance(250);
  p.audio.cue('tap');
  expect(p.started).toEqual(['music', 'effect', 'effect', 'effect', 'effect']);
  expect(p.contexts()).toBe(1);
});

test('glove taps reuse a short soft sample with pitch variation and no overlapping tails', () => {
  const p = player();
  p.audio.gloveTap();
  p.audio.gloveTap();
  const [a, b] = p.presses;
  expect(a.waveform).toBe(b.waveform);
  expect(a.waveform).toHaveLength(2304);
  expect(a.waveform[0]).toBe(0);
  expect(Math.abs(a.waveform.at(-1)!)).toBe(0);
  const peak = Math.max(...a.waveform.map(Math.abs));
  expect(peak).toBeGreaterThan(0.15);
  expect(peak).toBeLessThan(0.5);
  expect(a.rate).not.toBe(b.rate);
  expect(a.stopped).toBe(true);
  expect(b.stopped).toBe(false);
});

test('glove taps follow effects, mute and tab visibility independently of music', () => {
  const p = player();
  p.audio.set({effects: 0});
  p.audio.gloveTap();
  p.audio.set({effects: 60, muted: true});
  p.audio.gloveTap();
  p.audio.set({music: 0, muted: false});
  p.hide();
  p.audio.gloveTap();
  expect(p.presses).toHaveLength(0);
  p.show();
  p.audio.gloveTap();
  expect(p.presses).toHaveLength(1);
  p.audio.set({muted: true});
  expect(p.presses[0].stopped).toBe(true);
});
