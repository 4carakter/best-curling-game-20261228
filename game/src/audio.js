// Procedural WebAudio: ice rumble, granite clack, brush swish, hall chimes.
// No audio files; everything is synthesised after the first user gesture.
export class Sfx {
  constructor() { this.ctx = null; this.muted = false; this.slideNodes = null; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.5; return this.muted; }
  noiseBuffer() {
    if (this._nb) return this._nb;
    const len = this.ctx.sampleRate * 1.2, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = last * 3.2; }
    this._nb = buf; return buf;
  }
  // Continuous rumble while a stone slides; level follows its speed.
  slide(level) {
    if (!this.ctx) return;
    if (level <= 0.01) { this.stopSlide(); return; }
    if (!this.slideNodes) {
      const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer(); src.loop = true;
      const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      const gain = this.ctx.createGain(); gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(this.master); src.start();
      this.slideNodes = { src, gain, filter };
    }
    const t = this.ctx.currentTime;
    this.slideNodes.gain.gain.setTargetAtTime(Math.min(0.34, level * 0.34), t, 0.08);
    this.slideNodes.filter.frequency.setTargetAtTime(300 + level * 700, t, 0.1);
  }
  stopSlide() {
    if (!this.slideNodes) return;
    const { src, gain } = this.slideNodes; this.slideNodes = null;
    gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    setTimeout(() => { try { src.stop(); } catch (e) { /* already stopped */ } }, 220);
  }
  clack(strength = 0.5) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, vol = Math.min(0.9, 0.15 + strength);
    // Granite knock: short filtered noise burst plus two inharmonic partials.
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer();
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2100; bp.Q.value = 1.4;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    src.connect(bp).connect(g).connect(this.master); src.start(t); src.stop(t + 0.13);
    for (const [freq, amp] of [[1180, 0.32], [2870, 0.16]]) {
      const o = this.ctx.createOscillator(), og = this.ctx.createGain();
      o.frequency.value = freq * (0.97 + Math.random() * 0.06);
      og.gain.setValueAtTime(vol * amp, t); og.gain.exponentialRampToValueAtTime(0.0008, t + 0.24);
      o.connect(og).connect(this.master); o.start(t); o.stop(t + 0.26);
    }
  }
  swish(intensity = 0.5) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer(); src.playbackRate.value = 1.7;
    const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05 + intensity * 0.1, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.19);
    src.connect(hp).connect(g).connect(this.master); src.start(t); src.stop(t + 0.22);
  }
  tone(freq, at, dur, vol = 0.16, type = 'sine') {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  release() { this.tone(196, 0, 0.16, 0.1, 'triangle'); this.tone(294, 0.05, 0.2, 0.08, 'triangle'); }
  score(good) {
    const notes = good ? [523, 659, 784, 1047] : [392, 330, 262];
    notes.forEach((f, i) => this.tone(f, i * 0.13, 0.5, 0.15, 'triangle'));
  }
  ui() { this.tone(740, 0, 0.07, 0.07, 'triangle'); }
}
