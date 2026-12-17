// ===== The tracks, grouped by game =====
const MIYAKO = [50, 51, 55, 57, 58, 62, 63, 67, 69, 70, 74, 75, 79]; // D, Eb, G, A, Bb (miyako-bushi)

function flute(st, t, range, n, dmin, dmax, v, oct = 0) {
  let x = t, i = Math.floor(R() * range.length);
  for (let k = 0; k < n; k++) {
    i = Math.max(0, Math.min(range.length - 1, i + pick([-2, -1, -1, 1, 1, 2, 0])));
    const d = dmin + R() * (dmax - dmin);
    I.shaku(x, range[i] + oct, d, v, st.bus);
    if (R() < 0.3 && k < n - 1) I.shaku(x + d * 0.92, range[Math.min(range.length - 1, i + 1)] + oct, 0.16, v * 0.6, st.bus); // flick from above
    x += d + 0.12;
  }
  return x;
}
function kotoBits(st, t, d, s, p, v) {
  if (s % 2 === 0 && R() < p) I.koto(t, pick(MIYAKO.slice(0, 9)), 1, v, st.bus);
  if (R() < p * 0.1) { const b = Math.floor(R() * 5); for (let k = 0; k < 4; k++) I.koto(t + k * d * 0.5, MIYAKO[b + k], 1, v * 0.9, st.bus); }
  if (s % 16 === 0 && R() < p * 1.3) I.koto(t, pick([45, 50, 38]), 1, v * 1.2, st.bus);
}

const SHOGI = [
  { id: 'koto', title: 'Koto & Shakuhachi', jp: '琴と尺八', desc: 'Plucked koto and a breathy bamboo flute in a traditional Japanese scale. The original mix.',
    bpm: 60, verb: 0.35, init: st => { st.fu = st.next + 2; },
    step(s, t, d, st) {
      kotoBits(st, t, d, s, 0.35, 0.2);
      if (t > st.fu && R() < 0.05) st.fu = flute(st, t, MIYAKO.slice(5), 2 + Math.floor(R() * 3), 1.6, 3.4, 0.09) + 3 + R() * 4;
      if (R() < 0.006) I.bowl(t, 55, 7, 0.07, st.bus);
    } },
  { id: 'honkyoku', title: 'Honkyoku · solo shakuhachi', jp: '本曲', desc: 'Slow, meditative flute alone, like zen monks play it, with long silences (ma) and a singing bowl now and then.',
    bpm: 60, verb: 0.5, init: st => { st.fu = st.next + 1; },
    step(s, t, d, st) {
      if (t > st.fu) st.fu = flute(st, t, [57, 58, 62, 63, 67, 69, 70, 74], 1 + Math.floor(R() * 3), 3, 6, 0.11) + 3 + R() * 5;
      if (R() < 0.005) I.bowl(t, 55, 7, 0.08, st.bus);
    } },
  { id: 'garden', title: 'Temple Garden', jp: '庭園', desc: 'A flowing stream, glass wind chimes (fūrin), a few koto notes, a bowl now and then and the flute only rarely.',
    bpm: 60, verb: 0.4, init: st => { L.stream(st, 0.12); st.fu = st.next + 20; },
    step(s, t, d, st) {
      if (R() < 0.025) D.furin(t, 0.05, st.bus);
      if (R() < 0.035) I.koto(t, pick(MIYAKO.slice(2, 11)), 1, 0.16, st.bus);
      if (R() < 0.004) I.bowl(t, 57, 7, 0.07, st.bus);
      if (t > st.fu && R() < 0.01) st.fu = flute(st, t, MIYAKO.slice(5), 2, 2, 3.5, 0.07) + 25;
    } },
  { id: 'gagaku', title: 'Gagaku Mist', jp: '雅楽', desc: 'The shō, a reed mouth organ from Japanese court music, playing slow swelling chords under a calm flute.',
    bpm: 60, verb: 0.55, init: st => { st.fu = st.next + 6; st.ch = 0; },
    step(s, t, d, st) {
      const C = [[64, 69, 71, 76, 78], [66, 71, 73, 78, 81], [62, 67, 69, 74, 76], [69, 74, 76, 81, 83]];
      if (s % 32 === 0) { I.sho(t, C[st.ch++ % 4], 9, 0.022, st.bus); }
      if (s % 64 === 0) D.big(t, 0.28, st.bus);
      if (s % 64 === 48) [0, 0.5, 0.85, 1.1, 1.3].forEach(o => D.rim(t + o, 0.05, st.bus)); // kakko roll
      if (t > st.fu && R() < 0.04) st.fu = flute(st, t, [69, 71, 74, 76, 78, 81], 2 + Math.floor(R() * 2), 2.5, 4.5, 0.06) + 4 + R() * 4;
    } },
  { id: 'rain', title: 'Rain on Bamboo', jp: '竹の雨', desc: 'Soft rain, drops tapping leaves, water drops in a stone basin (suikinkutsu) and the odd koto note or flute phrase.',
    bpm: 60, verb: 0.45, init: st => { L.rain(st, 0.05); st.fu = st.next + 15; },
    step(s, t, d, st) {
      if (R() < 0.35) D.tap(t + R() * d, 0.04, st.bus);
      if (R() < 0.03) D.drip(t, 0.08, st.bus);
      if (R() < 0.015) I.koto(t, pick(MIYAKO.slice(3, 10)), 1, 0.15, st.bus);
      if (t > st.fu && R() < 0.008) st.fu = flute(st, t, MIYAKO.slice(5), 2, 2, 3.5, 0.07) + 20;
    } },
];
SHOGI.push({ id: 'wander', title: 'Wander', jp: '遍歴', desc: 'Drifts to a different style about every three minutes, as in the game.',
  bpm: 60, verb: 0.4,
  init(st) { st.swap = () => {
      if (st.sub) { const old = st.sub; old.bus.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 1.5); setTimeout(() => { old.live.forEach(n => { try { n.stop(); } catch (e) { } }); old.bus.disconnect(); }, 1800); }
      let nx; do { nx = pick(SHOGI.slice(0, 5)); } while (st.cur === nx);
      st.cur = nx; const b = ctx.createGain(); b.connect(st.bus);
      st.sub = { bus: b, live: [], d: st.d, next: st.next }; nx.init && nx.init(st.sub);
      st.label = nx.title;
    }; st.swap(); },
  step(s, t, d, st) { if (s > 0 && s % 720 === 0) st.swap(); st.sub.next = t; st.cur.step(s, t, d, st.sub); } });

// Shōgi Dōjo now plays the game's real engine (shogi.js). Each track picks the matching in-game style.
const SHOGI_STYLE = { koto: 'koto', honkyoku: 'honkyoku', garden: 'garden', gagaku: 'sho', rain: 'rain', wander: 'wander' };
SHOGI.forEach(t => { t.ext = SHOGI_STYLE[t.id]; });

// ---------- MPC Baseball ----------
const C_ = [60, 64, 67], G7 = [59, 62, 65], F_ = [60, 65, 69];
const BASEBALL = [
  { id: 'waltz', title: 'Ballpark Organ Waltz', desc: 'The stadium organ waltz that loops on the title, draft, How to play and Controls screens.',
    bpm: 168, len: 96, loop: true, verb: 0.3,
    parts: [{ inst: 'organ', vol: 0.1, seq: seq('E5:4 G5:4 C6:4 | B5:8 G5:4 | F5:4 D5:4 B4:4 | D5:8 G5:4 | A5:4 C6:4 F6:4 | E6:8 C6:4 | D6:4 B5:4 G5:4 | C6:12') }],
    step(s, t, d, st) { const b = Math.floor(s / 12) % 8, r = [48, 48, 43, 43, 41, 48, 43, 48][b], ch = [C_, C_, G7, G7, F_, C_, G7, C_][b];
      if (s % 12 === 0) I.organ(t, r - 12, d * 3.5, 0.1, st.bus);
      if (s % 12 === 4 || s % 12 === 8) chord('organ', t, ch, d * 2.4, 0.04, st.bus); } },
  { id: 'batter', title: 'Next Batter Up', desc: 'The short organ tune between batters.',
    bpm: 140, len: 40, verb: 0.3,
    parts: [{ inst: 'organ', vol: 0.11, seq: seq('G4:2 C5:2 E5:2 G5:2 E5:2 G5:2 C6:4 | A5:2 F5:2 A5:2 C6:2 B5:2 G5:2 C6:4') }],
    step(s, t, d, st) { if (s === 0) chord('organ', t, C_, d * 3, 0.05, st.bus); if (s === 16) chord('organ', t, F_, d * 3, 0.05, st.bus); if (s === 28) chord('organ', t, [60, 64, 67, 72], d * 6, 0.05, st.bus);
      if (s % 4 === 0 && s < 32) I.organ(t, s < 16 ? 36 : 41, d * 1.5, 0.08, st.bus); } },
  { id: 'inning', title: 'New Half Inning', desc: 'The organ call at the start of each half inning.',
    bpm: 132, len: 36, verb: 0.3,
    parts: [{ inst: 'organ', vol: 0.11, seq: seq('C5:2 C5:2 C5:2 E5:4 G5:2 r:2 E5:2 | G5:12 r:4') }],
    step(s, t, d, st) { if (s < 6) D.snare(t, 0.08 + s * 0.02, st.bus); if (s === 16) { chord('organ', t, [55, 60, 64, 67], d * 12, 0.05, st.bus); D.cym(t, 0.06, st.bus); } } },
  { id: 'charge', title: 'Charge!', desc: 'The classic organ "Charge!" call with runners in scoring position, and the crowd yelling back.',
    bpm: 150, len: 40, verb: 0.35, init: st => L.crowd(st, 0.04),
    parts: [{ inst: 'organ', vol: 0.13, seq: seq('G4:2 C5:2 E5:2 G5:4 E5:2 G5:8') }],
    step(s, t, d, st) { if (s === 24) { D.shout(t, 0.5, st.bus); D.roar(t, 0.12, st.bus, 2.5); } } },
  { id: 'homerun', title: 'Home Run Fanfare', desc: 'Brass fanfare and the biggest roar of the night when it\'s outta here.',
    bpm: 132, len: 64, verb: 0.35,
    parts: [{ inst: 'brass', vol: 0.08, seq: seq('G4:2 C5:2 E5:2 G5:6 E5:2 G5:2 | A5:2 B5:2 C6:4 D6:2 E6:6 | C6+E6+G6:16') }],
    step(s, t, d, st) { if (s === 0) D.roar(t, 0.22, st.bus, 7); if (s < 8) D.tom(t, 0.2 + s * 0.03, st.bus, 110 + s * 8);
      if (s % 16 === 0 && s < 48) D.kick(t, 0.45, st.bus); if (s === 32) { D.cym(t, 0.12, st.bus); chord('brass', t, [48, 55], d * 16, 0.06, st.bus); } } },
  { id: 'march', title: 'Victory March', desc: 'The final-score march when your team wins.',
    bpm: 120, len: 64, loop: true, verb: 0.25,
    parts: [{ inst: 'organ', vol: 0.09, seq: seq('C5:2 E5:2 G5:2 C6:2 | B5:2 A5:2 G5:4 | A5:2 F5:2 A5:2 C6:2 | G5:6 r:2 | E5:2 G5:2 C6:2 E6:2 | D6:2 C6:2 B5:2 D6:2 | C6:2 G5:2 E5:2 G5:2 | C6:6 r:2') },
      { inst: 'brass', vol: 0.035, seq: seq('C5:2 E5:2 G5:2 C6:2 | B5:2 A5:2 G5:4 | A5:2 F5:2 A5:2 C6:2 | G5:6 r:2 | E5:2 G5:2 C6:2 E6:2 | D6:2 C6:2 B5:2 D6:2 | C6:2 G5:2 E5:2 G5:2 | C6:6 r:2') }],
    step(s, t, d, st) { const r = [48, 43, 41, 48, 48, 43, 48, 48][Math.floor(s / 8) % 8];
      if (s % 8 === 0) I.tuba(t, r - 12, d * 2, 0.2, st.bus); if (s % 8 === 4) I.tuba(t, r - 5, d * 2, 0.17, st.bus);
      if (s % 4 === 2) D.snare(t, 0.09, st.bus); if (s >= 58) D.snare(t, 0.06, st.bus); if (s % 8 === 0) D.big(t, 0.2, st.bus); } },
  { id: 'sad', title: 'Tough Loss', desc: 'The sad little tune when you lose to the bot.',
    bpm: 84, len: 48, verb: 0.3,
    parts: [{ inst: 'brass', vol: 0.1, seq: seq('G4:6 F#4:6 F4:6 E4:22') }],
    step(s, t, d, st) { if (s === 18) [0, 1, 2, 3, 4, 5].forEach(k => I.brass(t + k * 0.22, k % 2 ? 63 : 64, 0.22, 0.03, st.bus)); } },
  { id: 'crowd', title: 'Vrijthof Crowd', desc: 'The ballpark itself: crowd noise, the odd roar and the "clap clap, clap-clap-clap" chant.',
    bpm: 120, len: 128, loop: true, verb: 0.2, init: st => L.crowd(st, 0.1),
    step(s, t, d, st) { if (Math.floor(s / 64) % 2 === 1 && [0, 4, 8, 10, 12].includes(s % 16)) for (let k = 0; k < 5; k++) D.clap(t + R() * 0.03, 0.09, st.bus);
      if (R() < 0.006) D.roar(t, 0.14, st.bus, 3); } },
];

// ---------- MPC Smash ----------
const SMASH = [
  { id: 'brawl', title: 'MPC Brawl', desc: 'The upbeat retro video-game tune. Stage theme for Street Food Market, Koefort, MPC Clubhouse and more.',
    bpm: 150, len: 128, loop: true, verb: 0.15,
    parts: [{ inst: 'sq', vol: 0.06, seq: seq('E5:2 G5:2 C6:4 B5:2 G5:2 E5:4 | A5:2 C6:2 E6:4 D6:2 C6:2 A5:4 | F5:2 A5:2 C6:2 A5:2 G5:2 F5:2 E5:4 | D5:2 E5:2 G5:4 r:2 G5:2 A5:2 B5:2 | C6:4 G5:2 E5:2 C6:2 D6:2 E6:4 | E6:2 D6:2 C6:2 A5:2 C6:4 E6:4 | F6:4 E6:2 D6:2 C6:2 A5:2 F5:4 | G5:2 B5:2 D6:2 F6:2 E6:2 D6:2 B5:4') }],
    step(s, t, d, st) { const b = Math.floor(s / 16) % 4, r = [48, 45, 41, 43][b], ch = [0, b === 1 ? 3 : 4, 7, 12];
      if (s % 2 === 0) I.tri(t, r - 12 + (s % 4 ? 12 : 0), d * 1.8, 0.16, st.bus);
      I.sq(t, r + 12 + ch[s % 4], d * 0.6, 0.018, st.bus);
      if (s % 8 === 0 || s % 16 === 10) D.kick(t, 0.45, st.bus); if (s % 8 === 4) D.snare(t, 0.16, st.bus); if (s % 2 === 0) D.hat(t, 0.04, st.bus); } },
  { id: 'cold', title: 'COLD!', desc: 'A howling blizzard with gusts and whistling wind over a fast beat, with icy bells and chimes. MPC Iceberg\'s theme.',
    bpm: 140, len: 64, loop: true, verb: 0.35, init: st => { L.wind(st, 0.2, 500); L.whistle(st, 0.012); },
    parts: [{ inst: 'glock', vol: 0.08, seq: seq('D6:4 F6:2 A6:2 G6:4 F6:2 E6:2 | D6:4 r:2 Bb5:2 C6:2 D6:2 F6:4 | E6:4 G6:2 E6:2 C6:4 D6:2 E6:2 | C#6:6 E6:2 A5:8') }],
    step(s, t, d, st) { const b = Math.floor(s / 16) % 4, r = [50, 46, 48, 45][b], ch = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]][b];
      if (s % 2 === 0) I.glock(t, r + 24 + ch[(s / 2) % 3], 0, 0.022, st.bus);
      if (s % 2 === 0) I.sawbass(t, r - 12, d * 1.6, 0.13, st.bus);
      if ([0, 6, 8].includes(s % 16)) D.kick(t, 0.42, st.bus); if (s % 8 === 4) D.snare(t, 0.15, st.bus); D.hat(t, 0.025, st.bus);
      if (R() < 0.012) D.roar(t, 0.06, st.bus, 2.5); } },
  { id: 'zen', title: 'Zen Japan', desc: 'Singing bowl, soft koto and shakuhachi flute. Stage theme for Japan (Cherry Heights).',
    bpm: 60, verb: 0.45, init: st => { st.fu = st.next + 4; },
    step(s, t, d, st) { if (s % 32 === 0) I.bowl(t, 55, 7, 0.08, st.bus); kotoBits(st, t, d, s, 0.22, 0.15);
      if (t > st.fu && R() < 0.03) st.fu = flute(st, t, MIYAKO.slice(5), 2 + Math.floor(R() * 2), 2, 3.5, 0.075) + 6 + R() * 5; } },
  { id: 'vastelaovend', title: 'Vastelaovend', desc: 'A Maastricht carnival song with oompah brass, a tuba bass, a big drum and cymbal crashes. Vrijthof\'s theme.',
    bpm: 132, len: 64, loop: true, verb: 0.25,
    parts: [{ inst: 'brass', vol: 0.075, seq: seq('C5:2 F5:2 A5:2 F5:2 | C6:4 A5:2 F5:2 | G5:2 Bb5:2 G5:2 E5:2 | C5:4 E5:2 G5:2 | A5:2 C6:2 A5:2 F5:2 | Bb5:2 D6:2 Bb5:2 F5:2 | E5:2 G5:2 Bb5:2 E5:2 | F5:6 r:2') }],
    step(s, t, d, st) { const b = Math.floor(s / 8) % 8, r = [41, 41, 36, 36, 41, 46, 36, 41][b];
      const ch = { 41: [57, 60, 65], 36: [55, 58, 64], 46: [58, 62, 65] }[r];
      if (s % 8 === 0) I.tuba(t, r, d * 1.8, 0.24, st.bus); if (s % 8 === 4) I.tuba(t, r + 7, d * 1.8, 0.2, st.bus);
      if (s % 4 === 2) chord('brass', t, ch, d * 1.1, 0.03, st.bus);
      if (s % 4 === 0) D.big(t, 0.33, st.bus); if (s % 16 === 0) D.cym(t, 0.07, st.bus); if (s % 4 === 2) D.snare(t, 0.05, st.bus); } },
  { id: 'finalsmash', title: 'Final Smash', desc: 'Dark and dramatic, with a pulsing bass, big chords and rolling drums.',
    bpm: 96, len: 64, loop: true, verb: 0.35,
    parts: [{ inst: 'brass', vol: 0.065, seq: seq('D5:6 F5:2 Bb5:8 | A5:4 G5:4 D5:8 | F5:4 E5:2 D5:2 A5:8 | G5:4 F5:4 E5:4 C#5:4') }],
    step(s, t, d, st) { const b = Math.floor(s / 16) % 4, r = [46, 43, 38, 45][b], ch = [[58, 62, 65], [55, 58, 62], [57, 62, 65], [57, 61, 64]][b];
      if (s % 16 === 0) chord('pad', t, ch, d * 16, 0.025, st.bus);
      if (s % 2 === 0) I.sawbass(t, r - 12, d * 1.5, 0.17, st.bus);
      if (s % 16 === 0 || s % 16 === 10) D.kick(t, 0.5, st.bus); if (s % 8 === 4) D.snare(t, 0.13, st.bus);
      if (s % 16 >= 12) D.tom(t, 0.12 + (s % 4) * 0.06, st.bus, 160 - (s % 4) * 25);
      if (s === 0) { D.big(t, 0.4, st.bus); D.cym(t, 0.1, st.bus); } } },
  { id: 'tropical', title: 'Tropical Splash', desc: 'Steel drums, shakers and a sunny beat. Seahorse Reef\'s theme.',
    bpm: 104, len: 64, loop: true, verb: 0.25,
    parts: [{ inst: 'steel', vol: 0.11, seq: seq('A5:2 C6:2 r:2 A5:2 G5:2 F5:2 r:2 C5:2 | E5:3 G5:3 C6:2 r:2 Bb5:2 A5:2 G5:2 | F5:2 A5:2 D6:4 C6:2 A5:2 F5:4 | D5:2 F5:2 Bb5:2 A5:2 G5:4 F5:4') }],
    step(s, t, d, st) { const b = Math.floor(s / 16) % 4, r = [41, 36, 38, 46][b], ch = [[57, 60, 65], [55, 60, 64], [57, 62, 65], [58, 62, 65]][b];
      if (s % 4 === 2) ch.forEach((m, k) => I.pluck(t + k * 0.012, m, 0, 0.05, st.bus));
      D.shaker(t, s % 2 ? 0.025 : 0.045, st.bus);
      const bs = { 0: r, 3: r, 8: r + 7, 11: r + 12 }[s % 16]; if (bs) I.tri(t, bs - 12, d * 2.5, 0.2, st.bus);
      if (s % 8 === 0) D.kick(t, 0.35, st.bus); if (s % 8 === 4) D.rim(t, 0.07, st.bus); } },
  { id: 'sleigh', title: 'Snowy Sleigh', desc: 'A cosy winter tune played on bells, with jingling sleigh bells. Good for X-Ping and Christmas.',
    bpm: 116, len: 128, loop: true, verb: 0.35,
    parts: [{ inst: 'bell', vol: 0.1, seq: seq('D5:4 G5:4 B5:4 A5:4 | G5:4 E5:4 C5:8 | D5:4 F#5:4 A5:4 C6:4 | B5:12 r:4 | B5:4 G5:4 E5:4 G5:4 | A5:4 G5:2 E5:2 C5:8 | F#5:4 A5:4 D6:4 C6:4 | B5:4 A5:4 G5:8') }],
    step(s, t, d, st) { const b = Math.floor(s / 16) % 8, r = [43, 48, 50, 43, 40, 48, 50, 43][b];
      const ch = { 43: [55, 59, 62], 48: [55, 60, 64], 50: [54, 57, 62], 40: [55, 59, 64] }[r];
      if (s % 16 === 0) chord('soft', t, ch, d * 16, 0.035, st.bus);
      if (s % 8 === 0) I.pluck(t, r - 12, 0, 0.16, st.bus);
      if (s % 2 === 0) D.sleigh(t, s % 4 ? 0.03 : 0.05, st.bus); if (s % 8 === 0) D.kick(t, 0.18, st.bus); } },
  { id: 'disco', title: 'Club Iglo Disco', desc: 'Four-on-the-floor disco under the mirror ball: octave bass, funky guitar, string stabs and claps. The Club Iglo Disco stage theme.',
    bpm: 122, len: 64, loop: true, verb: 0.25,
    parts: [{ inst: 'sq', vol: 0.05, seq: seq('E5:2 r:2 A5:2 G5:2 E5:2 r:2 C5:2 D5:2 | F5:4 E5:2 D5:2 A5:6 r:2 | G5:2 r:2 B5:2 A5:2 G5:2 D5:2 B4:4 | C5:2 E5:2 G5:2 B5:2 C6:6 r:2') },
      { inst: 'glock', vol: 0.03, every: 2, seq: seq('E6:2 r:2 A6:2 G6:2 E6:2 r:2 C6:2 D6:2 | F6:4 E6:2 D6:2 A6:6 r:2 | G6:2 r:2 B6:2 A6:2 G6:2 D6:2 B5:4 | C6:2 E6:2 G6:2 B6:2 C7:6 r:2') }],
    step(s, t, d, st) { const b = Math.floor(s / 16) % 4, r = [45, 50, 43, 48][b], ch = [[57, 60, 64, 67], [57, 60, 62, 65], [55, 59, 62, 67], [55, 59, 60, 64]][b];
      I.sawbass(t, r - 12 + (s % 2 ? 12 : 0), d * 0.9, 0.15, st.bus);
      if (s % 16 === 0) chord('pad', t, ch, d * 16, 0.016, st.bus);
      if (s % 8 === 6) chord('brass', t, ch, d * 0.8, 0.022, st.bus);
      if (s % 2 === 1 && R() < 0.75) ch.slice(1).forEach((m, k) => I.pluck(t + k * 0.006, m + 12, 0, 0.022, st.bus));
      if (s % 4 === 0) D.kick(t, 0.5, st.bus); if (s % 8 === 4) D.clap(t, 0.16, st.bus);
      if (s % 4 === 2) D.hat(t, 0.06, st.bus, true); else D.hat(t, 0.025, st.bus);
      if (s === 0) D.cym(t, 0.07, st.bus); } },
  { id: 'boss', title: 'Arcade Boss: Koefort Showdown', desc: 'The heavy final-round song for the Arcade fight against Koeguy at Koefort, with a driving bass, pounding drums and a cowbell for the big cow.',
    bpm: 160, len: 64, loop: true, verb: 0.25,
    parts: [{ inst: 'brass', vol: 0.07, seq: seq('E5:2 E5:2 G5:2 E5:2 F5:4 E5:4 | A5:2 G5:2 F5:2 E5:2 F5:8 | E5:2 E5:2 B5:2 A5:2 G5:4 F5:4 | E5:4 D5:4 F5:4 E5:4') }],
    step(s, t, d, st) { const b = Math.floor(s / 16) % 4, r = [40, 41, 40, 38][b];
      I.sawbass(t, r - 12, d * 0.8, s % 4 === 0 ? 0.2 : 0.13, st.bus);
      if (s % 16 === 0) chord('pad', t, [r + 12, r + 19, r + 24], d * 16, 0.025, st.bus);
      if ([0, 3, 8, 11].includes(s % 16)) D.kick(t, 0.5, st.bus); if (s % 8 === 4) D.snare(t, 0.17, st.bus);
      D.hat(t, s % 2 ? 0.02 : 0.04, st.bus);
      if (s % 4 === 0) { osc('square', 560, t, t + 0.12, filt('bandpass', 700, 3, vca(t, 0.001, 0.05, 0, 0.1, st.bus))); osc('square', 845, t, t + 0.12, filt('bandpass', 900, 3, vca(t, 0.001, 0.035, 0, 0.1, st.bus))); }
      if (s % 16 >= 13) D.tom(t, 0.18, st.bus, 180 - (s % 16 - 13) * 35);
      if (s === 0) { D.big(t, 0.45, st.bus); D.cym(t, 0.12, st.bus); } } },
];

// MPC Smash: the seven picker songs now play the game's own music code (smash.js), with the game's own descriptions
const SMASH_REAL = { brawl: 'brawl', cold: 'cold', zen: 'zen', vastelaovend: 'carnaval', finalsmash: 'boss', tropical: 'beach', sleigh: 'xmas' };
SMASH.forEach(t => {
  const id = SMASH_REAL[t.id]; if (!id) { t.remake = true; return; }
  t.smash = id;
  const s = SmashMusic.SONGS[id];
  t.desc = s.desc + '.' + ({ brawl: ' Stage theme for Sint Servaasbrug and the street stage.', cold: " MPC Iceberg's theme.", zen: " Japan's (Cherry Heights) theme.", carnaval: " Vrijthof's theme.", beach: " Seahorse Reef's theme." }[id] || '');
});
SMASH.find(t => t.id === 'disco').desc = 'Not the real song yet: I composed this one, because its code wasn\'t in the files I read.';
SMASH.find(t => t.id === 'boss').desc = 'Not the real song yet: in the game this is called "showdown", but its code wasn\'t in the files I read, so I composed this one.';

const GAMES = [
  { id: 'shogi', name: 'Shōgi Dōjo', sub: '将棋道場', blurb: 'The real music from the game: its own engine, unchanged. Six zen styles from Settings → Music, generated live so they never repeat.', tracks: SHOGI },
  { id: 'baseball', name: 'MPC Baseball', sub: 'Vrijthof Ballpark', blurb: 'The stadium organ, fanfares and the crowd. Short stingers play once, the waltz, march and crowd loop.', tracks: BASEBALL },
  { id: 'smash', name: 'MPC Smash', sub: 'Brawl at Magisch Maastricht', blurb: 'The seven music-picker songs are the real ones, played by the game\'s own code. The last two are still my versions.', tracks: SMASH },
];
