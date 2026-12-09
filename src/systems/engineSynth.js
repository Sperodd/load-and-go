// Procedural diesel-truck engine for Web Audio.
// Layers: harmonic "growl" at the firing frequency, a sub rumble at half that,
// uneven-firing amplitude wobble, and load-dependent exhaust noise. Everything
// runs through a waveshaper + lowpass whose brightness follows throttle.
//
//   const eng = createEngine(ctx, destination, 'small');
//   eng.update(rpm01, throttle01);   // call every frame (0..1 each)
//   eng.setOn(true);                 // fade in / out
//   eng.setSize('large');            // switch truck class

export const ENGINE_PRESETS = {
  //          firing Hz at idle / max rpm, sub rumble level, base cutoff, volume
  small:  { idleHz: 28, maxHz: 95, sub: .35, cutoff: 520, vol: .9 },
  medium: { idleHz: 24, maxHz: 80, sub: .5,  cutoff: 440, vol: 1.0 },
  large:  { idleHz: 19, maxHz: 64, sub: .7,  cutoff: 360, vol: 1.1 },
};

function growlWave(ctx) {
  // Odd/even harmonics with a bump around 3-6 gives a diesel "chug" timbre.
  const n = 24, real = new Float32Array(n), imag = new Float32Array(n);
  for (let k = 1; k < n; k++) {
    const bump = k >= 3 && k <= 6 ? 1.6 : 1;
    imag[k] = (bump / k) * (k % 2 ? 1 : .7);
  }
  return ctx.createPeriodicWave(real, imag);
}

function driveCurve(amount) {
  const n = 1024, c = new Float32Array(n), k = amount * 40 + 1;
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
  return c;
}

export function createEngine(ctx, destination, size = 'small') {
  let p = ENGINE_PRESETS[size] || ENGINE_PRESETS.small;
  let on = false, lastDrive = -1;
  // Variation state: rpm drift (random walk), roughness drift, detune drift, misfire timer.
  const vr = { last: ctx.currentTime, jr: 0, rough: .25, det: 4, stumble: 0 };

  const out = ctx.createGain(); out.gain.value = 0; out.connect(destination);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .8; lp.connect(out);
  const shaper = ctx.createWaveShaper(); shaper.oversample = '2x'; shaper.connect(lp);
  const mix = ctx.createGain(); mix.connect(shaper);

  // Uneven firing: a slow-ish AM on the whole mix at half the firing rate.
  const wobble = ctx.createGain(); wobble.gain.value = 1; wobble.connect(mix);
  const wobOsc = ctx.createOscillator(); wobOsc.type = 'triangle';
  const wobDepth = ctx.createGain(); wobDepth.gain.value = .25;
  wobOsc.connect(wobDepth); wobDepth.connect(wobble.gain);

  const growl = ctx.createOscillator(); growl.setPeriodicWave(growlWave(ctx));
  const growlG = ctx.createGain(); growlG.gain.value = .55; growl.connect(growlG); growlG.connect(wobble);
  // Second, slightly detuned growl: slow beating between the two keeps the tone alive.
  const growl2 = ctx.createOscillator(); growl2.setPeriodicWave(growlWave(ctx));
  const growl2G = ctx.createGain(); growl2G.gain.value = .3; growl2.connect(growl2G); growl2G.connect(wobble);

  const sub = ctx.createOscillator(); sub.type = 'sine';
  const subG = ctx.createGain(); sub.connect(subG); subG.connect(wobble);

  // Exhaust / intake noise, band-passed and scaled by throttle.
  const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let b = 0; for (let i = 0; i < len; i++) { b = b * .97 + (Math.random() * 2 - 1) * .3; d[i] = b; } // brownish
  const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
  const noiseG = ctx.createGain(); noiseG.gain.value = 0;
  noise.connect(bp); bp.connect(noiseG); noiseG.connect(wobble);

  [growl, growl2, sub, wobOsc, noise].forEach(n => n.start());

  function applySize() { subG.gain.value = p.sub; }
  applySize();

  return {
    update(rpm = 0, throttle = 0) {
      const t = ctx.currentTime, r = Math.min(1, Math.max(0, rpm)), th = Math.min(1, Math.max(0, throttle));
      const dt = Math.min(.1, Math.max(0, t - vr.last)); vr.last = t;

      // --- variation: nothing here is periodic, so the engine never sounds like a loop
      const rnd = () => Math.random() * 2 - 1;
      vr.jr = Math.max(-.03, Math.min(.03, vr.jr * (1 - dt * 1.5) + rnd() * dt * .12));   // rpm drift ±3%
      const hunt = r < .2 ? Math.sin(t * 4.4) * .015 * (1 - r / .2) : 0;                 // idle hunting
      vr.rough = Math.max(.12, Math.min(.42, vr.rough + rnd() * dt * .6));                  // firing unevenness
      vr.det = Math.max(-9, Math.min(9, vr.det + rnd() * dt * 12));                         // cents, drives beating
      // occasional stumble (more at idle / light load), a short dip in level
      if (vr.stumble <= 0 && Math.random() < dt * (r < .2 ? .35 : .08) * (1 - th)) vr.stumble = .06 + Math.random() * .05;
      const dip = vr.stumble > 0 ? .7 : 1; vr.stumble -= dt;

      const f = (p.idleHz + (p.maxHz - p.idleHz) * r) * (1 + vr.jr + hunt);
      const tc = .08;
      growl.frequency.setTargetAtTime(f, t, tc);
      growl2.frequency.setTargetAtTime(f * Math.pow(2, vr.det / 1200), t, tc);
      sub.frequency.setTargetAtTime(f * .5, t, tc);
      wobOsc.frequency.setTargetAtTime(f * .5, t, tc);
      wobDepth.gain.setTargetAtTime(vr.rough * (1 - th * .4), t, .15);
      bp.frequency.setTargetAtTime(180 + f * 4 + th * 400, t, tc);
      // accel peak kept modest: noise, brightness and drive grow less with throttle
      noiseG.gain.setTargetAtTime(.06 + th * .2, t, .1);
      lp.frequency.setTargetAtTime(p.cutoff + th * 700 + r * 450, t, .1);
      const drive = Math.round((.15 + th * .4) * 20) / 20; // quantised: avoid rebuilding curve every frame
      if (drive !== lastDrive) { shaper.curve = driveCurve(drive); lastDrive = drive; }
      // louder base level, smaller boost from throttle
      out.gain.setTargetAtTime(on ? (.11 + th * .015 + r * .02) * p.vol * dip : 0, t, vr.stumble > 0 ? .02 : .2);
    },
    setOn(v) { on = !!v; if (!on) out.gain.setTargetAtTime(0, ctx.currentTime, .25); },
    setSize(s) { p = ENGINE_PRESETS[s] || p; applySize(); },
    get size() { return Object.keys(ENGINE_PRESETS).find(k => ENGINE_PRESETS[k] === p); },
  };
}
