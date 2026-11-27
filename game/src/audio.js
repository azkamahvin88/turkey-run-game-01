// Gobble Dash — synthesized sound effects.
// One job: every sound the game makes, built with WebAudio oscillators
// and noise. No audio files, no network, nothing to load.

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  // The AudioContext must be created from a user gesture in most
  // browsers; creating it lazily on the first sound keeps the title
  // screen silent-safe and the game audible after the first keypress.
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return this.context;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.context = new AC();
    } catch (err) {
      this.context = null;
    }
    return this.context;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo, delay) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (err) {
      // Sound is garnish: never let it break the game.
    }
  }

  noise(dur, vol, delay) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (delay || 0);
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.15, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t0);
    } catch (err) {
      // Sound is garnish.
    }
  }

  // The turkey's signature: two quick descending gobbles.
  gobble() {
    this.tone(320, 0.09, 'square', 0.08, 180);
    this.tone(280, 0.11, 'square', 0.08, 150, 0.1);
  }

  jump() {
    this.tone(280, 0.16, 'sine', 0.12, 620);
  }

  slide() {
    this.noise(0.14, 0.08);
  }

  pickup() {
    this.tone(880, 0.09, 'triangle', 0.12);
    this.tone(1318, 0.12, 'triangle', 0.1, null, 0.07);
  }

  feather() {
    this.tone(660, 0.1, 'triangle', 0.12);
    this.tone(990, 0.1, 'triangle', 0.12, null, 0.08);
    this.tone(1320, 0.16, 'triangle', 0.12, null, 0.16);
  }

  dash() {
    this.noise(0.2, 0.14);
    this.tone(500, 0.2, 'sawtooth', 0.06, 1200);
  }

  hit() {
    this.noise(0.22, 0.2);
    this.tone(160, 0.25, 'sawtooth', 0.12, 60);
  }

  alarm() {
    this.tone(520, 0.12, 'square', 0.07, 700);
    this.tone(520, 0.12, 'square', 0.07, 700, 0.16);
  }

  hide() {
    this.tone(440, 0.12, 'sine', 0.08, 220);
  }

  caught() {
    this.tone(392, 0.22, 'sawtooth', 0.12, 300);
    this.tone(311, 0.22, 'sawtooth', 0.12, 220, 0.2);
    this.tone(233, 0.5, 'sawtooth', 0.12, 110, 0.4);
  }

  win() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((n, i) => this.tone(n, 0.18, 'triangle', 0.12, null, i * 0.12));
  }

  click() {
    this.tone(700, 0.05, 'triangle', 0.08);
  }

  stageClear() {
    this.tone(784, 0.12, 'triangle', 0.1);
    this.tone(1046, 0.2, 'triangle', 0.1, null, 0.1);
  }
}
