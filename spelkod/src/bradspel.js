/* ---------- Gemensamt för de nyare spelen: paneler, val i lobbyn och knappar för värden ---------- */
const namnet = v => s => v.players.find(p => p.seat === s).name;
const gånger = (n, en, fler) => n + ' ' + (n === 1 ? en : fler);
const borta = p => !p.bot && !p.online && !p.auto;
function panel(v, api) {
  const X = v.players.filter(borta), W = v.phase === 'over'; $('slut').hidden = !W; $('borta').hidden = !X.length || W;
  $('borta').replaceChildren(...X.map(p => el('button', { textContent: `${p.name} är borta: låt datorn spela`, onclick: () => api.takeover(p.seat) })));
}
const lista = (v, text) => v.players.map(p => el('li', { className: p.seat === v.turn ? 'nu' : '', innerHTML: badge(p.seat) }, el('b', { textContent: p.name }), el('small', { textContent: borta(p) ? 'borta' : text(p, v) })));
// Val i lobbyn: två varianter av reglerna
function regelval(S, nyckel, namn, val, efter = () => {}) {
  document.body.classList.remove('spelar'); $('regelbox').hidden = false; $('regelnamn').textContent = namn;
  $('regler').replaceChildren(...val.map(([t], i) => { const b = el('button', { textContent: t, onclick: () => { S[nyckel] = !!i; regelval(S, nyckel, namn, val, efter); } }); b.setAttribute('aria-pressed', S[nyckel] === !!i); return b; })); $('regeltext').textContent = val[+S[nyckel]][1]; efter(S);
}
const intyg = (v, text) => { const W = v.winner === null ? null : v.players.find(p => p.seat === v.winner); return el('div', { className: 'diplom blad', innerHTML: W ? badge(W.seat) : '' }, el('p', { textContent: 'Akademin för tillämpad nyfikenhet intygar att' }), el('h2', { textContent: W ? W.name : 'Ingen' }), el('p', { textContent: W ? text : 'vann, och att det var precis lika jämnt som det kändes' }), el('em', { textContent: W ? 'Godkänd utan tvekan' : 'Godkända båda två' })); };

/* ---------- Zoom: nyp, dra och tryck på ett svg-bräde ---------- */
class Zoom {
  constructor(svg, { tap, zoom = true, ändrad = () => {} }) {
    const [X, Y, W, H] = svg.getAttribute('viewBox').split(/\s+/).map(Number); Object.assign(this, { svg, X, Y, W, H, s: 1, x: X, y: Y, ändrad }); const P = new Map(); let rört = 0, flera = false, sist = null;
    svg.style.touchAction = 'pan-y'; const pkt = (x, y) => { const q = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; };
    const mitt = () => { const L = [...P.values()]; return { x: L.reduce((s, p) => s + p[0], 0) / L.length, y: L.reduce((s, p) => s + p[1], 0) / L.length, d: L.length > 1 ? Math.hypot(L[0][0] - L[1][0], L[0][1] - L[1][1]) : 0 }; };
    svg.addEventListener('pointerdown', e => { if (!P.size) { rört = 0; flera = false; } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size > 1) flera = true; sist = mitt(); });
    addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; const f = P.get(e.pointerId); rört += Math.hypot(e.clientX - f[0], e.clientY - f[1]); P.set(e.pointerId, [e.clientX, e.clientY]); if (!zoom) return; const m = mitt(), k = svg.getScreenCTM().a; if (P.size > 1 && sist.d) { const [cx, cy] = pkt(m.x, m.y); this.till(this.s * m.d / sist.d, cx, cy, true); } if (this.s > 1 && (P.size > 1 || rört > 8)) this.flytta(-(m.x - sist.x) / k, -(m.y - sist.y) / k); sist = m; });
    const slut = tryck => e => { if (!P.delete(e.pointerId)) return; if (P.size) sist = mitt(); else if (tryck && !flera && rört < 10) tap(...pkt(e.clientX, e.clientY)); }; addEventListener('pointerup', slut(true)); addEventListener('pointercancel', slut(false));
    svg.addEventListener('wheel', e => { if (!zoom || !e.ctrlKey) return; e.preventDefault(); this.till(this.s * Math.exp(-e.deltaY / 200), ...pkt(e.clientX, e.clientY), true); }, { passive: false });
  }
  rita() { const w = this.W / this.s, h = this.H / this.s; this.x = Math.min(this.X + this.W - w, Math.max(this.X, this.x)); this.y = Math.min(this.Y + this.H - h, Math.max(this.Y, this.y)); this.svg.setAttribute('viewBox', [this.x, this.y, w, h].map(n => n.toFixed(3)).join(' ')); this.svg.style.touchAction = this.s > 1 ? 'none' : 'pan-y'; this.ändrad(this.s > 1); }
  // fast: punkten (cx, cy) stannar under fingret. Annars hamnar den mitt i bild
  till(s, cx, cy, fast = false) { s = Math.min(3.5, Math.max(1, s)); if (s < 1.04) s = 1; const a = this.s / s; if (fast) { this.x = cx - (cx - this.x) * a; this.y = cy - (cy - this.y) * a; } else { this.x = cx - this.W / s / 2; this.y = cy - this.H / s / 2; } this.s = s; this.rita(); }
  flytta(dx, dy) { this.x += dx; this.y += dy; this.rita(); }
}

/* ---------- Brädspelen: samma bräde på stora skärmen och i mobilen ---------- */
// Bräde: ställ(v, val, aktiv) ritar läget, spela(v) visar senaste draget, fokus(v, val) ger punkten att zooma till
// tryck(v, val, x, y, B): vad ett tryck betyder, { val } eller { go }. knapp(v, val): knappen under brädet
const Bradspel = ({ id, G, bots, Bräde, drag, tryck, knapp = null, tips, läge, vann, zoom = true, lobby }) => {
  let visad = -1, B = null; const logg = [];
  async function scen(v, fort, api) {
    const ev = v.ev, kall = !B || !$('plan').firstChild, ny = ev && ev.do !== 'start' && ev.seq === v.seq && visad === v.seq - 1 && !fort && !kall; visad = v.seq;
    if (kall) { document.body.classList.add('spelar'); B = new Bräde($('plan'), {}); } if (v.phase !== 'over') $('plan').querySelector('.diplom')?.remove(); if (ev?.do === 'start') logg.length = 0;
    const vem = (s, t) => { $('turfigur').innerHTML = badge(s); $('turnamn').textContent = namnet(v)(s); $('turtext').textContent = t; };
    if (ny) { logg.unshift(namnet(v)(ev.seat) + ' ' + drag(v, ev)); logg.length = Math.min(logg.length, 6); await B.spela(v); Skrivbord.turn(.5); }
    if (!api.S.started) return; B.ställ(v); $('logg').replaceChildren(...logg.map(t => el('li', { textContent: t }))); $('stallning').replaceChildren(...lista(v, läge)); panel(v, api);
    if (v.phase === 'over') { if (v.winner !== null) vem(v.winner, 'vann!'); else { $('turfigur').innerHTML = ''; $('turnamn').textContent = 'Oavgjort'; $('turtext').textContent = 'Ingen kommer längre.'; } if (!$('plan').querySelector('.diplom')) { if (ny) { v.winner === null ? Snd.blot() : Snd.win(); Skrivbord.turn(8); await sleep(1500); } if (api.S.phase === 'over') $('plan').append(intyg(v, vann(v))); } } else vem(v.turn, 'ska spela');
  }
  function hand({ code, go }) {
    let v = null, val = null, uppe = true, skickat = false, rör = null, vinst = -1, jag = null; const ny_bräda = () => new Bräde($('mplan'), { tap: (x, y) => { if (!v || rör || skickat || !uppe || !v.me.mine) return; const u = tryck(v, val, x, y, B); if (!u) return; if ('val' in u) { val = u.val; Snd.step(2); } if (u.go) sänd(u.go); else rita(); }, zoom, ändrad: z => { $('mzoom').textContent = z ? 'Visa hela' : 'Zooma in'; } }); let B = null;
    const sänd = a => { skickat = go(a); val = null; rita(); };
    const ko = kö(async (n, fort) => {
      if (!n.started) { v = n; rita(); return; } if (!B || jag !== JSON.stringify(n.me.seat) + n.players.map(p => p.bo).join()) { jag = JSON.stringify(n.me.seat) + n.players.map(p => p.bo).join(); $('mplan').replaceChildren(); B = ny_bräda(); }
      const ev = n.ev, ny = v?.started && ev && ev.do !== 'start' && ev.seq === n.seq && v.seq === n.seq - 1 && !fort, var_min = v?.started && v.me.mine; if (!v || v.seq !== n.seq) { skickat = false; val = null; }
      if (ny) { rör = (ev.seat === n.me.seat ? 'Du ' : namnet(n)(ev.seat) + ' ') + drag(n, ev); v = { ...n, me: { ...n.me, mine: false } }; rita(true); await B.spela(n); rör = null; }
      v = n; rita(); if (n.me.mine && !var_min) navigator.vibrate?.(40); if (n.phase === 'over' && ny) n.winner === n.me.seat ? Snd.win() : Snd.blot();
    });
    function rita(bara_text = false) {
      if (!v) return; const me = v.players.find(p => p.seat === v.me.seat), över = v.phase === 'over' && !rör, min = v.me.mine && !rör;
      $('jag').innerHTML = badge(me.seat); $('jag').append(el('span', { textContent: me.name }), el('small', { textContent: v.started ? läge(me, v) : 'Rum ' + code }));
      let r, t = ''; if (!v.started) { r = 'Du är med!'; t = 'Vänta på att partiet startas.'; } else if (över) { r = v.winner === null ? 'Oavgjort' : v.winner === me.seat ? 'Du vann!' : namnet(v)(v.winner) + ' vann'; t = code ? 'Nästa parti startas av den som öppnade rummet.' : ''; } else if (rör) { r = v.turn === null ? 'Sista draget' : v.turn === me.seat ? 'Din tur' : namnet(v)(v.turn) + ' spelar'; t = rör + '.'; } else { r = min ? 'Din tur' : namnet(v)(v.turn) + ' spelar'; t = min ? tips(v, val) : ''; }
      $('mrubrik').textContent = r; $('mtext').textContent = t; $('mplan').hidden = !v.started; $('mzoom').hidden = !v.started || !zoom; const k = knapp && v.started && !över ? knapp(v, val) : null; $('gor').hidden = !k; if (k) { $('gor').textContent = k.text; $('gor').disabled = !min || !uppe || skickat || !k.go; $('gor').onclick = () => sänd(k.go); }
      if (!bara_text && B && v.started) B.ställ(v, val, min && uppe && !skickat); $('mstall').replaceChildren(...(v.started ? lista(v, läge) : []));
      if (!över) { $('mslut').replaceChildren(); vinst = -1; } else if (vinst !== v.seq) { vinst = v.seq; $('mslut').replaceChildren(intyg(v, vann(v))); }
    }
    $('mzoom').onclick = () => { if (!B) return; B.z.s > 1 ? B.z.till(1, 0, 0) : B.z.till(2, ...B.fokus(v, val)); };
    return { view: n => { if (G.giltig(n)) ko.push(n); }, up: b => { uppe = b; if (b) skickat = false; rita(!!rör); } };
  }
  Rum({ id, G, bots, scen, hand, panel, lobby: S => { document.body.classList.remove('spelar'); lobby?.(S); }, slut: () => { visad = -1; $('plan').replaceChildren(); B = null; }, auto(S) { const p = S.players.find(p => p.seat === S.turn); return p && (p.bot || p.auto) && { ms: 650, run: () => G.act(S, p.seat, G.think(S, p.seat)) }; } });
};
