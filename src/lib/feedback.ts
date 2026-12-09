// Move sounds are synthesised, so there are no audio files to download or license.
export type Cue = 'move' | 'capture' | 'castle' | 'check' | 'promote' | 'end' | 'illegal';

export function cueFor(san: string): Cue {
  if (san.includes('#')) return 'end';
  if (san.includes('+')) return 'check';
  if (san.includes('=')) return 'promote';
  if (san.startsWith('O-O')) return 'castle';
  return san.includes('x') ? 'capture' : 'move';
}

let audio: AudioContext | undefined;

function tone(ctx: AudioContext, at: number, from: number, to: number, length: number, volume: number, type: OscillatorType = 'triangle') {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length);
}

/** A short filtered noise burst: a wooden piece landing. */
function knock(ctx: AudioContext, at: number, pitch: number, volume: number) {
  const length = 0.07;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 6;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = pitch;
  filter.Q.value = 1.4;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(ctx.currentTime + at);
  tone(ctx, at, pitch / 5, pitch / 8, 0.06, volume / 10, 'sine');
}

const SOUNDS: Record<Cue, (ctx: AudioContext) => void> = {
  move: (c) => knock(c, 0, 1100, 1.6),
  capture: (c) => { knock(c, 0, 800, 2.6); knock(c, 0.025, 2200, 1.2); },
  castle: (c) => { knock(c, 0, 1100, 1.6); knock(c, 0.11, 950, 1.6); },
  check: (c) => { knock(c, 0, 1100, 1.8); tone(c, 0.03, 880, 880, 0.16, 0.12); },
  promote: (c) => { knock(c, 0, 1100, 1.6); tone(c, 0.04, 520, 1040, 0.22, 0.12); },
  end: (c) => { knock(c, 0, 900, 2); [523, 659, 784].forEach((f, i) => tone(c, 0.08 + i * 0.11, f, f, 0.3, 0.12)); },
  illegal: (c) => tone(c, 0, 170, 130, 0.14, 0.1, 'square'),
};

const BUZZ: Record<Cue, number | number[]> = {
  move: 12, capture: 30, castle: [12, 60, 12], check: [20, 40, 20], promote: 25, end: [40, 60, 90], illegal: 60,
};

export function feedback(cue: Cue, { sounds, haptics }: { sounds: boolean; haptics: boolean }) {
  // Vibration works on Android browsers; iPhones and desktops ignore it.
  if (haptics) navigator.vibrate?.(BUZZ[cue]);
  if (!sounds) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    SOUNDS[cue](audio);
  } catch {
    // No audio available.
  }
}
