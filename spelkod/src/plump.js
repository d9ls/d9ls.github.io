// Reglerna för Plump, utan skärm och nätverk. Körs bara hos värden.
const Plump = (() => {
  const ORDER = [0, 2, 1, 3, 4], rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const LANGD = { kort: [5, 4, 3, 2, 1, 2, 3, 4, 5], ner: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1], helt: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };
  const suit = c => c / 13 | 0, rank = c => c % 13;
  const SUIT = ['spader', 'hjärter', 'klöver', 'ruter'], RANK = ['tvåa', 'trea', 'fyra', 'femma', 'sexa', 'sjua', 'åtta', 'nia', 'tia', 'knekt', 'dam', 'kung', 'ess'];
  const cardName = c => SUIT[suit(c)] + ' ' + RANK[rank(c)];
  const create = () => ({ started: false, len: 'kort', sim: true, players: [], r: -1, dealer: 0, turn: null, phase: 'lobby', trick: [], winner: null, seq: 0, ev: null });
  function addPlayer(S, { name, token = null, bot = false }) {
    if (S.started || S.players.length >= 5) return null;
    const pl = { seat: ORDER.find(s => !S.players.some(p => p.seat === s)), name, token, bot, auto: false, online: !bot, hand: [], bid: null, won: 0, score: 0, rows: [] };
    S.players.push(pl); return pl;
  }
  const P = (S, seat) => S.players.find(p => p.seat === seat), at = (S, i) => S.players[(i % S.players.length + S.players.length) % S.players.length], idx = (S, seat) => S.players.findIndex(p => p.seat === seat);
  const n = S => LANGD[S.len][S.r], sum = S => S.players.reduce((a, p) => a + (p.bid ?? 0), 0);
  const mark = (S, ev) => { S.seq++; S.ev = { ...ev, seq: S.seq }; return true; };
  function start(S) {
    if (S.players.length < 2) return false;
    Object.assign(S, { started: true, r: -1, dealer: rnd(S.players.length), winner: null });
    for (const p of S.players) { p.score = 0; p.rows = []; }
    return deal(S);
  }
  function deal(S) {
    S.r++; if (S.r) S.dealer = (S.dealer + 1) % S.players.length;
    const d = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    for (const p of S.players) { p.hand = d.splice(0, n(S)).sort((a, b) => a - b); p.bid = null; p.won = 0; }
    Object.assign(S, { phase: 'bid', seen: [], trick: [], turn: S.sim ? null : at(S, S.dealer + 1).seat });
    return mark(S, { do: 'deal', from: at(S, S.dealer).seat, n: n(S) });
  }
  // Talet den sista får inte bjuda, för då går buden jämnt ut
  function banned(S, seat) {
    if (S.phase === 'rebid') return n(S) - sum(S);
    return S.phase === 'bid' && !S.sim && S.players.every(p => p.seat === seat || p.bid !== null) ? n(S) - sum(S) : null;
  }
  const pending = S => !S.started ? [] : S.phase === 'bid' && S.sim ? S.players.filter(p => p.bid === null).map(p => p.seat) : ['bid', 'rebid', 'play'].includes(S.phase) ? [S.turn] : [];
  const legal = (S, p) => { if (!S.trick.length) return p.hand.slice(); const f = p.hand.filter(c => suit(c) === suit(S.trick[0].c)); return f.length ? f : p.hand.slice(); };
  const best = t => t.reduce((b, x) => suit(x.c) === suit(b.c) && rank(x.c) > rank(b.c) ? x : b);

  function act(S, seat, a) {
    const p = P(S, seat);
    if (!p || !a || !pending(S).includes(seat)) return false;
    if (a.do === 'bid') {
      if (!['bid', 'rebid'].includes(S.phase) || a.r !== S.r || !Number.isInteger(a.v) || a.v < 0 || a.v > n(S) || a.v === banned(S, seat)) return false;
      p.bid = a.v;
      if (S.players.some(q => q.bid === null)) { if (!S.sim) S.turn = at(S, idx(S, seat) + 1).seat; return mark(S, { do: 'bid', seat }); }
      if (sum(S) === n(S)) { const d = at(S, S.dealer), old = d.bid; d.bid = null; S.phase = 'rebid'; S.turn = d.seat; return mark(S, { do: 'even', seat: d.seat, old }); }
      const top = Math.max(...S.players.map(q => q.bid)); let i = S.dealer + 1; while (at(S, i).bid !== top) i++;
      S.phase = 'play'; S.turn = at(S, i).seat;
      return mark(S, { do: 'bids', seat });
    }
    if (a.do === 'card') {
      if (S.phase !== 'play' || !legal(S, p).includes(a.c)) return false;
      p.hand.splice(p.hand.indexOf(a.c), 1); S.trick.push({ seat, c: a.c }); S.seen = [...(S.seen || []), a.c];
      const ev = { do: 'card', seat, c: a.c, trick: S.trick.slice(), win: null, end: false };
      if (S.trick.length < S.players.length) S.turn = at(S, idx(S, seat) + 1).seat;
      else {
        ev.win = best(S.trick).seat; P(S, ev.win).won++; S.trick = []; S.turn = ev.win;
        if (!p.hand.length) {
          ev.end = true; S.turn = null;
          for (const q of S.players) { const pts = q.bid === q.won ? (q.bid ? 10 + q.bid : 5) : null; q.score += pts || 0; q.rows.push({ n: n(S), bid: q.bid, won: q.won, pts }); }
          S.phase = S.r + 1 < LANGD[S.len].length ? 'pause' : 'over';
          if (S.phase === 'over') { const key = q => q.score * 100 - q.rows.filter(r => r.pts === null).length, top = Math.max(...S.players.map(key)); S.winner = S.players.filter(q => key(q) === top).map(q => q.seat); }
        }
      }
      return mark(S, ev);
    }
    return false;
  }
  const next = S => S.phase === 'pause' && deal(S);

  // Datorspelaren: gissar hur många kort som står sig, och spelar för att träffa budet exakt
  function guess(S, p) {
    const N = n(S), o = S.players.length - 1;
    const e = p.hand.reduce((a, c) => {
      const mine = p.hand.filter(x => suit(x) === suit(c)).length, higher = 12 - rank(c) - p.hand.filter(x => suit(x) === suit(c) && x > c).length;
      const free = Math.pow(1 - higher / (52 - N), N * o * .62); // ingen annan har högre i färgen
      return a + free * (N === 1 ? .8 : mine > 4 ? .62 : .74);
    }, 0);
    return Math.max(0, Math.min(N, Math.round(e + (Math.random() - .5) * .3)));
  }
  function simple(S, seat) {
    const p = P(S, seat), N = n(S);
    if (S.phase !== 'play') { let v = guess(S, p); const b = banned(S, seat); if (v === b) v = v === 0 ? 1 : v === N ? N - 1 : v + (Math.random() < .5 ? 1 : -1); return { do: 'bid', v, r: S.r }; }
    const L = legal(S, p).sort((a, b) => rank(a) - rank(b)), need = p.bid - p.won, lo = L[0], hi = L[L.length - 1];
    if (!S.trick.length) return { do: 'card', c: need > 0 ? hi : lo };
    const b = best(S.trick), wins = L.filter(c => suit(c) === suit(b.c) && rank(c) > rank(b.c)), lose = L.filter(c => !wins.includes(c)), last = S.trick.length === S.players.length - 1;
    if (need > 0) return { do: 'card', c: wins.length ? (last ? wins[0] : wins[wins.length - 1]) : lo };
    return { do: 'card', c: lose.length ? lose[lose.length - 1] : last ? hi : wins[0] };
  }
  // Tänker sig in i möjliga givar utifrån egna kort och det som spelats. Tittar aldrig på andras händer eller dolda bud.
  function dream(S, seat) {
    const me = P(S, seat), known = new Set([...me.hand, ...S.trick.map(x => x.c), ...(S.seen || [])]), d = [...Array(52).keys()].filter(c => !known.has(c));
    for (let i = d.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; }
    const open = S.phase !== 'bid' || !S.sim;
    return { ...S, ev: null, trick: S.trick.slice(), players: S.players.map(p => ({ ...p, rows: [], score: 0, hand: p === me ? me.hand.slice() : d.splice(0, p.hand.length), bid: open && p !== me ? p.bid : null })) };
  }
  function outcome(T, seat) { while (T.phase === 'play') act(T, T.turn, simple(T, T.turn)); const r = P(T, seat).rows[0]; return r.pts ?? -Math.abs(r.won - r.bid) * .5; }
  function think(S, seat) {
    const p = P(S, seat), N = n(S);
    if (S.phase !== 'play') {
      const g = guess(S, p), ban = banned(S, seat); let top = null;
      for (let v = Math.max(0, g - 2); v <= Math.min(N, g + 2); v++) {
        if (v === ban) continue; let tot = 0; const M = 30;
        for (let i = 0; i < M; i++) {
          const T = dream(S, seat); for (const q of T.players) q.bid = q.seat === seat ? v : q.bid ?? guess(T, q);
          const m = Math.max(...T.players.map(q => q.bid)); let k = T.dealer + 1; while (at(T, k).bid !== m) k++; T.phase = 'play'; T.turn = at(T, k).seat; tot += outcome(T, seat);
        }
        if (!top || tot > top.tot) top = { v, tot };
      }
      return { do: 'bid', v: top.v, r: S.r };
    }
    const L = legal(S, p); if (L.length === 1) return { do: 'card', c: L[0] };
    const M = Math.max(8, Math.round(120 / L.length)), tot = L.map(() => 0);
    for (let i = 0; i < M; i++) { const D = dream(S, seat); L.forEach((c, j) => { const T = { ...D, trick: D.trick.slice(), players: D.players.map(q => ({ ...q, hand: q.hand.slice(), rows: [], bid: q.seat === seat ? p.bid : q.bid })) }; act(T, seat, { do: 'card', c }); tot[j] += outcome(T, seat); }); }
    return { do: 'card', c: L[tot.indexOf(Math.max(...tot))] };
  }
  // Det en viss spelare får veta. Andras kort och dolda bud skickas aldrig.
  function view(S, seat = null) {
    const dolt = S.phase === 'bid' && S.sim;
    const v = { started: S.started, len: S.len, sim: S.sim, r: S.r, rounds: LANGD[S.len].length, n: S.started ? n(S) : 0, phase: S.phase, turn: S.turn, dealer: S.started ? at(S, S.dealer).seat : null, trick: S.trick, winner: S.winner, seq: S.seq, ev: S.ev,
      players: S.players.map(p => ({ seat: p.seat, name: p.name, bot: p.bot, auto: p.auto, online: p.online, left: p.hand.length, bid: dolt ? null : p.bid, done: p.bid !== null, won: p.won, score: p.score, rows: p.rows })) };
    const p = P(S, seat);
    if (p) v.me = { seat, hand: p.hand, bid: p.bid, mine: pending(S).includes(seat), legal: S.phase === 'play' && S.turn === seat ? legal(S, p) : [], banned: banned(S, seat) };
    return v;
  }
  const time = ev => !ev ? 0 : ev.do === 'deal' ? 1300 : ev.do === 'even' ? 1500 : ev.do === 'bids' ? 500 : ev.do === 'card' ? 430 + (ev.win !== null ? 1750 : 0) + (ev.end ? 300 : 0) : 0;
  return { create, addPlayer, start, act, next, think, view, pending, time, suit, rank, cardName, best, max: 5 };
})();
if (typeof module !== 'undefined') module.exports = Plump;
