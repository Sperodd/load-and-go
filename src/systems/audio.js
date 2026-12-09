// Procedural Web Audio: engine drone, noise-burst impacts and UI tones.
export const Snd = {
  ctx: null, on: true,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = new (window.AudioContext || window.webkitAudioContext)(); this.ctx = C;
    this.master = C.createGain(); this.master.gain.value = .55; this.master.connect(C.destination);
    const o1 = C.createOscillator(); o1.type = 'sawtooth'; const o2 = C.createOscillator(); o2.type = 'square';
    const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320; const g = C.createGain(); g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.master); o1.start(); o2.start(); this.eng = { o1, o2, g };
    const len = C.sampleRate; const b = C.createBuffer(1, len, C.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = b;
  },
  engine(on, v, a) {
    if (!this.ctx) return; const t = this.ctx.currentTime; const f = 36 + v * 3.6 + Math.max(0, a) * 7;
    this.eng.o1.frequency.setTargetAtTime(f, t, .12); this.eng.o2.frequency.setTargetAtTime(f * .5, t, .12);
    this.eng.g.gain.setTargetAtTime(on && this.on ? .05 : 0, t, .25);
  },
  hit(gain, freq, dur, type = 'lowpass') {
    if (!this.ctx || !this.on) return; const C = this.ctx, t = C.currentTime;
    const s = C.createBufferSource(); s.buffer = this.noise; const f = C.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = C.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
  },
  tone(freq, dur, type = 'sine', gain = .12, when = 0) {
    if (!this.ctx || !this.on) return; const C = this.ctx, t = C.currentTime + when;
    const o = C.createOscillator(); o.type = type; o.frequency.value = freq; const g = C.createGain();
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + .05);
  },
  thud(k) { this.hit(.15 + .55 * k, 160, .2); },
  crash() { this.hit(.5, 2200, .45, 'highpass'); this.hit(.6, 280, .35); this.tone(180, .25, 'sawtooth', .06); },
  click() { this.tone(620, .06, 'triangle', .12); },
  warn() { this.tone(560, .1, 'sine', .1); this.tone(560, .1, 'sine', .1, .16); },
  cash() { this.tone(988, .1, 'square', .06); this.tone(1319, .3, 'square', .06, .09); },
  fail() { this.tone(300, .25, 'triangle', .12); this.tone(220, .4, 'triangle', .12, .22); },
};
