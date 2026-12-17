import type { RoomId } from '../../shared/types.ts';

export type SoundRoom = 'campus' | 'book' | 'cabinet' | RoomId;
type Cue = 'tap' | 'menu' | 'close' | 'start' | 'home' | 'book' | 'cabinet' | 'next' |
  'previous' | 'lesson' | 'hint' | 'zoom' | 'help' | 'correct' | 'retry' | 'trophy' | 'finish' |
  'award' | 'locked' | 'calculator' | 'digit' | 'operator' | 'equals' | 'clear' | 'erase' |
  'split' | 'mark' | 'unmark' | 'confirm' | 'test' | 'flip';

export interface Mix {
  music: number;
  effects: number;
  muted: boolean;
}
interface AudioStatus extends Mix {
  available: boolean;
  persistent: boolean;
  scene: SoundRoom;
  track: string;
  playing: SoundRoom | '';
  paused: boolean;
}

declare global {
  interface Window {
    MathStudioAudio?: {
      set: (settings: Partial<Mix>) => AudioStatus;
      status: () => AudioStatus;
      room: (room: SoundRoom) => void;
      cue: (action: Cue, variant?: number) => void;
      gloveTap: () => void;
      speaking: (enabled: boolean) => void;
    };
    StudioScore?: { tracks: Record<SoundRoom, {title: string; bpm: number; beats: number}> };
  }
}

export const channels: Record<SoundRoom,string> = {
  campus: 'School entrance', book: 'Lesson book', classroom: 'Classroom',
  workshop: 'Clock tower', arcade: 'Probability fair', observatory: 'Observatory', cabinet: 'Trophy case',
};
export const sound = () => window.MathStudioAudio;
export function playCue(name: Cue, variant = 0) {
  sound()?.cue(name, variant);
}
export function setRoom(id: SoundRoom) { sound()?.room(id); }

let fallbackTimer: number | null = null;
let speaking: SpeechSynthesisUtterance | null = null;

function clearWatchdog() {
  if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
  fallbackTimer = null;
}

export function cancelSpeech(): void {
  speaking = null;
  clearWatchdog();
  sound()?.speaking(false);
  try {window.speechSynthesis?.cancel()} catch { /* Speech service may be missing. */ }
}

function pickLocalEnglishVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | undefined {
  try {
    const voices = synth.getVoices();
    return (
      voices.find((v) => v.localService && v.lang.toLowerCase().startsWith('en')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en'))
    );
  } catch {
    return undefined;
  }
}

export function formatForSpeech(text: string): string {
  return text
    .replace(/−/g, ' minus ')
    .replace(/(\d+)\/(\d+)/g, '$1 over $2')
    .replace(/²/g, ' squared ');
}

export function speakNarration(text: string, onFallback: (readableText: string) => void): void {
  cancelSpeech();
  if (
    typeof window === 'undefined' ||
    !window.speechSynthesis ||
    typeof window.SpeechSynthesisUtterance !== 'function'
  ) {
    onFallback(text);
    return;
  }

  try {
    const synth = window.speechSynthesis;
    const utterance = new window.SpeechSynthesisUtterance(formatForSpeech(text));
    utterance.lang = 'en-US';
    utterance.rate = 0.92;
    const localVoice = pickLocalEnglishVoice(synth);
    if (localVoice) {
      utterance.voice = localVoice;
    }

    speaking = utterance;
    const finish = () => {
      if (speaking !== utterance) return false;
      clearWatchdog();
      speaking = null;
      sound()?.speaking(false);
      return true;
    };
    utterance.onstart = () => {
      if (speaking !== utterance) return;
      clearWatchdog();
      sound()?.speaking(true);
    };
    utterance.onend = finish;
    utterance.onerror = event => {
      if (finish() && !['canceled', 'interrupted'].includes(event.error)) onFallback(text);
    };
    sound()?.speaking(true);
    fallbackTimer = window.setTimeout(() => {
      if (speaking === utterance && !synth.speaking && finish()) {
        synth.cancel();
        onFallback(text);
      }
    }, 700);
    synth.speak(utterance);
  } catch {
    cancelSpeech();
    onFallback(text);
  }
}
