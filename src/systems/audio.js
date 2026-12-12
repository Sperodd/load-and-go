// Web Audio: synthesized engine (engineSynth.js), sampled cargo impacts
// (assets/audio/sfx, Kenney CC0), looping background music and synth UI tones.
// See docs/ASSETS.md for which sound each item uses.
//
// Mixing: everything → master (mute button) → speakers. Effects and the engine go
// through sfxBus, music through bgmGain; their volumes (0..1) are set in the
// settings panel and remembered in the UI prefs.
//
// Focus: sound plays only while the game window is focused. Leaving it (another tab,
// another program) fades out and suspends the whole audio clock, so the music continues
// from the same place on return. Effects asked for in the meantime are dropped, not queued.
import { createEngine } from './engineSynth.js';
import { save, getPref, setPref } from './save.js';

const SFX_DIR = 'assets/audio/sfx/';
const BGM_URL = 'assets/audio/bgm/HappyClappyLoop.wav';
const SFX_GROUPS = [
  'impactSoft_medium', 'impactSoft_heavy', 'impactWood_light', 'impactWood_medium', 'impactWood_heavy',
  'impactPlank_medium', 'impactMetal_medium', 'impactMetal_heavy', 'impactPunch_heavy',
  'impactGeneric_light', 'impactGlass_light', 'impactGlass_medium',
];
const VARIANTS = 5;
const TRUCK_ENGINE = ['small', 'medium', 'large'];   // index = save.upg.truck
// Fake gearbox so the engine revs up and drops at shifts instead of rising forever (m/s).
const GEARS = [0, 3.5, 7.5, 12, 18];

export const Snd = {
  ctx: null, on: true, focused: true, engOn: false, sfx: {}, bgmVol: .32,            // bgmVol: music level at 100 % in the settings
  vol: { sfx: getPref('vol.sfx', 1), bgm: getPref('vol.bgm', 1) },
  init() {
    if (this.ctx) { if (this.focused && this.ctx.state !== 'running') this.ctx.resume(); return; }
    const C = new (window.AudioContext || window.webkitAudioContext)(); this.ctx = C;
    this.master = C.createGain(); this.master.gain.value = this.on ? .55 : 0;
    this.focusGain = C.createGain(); this.focusGain.gain.value = this.focused ? 1 : 0; this.master.connect(this.focusGain); this.focusGain.connect(C.destination);
    this.sfxBus = C.createGain(); this.sfxBus.gain.value = this.vol.sfx; this.sfxBus.connect(this.master);
    this.eng = createEngine(C, this.sfxBus, TRUCK_ENGINE[save.upg.truck] || 'small');
    const len = C.sampleRate; const b = C.createBuffer(1, len, C.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = b;
    this.loadSamples(); this.startMusic();
    if (!this.focused) C.suspend();
  },
  /** The game window gained / lost the focus: resume or pause all sound (events at the end of this file). */
  setFocused(v) {
    if (v === this.focused) return;
    this.focused = v; clearTimeout(this.sleepT);
    if (!this.ctx) return;
    const C = this.ctx, g = this.focusGain.gain;
    g.cancelScheduledValues(C.currentTime); g.setTargetAtTime(v ? 1 : 0, C.currentTime, v ? .08 : .02);
    if (v) { this.eng.setOn(this.engOn); C.resume(); }
    else this.sleepT = setTimeout(() => C.suspend(), 120);          // after the short fade, so it does not click
  },
  /** Mute / unmute everything (engine, music, effects). */
  setOn(v) {
    this.on = !!v;
    if (this.ctx) this.master.gain.setTargetAtTime(this.on ? .55 : 0, this.ctx.currentTime, .05);
  },
  /** Volume of one bus, kind 'sfx' (effects + engine) or 'bgm' (music), v 0..1. Remembered. */
  setVolume(kind, v) {
    v = Math.max(0, Math.min(1, v)); this.vol[kind] = v; setPref('vol.' + kind, v);
    if (!this.ctx) return;
    const g = kind === 'sfx' ? this.sfxBus : this.bgmGain;
    g?.gain.setTargetAtTime(kind === 'sfx' ? v : v * this.bgmVol, this.ctx.currentTime, .05);
  },

  // ---- samples
  loadSamples() {
    for (const g of SFX_GROUPS) for (let i = 0; i < VARIANTS; i++) {
      const name = `${g}_00${i}`;
      fetch(SFX_DIR + name + '.ogg').then(r => r.arrayBuffer()).then(a => this.ctx.decodeAudioData(a))
        .then(buf => { (this.sfx[g] ||= [])[i] = buf; }).catch(() => { /* missing file: stay silent */ });
    }
  },
  /** Play a random variant of a sample group. gain 0..1, slight pitch jitter so repeats differ. */
  play(group, gain = 1) {
    if (!this.ctx || !this.on || !this.focused || !group) return;
    const list = (this.sfx[group] || []).filter(Boolean); if (!list.length) return;
    const C = this.ctx, s = C.createBufferSource(); s.buffer = list[Math.floor(Math.random() * list.length)];
    s.playbackRate.value = .94 + Math.random() * .12;
    const g = C.createGain(); g.gain.value = Math.max(0, Math.min(1.2, gain));
    s.connect(g); g.connect(this.sfxBus); s.start();
  },

  // ---- music
  startMusic() {
    const C = this.ctx;
    this.bgmGain = C.createGain(); this.bgmGain.gain.value = 0; this.bgmGain.connect(this.master);
    fetch(BGM_URL).then(r => r.arrayBuffer()).then(a => C.decodeAudioData(a)).then(buf => {
      const s = C.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(this.bgmGain); s.start();
      this.bgmGain.gain.setTargetAtTime(this.bgmVol * this.vol.bgm, C.currentTime, .8);   // fade in
    }).catch(() => { /* no music file: play without it */ });
  },

  // ---- engine: on = driving, v = speed (m/s), a = longitudinal accel (m/s²)
  engine(on, v, a) {
    this.engOn = on; if (!this.ctx || !this.focused) return;
    const size = TRUCK_ENGINE[save.upg.truck] || 'small';
    if (this.eng.size !== size) this.eng.setSize(size);
    const sp = Math.max(0, v); let gi = 0; while (gi < GEARS.length - 2 && sp > GEARS[gi + 1]) gi++;
    const lo = GEARS[gi], hi = GEARS[gi + 1];
    const rpm = sp < .3 ? 0 : .12 + .78 * Math.min(1, (sp - lo) / (hi - lo));
    const throttle = Math.max(0, Math.min(1, a / 2.3));
    this.eng.setOn(on); this.eng.update(rpm, throttle);
  },

  // ---- synth effects
  hit(gain, freq, dur, type = 'lowpass') {
    if (!this.ctx || !this.on || !this.focused) return; const C = this.ctx, t = C.currentTime;
    const s = C.createBufferSource(); s.buffer = this.noise; const f = C.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = C.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxBus); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
  },
  tone(freq, dur, type = 'sine', gain = .12, when = 0) {
    if (!this.ctx || !this.on || !this.focused) return; const C = this.ctx, t = C.currentTime + when;
    const o = C.createOscillator(); o.type = type; o.frequency.value = freq; const g = C.createGain();
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + dur + .05);
  },
  thud(k) { this.hit(.15 + .55 * k, 160, .2); },
  crash() { this.hit(.5, 2200, .45, 'highpass'); this.hit(.6, 280, .35); this.tone(180, .25, 'sawtooth', .06); },
  click() { this.tone(620, .06, 'triangle', .12); },
  warn() { this.tone(560, .1, 'sine', .1); this.tone(560, .1, 'sine', .1, .16); },
  cash() { this.tone(988, .1, 'square', .06); this.tone(1319, .3, 'square', .06, .09); },
  fail() { this.tone(300, .25, 'triangle', .12); this.tone(220, .4, 'triangle', .12, .22); },
};

// ---- window focus: covers other tabs (hidden) and other programs in front (visible, not focused)
const inFront = () => !document.hidden && document.hasFocus();
Snd.focused = inFront();
addEventListener('blur', () => Snd.setFocused(false));
addEventListener('focus', () => Snd.setFocused(!document.hidden));
addEventListener('pageshow', () => Snd.setFocused(inFront()));
document.addEventListener('visibilitychange', () => Snd.setFocused(inFront()));
addEventListener('pointerdown', () => Snd.setFocused(true), true);   // a press in the page always means it is in use
