// Synthesised sound: every effect is built with WebAudio oscillators and
// filtered noise — no audio files, no network. Audio starts only after a user
// gesture, as browsers require; M toggles mute.

/** Build a short noise buffer once, reused by kicks, whistles and cheers. */
function makeNoiseBuffer(ctx) {
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.muted = false;
    this.cheerGain = null;
  }

  /** Create the context on first user gesture; safe to call repeatedly. */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
    this.noise = makeNoiseBuffer(this.ctx);
    this.startCrowdBed();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.55;
  }

  /** A low crowd murmur bed that swells with excitement. */
  startCrowdBed() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.6;
    this.cheerGain = this.ctx.createGain();
    this.cheerGain.gain.value = 0.035;
    src.connect(filter).connect(this.cheerGain).connect(this.master);
    src.start();
  }

  /** Raise or lower the crowd bed (0..1). */
  setExcitement(level) {
    if (!this.cheerGain) return;
    const target = 0.03 + level * 0.10;
    this.cheerGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
  }

  /** The thump of boot on ball: low sine drop plus a noise click. */
  kick(power = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.09);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.5 * power, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.14);
    this.noiseBurst(t, 0.05, 900, 0.25 * power);
  }

  /** A short filtered noise burst, the body of kicks and whistles. */
  noiseBurst(t, seconds, frequency, volume) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 1.1;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
    src.stop(t + seconds + 0.02);
  }

  /** The referee's whistle: a warbling square tone, one blast or two. */
  whistle(blasts = 2) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    for (let b = 0; b < blasts; b += 1) {
      const t = t0 + b * 0.45;
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(2350, t);
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 28;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain).connect(osc.frequency);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
      gain.gain.setValueAtTime(0.16, t + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.4);
      lfo.start(t);
      lfo.stop(t + 0.4);
    }
  }

  /** The crowd erupts: a 2.5-second swell of filtered noise. */
  cheer() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 750;
    filter.Q.value = 0.5;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.02, t);
    gain.gain.exponentialRampToValueAtTime(0.5, t + 0.35);
    gain.gain.setValueAtTime(0.5, t + 1.1);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
    src.stop(t + 2.7);
    this.setExcitement(0.9);
    window.setTimeout(() => this.setExcitement(0.25), 2600);
  }

  /** A soft UI click for menus. */
  click() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, t);
    osc.frequency.exponentialRampToValueAtTime(440, t + 0.06);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.09);
  }
}
