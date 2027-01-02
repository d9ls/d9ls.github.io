/* ---------- Brädet ---------- */
const TRACK = [[0,4],[1,4],[2,4],[3,4],[4,4],[4,3],[4,2],[4,1],[4,0],[5,0],[6,0],[6,1],[6,2],[6,3],[6,4],[7,4],[8,4],[9,4],[10,4],[10,5],[10,6],[9,6],[8,6],[7,6],[6,6],[6,7],[6,8],[6,9],[6,10],[5,10],[4,10],[4,9],[4,8],[4,7],[4,6],[3,6],[2,6],[1,6],[0,6],[0,5]];
const LANE = [[[1,5],[2,5],[3,5],[4,5]],[[5,1],[5,2],[5,3],[5,4]],[[9,5],[8,5],[7,5],[6,5]],[[5,9],[5,8],[5,7],[5,6]]];
const BASE = [[1.5,1.5],[8.5,1.5],[8.5,8.5],[1.5,8.5]];
const OFF4 = [[-.6,-.42],[.6,-.42],[-.6,.72],[.6,.72]], OFF2 = [[-.62,.2],[.62,.2]]; let OFF = OFF4;
const GOALDIR = [[-1,0],[0,-1],[1,0],[0,1]];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const INK = '#1a0f08';
document.body.insertAdjacentHTML('afterbegin', `<canvas id="grain" aria-hidden="true"></canvas><svg id="gears" aria-hidden="true"></svg><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="ljus"><stop offset="0" stop-color="#fff0cf" stop-opacity=".5"/><stop offset=".38" stop-color="#fff0cf" stop-opacity="0"/><stop offset="1" stop-color="#140a04" stop-opacity=".55"/></linearGradient>
<linearGradient id="ram" x2="1" y2="1"><stop offset="0" stop-color="#8a4f2e"/><stop offset=".5" stop-color="#5f3019"/><stop offset="1" stop-color="#40200f"/></linearGradient>
<radialGradient id="hal" cx=".4" cy=".35"><stop offset="0" stop-color="#ecd6a6"/><stop offset="1" stop-color="#c6a873"/></radialGradient>
<radialGradient id="massing" cx=".35" cy=".3"><stop offset="0" stop-color="#f3cf86"/><stop offset=".55" stop-color="#c08a3e"/><stop offset="1" stop-color="#7a5020"/></radialGradient>
<pattern id="gravyr" width=".13" height=".13" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 .05H.13" stroke="#170c05" stroke-width=".026" opacity=".55"/></pattern>
<pattern id="adring" width="3" height=".17" patternUnits="userSpaceOnUse"><path d="M0 .08C.7 .02 1.3 .14 2 .07S2.7 .05 3 .08" fill="none" stroke="#150b05" stroke-width=".025" opacity=".6"/></pattern>
</defs></svg>`);
// Varje spelare har både färg och form på huvudet, så att de går att skilja åt utan färgseende
const head = s => [`<circle cy="-.56" r=".25"/>`, `<rect x="-.225" y="-.785" width=".45" height=".45" rx=".05"/>`, `<path d="M0-.9L.33-.56L0-.22L-.33-.56Z"/>`, `<path d="M-.16-.8H.16L.31-.56L.16-.32H-.16L-.31-.56Z"/>`, `<path d="M0-.95L.31-.36H-.31Z"/>`, `<path d="M0-.2L.31-.79H-.31Z"/>`][s];
const figure = (s, n = '') => {
  const body = `<path d="M-.35.1V.17C-.35.34.35.34.35.17V.1C.35-.03-.35-.03-.35.1Z"/><path d="M-.21.1C-.12-.04-.1-.16-.085-.33H.085C.1-.16.12-.04.21.1C.1.17-.1.17-.21.1Z"/><ellipse cy="-.32" rx=".17" ry=".06"/>${head(s)}`;
  return `<g fill="var(--s${s})" stroke="${INK}" stroke-width=".04" stroke-linejoin="round">${body}</g><g fill="url(#ljus)">${body}</g><path d="M-.3.2C-.15.28.15.28.3.2" fill="none" stroke="${INK}" stroke-width=".02" opacity=".6"/>${n ? `<text y="-.445" text-anchor="middle" font-size=".36" fill="${INK}" stroke="#fff3d6" stroke-opacity=".45" stroke-width=".05" paint-order="stroke">${n}</text>` : ''}`;
};
const badge = (s, n) => `<svg class="figur" viewBox="-.42 -.94 .84 1.28" aria-hidden="true">${figure(s, n)}</svg>`;
const star = (x, y) => { let p = ''; for (let i = 0; i < 10; i++) { const r = i % 2 ? .12 : .3, a = Math.PI * i / 5 - Math.PI / 2; p += (i ? 'L' : 'M') + (x + r * Math.cos(a)).toFixed(3) + ' ' + (y + r * Math.sin(a)).toFixed(3); } return `<path d="${p}Z" fill="#8d5a1c" stroke="#40270c" stroke-width=".03"/>`; };
function cog(r, n) { let p = ''; for (let i = 0; i < n; i++) [[0, .84], [.2, .84], [.3, 1], [.6, 1], [.7, .84]].forEach(([k, q], j) => { const a = (i + k) / n * Math.PI * 2; p += (i || j ? 'L' : 'M') + (Math.cos(a) * r * q).toFixed(3) + ' ' + (Math.sin(a) * r * q).toFixed(3); }); return p + 'Z'; }
const ICON = {
  omkast: '<path d="M15 20h18v18H15zM15 20l6-6h18l-6 6M39 14v18l-6 6"/><path d="M19 25h.1M29 33h.1M24 29h.1" stroke-width="4"/><path d="M8 30A18 18 0 0 1 12 12M12 12l-6 1M12 12l1 6"/>',
  medvind: '<path d="M4 17h24c8 0 8-11 1-11-4 0-5 3-4 6M4 25h34c8 0 8 12 0 12-4 0-5-3-4-6M4 33h18c7 0 7 10 1 10-3 0-4-2-4-5"/>',
  skold: '<path d="M24 5c6 4 11 5 16 5 0 16-4 27-16 34C12 37 8 26 8 10c5 0 10-1 16-5z"/><path d="M24 5v39M9 21h30"/><path d="M27 12l9 3M27 16l11 1M27 25l10 0M27 29l8 0M27 33l6 0" stroke-width="1.2"/>',
  falla: '<path d="M5 33a19 19 0 0 1 38 0z"/><path d="M5 33l4 -7 4 7 4-9 4 9 3-10 3 10 4-9 4 9 4-7 4 7"/><path d="M2 38h44M24 38v5M18 43h12"/>',
};
const icon = c => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON[c]}</svg>`;

function spot(seat, k, p) {
  if (p < 0) { const [x, y] = BASE[seat], [a, b] = OFF[k]; return [x + a, y + b, 1]; }
  if (p < 40) return [...TRACK[(seat * 10 + p) % 40], 1];
  if (p < 44) return [...LANE[seat][p - 40], 1];
  const [dx, dy] = GOALDIR[seat], t = (k - 1.5) * .24; return [5 + dx * .42 + (dx ? 0 : t), 5 + dy * .42 + (dy ? 0 : t) + .1, .46];
}
const tween = (ms, f) => new Promise(done => {
  if (document.hidden || calm.matches || ms <= 0) { f(1); return done(); }
  const t0 = performance.now(), go = t => { const q = Math.min(1, Math.max(0, (t - t0) / ms)); f(q); q < 1 ? requestAnimationFrame(go) : done(); }; requestAnimationFrame(go);
});
const sleep = ms => new Promise(r => setTimeout(r, calm.matches ? Math.min(ms, 300) : ms));
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
let gearTurn = 0;

class Board {
  constructor(box, { cards, size }) {
    this.box = box; this.typ = cards + '-' + size; OFF = size === 2 ? OFF2 : OFF4; document.body.classList.add('spelar'); this.el = new Map(); this.light = [5, 5];
    let h = `<svg viewBox="-1.12 -1.2 12.24 12.24" role="img" aria-label="Spelbräde"><rect x="-.82" y="-.72" width="11.9" height="11.76" rx=".25" fill="#000" opacity=".45"/>
    <rect x="-.95" y="-.95" width="11.9" height="11.9" rx=".22" fill="url(#ram)" stroke="${INK}" stroke-width=".05"/><rect x="-.95" y="-.95" width="11.9" height="11.9" rx=".22" fill="url(#adring)"/>
    <rect x="-.62" y="-.62" width="11.24" height="11.24" fill="#2c1b10" stroke="#d09a50" stroke-width=".045"/><rect x="-.62" y="-.62" width="11.24" height="11.24" fill="url(#adring)"/><rect x="-.5" y="-.5" width="11" height="11" fill="none" stroke="#d09a50" stroke-width=".018" opacity=".7"/>`;
    for (const [x, y] of [[-.78, -.78], [10.78, -.78], [10.78, 10.78], [-.78, 10.78]]) h += `<circle cx="${x}" cy="${y}" r=".11" fill="url(#massing)" stroke="${INK}" stroke-width=".02"/><path d="M${x - .06} ${y - .05}L${x + .06} ${y + .05}" stroke="${INK}" stroke-width=".025"/>`;
    BASE.forEach(([x, y], s) => h += `<circle cx="${x}" cy="${y}" r="1.72" fill="#21130a" stroke="#d09a50" stroke-width=".05"/><circle cx="${x}" cy="${y}" r="1.58" fill="var(--s${s})" opacity=".62"/><circle cx="${x}" cy="${y}" r="1.58" fill="url(#gravyr)"/><circle cx="${x}" cy="${y}" r="1.3" fill="none" stroke="#f3dcae" stroke-width=".025" opacity=".5"/>` + OFF.map(([a, b]) => `<ellipse cx="${x + a}" cy="${y + b + .17}" rx=".42" ry=".24" fill="${INK}" opacity=".4"/>`).join(''));
    const hole = (x, y, r, tint) => `<circle cx="${x + .03}" cy="${y + .05}" r="${r + .02}" fill="#0c0603" opacity=".7"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#hal)" stroke="${INK}" stroke-width=".035"/>` + (tint ? `<circle cx="${x}" cy="${y}" r="${r - .05}" fill="var(--s${tint - 1})"/><circle cx="${x}" cy="${y}" r="${r - .05}" fill="url(#gravyr)" opacity=".7"/>` : `<circle cx="${x}" cy="${y}" r="${r - .08}" fill="none" stroke="#6e4c25" stroke-width=".018"/>`);
    TRACK.forEach(([x, y], i) => h += hole(x, y, .43, i % 10 ? 0 : i / 10 + 1));
    if (cards) Fia.STARS.forEach(i => h += star(...TRACK[i]));
    LANE.forEach((l, s) => l.forEach(([x, y]) => h += hole(x, y, .36, s + 1)));
    h += `<g transform="translate(5 5)"><g class="nav"><path d="${cog(.66, 14)}" fill="url(#massing)" stroke="${INK}" stroke-width=".04"/><circle r=".4" fill="none" stroke="${INK}" stroke-width=".025"/><path d="M0-.4V.4M-.4 0H.4M-.28-.28L.28.28M.28-.28L-.28.28" stroke="${INK}" stroke-width=".03"/><circle r=".13" fill="#5d3a15" stroke="${INK}" stroke-width=".03"/></g></g>
    <g class="fallor"></g><g class="mal"></g><g class="pjaser" font-family="IM Fell English,Georgia,serif"></g>
    <radialGradient id="lykta" gradientUnits="userSpaceOnUse" cx="5" cy="5" r="8.5"><stop offset="0" stop-color="#ffc26a" stop-opacity=".17"/><stop offset=".3" stop-color="#ffb050" stop-opacity=".04"/><stop offset=".48" stop-color="#0a0603" stop-opacity=".1"/><stop offset="1" stop-color="#0a0603" stop-opacity=".34"/></radialGradient>
    <rect x="-.95" y="-1.2" width="11.9" height="12.15" rx=".22" fill="url(#lykta)" pointer-events="none"/></svg>`;
    box.innerHTML = h; this.g = box.querySelector('.pjaser'); this.lamp = box.querySelector('#lykta'); this.nav = box.querySelector('.nav');
  }
  put(e, x, y, s = 1, lift = 0, tilt = 0) {
    Object.assign(e, { x, y, s }); e.node.setAttribute('transform', `translate(${x.toFixed(3)} ${(y).toFixed(3)}) scale(${s})`);
    e.fig.setAttribute('transform', `translate(0 ${(-lift).toFixed(3)}) rotate(${tilt.toFixed(1)})`);
    e.sh.setAttribute('transform', `translate(${(lift * .45).toFixed(3)} ${(lift * .12).toFixed(3)}) scale(${(1 - lift * .15).toFixed(2)})`);
  }
  turn(d) { gearTurn += d; this.nav.setAttribute('transform', `rotate(${gearTurn})`); Skrivbord.turn(d / 60); }
  aim(x, y) { this.light = [x, y]; this.lamp.setAttribute('cx', x.toFixed(2)); this.lamp.setAttribute('cy', y.toFixed(2)); }
  glide(x, y, ms = 700) { const [a, b] = this.light, id = this.gid = {}; return tween(ms, t => { if (this.gid !== id) return; const q = ease(t); this.aim(a + (x - a) * q, b + (y - b) * q); }); }
  goalOf(p, k) {
    const pos = p.pos[k]; let [x, y, s] = spot(p.seat, k, pos);
    if (pos >= 0 && pos < 44) { const same = p.pos.map((q, i) => q === pos ? i : -1).filter(i => i >= 0); if (same.length > 1) { x += (same.indexOf(k) - (same.length - 1) / 2) * .42; s = .84; } }
    return [x, y, s];
  }
  // Ställ alla pjäser rätt, tänd lampan hos den som har turen och märk ut möjliga drag
  async rest(v, moves = [], quick = false) {
    const seen = new Set(), jobs = [];
    for (const p of v.players) p.pos.forEach((pos, k) => {
      const id = p.seat + '-' + k; seen.add(id); let e = this.el.get(id); const [x, y, s] = this.goalOf(p, k);
      if (!e) {
        const node = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        node.innerHTML = `<ellipse cx=".14" cy=".2" rx=".4" ry=".15" fill="#080402" opacity=".5"/><g>${figure(p.seat, k + 1)}</g>`;
        e = { node, sh: node.firstChild, fig: node.lastChild }; this.el.set(id, e); this.g.append(node); this.put(e, x, y, s);
      } else if (Math.abs(e.x - x) + Math.abs(e.y - y) + Math.abs(e.s - s) > .01) { const { x: a, y: b, s: c } = e; jobs.push(tween(quick ? 0 : 200, t => this.put(e, a + (x - a) * t, b + (y - b) * t, c + (s - c) * t))); }
    });
    for (const [id, e] of this.el) if (!seen.has(id)) { e.node.remove(); this.el.delete(id); }
    await Promise.all(jobs); this.sort();
    this.box.querySelector('.fallor').innerHTML = (v.me?.traps || []).map(i => { const [x, y] = TRACK[i]; return `<circle cx="${x}" cy="${y}" r=".45" fill="none" stroke="#8c1f10" stroke-width=".09" stroke-dasharray=".12 .09"/>`; }).join('');
    const seat = v.winner ?? v.turn;
    this.box.querySelector('.mal').innerHTML = moves.map(m => { const [x, y] = spot(seat, m.k, m.to); return `<circle cx="${x}" cy="${y}" r=".47" fill="#ffcf7a" fill-opacity=".35" stroke="#ffe3a6" stroke-width=".08"><animate attributeName="stroke-opacity" values="1;.35;1" dur="1.4s" repeatCount="indefinite"/></circle>`; }).join('');
    for (const [id, e] of this.el) { const on = moves.some(m => id === seat + '-' + m.k || id === seat + '-' + m.k2); this.put(e, e.x, e.y, e.s, on ? .16 : 0); }
    if (seat !== null && seat !== undefined) { const [x, y] = BASE[seat]; this.glide(x + (5 - x) * .3, y + (5 - y) * .3); }
  }
  sort(top) { [...this.el.values()].sort((a, b) => (a === top) - (b === top) || a.y - b.y).forEach(e => this.g.append(e.node)); }
  async hop(e, x, y, s, ms, high, tilt = 0) { const { x: a, y: b, s: c } = e; await tween(ms, t => this.put(e, a + (x - a) * t, b + (y - b) * t, c + (s - c) * t, 4 * high * t * (1 - t), tilt * t)); this.put(e, x, y, s); }
  async play(ev, snd) {
    this.box.querySelector('.mal').innerHTML = '';
    const e = this.el.get(ev.seat + '-' + ev.k), e2 = ev.k2 !== null ? this.el.get(ev.seat + '-' + ev.k2) : null; if (!e) return;
    this.sort(e); this.gid = null;
    const track = ([x, y]) => this.glide(x, y, Fia.STEP);
    if (ev.from < 0) { const to = spot(ev.seat, ev.k, 0); track(to); if (e2) this.hop(e2, to[0] + .2, to[1], 1, 420, .9); await this.hop(e, ...to, 420, .9); snd.step(0); this.turn(20); }
    else for (let p = ev.from + 1; p <= ev.to; p++) { const to = spot(ev.seat, ev.k, p); track(to); const t = gearTurn; await Promise.all([this.hop(e, ...to, Fia.STEP, .3), tween(Fia.STEP, q => this.turn(t + 12 * q - gearTurn))]); snd.step(p - ev.from); }
    if (ev.to === Fia.GOAL) { snd.goal(); const t = gearTurn; tween(900, q => this.turn(t + 180 * ease(q) - gearTurn)); }
    if (ev.hits.length) { snd.hit(); await Promise.all(ev.hits.map(h => { const q = this.el.get(h.seat + '-' + h.k); this.g.append(q.node); return this.hop(q, ...spot(h.seat, h.k, -1), 600, 2.1, h.seat % 2 ? 360 : -360); })); snd.step(0); }
    if (ev.trap !== null) {
      const [x, y] = spot(ev.seat, ev.k, ev.to), g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const jaw = d => `<path d="M-.55 0A.55 .5 0 0 ${d > 0 ? 0 : 1} .55 0L.4 ${.13 * d}L.25 0L.1 ${.15 * d}L-.05 0L-.2 ${.15 * d}L-.35 0Z" fill="#8f8674" stroke="${INK}" stroke-width=".04"/>`;
      g.innerHTML = `<g>${jaw(-1)}</g><g>${jaw(1)}</g>`; g.setAttribute('transform', `translate(${x} ${y})`); this.g.append(g); snd.trap();
      await tween(170, t => { g.firstChild.setAttribute('transform', `translate(0 ${-.5 * (1 - t)})`); g.lastChild.setAttribute('transform', `translate(0 ${.5 * (1 - t)})`); });
      await tween(260, t => this.put(e, x + Math.sin(t * 25) * .07 * (1 - t), y, 1)); g.remove(); this.sort(e);
      await this.hop(e, ...spot(ev.seat, ev.k, -1), 500, 1.8, -360); snd.step(0);
    }
  }
}

/* ---------- Tärningen ---------- */
class Die {
  constructor(box) {
    const P = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }, T = { 1: '', 6: 'rotateY(180deg)', 3: 'rotateY(90deg)', 4: 'rotateY(-90deg)', 2: 'rotateX(90deg)', 5: 'rotateX(-90deg)' };
    box.innerHTML = `<div class="kub">${Object.keys(P).map(n => `<i style="transform:${T[n]} translateZ(calc(var(--a)/2))">${P[n].map(i => `<u style="grid-area:${(i / 3 | 0) + 1}/${i % 3 + 1}"></u>`).join('')}</i>`).join('')}</div>`;
    box.setAttribute('role', 'img'); this.box = box; this.kub = box.firstChild; this.n = 0; this.set(1);
  }
  set(n, roll = false) {
    n = n || 1; const [x, y] = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] }[n];
    if (roll) this.n++; this.kub.style.transitionDuration = roll ? '' : '0s';
    this.kub.style.transform = `rotateX(-16deg) rotateY(-20deg) rotateX(${x + this.n * 720}deg) rotateY(${y + this.n * 360}deg)`;
    this.box.setAttribute('aria-label', 'Tärningen visar ' + n);
    if (roll) { this.box.classList.remove('kast', 'vilar'); void this.box.offsetWidth; this.box.classList.add('kast'); }
  }
}

/* ---------- Ljud, allt görs i webbläsaren ---------- */
const Snd = (() => {
  let c, out, noise, on = store.get('aftn-fia-ljud') !== 'av';
  function wake() { if (c) { c.resume?.(); return; } try { c = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } out = c.createGain(); out.gain.value = .5; out.connect(c.destination); noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; c.resume?.(); }
  const env = (t, a, len) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(a, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(out); return g; };
  const tone = (f, at, len, a, type = 'sine', f2 = f) => { const t = c.currentTime + at, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + len); o.connect(env(t, a, len)); o.start(t); o.stop(t + len + .02); };
  const hiss = (f, at, len, a, q = 1.5) => { const t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(env(t, a, len)); s.start(t, Math.random() * .5, len + .03); };
  const safe = f => (...a) => { if (on && c && c.state === 'running') try { f(...a); } catch {} };
  return {
    wake, get on() { return on; }, toggle() { on = !on; store.set('aftn-fia-ljud', on ? 'på' : 'av'); wake(); },
    dice: safe(() => [0, .07, .15, .24, .42, .5, .68, .78, .9].forEach((t, i) => { hiss(1900 + Math.random() * 900, t, .05, .5 - i * .035, 3); tone(330 + Math.random() * 120, t, .05, .28 - i * .02, 'triangle', 190); })),
    step: safe(n => { tone(300 + n * 14, 0, .07, .5, 'triangle', 170); hiss(1300, 0, .035, .4, 2); }),
    hit: safe(() => { tone(150, 0, .28, .9, 'triangle', 52); hiss(700, 0, .13, .8, 1); tone(520, .12, .4, .12, 'sine', 980); }),
    trap: safe(() => { [870, 1310, 2140, 3050].forEach((f, i) => tone(f, 0, .5 - i * .08, .2, 'square', f * .985)); hiss(3200, 0, .07, .9, .8); tone(95, 0, .2, .8, 'triangle', 60); }),
    card: safe(() => { hiss(2600, 0, .16, .3, .7); hiss(4200, .1, .1, .2, .7); }),
    goal: safe(() => [659, 831, 988].forEach((f, i) => { tone(f, i * .1, .8, .25); tone(f * 2.01, i * .1, .4, .07); })),
    skott: safe(() => { tone(120, 0, .35, .9, 'triangle', 38); hiss(380, 0, .3, .9, .7); hiss(1500, 0, .06, .5, .8); }),
    plask: safe(() => { hiss(1500, 0, .4, .45, .6); hiss(3200, .05, .3, .25, .6); tone(420, .02, .18, .15, 'sine', 120); }),
    krasch: safe(() => { tone(95, 0, .4, .9, 'triangle', 34); hiss(600, 0, .25, .9, .8); hiss(2400, .04, .2, .5, 1); tone(240, .05, .12, .4, 'square', 90); }),
    sjunk: safe(() => { tone(210, .1, 1.1, .35, 'sawtooth', 42); hiss(420, .2, .9, .35, .8); [0, .2, .36, .5].forEach(t => tone(500 - t * 300, .4 + t, .12, .14, 'sine', 820 - t * 300)); }),
    mark: safe((n = 3) => { for (let i = 0; i < Math.min(n, 7); i++) { const f = 2100 + Math.random() * 900; tone(f, i * .055, .07, .16, 'triangle', f * .8); hiss(4200, i * .055, .03, .25, 2); } }),
    blot: safe(() => { tone(260, 0, .16, .7, 'sine', 62); hiss(900, .02, .12, .5, .8); tone(180, .13, .1, .3, 'sine', 70); }),
    win: safe(() => { [[392, 0], [494, .14], [587, .28], [784, .42], [740, .7], [784, .84]].forEach(([f, t]) => { tone(f, t, .5, .22, 'triangle'); tone(f / 2, t, .5, .16); }); tone(80, .95, .3, .9, 'triangle', 45); hiss(500, .95, .12, .7, 1); }),
  };
})();
addEventListener('pointerdown', () => Snd.wake());
