// Reglerna för Vändtia, utan skärm och nätverk. Körs bara hos värden.
const Vandtia = (() => {
  const ORDER = [0, 2, 1, 3, 4], rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n, rank = c => c % 13, TVA = 0, TIO = 8;
  const create = () => ({ started: false, hus: false, players: [], turn: null, dealer: 0, phase: 'lobby', stock: [], pile: [], gone: 0, order: [], winner: null, loser: null, seq: 0, ev: null });
  function addPlayer(S, { name, token = null, bot = false, losses = 0 }) {
    if (S.started || S.players.length >= 5) return null;
    const pl = { seat: ORDER.find(s => !S.players.some(p => p.seat === s)), name, token, bot, auto: false, online: !bot, losses, hand: [], up: [null, null, null], down: [null, null, null], ready: false };
    S.players.push(pl); return pl;
  }
  const P = (S, seat) => S.players.find(p => p.seat === seat), sort = h => h.sort((a, b) => rank(a) - rank(b) || a - b);
  const mark = (S, ev) => { S.seq++; S.drag = ev.do === 'deal' ? 0 : (S.drag || 0) + 1; S.ev = { ...ev, seq: S.seq }; return true; };
  const left = p => p.hand.length + [...p.up, ...p.down].filter(c => c !== null).length;
  const zone = p => p.hand.length ? 'hand' : p.up.some(c => c !== null) ? 'up' : 'down';
  const fits = (S, c) => { if (!S.pile.length) return true; const r = rank(c), t = rank(S.pile[S.pile.length - 1]); return r === TVA || r === TIO || r >= t; };
  function start(S) {
    if (S.players.length < 2) return false;
    const d = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    for (const p of S.players) Object.assign(p, { down: d.splice(0, 3), up: d.splice(0, 3), hand: sort(d.splice(0, 3)), ready: false });
    // Den som satt kvar sist får ge nästa gång
    const l = S.players.findIndex(p => p.seat === S.loser);
    Object.assign(S, { started: true, phase: 'swap', stock: d, pile: [], gone: 0, order: [], winner: null, loser: null, turn: null, dealer: l >= 0 ? l : rnd(S.players.length) });
    return mark(S, { do: 'deal', from: S.players[S.dealer].seat });
  }
  function step(S, seat) { const N = S.players.length; let i = S.players.findIndex(p => p.seat === seat); do i = (i + 1) % N; while (!left(S.players[i])); S.turn = S.players[i].seat; }
  const pending = S => S.phase === 'swap' ? S.players.filter(p => !p.ready).map(p => p.seat) : S.phase === 'play' ? [S.turn] : [];
  function playable(S, p) { const z = zone(p); return z === 'down' ? [] : (z === 'hand' ? p.hand : p.up.filter(c => c !== null)).filter(c => fits(S, c)); }
  const mayChance = (S, p) => S.hus && S.stock.length > 0 && S.pile.length > 0 && zone(p) === 'hand' && !playable(S, p).length;
  const draw = (S, p) => { let n = 0; while (p.hand.length < 3 && S.stock.length) { p.hand.push(S.stock.pop()); n++; } sort(p.hand); return n; };

  // Lägger korten på högen och avgör om den vänds, om någon är klar och vems tur det blir
  function put(S, p, cards, from, extra = {}) {
    S.pile.push(...cards);
    const r = rank(cards[0]), four = S.pile.length >= 4 && S.pile.slice(-4).every(c => rank(c) === r), clear = r === TIO ? 'tia' : four ? 'fyra' : null, under = S.pile.slice();
    const drew = draw(S, p), out = !left(p);
    if (clear) { S.gone += S.pile.length; S.pile = []; }
    if (out) S.order.push(p.seat);
    const kvar = S.players.filter(left);
    if (kvar.length === 1) { S.phase = 'over'; S.winner = [S.order[0]]; S.loser = kvar[0].seat; kvar[0].losses++; S.turn = null; }
    else if (!clear || out) step(S, p.seat);
    return mark(S, { do: 'play', seat: p.seat, cards, from, clear, out: out ? S.order.length : 0, drew, n: under.length, ...extra });
  }
  function take(S, p, extra = {}) { const n = S.pile.length; p.hand.push(...S.pile); S.pile = []; sort(p.hand); step(S, p.seat); return mark(S, { do: 'take', seat: p.seat, n, ...extra }); }

  function act(S, seat, a) {
    const p = P(S, seat); if (!p || !a || !pending(S).includes(seat)) return false;
    if (S.phase === 'swap') {
      if (a.do === 'swap') { if (!Number.isInteger(a.i) || !(a.i >= 0 && a.i < 3)) return false; const h = p.hand.indexOf(a.c); if (h < 0) return false; [p.hand[h], p.up[a.i]] = [p.up[a.i], p.hand[h]]; sort(p.hand); return mark(S, { do: 'swap', seat }); }
      if (a.do !== 'ready') return false;
      p.ready = true; if (S.players.every(q => q.ready)) { S.phase = 'play'; step(S, S.players[S.dealer].seat); return mark(S, { do: 'start' }); }
      return mark(S, { do: 'ready', seat });
    }
    const z = zone(p);
    if (a.do === 'play') {
      const C = a.c; if (!Array.isArray(C) || !C.length || C.length > 4 || new Set(C).size !== C.length || z === 'down') return false;
      const ok = playable(S, p); if (!C.every(c => ok.includes(c) && rank(c) === rank(C[0]))) return false;
      const slots = [];
      for (const c of C) if (z === 'hand') p.hand.splice(p.hand.indexOf(c), 1); else { const i = p.up.indexOf(c); slots.push(i); p.up[i] = null; if (!S.hus && p.down[i] !== null) { p.up[i] = p.down[i]; p.down[i] = null; } }
      return put(S, p, C, z, { slots });
    }
    if (a.do === 'blind') {
      if (z !== 'down' || !Number.isInteger(a.i) || p.down[a.i] === null || p.down[a.i] === undefined) return false;
      const c = p.down[a.i]; p.down[a.i] = null; if (fits(S, c)) return put(S, p, [c], 'down', { slots: [a.i], show: c });
      p.hand.push(c); return take(S, p, { show: c, slot: a.i });
    }
    if (a.do === 'chance') { if (!mayChance(S, p)) return false; const c = S.stock.pop(); if (fits(S, c)) return put(S, p, [c], 'stock', { show: c }); p.hand.push(c); return take(S, p, { show: c, slot: null }); }
    if (a.do === 'take') return S.pile.length > 0 && take(S, p);
    return false;
  }
  // Datorspelaren ser bara det som en människa på samma plats hade sett
  const worth = c => { const r = rank(c); return r === TIO ? 20 : r === TVA ? 19 : r; };
  function think(S, seat) {
    const p = P(S, seat);
    if (S.phase === 'swap') { const lo = p.up.reduce((m, c, i) => worth(c) < worth(p.up[m]) ? i : m, 0), hi = p.hand.reduce((m, c) => worth(c) > worth(m) ? c : m); return worth(hi) > worth(p.up[lo]) ? { do: 'swap', c: hi, i: lo } : { do: 'ready' }; }
    if (zone(p) === 'down') return { do: 'blind', i: p.down.findIndex(c => c !== null) };
    const ok = playable(S, p); if (!ok.length) return mayChance(S, p) ? { do: 'chance' } : { do: 'take' };
    if (S.drag > 160 && Math.random() < .3) return { do: 'play', c: [ok[Math.random() * ok.length | 0]] }; // bryter låsta lägen
    const plain = ok.filter(c => worth(c) < 19), ten = ok.find(c => rank(c) === TIO), two = ok.find(c => rank(c) === TVA);
    if (ten !== undefined && (S.pile.length >= 7 || !plain.length)) return { do: 'play', c: [ten] };
    if (plain.length) { const r = Math.min(...plain.map(rank)), g = plain.filter(c => rank(c) === r); return { do: 'play', c: r >= 11 && S.stock.length > 6 ? g.slice(0, 1) : g }; }
    return { do: 'play', c: [two] };
  }
  function view(S, seat = null) {
    const v = { started: S.started, hus: S.hus, phase: S.phase, turn: S.turn, dealer: S.started ? S.players[S.dealer].seat : null, stock: S.stock.length, pile: S.pile.slice(-4), high: S.pile.length, winner: S.winner, loser: S.loser, order: S.order, seq: S.seq, ev: S.ev,
      players: S.players.map(p => ({ seat: p.seat, name: p.name, bot: p.bot, auto: p.auto, online: p.online, losses: p.losses, hand: p.hand.length, up: p.up, down: p.down.map(c => c !== null), ready: p.ready, left: S.started ? left(p) : 0 })) };
    const p = P(S, seat);
    if (p) { const mine = pending(S).includes(seat); v.me = { seat, hand: p.hand, mine, zone: zone(p), ok: mine && S.phase === 'play' ? playable(S, p) : [], chance: mine && S.phase === 'play' && mayChance(S, p) }; }
    return v;
  }
  const time = ev => !ev ? 0 : ev.do === 'deal' ? 1500 : ev.do === 'start' ? 900 : ev.do === 'play' ? 620 + (ev.show !== undefined ? 800 : 0) + (ev.clear ? 1250 : 0) + (ev.out ? 700 : 0) : ev.do === 'take' ? 900 + (ev.show !== undefined ? 1100 : 0) : 0;
  return { create, addPlayer, start, act, think, view, pending, time, rank, worth, left, zone, max: 5, keep: ['hus', 'loser'] };
})();
if (typeof module !== 'undefined') module.exports = Vandtia;
