// audio.js — tiny procedural sound effects for The Quiet Ledger.
// Everything is synthesized with WebAudio; no audio files are shipped.

const SFX = {
  ctx: null,
  muted: false,
  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  },
  tone(freq, dur, type, vol, when, slideTo) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  },
  // Soft footstep tick; volume falls with distance from the listener.
  footstep(distance) {
    const v = clamp(0.05 - distance / 9000, 0.004, 0.05);
    this.tone(170 + Math.random() * 40, 0.05, "triangle", v);
  },
  pickup() {
    this.tone(660, 0.12, "sine", 0.09);
    this.tone(990, 0.18, "sine", 0.08, 0.09);
  },
  alert() {
    this.tone(220, 0.22, "sawtooth", 0.07, 0, 440);
    this.tone(440, 0.18, "sawtooth", 0.05, 0.16, 660);
  },
  suspicious() {
    this.tone(330, 0.14, "triangle", 0.06, 0, 415);
  },
  caught() {
    this.tone(180, 0.4, "sawtooth", 0.09, 0, 70);
  },
  exitOpen() {
    this.tone(523, 0.12, "sine", 0.08);
    this.tone(659, 0.12, "sine", 0.08, 0.1);
    this.tone(784, 0.22, "sine", 0.09, 0.2);
  },
  levelClear() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, "sine", 0.08, i * 0.11));
  },
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  },
};
