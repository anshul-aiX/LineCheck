import { chessSounds } from './chessSounds';

export type Cue = 'move' | 'capture' | 'castle' | 'check' | 'promote' | 'end' | 'draw' | 'illegal';

export function cueFor(san: string): Cue {
  if (san.includes('#')) return 'end';
  if (san.includes('+')) return 'check';
  if (san.includes('=')) return 'promote';
  if (san.startsWith('O-O')) return 'castle';
  return san.includes('x') ? 'capture' : 'move';
}

const BUZZ: Record<Cue, number | number[]> = {
  move: 12, capture: 30, castle: [12, 60, 12], check: [20, 40, 20], promote: 25, end: [40, 60, 90], draw: [30, 50, 30], illegal: 60,
};

// The first sound set: plain synthesised tones, with a low buzz for an illegal move.
let ctx: AudioContext | null = null;
function tone(freq: number, start: number, length: number, type: OscillatorType, volume: number, slideTo?: number) {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx ??= new AudioCtx();
  if (ctx.state === 'suspended') void ctx.resume();
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}
function classic(cue: Cue) {
  switch (cue) {
    case 'capture': tone(220, 0, 0.12, 'triangle', 0.35, 90); tone(520, 0, 0.05, 'square', 0.12); break;
    case 'check': tone(660, 0, 0.1, 'triangle', 0.3); tone(880, 0.1, 0.16, 'triangle', 0.3); break;
    case 'end': case 'draw': tone(523, 0, 0.18, 'sine', 0.3); tone(659, 0.16, 0.18, 'sine', 0.3); tone(784, 0.32, 0.36, 'sine', 0.3); break;
    default: tone(300, 0, 0.08, 'triangle', 0.35, 150); // move, castling, promotion
  }
}
// A short low buzz, so a wrong move is easy to tell apart.
function buzz() {
  tone(130, 0, 0.16, 'sawtooth', 0.16);
  tone(122, 0.02, 0.16, 'square', 0.08);
}

/** A little tune for solving a puzzle, a brilliant move or a great move. Each one sounds different. */
export function celebrate(kind: 'solved' | 'retry' | 'brilliant' | 'great', { sounds, haptics }: { sounds: boolean; haptics: boolean }) {
  if (haptics) navigator.vibrate?.(kind === 'solved' ? [15, 40, 15, 40, 40] : [20, 40, 20]);
  if (!sounds) return;
  try {
    if (kind === 'solved') {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.22, 'triangle', 0.22));
      tone(1568, 0.34, 0.4, 'sine', 0.14);
      for (let i = 0; i < 6; i++) tone(2400 + i * 330, 0.12 + i * 0.05, 0.05, 'square', 0.04);
    } else if (kind === 'retry') {
      tone(440, 0, 0.14, 'triangle', 0.22); tone(587, 0.1, 0.14, 'triangle', 0.22); tone(740, 0.2, 0.28, 'triangle', 0.22);
    } else if (kind === 'brilliant') {
      [1319, 1568, 1976, 2637].forEach((f, i) => tone(f, i * 0.07, 0.35, 'sine', 0.15));
      tone(330, 0, 0.5, 'sine', 0.2, 660);
    } else {
      tone(392, 0, 0.2, 'sine', 0.24); tone(587, 0.14, 0.36, 'sine', 0.22);
    }
  } catch {
    // No audio available.
  }
}

export function feedback(cue: Cue, { sounds, haptics, soundStyle = 'natural' }: { sounds: boolean; haptics: boolean; soundStyle?: 'natural' | 'classic' }) {
  // Vibration works on Android browsers; iPhones and desktops ignore it.
  if (haptics) navigator.vibrate?.(BUZZ[cue]);
  // The sound switch in Settings controls the engine directly.
  chessSounds.enabled = sounds;
  try {
    if (!sounds) return;
    if (cue === 'illegal') { buzz(); return; }
    if (soundStyle === 'classic') { classic(cue); return; }
    if (cue === 'end' || cue === 'draw') chessSounds.gameEnd();
    else if (cue === 'check') chessSounds.check();
    else if (cue === 'capture') chessSounds.capture();
    else chessSounds.move(); // moves, castling and promotion
  } catch {
    // No audio available.
  }
}
