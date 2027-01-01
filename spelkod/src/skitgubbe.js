// Reglerna för Skitgubbe, utan skärm och nätverk. Körs bara hos värden.
const Skitgubbe = (() => {
  const ORDER = [0, 2, 1, 3], R = n => crypto.getRandomValues(new Uint32Array(1))[0] % n, suit = c => c / 13 | 0, rank = c => c % 13;
  const create = () => ({ started: false, avst: true, players: [], phase: 'lobby', turn: null, winner: null, loser: null, order: [], seq: 0, ev: null });
  function addPlayer(S, { name, token = null, bot = false, losses = 0 }) { if (S.started || S.players.length >= 4) return null; const pl = { seat: ORDER.find(s => !S.players.some(p => p.seat === s)), name, token, bot, auto: false, online: !bot, losses, hand: [], won: [], out: false }; S.players.push(pl); return pl; }
  const P = (S, seat) => S.players.find(p => p.seat === seat), mark = (S, ev) => { S.seq++; S.drag = (S.drag || 0) + 1; S.ev = { ...ev, seq: S.seq }; return true; };
  const sort = (S, h) => h.sort((a, b) => S.trump !== null ? (suit(a) === suit(S.trump)) - (suit(b) === suit(S.trump)) || a - b : rank(a) - rank(b) || a - b);
  const after = (S, seat, ok = p => !p.out) => { const N = S.players.length, i = S.players.findIndex(p => p.seat === seat); for (let k = 1; k <= N; k++) { const p = S.players[(i + k) % N]; if (ok(p)) return p.seat; } return null; };
  function start(S) {
    if (S.players.length < 2) return false; const d = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = R(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    const l = S.players.findIndex(p => p.seat === S.loser), dealer = S.players[l >= 0 ? l : R(S.players.length)].seat;
    Object.assign(S, { trump: null, side: S.avst && S.players.length === 2 ? d.splice(0, 12) : [] }); for (const p of S.players) Object.assign(p, { hand: sort(S, d.splice(0, 3)), won: [], out: false });
    Object.assign(S, { started: true, phase: 'samla', stock: d, hidden: null, holder: null, table: [], dealer, lead: after(S, dealer), order: [], winner: null, loser: null, size: 0, gone: 0, drag: 0 }); S.turn = S.lead; return mark(S, { do: 'deal', from: dealer });
  }
  const pending = S => S.phase === 'samla' || S.phase === 'bli av' ? [S.turn] : [];
  // ---- Första fasen: dueller om två kort
  function duel(S, p, c, from) {
    S.table.push({ seat: p.seat, c }); let drew = null; if (from === 'hand') { if (S.stock.length > 1) { p.hand.push(S.stock.pop()); sort(S, p.hand); drew = 'kort'; } else if (S.stock.length === 1) { S.hidden = S.stock.pop(); S.holder = p.seat; drew = 'trumf'; } }
    const ev = { do: 'play', seat: p.seat, c, from, drew, tie: false, win: null, table: S.table.slice() };
    if (p.seat === S.lead) S.turn = after(S, p.seat, () => true);
    else {
      const a = S.table[S.table.length - 2]; if (rank(a.c) === rank(c)) { ev.tie = true; S.turn = S.lead; }
      else { const w = rank(c) > rank(a.c) ? p : P(S, a.seat); ev.win = w.seat; w.won.push(...S.table.map(x => x.c)); S.table = []; S.lead = S.turn = w.seat; }
    }
    if (!P(S, S.turn).hand.length) S.phase = 'vänd'; return mark(S, ev);
  }
  // Mellan faserna: trumfen vänds upp och alla tar sina vunna kort på handen
  function tick(S) {
    if (S.phase !== 'vänd') return false; const rest = S.players.filter(p => p.hand.length).map(p => ({ seat: p.seat, c: p.hand.slice() })); S.trump = S.hidden;
    for (const x of S.table) P(S, x.seat).hand.push(x.c); S.table = []; P(S, S.holder).hand.push(S.trump); for (const p of S.players) { p.hand = sort(S, [...p.hand, ...p.won]); p.won = []; if (!p.hand.length) { p.out = true; S.order.push(p.seat); } }
    S.phase = 'bli av'; S.turn = S.holder; S.size = S.players.filter(p => !p.out).length; const ev = { do: 'two', trump: S.trump, seat: S.holder, rest }; finish(S); return mark(S, ev);
  }
  // ---- Andra fasen: bli av med korten
  const beats = (S, c, t) => suit(c) === suit(t) ? rank(c) > rank(t) : suit(c) === suit(S.trump), top = S => S.table.length ? S.table[S.table.length - 1].c : null;
  const legal = (S, p) => S.table.length ? p.hand.filter(c => beats(S, c, top(S))) : p.hand.slice();
  function gone(S, p) { if (p.hand.length || p.out) return false; p.out = true; S.order.push(p.seat); return true; }
  function finish(S) { const L = S.players.filter(p => !p.out); if (L.length > 1) return false; S.phase = 'over'; S.turn = null; S.winner = [S.order[0]]; S.loser = L[0].seat; L[0].losses++; return true; }
  const fresh = (S, seat) => { S.turn = P(S, seat).out ? after(S, seat) : seat; S.size = S.players.filter(p => !p.out).length; };
  function act(S, seat, a) {
    const p = P(S, seat); if (!p || !a || !pending(S).includes(seat)) return false;
    if (S.phase === 'samla') {
      if (a.do === 'flip') { if (S.stock.length < 2) return false; return duel(S, p, S.stock.pop(), 'stock'); }
      const i = p.hand.indexOf(a.c); if (a.do !== 'play' || i < 0) return false; p.hand.splice(i, 1); return duel(S, p, a.c, 'hand');
    }
    if (a.do === 'pick') {
      if (!S.table.length) return false; const x = S.table.pop(); p.hand.push(x.c); sort(S, p.hand); const ev = { do: 'pick', seat, c: x.c, empty: !S.table.length, out: [] };
      // Med avstickshög: den som spelat ut sitt sista kort och slipper få det slaget är klar
      if (ev.empty) for (const q of S.players) if (gone(S, q)) ev.out.push(q.seat); if (!finish(S)) { if (ev.empty) fresh(S, after(S, seat)); else S.turn = after(S, seat); } return mark(S, ev);
    }
    if (a.do !== 'play' || !legal(S, p).includes(a.c)) return false; p.hand.splice(p.hand.indexOf(a.c), 1); S.table.push({ seat, c: a.c });
    const ev = { do: 'lay', seat, c: a.c, table: S.table.slice(), done: S.table.length === S.size, out: [], drew: 0 };
    if (ev.done) { S.gone += S.table.length; S.table = []; for (let s = seat, k = 0; k < S.players.length && S.side.length; k++, s = after(S, s, () => true)) { const q = P(S, s); q.hand.push(S.side.pop()); sort(S, q.hand); ev.drew++; } }
    if (!S.side.length && gone(S, p)) ev.out.push(seat);
    if (!S.side.length && ev.done) for (const q of S.players) if (gone(S, q)) ev.out.push(q.seat);
    if (!finish(S)) { if (ev.done) fresh(S, seat); else S.turn = after(S, seat); } return mark(S, ev);
  }
  // Datorspelaren använder bara sin hand och det som ligger på bordet
  function think(S, seat) {
    const p = P(S, seat), H = p.hand.slice().sort((a, b) => rank(a) - rank(b)), x = Math.random();
    if (S.phase === 'samla') {
      if (S.stock.length > 1 && x < (rank(H[0]) > 7 ? .6 : .06)) return { do: 'flip' }; if (seat === S.lead) return { do: 'play', c: x < .7 ? H[0] : H[H.length >> 1] };
      const t = S.table[S.table.length - 1].c, W = H.filter(c => rank(c) > rank(t)), pot = S.table.reduce((a, y) => a + rank(y.c), 0) / S.table.length; if (W.length && pot + rank(W[0]) >= 12) return { do: 'play', c: W[0] }; const eq = H.find(c => rank(c) === rank(t)); if (eq !== undefined && x < .4) return { do: 'play', c: eq }; return { do: 'play', c: H[0] };
    }
    const L = legal(S, p), T = c => suit(c) === suit(S.trump); if (S.drag > 170 && S.table.length && x > .65) return { do: 'pick' }; /* bryter låsta lägen */ if (S.drag > 170 && L.length && x < .3) return { do: 'play', c: L[Math.random() * L.length | 0] };
    const plain = L.filter(c => !T(c)).sort((a, b) => rank(a) - rank(b)), tr = L.filter(T).sort((a, b) => rank(a) - rank(b));
    if (!S.table.length) { const n = s => p.hand.filter(c => suit(c) === s).length; return { do: 'play', c: plain.length ? plain.sort((a, b) => rank(a) + n(suit(a)) * .4 - rank(b) - n(suit(b)) * .4)[0] : tr[0] }; }
    if (plain.length) return { do: 'play', c: plain[0] }; if (!tr.length) return { do: 'pick' };
    const last = S.table.length + 1 === S.size; return last || p.hand.length < 14 || rank(tr[0]) < 9 || T(top(S)) ? { do: 'play', c: tr[0] } : { do: 'pick' };
  }
  function view(S, seat = null) {
    const v = { started: S.started, avst: S.avst, phase: S.phase, turn: S.turn, dealer: S.dealer ?? null, lead: S.lead ?? null, stock: S.stock?.length || 0, side: S.side?.length || 0, table: S.table || [], size: S.size || 0, trump: S.trump ?? null, holder: S.holder ?? null, order: S.order, winner: S.winner, loser: S.loser, seq: S.seq, ev: S.ev,
      players: S.players.map(p => ({ seat: p.seat, name: p.name, bot: p.bot, auto: p.auto, online: p.online, losses: p.losses, hand: p.hand.length, won: p.won.length, out: p.out })) };
    const p = P(S, seat); if (p) { const mine = pending(S).includes(seat); v.me = { seat, hand: p.hand, mine, ok: !mine ? [] : S.phase === 'samla' ? p.hand : legal(S, p), flip: mine && S.phase === 'samla' && S.stock.length > 1, pick: mine && S.phase === 'bli av' && S.table.length > 0 }; } return v;
  }
  const time = ev => !ev ? 0 : ev.do === 'deal' ? 1400 : ev.do === 'play' ? 480 + (ev.from === 'stock' ? 350 : 0) + (ev.tie ? 1100 : ev.win !== null ? 1000 : 0) : ev.do === 'two' ? 3600 : ev.do === 'lay' ? 480 + (ev.done ? 950 : 0) + (ev.out.length ? 700 : 0) + (ev.drew ? 400 : 0) : 850 + (ev.out.length ? 700 : 0);
  return { create, addPlayer, start, act, tick, think, view, pending, time, suit, rank, beats, max: 4, keep: ['avst', 'loser'] };
})();
if (typeof module !== 'undefined') module.exports = Skitgubbe;
