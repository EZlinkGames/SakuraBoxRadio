// ===== Jukebox UI =====
const COLORS = { shogi: ['var(--shogi)', 'var(--shogi-2)', '#c43b2e'], baseball: ['var(--baseball)', 'var(--baseball-2)', '#1f3a5f'], smash: ['var(--smash)', 'var(--smash-2)', '#2f8fc9'] };
const ART = {
  shogi: `<svg viewBox="0 0 100 100"><g transform="rotate(8 50 50)"><path d="M50 10 L74 22 L82 88 L18 88 L26 22 Z" fill="#e8c98f" stroke="#7a4e22" stroke-width="2"/><text x="50" y="52" font-size="22" text-anchor="middle" fill="#2b1a10" font-family="serif">金</text><text x="50" y="78" font-size="22" text-anchor="middle" fill="#2b1a10" font-family="serif">将</text></g></svg>`,
  baseball: `<svg viewBox="0 0 100 100"><circle cx="54" cy="46" r="36" fill="#fffaf0" stroke="#e5dccb" stroke-width="2"/><path d="M30 20 Q46 46 30 72 M78 20 Q62 46 78 72" fill="none" stroke="#b3202a" stroke-width="2.4" stroke-dasharray="4 3"/></svg>`,
  smash: `<svg viewBox="0 0 100 100"><circle cx="52" cy="48" r="34" fill="#f2b632"/><g stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M52 22v52M30 35l44 26M30 61l44-26"/></g><circle cx="52" cy="48" r="10" fill="#b3202a"/><text x="52" y="52" font-size="9" font-weight="700" text-anchor="middle" fill="#fff" font-family="sans-serif">MPC</text></svg>`,
};
const flat = [];
const shelf = document.getElementById('shelf');
GAMES.forEach((g, gi) => {
  const c = COLORS[g.id];
  const el = document.createElement('article'); el.className = 'album';
  el.style.setProperty('--c', c[0]); el.style.setProperty('--c2', c[1]);
  el.innerHTML = `<div class="sleeve">${ART[g.id]}<h2>${g.name}</h2><div class="s2">${g.sub} · ${g.tracks.length} tracks</div></div>
    <div class="blurb">${g.blurb}</div><button class="playall">▶ Play this album</button><ol></ol>`;
  const ol = el.querySelector('ol');
  g.tracks.forEach((t, ti) => {
    const idx = flat.length; flat.push({ g, t, c: c[2] });
    const li = document.createElement('li'); li.className = 'trk'; li.dataset.i = idx;
    const kind = !t.len ? 'Endless' : t.loop ? 'Loops' : 'Plays once';
    li.innerHTML = `<div class="num">${ti + 1}</div><div><div class="tt">${t.title}${t.jp ? `<span class="jpn">${t.jp}</span>` : ''}</div><div class="td">${t.desc}</div></div><div><span class="tag">${kind}</span><span class="eq"><i></i><i></i><i></i></span></div>`;
    li.onclick = () => play(idx);
    ol.appendChild(li);
  });
  el.querySelector('.playall').onclick = () => play(flat.findIndex(f => f.g === g));
  shelf.appendChild(el);
});

let curI = -1, paused = false;
const $ = id => document.getElementById(id);
function play(i) {
  curI = (i + flat.length) % flat.length; paused = false; document.body.classList.remove('paused');
  const f = flat[curI];
  Player.play(f.t);
  if (ctx.state === 'suspended') ctx.resume();
  document.querySelectorAll('.trk').forEach(li => li.classList.toggle('on', +li.dataset.i === curI));
  document.documentElement.style.setProperty('--acc', f.c);
  $('npg').textContent = f.g.name; $('npt').textContent = f.t.title; $('pp').textContent = '❚❚';
  document.title = f.t.title + ' · SakuraBox Radio';
}
Player.onEnd = () => setTimeout(() => play(curI + 1), 600);
function toggle() {
  if (curI < 0) return play(0);
  paused = !paused; document.body.classList.toggle('paused', paused);
  paused ? ctx.suspend() : ctx.resume(); $('pp').textContent = paused ? '▶' : '❚❚';
}
$('pp').onclick = toggle;
$('next').onclick = () => play(curI + 1);
$('prev').onclick = () => play(curI < 0 ? 0 : curI - 1);
$('vol').oninput = e => { audioInit(); master.gain.value = +e.target.value; if (window.Music) Music.setVolume(+e.target.value * 0.75); };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') { e.preventDefault(); toggle(); }
  if (e.code === 'ArrowRight') play(curI + 1);
  if (e.code === 'ArrowLeft') play(curI < 0 ? 0 : curI - 1);
});

// time + visualiser
const cv = $('cv'), g2 = cv.getContext('2d');
new ResizeObserver(() => { const r = cv.parentElement.getBoundingClientRect(), dpr = devicePixelRatio || 1; cv.width = r.width * dpr; cv.height = r.height * dpr; }).observe(cv.parentElement);
(function frame() {
  requestAnimationFrame(frame);
  if (curI >= 0 && Player.cur) {
    const s = Math.floor(Player.elapsed()), st = Player.cur.st;
    $('npm').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` + (st.label ? ` · now: ${st.label}` : '');
  }
  const W = cv.width, H = cv.height; g2.clearRect(0, 0, W, H);
  if (!analyser) return;
  const a = new Uint8Array(analyser.frequencyBinCount); analyser.getByteFrequencyData(a);
  const n = 48, bw = W / n, col = curI >= 0 ? flat[curI].c : '#d9798f';
  for (let k = 0; k < n; k++) {
    const v = a[Math.floor(Math.pow(k / n, 1.6) * a.length * 0.7)] / 255, h = Math.max(2, v * H);
    g2.fillStyle = col; g2.globalAlpha = 0.35 + v * 0.65;
    g2.beginPath(); g2.roundRect ? g2.roundRect(k * bw + 1, H - h, bw - 2, h, 2) : g2.rect(k * bw + 1, H - h, bw - 2, h); g2.fill();
  }
  g2.globalAlpha = 1;
})();

// falling petals
const P = $('petals');
for (let k = 0; k < 18; k++) {
  const p = document.createElement('div'); p.className = 'petal';
  p.style.left = Math.random() * 100 + 'vw'; p.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px');
  p.style.animationDuration = 9 + Math.random() * 10 + 's'; p.style.animationDelay = -Math.random() * 18 + 's';
  p.style.transform = `scale(${0.6 + Math.random() * 0.8})`;
  P.appendChild(p);
}
