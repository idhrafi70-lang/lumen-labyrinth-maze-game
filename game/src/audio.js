// All sound is synthesized with WebAudio: soft footsteps, star chimes,
// a portal hum, a shade sting and a small win fanfare. No audio files.
export class GardenAudio {
  constructor() { this.ctx = null; this.muted = false; this.ambientNodes = null; }
  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  tone(freq, seconds, type = 'sine', gain = 0.08, when = 0, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + seconds + 0.05);
  }
  footstep() { this.tone(180 + Math.random() * 60, 0.07, 'triangle', 0.018); }
  bumpWall() { this.tone(95, 0.09, 'square', 0.025); }
  collectStar(index) {
    const base = [659, 784, 988][index] || 880;
    this.tone(base, 0.35, 'sine', 0.09);
    this.tone(base * 1.5, 0.45, 'sine', 0.05, 0.07);
  }
  portalOpens() { [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.07, i * 0.11)); }
  shadeSting() { this.tone(320, 0.4, 'sawtooth', 0.05, 0, 110); }
  hintChime() { this.tone(1175, 0.3, 'sine', 0.05); this.tone(1568, 0.4, 'sine', 0.04, 0.09); }
  winFanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.6, 'triangle', 0.09, i * 0.13)); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
