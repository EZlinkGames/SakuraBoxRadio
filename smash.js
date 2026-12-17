/* MPC Smash music: copied unchanged from the game's core.js (music.js section).
   Only the wrapper is new: the game's ac() is pointed at this page's sound context and the object is called SmashMusic. */
const SmashMusic = (() => {
  const ac = () => { audioInit(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
  let cur = null, curId = 'off', master = null, nodes = [], timer = null, step = 0, nextT = 0, white = null, brown = null;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function out() {
    const a = ac(); if (!a) return null;
    if (!master) { master = a.createGain(); master.gain.value = 0.55; master.connect(window.SMASH_DEST ? SMASH_DEST() : a.destination); }
    return master;
  }
  function buf(a, kind) {
    const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return b;
  }
  function loopNoise(a, kind) {
    if (!white) { white = buf(a, 'white'); brown = buf(a, 'brown'); }
    const s = a.createBufferSource(); s.buffer = kind === 'brown' ? brown : white; s.loop = true; s.start(); nodes.push(s); return s;
  }
  function lfo(a, rate, depth, target) {
    const o = a.createOscillator(), g = a.createGain(); o.frequency.value = rate; g.gain.value = depth;
    o.connect(g).connect(target); o.start(); nodes.push(o); return o;
  }
  function filt(a, type, f, q) { const n = a.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q) n.Q.value = q; return n; }
  function gainN(a, v) { const g = a.createGain(); g.gain.value = v; return g; }
  // one enveloped oscillator note
  function note(a, dest, t, type, f, dur, vol, att = 0.005, cutoff) {
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (cutoff) { const lp = filt(a, 'lowpass', cutoff); o.connect(lp).connect(g); } else o.connect(g);
    g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  function hit(a, dest, t, type, f, dur, vol) {
    if (!white) { white = buf(a, 'white'); brown = buf(a, 'brown'); }
    const s = a.createBufferSource(), n = filt(a, type, f), g = a.createGain(); s.buffer = white;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(n).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function kick(a, dest, t, vol) {
    const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g).connect(dest); o.start(t); o.stop(t + 0.25);
  }
  function bell(a, dest, t, f, dur, vol) { [[1, 1], [2.76, 0.45], [5.4, 0.22], [8.93, 0.1]].forEach(([m, v]) => note(a, dest, t, 'sine', f * m, dur / Math.sqrt(m), vol * v, 0.003)); }
  function bowl(a, dest, t, f, vol) { // singing bowl: inharmonic partials with slow beating
    [[1, 1], [1.004, 0.8], [2.71, 0.45], [2.716, 0.35], [5.15, 0.18], [8.2, 0.07]].forEach(([m, v]) => note(a, dest, t, 'sine', f * m, 9 / Math.sqrt(m), vol * v, 0.03));
  }
  function pluck(a, dest, t, f, vol) { note(a, dest, t, 'triangle', f, 1.6, vol, 0.002, 2600); note(a, dest, t, 'sine', f * 2, 0.6, vol * 0.4, 0.002); }

  const SONGS = {
    brawl: {
      name: 'MPC Brawl', desc: 'Upbeat chiptune club anthem', bpm: 150,
      tick(a, d, t, s) {
        const ch = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]][Math.floor(s / 16) % 4];
        const lead = [72, 0, 74, 76, 0, 79, 0, 76, 74, 0, 72, 0, 74, 76, 74, 0, 71, 0, 72, 74, 0, 79, 0, 74, 71, 0, 67, 0, 71, 74, 76, 0,
          72, 0, 76, 79, 0, 81, 0, 79, 76, 0, 72, 0, 76, 79, 81, 0, 77, 0, 76, 74, 0, 72, 0, 74, 76, 0, 77, 0, 79, 0, 0, 0][s % 64];
        if (lead) note(a, d, t, 'square', mtof(lead), 0.14, 0.035, 0.004, 3200);
        if (s % 2 === 0) note(a, d, t, 'square', mtof(ch[(s / 2) % 4 === 2 ? 2 : 0] - 24), 0.16, 0.05, 0.004, 900);
        if (s % 4 === 0) kick(a, d, t, 0.35);
        if (s % 8 === 4) hit(a, d, t, 'bandpass', 1800, 0.12, 0.25);
        if (s % 2 === 1) hit(a, d, t, 'highpass', 7000, 0.04, 0.08);
        if (s % 4 === 2) note(a, d, t, 'triangle', mtof(ch[1] + 12), 0.1, 0.02);
      }
    },
    cold: {
      name: 'COLD!', desc: 'A howling blizzard over a frozen, driving beat', bpm: 168,
      start(a, d) { // blizzard wind: filtered noise with sweeping gusts
        const n = loopNoise(a), bp = filt(a, 'bandpass', 700, 1.2), g = gainN(a, 0.32);
        n.connect(bp).connect(g).connect(d); lfo(a, 0.13, 450, bp.frequency); lfo(a, 0.07, 0.18, g.gain);
        const n2 = loopNoise(a), whistle = filt(a, 'bandpass', 1900, 14), g2 = gainN(a, 0.12);
        n2.connect(whistle).connect(g2).connect(d); lfo(a, 0.21, 700, whistle.frequency); lfo(a, 0.11, 0.08, g2.gain);
        nodes.push({ disconnect() { g.disconnect(); g2.disconnect(); } });
      },
      tick(a, d, t, s) {
        const ch = [[62, 65, 69], [58, 62, 65], [55, 58, 62], [57, 61, 64]][Math.floor(s / 16) % 4];
        const arp = [ch[0], ch[1], ch[2], ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 12, ch[2]];
        note(a, d, t, 'triangle', mtof(arp[s % 8] + 12), 0.09, 0.022);
        if (s % 4 === 0) bell(a, d, t, mtof([ch[2] + 12, ch[1] + 12, ch[0] + 24, ch[2] + 12][(s / 4) % 4]), 1.2, 0.03);
        if (s % 2 === 0) note(a, d, t, 'sawtooth', mtof(ch[0] - 24), 0.13, 0.045, 0.004, 700);
        if (s % 4 === 0) kick(a, d, t, 0.32);
        if (s % 8 === 4) hit(a, d, t, 'bandpass', 2400, 0.16, 0.22);
        hit(a, d, t, 'highpass', 8000, 0.03, s % 2 ? 0.04 : 0.07);
        if (Math.random() < 0.06) bell(a, d, t + 0.02, mtof([86, 88, 91, 93, 96][Math.floor(Math.random() * 5)]), 1.5, 0.012);
      }
    },
    zen: {
      name: 'Zen Japan', desc: 'Singing bowl, soft koto and shakuhachi flute', bpm: 60,
      tick(a, d, t, s) {
        if (s % 32 === 0) bowl(a, d, t + 0.05, s % 64 === 0 ? 174.6 : 196, 0.09);
        const insen = [62, 63, 67, 69, 72, 74, 75, 79];
        if (Math.random() < 0.13) pluck(a, d, t, mtof(insen[Math.floor(Math.random() * insen.length)]), 0.05);
        if (s % 48 === 20) { // breathy shakuhachi phrase
          const f = mtof([69, 67, 74][Math.floor(s / 48) % 3]);
          const o = note(a, d, t, 'sine', f, 3.2, 0.035, 0.7);
          const v = a.createOscillator(), vg = a.createGain(); v.frequency.value = 5; vg.gain.value = 4; v.connect(vg).connect(o.frequency); v.start(t); v.stop(t + 3.3);
          hit(a, d, t, 'bandpass', f * 2, 1.5, 0.03);
        }
        if (Math.random() < 0.012) { const o = note(a, d, t, 'sine', 3200, 0.12, 0.012); o.frequency.exponentialRampToValueAtTime(4200, t + 0.1); }
      }
    },
    carnaval: {
      name: 'Vastelaovend', desc: 'Maastricht carnival: oompah brass, tuba and big drum', bpm: 128,
      tick(a, d, t, s) {
        const ch = [[60, 64, 67], [67, 71, 74], [60, 64, 67], [65, 69, 72], [60, 64, 67], [67, 71, 74], [65, 69, 72], [67, 71, 74]][Math.floor(s / 16) % 8];
        // tuba: root and fifth on the beat
        if (s % 4 === 0) note(a, d, t, 'sawtooth', mtof(ch[(s / 4) % 2 ? 2 : 0] - 24), 0.22, 0.07, 0.01, 520);
        // "pah": short brass chord on the off-beat
        if (s % 4 === 2) ch.forEach(m => note(a, d, t, 'square', mtof(m), 0.1, 0.014, 0.005, 1800));
        const lead = [72, 0, 72, 74, 76, 0, 76, 0, 77, 76, 74, 0, 72, 0, 0, 0, 74, 0, 74, 76, 77, 0, 79, 0, 77, 76, 74, 0, 71, 0, 0, 0,
          76, 0, 76, 77, 79, 0, 81, 0, 79, 77, 76, 0, 77, 0, 0, 0, 74, 0, 76, 77, 79, 0, 74, 0, 71, 72, 74, 0, 72, 0, 0, 0][s % 64];
        if (lead) { note(a, d, t, 'sawtooth', mtof(lead), 0.2, 0.03, 0.02, 2200); note(a, d, t, 'square', mtof(lead - 12), 0.18, 0.012, 0.02, 1200); }
        if (s % 8 === 0) kick(a, d, t, 0.45); // big carnival drum
        if (s % 8 === 4) hit(a, d, t, 'bandpass', 1500, 0.14, 0.26);
        if (s % 32 === 0) hit(a, d, t, 'highpass', 5000, 0.9, 0.12); // cymbal crash
        if (s % 2 === 1 && s % 8 > 4) hit(a, d, t, 'bandpass', 1500, 0.06, 0.08);
      }
    },
    boss: {
      name: 'Final Smash', desc: 'Dark and dramatic, for the last stock', bpm: 144,
      tick(a, d, t, s) {
        const ch = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]][Math.floor(s / 16) % 4];
        note(a, d, t, 'sawtooth', mtof(ch[0] - 24 + (s % 4 === 3 ? 12 : 0)), 0.11, 0.045, 0.003, 650); // pulsing bass
        if (s % 16 === 0) ch.forEach(m => note(a, d, t, 'sawtooth', mtof(m), 0.9, 0.018, 0.04, 1500)); // big stab
        const lead = [69, 0, 0, 72, 0, 0, 76, 0, 75, 0, 76, 0, 79, 0, 76, 0, 77, 0, 0, 76, 0, 0, 72, 0, 74, 0, 72, 0, 71, 0, 0, 0][s % 32];
        if (lead && s % 128 >= 64) note(a, d, t, 'square', mtof(lead), 0.16, 0.028, 0.006, 2600);
        if (s % 128 < 64 && s % 8 === 6) note(a, d, t, 'triangle', mtof(ch[2] + 12), 0.3, 0.025);
        if (s % 4 === 0 || s % 16 === 14) kick(a, d, t, 0.4);
        if (s % 8 === 4) hit(a, d, t, 'bandpass', 2000, 0.15, 0.27);
        if (s % 16 >= 12) { const o = note(a, d, t, 'sine', [180, 150, 120, 100][s % 4], 0.14, 0.12); o.frequency.exponentialRampToValueAtTime(70, t + 0.12); } // toms
        hit(a, d, t, 'highpass', 9000, 0.03, s % 2 ? 0.03 : 0.06);
      }
    },
    beach: {
      name: 'Tropical Splash', desc: 'Steel drums, shakers and a sunny beat', bpm: 112,
      tick(a, d, t, s) {
        const ch = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [65, 69, 72]][Math.floor(s / 16) % 4];
        const steel = (m, v) => { note(a, d, t, 'sine', mtof(m), 0.5, v, 0.002); note(a, d, t, 'sine', mtof(m) * 2.01, 0.25, v * 0.35, 0.002); note(a, d, t, 'triangle', mtof(m) * 3, 0.08, v * 0.15, 0.002); };
        const lead = [76, 0, 79, 0, 0, 76, 0, 74, 72, 0, 74, 0, 76, 0, 0, 0, 77, 0, 76, 0, 0, 74, 0, 72, 74, 0, 0, 79, 0, 0, 0, 0][s % 32];
        if (lead) steel(lead, 0.05);
        if (s % 4 === 2) ch.forEach(m => note(a, d, t, 'triangle', mtof(m), 0.12, 0.016, 0.003)); // off-beat strum
        if (s % 8 === 0 || s % 8 === 3) note(a, d, t, 'sine', mtof(ch[s % 8 ? 2 : 0] - 24), 0.3, 0.12, 0.01); // round bass
        if (s % 8 === 0) kick(a, d, t, 0.28);
        if (s % 8 === 4) hit(a, d, t, 'bandpass', 3000, 0.06, 0.15); // rim click
        hit(a, d, t, 'highpass', 6000, 0.05, s % 2 ? 0.05 : 0.025); // shaker
      }
    },
    xmas: {
      name: 'Snowy Sleigh', desc: 'Jingling sleigh bells and a cosy winter tune', bpm: 136,
      tick(a, d, t, s) {
        const ch = [[67, 71, 74], [60, 64, 67], [62, 66, 69], [67, 71, 74]][Math.floor(s / 16) % 4];
        const lead = [79, 0, 79, 0, 79, 0, 0, 0, 79, 0, 79, 0, 79, 0, 0, 0, 79, 0, 83, 0, 76, 0, 0, 78, 79, 0, 0, 0, 0, 0, 0, 0,
          81, 0, 81, 0, 81, 0, 0, 81, 81, 0, 79, 0, 79, 0, 79, 79, 79, 0, 78, 0, 78, 0, 79, 0, 78, 0, 0, 0, 74, 0, 0, 0][s % 64];
        if (lead) bell(a, d, t, mtof(lead), 0.7, 0.035);
        if (s % 4 === 0) note(a, d, t, 'triangle', mtof(ch[(s / 4) % 2 ? 2 : 0] - 24), 0.25, 0.09, 0.005); // bouncy bass
        if (s % 4 === 2) ch.forEach(m => note(a, d, t, 'triangle', mtof(m), 0.12, 0.012));
        if (s % 2 === 0) { hit(a, d, t, 'highpass', 7500, 0.09, 0.07); hit(a, d, t + 0.025, 'highpass', 8500, 0.06, 0.04); } // sleigh bells
        if (s % 8 === 0) kick(a, d, t, 0.25);
        if (s % 8 === 4) hit(a, d, t, 'bandpass', 2200, 0.1, 0.18);
      }
    }
  };
  function sched() {
    const a = ac(); if (!a || !cur) return;
    const spb = 60 / cur.bpm / 4;
    while (nextT < a.currentTime + 0.15) { cur.tick(a, out(), nextT, step); nextT += spb; step++; }
  }
  function stop() {
    clearInterval(timer); timer = null;
    nodes.forEach(n => { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) { } });
    nodes = []; cur = null; curId = 'off';
  }
  function play(id) {
    if (id === curId && cur) { duck(1); return; }
    stop(); if (!SONGS[id]) return;
    const a = ac(); if (!a) return;
    cur = SONGS[id]; curId = id; duck(1);
    if (cur.start) cur.start(a, out());
    step = 0; nextT = a.currentTime + 0.08; timer = setInterval(sched, 25); sched();
  }
  function duck(v) { const a = ac(), m = out(); if (a && m) m.gain.setTargetAtTime(0.55 * v, a.currentTime, 0.15); }
  // the game's helpers, shared with songs added in later files
  return { play, stop, duck, SONGS, H: { mtof, note, hit, kick, bell, bowl, pluck, filt, gainN, loopNoise, lfo, nodes: () => nodes } };
})();
// ===== songs added in the game's later files go below =====
