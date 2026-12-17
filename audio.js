// ===== Sound engine: everything is synthesised live, no audio files =====
let ctx, master, analyser, verbIn, noiseBuf;
const R = Math.random;
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
const pick = a => a[Math.floor(R() * a.length)];

function audioInit() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  master = ctx.createGain(); master.gain.value = 0.8;
  analyser = ctx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = 0.8;
  master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = R() * 2 - 1;
  // simple hall reverb
  const len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (R() * 2 - 1) * Math.pow(1 - i / len, 3); }
  const verb = ctx.createConvolver(); verb.buffer = ir;
  verbIn = ctx.createGain(); verbIn.connect(verb); verb.connect(master);
}

// ---------- building blocks ----------
function vca(t, a, peak, hold, rel, dest) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  if (hold > 0) g.gain.setValueAtTime(peak, t + a + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
  g.connect(dest); return g;
}
function osc(type, f, t, end, dest, detune = 0) {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f, t); o.detune.value = detune;
  o.connect(dest); o.start(t); o.stop(end + 0.05); return o;
}
function noiseSrc(t, end, dest, loop) {
  const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
  n.loopStart = R(); n.connect(dest); n.start(t, R() * 1.5); if (end) n.stop(end + 0.05); return n;
}
function filt(type, f, q, dest) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; }

// ---------- instruments: (t, midi, durationSec, volume, dest) ----------
const I = {
  koto(t, m, d, v, dest) {
    const f = mf(m), g = vca(t, 0.004, v, 0, 1.6, dest);
    const lp = filt('lowpass', f * 6, 1, g);
    const o = osc('triangle', f * 1.012, t, t + 1.7, lp); o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    osc('sine', f * 2, t, t + 1, vca(t, 0.003, v * 0.25, 0, 0.6, dest));
    noiseSrc(t, t + 0.04, filt('bandpass', 3200, 2, vca(t, 0.001, v * 0.5, 0, 0.03, dest)));
  },
  shaku(t, m, d, v, dest) {
    const f = mf(m), g = ctx.createGain(); g.connect(dest);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + Math.min(0.5, d * 0.3));
    g.gain.linearRampToValueAtTime(v * 0.75, t + d * 0.7);
    g.gain.linearRampToValueAtTime(v * 0.85, t + d * 0.82);
    g.gain.linearRampToValueAtTime(0.0001, t + d);
    const o = osc('sine', f * 0.93, t, t + d, g);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.28); // meri: slide up from below
    o.frequency.setValueAtTime(f, t + d * 0.85);
    o.frequency.linearRampToValueAtTime(f * 0.97, t + d); // phrase end drops
    osc('triangle', f * 2, t, t + d, vca(t, 0.3, v * 0.06, d * 0.6, d * 0.3, dest));
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.2; const lg = ctx.createGain(); lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + d + 0.05);
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + d * 0.45); lg.gain.linearRampToValueAtTime(f * 0.014, t + d * 0.8); // yuri, late vibrato
    const br = ctx.createGain(); br.connect(filt('bandpass', f, 6, dest)); // breath ringing at the note
    noiseSrc(t, t + d, br);
    br.gain.setValueAtTime(0.0001, t); br.gain.linearRampToValueAtTime(v * 1.2, t + 0.15); br.gain.linearRampToValueAtTime(v * 0.5, t + d * 0.6); br.gain.linearRampToValueAtTime(0.0001, t + d);
    noiseSrc(t - 0.08, t + 0.1, filt('bandpass', 1600, 1, vca(t - 0.08, 0.03, v * 0.4, 0, 0.12, dest))); // puff of air
  },
  bowl(t, m, d, v, dest) {
    [[1, 1, 7], [2.71, 0.45, 5], [5.15, 0.2, 3], [1.003, 0.6, 7]].forEach(([r, a, dec]) =>
      osc('sine', mf(m) * r, t, t + dec, vca(t, 0.01, v * a, 0, dec, dest)));
  },
  sho(t, ms, d, v, dest) {
    ms.forEach(m => { const g = ctx.createGain(); g.connect(dest);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + d * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + d);
      osc('sawtooth', mf(m), t, t + d, filt('lowpass', 1500, 0.5, g), (R() - 0.5) * 8); });
  },
  bell(t, m, d, v, dest) {
    [[1, 1, Math.max(d || 1.4, 0.9)], [2, 0.35, 0.8], [3.01, 0.2, 0.5], [4.2, 0.12, 0.3]].forEach(([r, a, dec]) =>
      osc('sine', mf(m) * r, t, t + dec, vca(t, 0.002, v * a, 0, dec, dest)));
  },
  glock(t, m, d, v, dest) { I.bell(t, m, 0.9, v, dest); },
  organ(t, m, d, v, dest) {
    [[1, 1], [2, 0.55], [3, 0.3], [4, 0.22], [0.5, 0.35]].forEach(([r, a]) => osc('sine', mf(m) * r, t, t + d + 0.1, vca(t, 0.012, v * a, Math.max(0, d - 0.03), 0.08, dest)));
  },
  brass(t, m, d, v, dest) {
    const g = vca(t, 0.03, v, Math.max(0, d - 0.06), 0.12, dest), lp = filt('lowpass', 500, 2, g);
    lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(2600, t + 0.05); lp.frequency.linearRampToValueAtTime(1300, t + 0.25);
    osc('sawtooth', mf(m), t, t + d + 0.15, lp); osc('sawtooth', mf(m), t, t + d + 0.15, lp, 9);
  },
  tuba(t, m, d, v, dest) { osc('sawtooth', mf(m), t, t + d, filt('lowpass', 380, 1, vca(t, 0.02, v, d * 0.5, d * 0.4, dest))); },
  steel(t, m, d, v, dest) {
    const f = mf(m);
    osc('sine', f, t, t + 0.9, vca(t, 0.003, v, 0, 0.8, dest));
    osc('sine', f * 2.01, t, t + 0.5, vca(t, 0.003, v * 0.4, 0, 0.35, dest));
    osc('sine', f * 3.98, t, t + 0.2, vca(t, 0.002, v * 0.15, 0, 0.15, dest));
  },
  pluck(t, m, d, v, dest) { osc('triangle', mf(m), t, t + 0.4, filt('lowpass', 2400, 1, vca(t, 0.003, v, 0, 0.3, dest))); },
  sq(t, m, d, v, dest) { osc('square', mf(m), t, t + d, filt('lowpass', 3500, 0.7, vca(t, 0.005, v, Math.max(0, d * 0.7), d * 0.3 + 0.03, dest))); },
  tri(t, m, d, v, dest) { osc('triangle', mf(m), t, t + d, vca(t, 0.004, v, Math.max(0, d * 0.7), d * 0.3, dest)); },
  sawbass(t, m, d, v, dest) { osc('sawtooth', mf(m), t, t + d, filt('lowpass', 420, 4, vca(t, 0.005, v, d * 0.5, d * 0.4, dest))); },
  pad(t, m, d, v, dest) { const g = ctx.createGain(); g.connect(dest); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.4); g.gain.setValueAtTime(v, t + d - 0.3); g.gain.linearRampToValueAtTime(0.0001, t + d);
    const lp = filt('lowpass', 1100, 1, g); osc('sawtooth', mf(m), t, t + d, lp, -7); osc('sawtooth', mf(m), t, t + d, lp, 7); },
  soft(t, m, d, v, dest) { osc('sine', mf(m), t, t + d, vca(t, 0.08, v, d * 0.6, d * 0.4, dest)); },
};
const chord = (inst, t, ms, d, v, dest) => ms.forEach(m => I[inst](t, m, d, v, dest));

// ---------- drums & noises ----------
const D = {
  kick(t, v, dest) { const g = vca(t, 0.002, v, 0, 0.3, dest); const o = osc('sine', 150, t, t + 0.35, g); o.frequency.exponentialRampToValueAtTime(42, t + 0.25); },
  big(t, v, dest) { const g = vca(t, 0.003, v, 0, 0.7, dest); const o = osc('sine', 90, t, t + 0.8, g); o.frequency.exponentialRampToValueAtTime(38, t + 0.5);
    noiseSrc(t, t + 0.2, filt('lowpass', 500, 1, vca(t, 0.002, v * 0.6, 0, 0.18, dest))); },
  tom(t, v, dest, f = 120) { const o = osc('sine', f, t, t + 0.3, vca(t, 0.002, v, 0, 0.25, dest)); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.25); },
  snare(t, v, dest) { noiseSrc(t, t + 0.2, filt('highpass', 1400, 0.7, vca(t, 0.001, v, 0, 0.16, dest))); osc('triangle', 190, t, t + 0.1, vca(t, 0.001, v * 0.5, 0, 0.08, dest)); },
  hat(t, v, dest, open) { noiseSrc(t, t + 0.3, filt('highpass', 7500, 0.8, vca(t, 0.001, v, 0, open ? 0.22 : 0.035, dest))); },
  shaker(t, v, dest) { noiseSrc(t, t + 0.1, filt('bandpass', 6500, 1.5, vca(t, 0.01, v, 0, 0.05, dest))); },
  cym(t, v, dest) { noiseSrc(t, t + 1.6, filt('highpass', 5200, 0.6, vca(t, 0.002, v, 0, 1.4, dest))); },
  clap(t, v, dest) { [0, 0.011, 0.023].forEach(o => noiseSrc(t + o, t + o + 0.15, filt('bandpass', 1300, 1.2, vca(t + o, 0.001, v, 0, o > 0.02 ? 0.14 : 0.02, dest)))); },
  rim(t, v, dest) { osc('square', 820, t, t + 0.04, filt('bandpass', 1700, 3, vca(t, 0.001, v, 0, 0.03, dest))); },
  sleigh(t, v, dest) { [0, 0.018, 0.04].forEach(o => noiseSrc(t + o, t + o + 0.1, filt('bandpass', 8500 + R() * 2000, 6, vca(t + o, 0.001, v, 0, 0.07, dest)))); },
  tap(t, v, dest) { noiseSrc(t, t + 0.05, filt('bandpass', 2200 + R() * 2500, 4, vca(t, 0.001, v, 0, 0.03, dest))); },
  drip(t, v, dest) { const f = 900 + R() * 900; const o = osc('sine', f * 1.25, t, t + 1.6, vca(t, 0.002, v, 0, 1.5, dest)); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); },
  furin(t, v, dest) { const m = 88 + Math.floor(R() * 8); [[1, 1, 2.2], [2.76, 0.3, 1], [5.4, 0.12, 0.5]].forEach(([r, a, dec]) => osc('sine', mf(m) * r, t, t + dec, vca(t, 0.001, v * a, 0, dec, dest))); },
  roar(t, v, dest, dur = 3) { const g = ctx.createGain(); g.connect(dest); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    noiseSrc(t, t + dur, filt('bandpass', 900, 0.6, g)); noiseSrc(t, t + dur, filt('bandpass', 2200, 1, g)); },
  shout(t, v, dest) { // crowd yelling "Charge!"
    const g = vca(t, 0.03, v, 0.25, 0.4, dest), bp = filt('bandpass', 700, 3, g);
    bp.frequency.setValueAtTime(600, t); bp.frequency.linearRampToValueAtTime(1100, t + 0.2);
    noiseSrc(t, t + 0.8, bp);
  },
};

// continuous layers (stopped when the track stops)
const L = {
  wind(st, v, f = 500) { const g = ctx.createGain(); g.gain.value = v; g.connect(st.bus);
    const bp = filt('bandpass', f, 3, g); const n = noiseSrc(ctx.currentTime, 0, bp);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13; const lg = ctx.createGain(); lg.gain.value = f * 0.7; lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.31; const lg2 = ctx.createGain(); lg2.gain.value = v * 0.7; lfo2.connect(lg2); lg2.connect(g.gain); lfo2.start();
    st.live.push(n, lfo, lfo2); },
  whistle(st, v) { const g = ctx.createGain(); g.gain.value = v; g.connect(st.bus);
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 1150; o.connect(g); o.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09; const lg = ctx.createGain(); lg.gain.value = 320; lfo.connect(lg); lg.connect(o.frequency); lfo.start();
    const t2 = ctx.createOscillator(); t2.frequency.value = 0.23; const tg = ctx.createGain(); tg.gain.value = v; t2.connect(tg); tg.connect(g.gain); t2.start();
    st.live.push(o, lfo, t2); },
  rain(st, v) { const g = ctx.createGain(); g.gain.value = v; g.connect(st.bus);
    st.live.push(noiseSrc(ctx.currentTime, 0, filt('highpass', 1200, 0.5, filt('lowpass', 7000, 0.5, g)))); },
  stream(st, v) { const g = ctx.createGain(); g.gain.value = v; g.connect(st.bus);
    const bp = filt('bandpass', 900, 1.4, g); st.live.push(noiseSrc(ctx.currentTime, 0, bp));
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.4; const lg = ctx.createGain(); lg.gain.value = 300; lfo.connect(lg); lg.connect(bp.frequency); lfo.start(); st.live.push(lfo); },
  crowd(st, v) { const g = ctx.createGain(); g.gain.value = v; g.connect(st.bus);
    st.live.push(noiseSrc(ctx.currentTime, 0, filt('bandpass', 650, 0.5, g)), noiseSrc(ctx.currentTime, 0, filt('bandpass', 1700, 0.8, g)));
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = v * 0.4; lfo.connect(lg); lg.connect(g.gain); lfo.start(); st.live.push(lfo); },
};

// ---------- note-string parser: "C5:2 r:2 E4+G4:4" (lengths in 16th steps) ----------
function seq(str) {
  const out = {}; let s = 0;
  str.replace(/\|/g, ' ').trim().split(/\s+/).forEach(tok => {
    const [n, l] = tok.split(':'); const len = +l;
    if (n !== 'r') out[s] = { ms: n.split('+').map(nm), len };
    s += len;
  });
  out.total = s; return out;
}
function nm(n) {
  const k = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, x = n.match(/^([A-G])(#|b)?(-?\d)$/);
  return 12 * (+x[3] + 1) + k[x[1]] + (x[2] === '#' ? 1 : x[2] === 'b' ? -1 : 0);
}

// ---------- the player ----------
const Player = {
  cur: null, timer: null, onEnd: null,
  play(track) {
    audioInit(); if (ctx.state === 'suspended') ctx.resume();
    this.stop();
    if (track.smash) { // MPC Smash's own music engine
      this.cur = { track, st: { start: ctx.currentTime, live: [] } };
      SmashMusic.play(track.smash);
      return;
    }
    if (track.ext) { // a game's own music engine (Shōgi Dōjo), running on the same sound context
      if (window.Tone && !this.toneReady) { try { Tone.setContext(ctx); Tone.getDestination().chain(analyser); } catch (e) { } this.toneReady = true; }
      this.cur = { track, st: { start: ctx.currentTime, live: [] } };
      if (window.Music) { Music.setStyle(track.ext); Music.play(); }
      return;
    }
    const now = ctx.currentTime;
    const bus = ctx.createGain(); bus.gain.setValueAtTime(0.0001, now); bus.gain.linearRampToValueAtTime(track.vol || 1, now + 0.5); bus.connect(master);
    const send = ctx.createGain(); send.gain.value = track.verb == null ? 0.25 : track.verb; bus.connect(send); send.connect(verbIn);
    const st = { bus, send, live: [], timers: [], s: 0, d: 60 / track.bpm / 4, next: now + 0.12, start: now + 0.12 };
    if (track.raw) { // a game's own sound code, scheduled by itself
      bus.gain.cancelScheduledValues(now); bus.gain.setValueAtTime(1, now); send.gain.value = 0; st.start = now;
      this.cur = { track, st };
      const dur = track.raw(st);
      if (dur) st.timers.push(setTimeout(() => { const cb = this.onEnd; this.stop(); cb && cb(); }, (dur + 1.2) * 1000));
      return;
    }
    track.init && track.init(st);
    this.cur = { track, st };
    this.timer = setInterval(() => this.tick(), 25);
  },
  tick() {
    const c = this.cur; if (!c) return;
    const { track, st } = c;
    while (st.next < ctx.currentTime + 0.15) {
      if (track.len && !track.loop && st.s >= track.len) { const cb = this.onEnd; this.stop(); cb && cb(); return; }
      const ls = track.len ? st.s % track.len : st.s;
      (track.parts || []).forEach(p => { const n = p.seq[ls % p.seq.total]; if (n && (!p.every || Math.floor(st.s / p.seq.total) % p.every === 0)) n.ms.forEach(m => I[p.inst](st.next, m + (p.oct || 0), n.len * st.d * (p.legato || 0.95), p.vol, st.bus)); });
      track.step && track.step(ls, st.next, st.d, st, st.s);
      st.s++; st.next += st.d;
    }
  },
  stop() {
    clearInterval(this.timer); const c = this.cur; this.cur = null; if (!c) return;
    if (c.track.smash) { SmashMusic.stop(); return; }
    if (c.track.ext) { if (window.Music) Music.stop(); return; }
    const now = ctx.currentTime, { st } = c;
    (st.timers || []).forEach(clearTimeout);
    st.bus.gain.cancelScheduledValues(now); st.bus.gain.setValueAtTime(st.bus.gain.value, now); st.bus.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    const kill = [...st.live, ...(st.sub ? st.sub.live : [])];
    setTimeout(() => { kill.forEach(n => { try { n.stop(); } catch (e) { } }); st.bus.disconnect(); st.send.disconnect(); }, 500);
  },
  elapsed() { return this.cur ? Math.max(0, ctx.currentTime - this.cur.st.start) : 0; },
};
// MPC Smash's music goes through this page's volume and sound meter
window.SMASH_DEST = () => master;
