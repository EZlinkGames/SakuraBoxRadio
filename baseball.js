// ===== MPC Baseball: the game's own organ, crowd and clap code =====
// Copied from mpc_baseball/audio.js. The notes, tunes, tempos, volumes, organ sound, crowd bed and
// clap chant are unchanged. Only the wiring is new: each track gets its own music and crowd bus
// (like the game's BUS) so the radio can start and stop it.
(function () {
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- stadium organ (unchanged) ----------
  function NOTE(n) { const m = /^([A-G])(#|b)?(\d)$/.exec(n); const s = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return 440 * Math.pow(2, (s + (+m[3] - 4) * 12 - 9) / 12); }
  function organNote(f, t, dur, vol, dest) {
    const a = ctx; const g = a.createGain(); g.connect(dest);
    [[1, 1], [2, .5], [3, .22], [4, .12], [.5, .3]].forEach(([h, v]) => { const o = a.createOscillator(), og = a.createGain(); o.type = 'sine'; o.frequency.value = f * h; og.gain.value = v; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + .1); });
    const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 6.2; lg.gain.value = vol * .18; lfo.connect(lg); lg.connect(g.gain); lfo.start(t); lfo.stop(t + dur + .1);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.setValueAtTime(vol, t + dur * .85); g.gain.linearRampToValueAtTime(0, t + dur + .07);
  }
  function playTune(seq, bpm, t0, vol, dest) {
    let t = t0; const beat = 60 / bpm;
    seq.forEach(([n, b]) => { const d = b * beat; if (n !== '-') { const ns = Array.isArray(n) ? n : [n]; ns.forEach(x => organNote(NOTE(x), t, d * .9, vol / Math.sqrt(ns.length), dest)); } t += d; });
    return t;
  }

  const CHARGE = [['G4', .5], ['C5', .5], ['E5', .5], ['G5', .75], ['E5', .25], ['G5', 2]];
  const RIFFS = [
    [['C5', .5], ['E5', .5], ['G5', .5], ['A5', .5], ['G5', 1], [['C4', 'E4', 'G4', 'E5'], 1]],
    [['G4', .5], ['G4', .5], ['A4', .5], ['B4', .5], ['C5', 1], [['C4', 'E4', 'G4', 'C5'], 1]],
    [['C5', .25], ['C#5', .25], ['D5', .25], ['D#5', .25], ['E5', .5], ['C5', .5], ['G5', 1], [['F4', 'A4', 'C5', 'F5'], 1]],
    [['E5', .5], ['D5', .5], ['C5', .5], ['D5', .5], ['E5', .5], ['E5', .5], ['E5', 1], [['G3', 'B3', 'D4', 'G4'], 1]],
    [[['C4', 'E4', 'G4'], .5], ['-', .5], [['C4', 'E4', 'G4'], .5], ['-', .5], [['D4', 'F4', 'A4'], .5], [['D4', 'F4', 'A4'], .5], [['E4', 'G4', 'C5'], 1]],
    [['A4', .5], ['C5', .5], ['E5', .5], ['A5', .5], ['G5', .5], ['E5', .5], ['C5', .5], ['D5', .5], [['C4', 'E4', 'G4', 'C5'], 1]],
  ];
  const VICTORY = [['C5', .33], ['C5', .33], ['C5', .33], ['E5', 1], ['C5', .5], ['E5', .5], ['G5', 2], [['C4', 'E4', 'G4', 'C5'], 2]];
  const SAD = [['G4', 1], ['F#4', 1], ['F4', 1], [['E4', 'G3', 'C4'], 3]];
  const HOMER = [['C5', .25], ['E5', .25], ['G5', .25], ['C6', .5], ['G5', .25], ['C6', .25], ['E6', .5], ['D6', .25], ['C6', .25], [['C5', 'E5', 'G5', 'C6'], 2]];
  const T_MEL = [['C5', 1], ['E5', 1], ['G5', 1], ['A5', 1], ['G5', 1], ['E5', 1], ['F5', 2], ['D5', 1], ['G5', 3], ['E5', 1], ['G5', 1], ['C6', 1], ['B5', 1], ['A5', 1], ['G5', 1], ['A5', 1], ['F5', 1], ['D5', 1], ['C5', 3],
    ['E5', 1], ['F5', 1], ['G5', 1], ['C6', 2], ['A5', 1], ['G5', 1], ['F5', 1], ['E5', 1], ['D5', 3], ['E5', 1], ['F5', 1], ['G5', 1], ['A5', 1], ['G5', 1], ['E5', 1], ['D5', 1], ['E5', 1], ['D5', 1], ['C5', 3]];
  const T_CH = ['C', 'C', 'Dm', 'G', 'C', 'F', 'Dm', 'C', 'C', 'F', 'F', 'G', 'C', 'Am', 'G', 'C'];
  const CHORD = { C: ['C3', ['E4', 'G4']], F: ['F3', ['A4', 'C5']], Dm: ['D3', ['F4', 'A4']], G: ['G3', ['B3', 'D4']], Am: ['A3', ['C4', 'E4']] };

  // ---------- per-track buses, crowd bed and roars (game code, wired to the track) ----------
  function rig(st, crowdBase) {
    const music = ctx.createGain(); music.gain.value = .45; music.connect(st.bus);
    const crowdBus = ctx.createGain(); crowdBus.gain.value = 1; crowdBus.connect(st.bus);
    const R = { music, crowd: crowdBus, boost: 0, tone: 700 };
    R.roar = (amount, tone) => { R.boost = Math.min(1, R.boost + amount); R.tone = tone || 1100; };
    if (crowdBase == null) return R;
    // crowd bed: looping filtered noise with slow swells (unchanged)
    const a = ctx, len = a.sampleRate * 4, buf = a.createBuffer(2, len, a.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = .99 * b0 + w * .05; b1 = .96 * b1 + w * .08; b2 = .6 * b2 + w * .2; d[i] = (b0 + b1 + b2) * .4 * (.75 + .25 * Math.sin(i / len * Math.PI * 6 + ch * 2)); }
    }
    const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = .55;
    const g = a.createGain(); g.gain.value = 0;
    src.connect(bp); bp.connect(g); g.connect(crowdBus); src.start(); st.live.push(src);
    // the game's director loop: every 120 ms the roar fades and the crowd level follows it
    st.timers.push(setInterval(() => {
      R.boost *= .9;
      const t = a.currentTime, v = Math.min(.85, crowdBase + R.boost * .7), f = R.boost > .08 ? R.tone : 700;
      g.gain.setTargetAtTime(v, t, .18); bp.frequency.setTargetAtTime(f, t, .25);
    }, 120));
    return R;
  }
  function clapAt(t, vol, dest) {
    const a = ctx;
    const len = Math.floor(a.sampleRate * .09), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (a.sampleRate * .014));
    const hp = a.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 1400; hp.Q.value = .8; hp.connect(dest);
    for (let k = 0; k < 7; k++) { const s = a.createBufferSource(), g = a.createGain(); s.buffer = buf; g.gain.value = vol * rnd(.4, 1); s.connect(g); g.connect(hp); s.start(t + rnd(0, .035)); }
  }
  function clapChant(dest) { // clap clap, clap-clap-clap
    const t = ctx.currentTime + .05;
    [0, .42, 1.05, 1.27, 1.49].forEach(o => clapAt(t + o, .5, dest)); [0, 1.9].forEach(r => [0, .42, 1.05, 1.27, 1.49].forEach(o => clapAt(t + 1.9 + r + o, .45, dest)));
  }

  // a one-shot tune with the crowd reaction the game plays with it
  function cue(seq, bpm, vol, base, roarAt, amt, tone) {
    return st => {
      const R = rig(st, base);
      const end = playTune(seq, bpm, ctx.currentTime + .05, vol, R.music);
      if (amt) st.timers.push(setTimeout(() => R.roar(amt, tone), roarAt * 1000));
      return end - ctx.currentTime + 1;
    };
  }

  const RIFF_DESC = ['Up the scale to a big C chord.', 'Walk-up from G to a C chord.', 'A quick chromatic climb, landing on F.', 'Bouncy E-D-C with a G chord at the end.', 'Stabbed chords: C, C, D minor, then up to C.', 'An A-minor arpeggio run that finishes on C.'];
  const ONCE = { len: 1, loop: false, bpm: 120 };
  const TRACKS = [
    { id: 'bb-waltz', title: 'Ballpark Waltz', desc: 'The title theme: an organ waltz with oom-pah-pah bass. Loops on the title, draft, How to play and Controls screens.', len: 1, loop: true, bpm: 138,
      raw(st) {
        const R = rig(st, null); let next = 0;
        const loop = () => {
          if (next < ctx.currentTime + 1) {
            const bpm = 138, t0 = Math.max(next, ctx.currentTime + .05);
            const end = playTune(T_MEL, bpm, t0, .06, R.music);
            const bass = []; T_CH.forEach(c => { const [r, ch] = CHORD[c]; bass.push([r, 1], [ch, 1], [ch, 1]); });
            playTune(bass, bpm, t0, .045, R.music); next = end + 60 / bpm;
          }
          st.timers.push(setTimeout(loop, 300));
        };
        loop(); return 0;
      } },
    ...RIFFS.map((r, i) => Object.assign({ id: 'bb-riff' + i, title: 'Organ Riff ' + (i + 1), desc: RIFF_DESC[i] + ' Plays at a new half inning or before a batter.', raw: cue(r, 150, .07, .1) }, ONCE)),
    Object.assign({ id: 'bb-charge', title: 'Charge!', desc: 'The organ call with runners on 2nd or 3rd, and the crowd roaring back.', raw: cue(CHARGE, 168, .08, .1, 1.6, .6, 1250) }, ONCE),
    Object.assign({ id: 'bb-homer', title: 'Home Run!', desc: 'The home run fanfare with the biggest roar.', raw: cue(HOMER, 170, .08, .1, 0, 1, 1300) }, ONCE),
    Object.assign({ id: 'bb-victory', title: 'Victory', desc: 'The final-score tune when you win.', raw: cue(VICTORY, 140, .08, .1, 0, .9, 1200) }, ONCE),
    Object.assign({ id: 'bb-sad', title: 'Sad Ending', desc: 'The slow tune when you lose to the bot.', raw: cue(SAD, 70, .08, .1, 0, .4, 450) }, ONCE),
    { id: 'bb-crowd', title: 'Ballpark Crowd', desc: 'The crowd bed with the "clap clap, clap-clap-clap" chant every so often and a cheer now and then.', len: 1, loop: true, bpm: 120,
      raw(st) {
        const R = rig(st, .1);
        const chant = () => { clapChant(R.crowd); st.timers.push(setTimeout(chant, rnd(11000, 17000))); };
        const cheer = () => { R.roar(rnd(.3, .7), 1150); st.timers.push(setTimeout(cheer, rnd(6000, 12000))); };
        st.timers.push(setTimeout(chant, 2500), setTimeout(cheer, 5000));
        return 0;
      } },
  ];
  const g = GAMES.find(x => x.id === 'baseball');
  g.tracks = TRACKS;
  g.blurb = 'The real sounds from the game: its own stadium organ, riffs, fanfares and crowd. Short tunes play once; the waltz and the crowd loop.';
})();
