// Music, cheering and fireworks, all made in code. No audio files.
// index.html keeps this running while the other pages play inside it, so the music never stops between scenes.
(() => {
  try { if (parent !== window && parent.Sound) { window.Sound = parent.Sound; return; } } catch { /* opened as a file: use our own */ }

  const BEAT = 60 / 80, BAR = BEAT * 4;
  // An original dreamy lo-fi tune in D: [bass note, chord, melody as note, beats, ...]
  const G = [43, [62, 66, 71, 74]], A = [45, [61, 64, 69, 71]], F = [42, [61, 64, 69, 73]], B = [35, [62, 66, 69, 73]], D = [38, [62, 66, 69, 76]], E = [40, [62, 67, 71, 78]];
  const SONG = [
    [...G, [81, 1.5, 78, .5, 79, 1, 74, 1]], [...A, [76, 1.5, 78, .5, 76, 2]], [...F, [73, 1, 76, 1, 81, 1.5, 78, .5]], [...B, [78, 3, 74, 1]],
    [...G, [83, 1.5, 81, .5, 79, 1, 78, 1]], [...A, [81, 1.5, 78, .5, 76, 2]], [...D, [78, 1, 76, 1, 74, 2]], [...D, [69, 1, 74, 1, 78, 2]],
    [...G, [86, 1.5, 85, .5, 83, 1, 81, 1]], [...A, [85, 1.5, 83, .5, 81, 2]], [...F, [81, 1, 85, 1, 88, 1.5, 85, .5]], [...B, [86, 3, 83, 1]],
    [...E, [83, 1.5, 81, .5, 79, 1, 78, 1]], [...A, [76, 1, 78, 1, 81, 2]], [...D, [78, 1.5, 76, .5, 74, 2]], [...D, [74, 4]],
  ];
  // How loud each part is in each scene: bells, warm chords, bass and beat
  const SCENES = { party: [.6, .7, .25], kingdom: [.7, .9, .9], ballroom: [.75, .85, 1], bouquet: [.7, .7, .35], letter: [.6, .5, 0] };
  const hz = n => 440 * 2 ** ((n - 69) / 12), R = Math.random;

  function engine(ctx) {
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const buffer = (sec, rate, fill) => { const b = ctx.createBuffer(1, Math.round(sec * rate), rate); fill(b.getChannelData(0), rate); return b; };
    const out = gain(.8, ctx.destination), squash = ctx.createDynamicsCompressor(); squash.threshold.value = -14; squash.connect(out);
    const hall = ctx.createConvolver(); hall.buffer = buffer(2.4, ctx.sampleRate, d => { for (let i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * (1 - i / d.length) ** 3.2; });
    hall.connect(gain(.5, squash));
    const bus = v => { const g = gain(v, squash); g.connect(gain(.55, hall)); return g; };
    const parts = [bus(0), bus(0), bus(0)], effects = bus(1), roar = gain(0, effects);
    const noise = buffer(2, ctx.sampleRate, d => { for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; });
    let cheering;

    function tone(to, type, freq, t, peak, attack, length, detune = 0) {
      const o = ctx.createOscillator(), g = gain(0, to); o.type = type; o.frequency.value = freq; o.detune.value = detune; o.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + length); o.start(t); o.stop(t + length + .05);
    }
    const box = (n, t, v) => [[1, 1, 1.9], [2, .3, 1.1], [4.02, .13, .5]].forEach(([m, k, l]) => tone(parts[0], 'sine', hz(n) * m, t, v * k, .004, l));
    const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 1300; soft.connect(parts[1]);

    function bar(i, t) {
      const [low, chord, tune] = SONG[i % SONG.length], swing = .06 * BEAT; let at = t;
      for (let j = 0; j < tune.length; j += 2) { box(tune[j], at, .15); box(tune[j], at + BEAT * .75, .035); at += tune[j + 1] * BEAT; }   // bells with an echo
      for (const n of chord) {
        for (const d of [-8, 8]) tone(soft, 'sawtooth', hz(n), t, .016, .7, BAR + 1, d);                    // pad
        for (const [b, v] of [[0, .07], [2.5, .045]]) { const s = t + b * BEAT + (n - 60) * .002; tone(parts[1], 'sine', hz(n), s, v, .01, 1.9); tone(parts[1], 'sine', hz(n) * 2, s, v * .22, .005, .7); }   // electric piano
      }
      for (const [b, l] of [[0, 1.5], [1.5, .7], [2.5, 1.3]]) { tone(parts[2], 'sine', hz(low), t + b * BEAT, .3, .015, l); tone(parts[2], 'triangle', hz(low + 12), t + b * BEAT, .07, .01, l * .6); }
      for (const b of [0, 2.5]) kick(t + b * BEAT);
      for (const b of [1, 3]) { hiss(t + b * BEAT, 'bandpass', 1900, 1300, .32, .2, parts[2]); }
      for (let j = 0; j < 8; j++) hiss(t + j * BEAT / 2 + (j % 2) * swing, 'highpass', 7500, 8500, j % 2 ? .05 : .03, .06, parts[2]);
    }
    function kick(t) { const o = ctx.createOscillator(), g = gain(0, parts[2]); o.connect(g); o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(46, t + .11);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .32); o.start(t); o.stop(t + .4); }

    // A crowd: many voices shouting "yeah", plus clapping, as one seamless loop
    function startCrowd() {
      const src = ctx.createBufferSource(); src.loop = true;
      src.buffer = buffer(6, 22050, (d, rate) => {
        const N = d.length;
        for (let v = 0; v < 70; v++) {
          const at = Math.floor(R() * N), len = Math.floor((.9 + R() * 1.6) * rate), base = 170 + R() * 260, wob = 4 + R() * 3, amp = .03 + R() * .04; let ph = 0;
          for (let i = 0; i < len; i++) { const k = i / len; ph += base * (1 + .35 * Math.sin(k * Math.PI) + .015 * Math.sin(i / rate * wob * 6.28)) / rate; ph -= ph > 1 ? 1 : 0;
            d[(at + i) % N] += ((ph * 2 - 1) * .8 + (R() - .5) * .7) * amp * Math.sin(k * Math.PI) ** .7; }
        }
        for (let v = 0; v < 520; v++) { const at = Math.floor(R() * N), a = .05 + R() * .16; for (let i = 0; i < 500; i++) d[(at + i) % N] += (R() * 2 - 1) * a * Math.exp(-i / 75); }
      });
      const shape = [[700, 7], [1250, 6], [2700, 4]].reduce((from, [f, g]) => { const q = ctx.createBiquadFilter(); q.type = 'peaking'; q.frequency.value = f; q.gain.value = g; q.Q.value = 1.4; from.connect(q); return q; }, src);
      const thin = ctx.createBiquadFilter(); thin.type = 'highpass'; thin.frequency.value = 260; shape.connect(thin); thin.connect(roar); src.start(); return src;
    }
    function hiss(t, type, f0, f1, peak, length, to = effects) {
      const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = gain(0, to); s.buffer = noise; s.loop = true; q.type = type;
      q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(f1, t + length); s.connect(q); q.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + length); s.start(t, R()); s.stop(t + length + .05);
    }
    return {
      bar, out,
      scene(name, t = ctx.currentTime) { (SCENES[name] || SCENES.party).forEach((v, i) => parts[i].gain.setTargetAtTime(v, t, .8)); roar.gain.setTargetAtTime(0, t, .4); },
      crowd(level, t = ctx.currentTime) { if (level > 0) cheering ||= startCrowd(); roar.gain.setTargetAtTime(level * .42, t, .35); },
      boom(t = ctx.currentTime) {
        hiss(t, 'lowpass', 900, 70, .55, 1.1); tone(effects, 'sine', 62, t, .35, .005, .5);
        for (let i = 0; i < 14; i++) hiss(t + .35 + R() * .9, 'highpass', 3500, 5000, .035 + R() * .05, .05);
      },
      chime(t = ctx.currentTime) { [74, 78, 81, 86, 90].forEach((n, i) => box(n, t + i * .07, .13)); },
      door(t = ctx.currentTime) { hiss(t, 'lowpass', 160, 420, .5, 2.4); },
    };
  }

  let ctx, eng, scene = 'party', next = 0, count = 0, muted = false;
  const button = document.createElement('button');
  button.type = 'button';
  button.style.cssText = 'position:fixed;top:12px;right:12px;z-index:20;padding:10px 14px;border:0;border-radius:99px;background:#2a0f3acc;color:#fff;font:600 15px/1.2 system-ui,sans-serif;cursor:pointer';
  const playing = () => ctx?.state === 'running' && !muted;
  const label = () => { button.textContent = playing() ? '🔊' : '🔇 Sound'; button.setAttribute('aria-label', playing() ? 'Turn sound off' : 'Turn sound on'); };
  function unlock() {
    if (muted) return;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); ctx.onstatechange = label; eng = engine(ctx); eng.scene(scene); next = ctx.currentTime + .15;
      setInterval(() => {                                       // keep about two seconds of music queued
        if (ctx.state !== 'running') return;
        if (next < ctx.currentTime) next = ctx.currentTime + .1;
        while (next < ctx.currentTime + 2) { eng.bar(count++, next); next += BAR; }
      }, 400);
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
  }
  button.onclick = e => {
    e.stopPropagation();
    if (playing()) muted = true; else { muted = false; unlock(); }
    if (eng) eng.out.gain.setTargetAtTime(muted ? 0 : .8, ctx.currentTime, .05);
    label();
  };
  for (const type of ['click', 'touchend', 'keydown']) addEventListener(type, e => { if (!button.contains(e.target)) unlock(); }, { capture: true });
  document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : muted || ctx.resume().catch(() => {}); });
  const show = () => { label(); document.body.append(button); };
  document.body ? show() : addEventListener('DOMContentLoaded', show);

  window.Sound = {
    unlock, engine, state: () => ctx?.state,
    scene(name) { scene = name; eng?.scene(name); },
    crowd(level) { eng?.crowd(level); }, boom() { if (playing()) eng.boom(); }, chime() { if (playing()) eng.chime(); }, door() { if (playing()) eng.door(); },
  };
})();
