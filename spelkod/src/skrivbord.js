// Skrivbordet från aftn.se: ådring, ritningar och kugghjul
const Skrivbord = (() => {
const $ = s => document.querySelector(s); let W = 0, H = 0, turn = 0, cogs = [];
function drawGrain() {
  const c = $('#grain'), d = Math.min(2, devicePixelRatio || 1); if (c.width === Math.round(W * d) && c.height === Math.round(H * d)) return; c.width = Math.round(W * d); c.height = Math.round(H * d); const g = c.getContext('2d'); g.scale(d, d); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#1b130d'; g.fillRect(0, 0, W, H); const plank = Math.max(90, H / 5.5), knots = Array.from({ length: 7 }, () => [r() * W, r() * H, 14 + r() * 26]);
  for (let y = 0; y < H; y += 3.4) { const p = Math.floor(y / plank); g.beginPath(); for (let x = -10; x <= W + 12; x += 12) { let v = y + Math.sin(x / 170 + p * 9) * 5 + Math.sin(x / 57 + p * 5 + y / 40) * 1.6; knots.forEach(([kx, ky, kr]) => { const q = Math.exp(-(((x - kx) / kr / 2.2) ** 2) - ((y - ky) / kr / 1.2) ** 2); v += (y < ky ? -1 : 1) * q * kr * .55; }); x < 0 ? g.moveTo(x, v) : g.lineTo(x, v); } g.strokeStyle = `rgba(196,142,88,${(.05 + r() * .085).toFixed(3)})`; g.lineWidth = .5 + r() * 1.1; g.stroke(); }
  for (let y = plank; y < H; y += plank) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, y - 1, W, 2.4); g.fillStyle = 'rgba(210,160,105,.09)'; g.fillRect(0, y + 1.6, W, 1); }
  const sheet = (x, y, w, h, a, f) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(150,122,82,.1)'; g.fillRect(-w / 2, -h / 2, w, h); g.strokeStyle = 'rgba(214,180,128,.2)'; g.lineWidth = 1; g.strokeRect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14); f(w, h); g.restore(); };
  const ring = (x, y, q) => { g.beginPath(); g.arc(x, y, q, 0, 7); g.stroke(); }, m = Math.min(W, H);
  sheet(W * .56, H * .56, m * .62, m * .46, -.16, (w, h) => { const q = h * .3; [1, .86, .5, .16].forEach((k) => ring(-w * .14, 0, q * k)); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g.beginPath(); g.moveTo(-w * .14 + Math.cos(a) * q * .86, Math.sin(a) * q * .86); g.lineTo(-w * .14 + Math.cos(a) * q * 1.1, Math.sin(a) * q * 1.1); g.stroke(); } ring(w * .22, -h * .1, q * .5); ring(w * .22, -h * .1, q * .4); g.setLineDash([9, 4, 2, 4]); g.beginPath(); g.moveTo(-w * .45, 0); g.lineTo(w * .45, 0); g.moveTo(-w * .14, -h * .42); g.lineTo(-w * .14, h * .42); g.stroke(); g.setLineDash([]); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w * .12, h * (.2 + i * .045)); g.lineTo(w * (.3 + (i % 3) * .05), h * (.2 + i * .045)); g.stroke(); } });
  sheet(W * .14, H * .92, m * .42, m * .36, .22, (w, h) => { for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-w * .4, -h * .32 + i * h * .08); g.lineTo(w * (.1 + (i * 7 % 5) * .06), -h * .32 + i * h * .08); g.stroke(); } });
}
function gearPath(r, n) { let p = ''; const h = r * .15; for (let i = 0; i < n; i++) [[0, r - h], [.2, r - h], [.32, r], [.6, r], [.72, r - h]].forEach(([k, q], j) => { const a = (i + k) / n * Math.PI * 2; p += (i || j ? 'L' : 'M') + (Math.cos(a) * q).toFixed(1) + ' ' + (Math.sin(a) * q).toFixed(1); }); p += 'Z'; const hole = (q0, q1, a, b) => { const P = (q, t) => (Math.cos(t) * q).toFixed(1) + ' ' + (Math.sin(t) * q).toFixed(1); return `M${P(q1, a)}A${q1} ${q1} 0 0 1 ${P(q1, b)}L${P(q0, b - .1)}A${q0} ${q0} 0 0 0 ${P(q0, a + .1)}Z`; }; const m = r > 60 ? 6 : 4; for (let i = 0; i < m; i++) p += hole(r * .3, r * .68, (i + .12) * 6.283 / m, (i + .88) * 6.283 / m); return p + `M${r * .11} 0A${r * .11} ${r * .11} 0 1 0 ${-r * .11} 0A${r * .11} ${r * .11} 0 1 0 ${r * .11} 0Z`; }
function drawGears() {
  const u = Math.max(5.2, Math.min(W, H) * .0105), svg = $('#gears'); svg.replaceChildren(); cogs = []; const NS = 'http://www.w3.org/2000/svg';
  // [tänder, vinkel mot förra hjulet]. Varje kedja börjar i ett hörn.
  [[W - u * 6, u * 1.5, W > H ? [[22], [12, 2.45], [16, 1.35]] : [[22]]], [u * 3, H - u * 1, [[18], [11, -.62]]]].forEach(([x, y, chain]) => {
    let prev; chain.forEach(([n, a]) => { const r = n * u / 2; let cx = x, cy = y, ph = 0, dir = 1; if (prev) { const d = (prev.r + r) * .935; cx = prev.x + Math.cos(a) * d; cy = prev.y + Math.sin(a) * d; dir = -prev.dir; const pt = ((a - prev.ph) / (Math.PI * 2) * prev.n) % 1; ph = a + Math.PI + ((pt - .46) - .46 - .5) / n * Math.PI * 2; ph = a + Math.PI - ((.92 - pt + .5) % 1) / n * Math.PI * 2; }
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', gearPath(r, n)); p.setAttribute('fill', '#2b1e13'); p.setAttribute('fill-rule', 'evenodd'); p.setAttribute('stroke', '#9a7442'); p.setAttribute('stroke-width', '1.3'); p.setAttribute('opacity', '.8'); svg.append(p); prev = { p, n, r, x: cx, y: cy, ph, dir }; cogs.push(prev); });
  }); turnGears();
}
function turnGears() { cogs.forEach((c) => c.p.setAttribute('transform', `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${(c.ph * 57.2958 + c.dir * turn * 60 / c.n).toFixed(2)})`)); }
const lay = () => { const w = innerWidth, h = innerHeight; if (w === W && Math.abs(h - H) < 120) return; W = w; H = Math.max(h, document.documentElement.clientHeight); drawGrain(); drawGears(); };
addEventListener('resize', lay); lay();
return { turn: d => { turn += d; turnGears(); } };
})();
