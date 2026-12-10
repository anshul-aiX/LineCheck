// Synthesised move sounds (no audio files). Call init() from a user action before the first sound.
interface Hit {
  delay?: number;
  tStart: number; tEnd: number; tDur: number; tGain: number;
  kStart: number; kEnd: number; kDur: number; kGain: number;
  cFreq: number; cGain: number; cDur: number;
  lp?: number; q?: number;
}

class ChessSoundEngine {
  ctx: AudioContext | null = null;
  enabled = true;
  t = {
    masterVolume: 1,
    thumpDepth: 90,
    thumpPunch: 0.84,
    woodSharpKnock: 0.65,
    clickSharpness: 3800,
    clickAmount: 0.64,
    captureGapMs: 110,
  };

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  jitter(v: number, amt = 0.03) {
    return v * (1 + (Math.random() * 2 - 1) * amt);
  }

  hit({ delay = 0, tStart, tEnd, tDur, tGain, kStart, kEnd, kDur, kGain, cFreq, cGain, cDur, lp = 2200, q = 3.4 }: Hit) {
    if (!this.enabled) return;
    const ctx = this.init();
    const now = ctx.currentTime + delay;
    const vol = this.t.masterVolume;

    // 1. Weighted thump
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(this.jitter(tStart), now);
    sub.frequency.exponentialRampToValueAtTime(this.jitter(tEnd), now + tDur);
    subG.gain.setValueAtTime(0.001, now);
    subG.gain.linearRampToValueAtTime(tGain * vol, now + 0.003);
    subG.gain.exponentialRampToValueAtTime(0.001, now + tDur);
    sub.connect(subG);
    subG.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + tDur + 0.01);

    // 2. Wood knock body
    const body = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const bodyG = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(this.jitter(kStart), now);
    body.frequency.exponentialRampToValueAtTime(this.jitter(kEnd), now + kDur);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(lp, now);
    bodyG.gain.setValueAtTime(0.001, now);
    bodyG.gain.linearRampToValueAtTime(kGain * vol, now + 0.0015);
    bodyG.gain.exponentialRampToValueAtTime(0.001, now + kDur);
    body.connect(filt);
    filt.connect(bodyG);
    bodyG.connect(ctx.destination);
    body.start(now);
    body.stop(now + kDur + 0.01);

    // 3. Sharp wood transient click
    const size = Math.floor(ctx.sampleRate * cDur);
    const buf = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * 0.16));
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(this.jitter(cFreq, 0.035), now);
    bp.Q.setValueAtTime(q, now);
    const cG = ctx.createGain();
    cG.gain.setValueAtTime(cGain * vol, now);
    cG.gain.exponentialRampToValueAtTime(0.001, now + cDur);
    noise.connect(bp);
    bp.connect(cG);
    cG.connect(ctx.destination);
    noise.start(now);
  }

  savedBaseTap() {
    this.hit({
      tStart: 167.4, tEnd: 62, tDur: 0.09, tGain: 0.55,
      kStart: 780, kEnd: 351, kDur: 0.036, kGain: 0.24,
      cFreq: 2250, cGain: 0.18, cDur: 0.015, lp: 1150, q: 3.0,
    });
  }

  chime(freq: number, delay: number, duration: number, gainMult = 1) {
    if (!this.enabled) return;
    const ctx = this.init();
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.12 * gainMult * this.t.masterVolume, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  move() {
    const { thumpDepth: d, thumpPunch: p, woodSharpKnock: k, clickSharpness: f, clickAmount: c } = this.t;
    this.hit({
      tStart: d * 2.8, tEnd: d, tDur: 0.075, tGain: p,
      kStart: 1220, kEnd: 480, kDur: 0.026, kGain: k,
      cFreq: f, cGain: c, cDur: 0.011,
    });
  }

  capture() {
    const { thumpDepth: d, thumpPunch: p, woodSharpKnock: k, clickSharpness: f, clickAmount: c, captureGapMs } = this.t;
    this.hit({
      delay: 0,
      tStart: d * 3.8, tEnd: d * 1.5, tDur: 0.045, tGain: p * 0.55,
      kStart: 1580, kEnd: 680, kDur: 0.024, kGain: k * 1.25,
      cFreq: f * 1.15, cGain: c * 1.3, cDur: 0.01,
    });
    this.hit({
      delay: captureGapMs / 1000,
      tStart: d * 2.7, tEnd: d * 0.92, tDur: 0.095, tGain: p * 1.2,
      kStart: 1120, kEnd: 430, kDur: 0.03, kGain: k * 1.1,
      cFreq: f * 0.98, cGain: c * 1.15, cDur: 0.012,
    });
  }

  check() {
    this.savedBaseTap();
    this.chime(659.25, 0.025, 0.24, 0.95);
  }

  gameEnd() {
    this.savedBaseTap();
    this.chime(523.25, 0.04, 0.36, 0.95);
    this.chime(392.0, 0.16, 0.5, 1.1);
  }
}

export const chessSounds = new ChessSoundEngine();
