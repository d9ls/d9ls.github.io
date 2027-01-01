// Reglerna för poker: Texas Hold'em och femkortspoker med ett byte, som turnering utan gräns för insatserna.
// Utan skärm och nätverk. Körs bara hos värden.
const Poker = (() => {
  const ORDER = [0, 2, 1, 3, 4], R = n => crypto.getRandomValues(new Uint32Array(1))[0] % n, START = 1000;
  const NIVA = [[10, 20], [15, 30], [25, 50], [40, 80], [60, 120], [100, 200], [150, 300], [250, 500], [400, 800], [600, 1200], [1000, 2000]], TAKT = { snabb: 4, lugn: 8 };
  const FL = ['tvåor', 'treor', 'fyror', 'femmor', 'sexor', 'sjuor', 'åttor', 'nior', 'tior', 'knektar', 'damer', 'kungar', 'ess'], EN = ['tvåan', 'trean', 'fyran', 'femman', 'sexan', 'sjuan', 'åttan', 'nian', 'tian', 'knekten', 'damen', 'kungen', 'esset'];
  // ---- Händernas värde. Ett tal, högre är bättre. Klarar fem till sju kort.
  const straight = m => { for (let h = 12; h >= 4; h--) if ((m >> (h - 4) & 31) === 31) return h; return (m & 0x100f) === 0x100f ? 3 : -1; };
  const pack = (k, a) => { let v = k; for (let i = 0; i < 5; i++) v = v * 13 + (a[i] ?? 0); return v; };
  function worth(C) {
    const n = Array(13).fill(0), s = [0, 0, 0, 0], ms = [0, 0, 0, 0]; let m = 0; for (const c of C) { const r = c % 13, f = c / 13 | 0; n[r]++; s[f]++; ms[f] |= 1 << r; m |= 1 << r; }
    const f = s.findIndex(x => x >= 5); if (f >= 0) { const h = straight(ms[f]); if (h >= 0) return pack(8, [h]); }
    const by = k => { const o = []; for (let r = 12; r >= 0; r--) if (n[r] >= k) o.push(r); return o; }, rest = (not, k) => { const o = []; for (let r = 12; r >= 0 && o.length < k; r--) if (n[r] && !not.includes(r)) o.push(r); return o; };
    const q = by(4)[0], t = by(3), p = by(2); if (q !== undefined) return pack(7, [q, ...rest([q], 1)]);
    if (t.length) { const o = p.find(r => r !== t[0]); if (o !== undefined) return pack(6, [t[0], o]); }
    if (f >= 0) { const o = []; for (let r = 12; r >= 0 && o.length < 5; r--) if (ms[f] >> r & 1) o.push(r); return pack(5, o); }
    const h = straight(m); if (h >= 0) return pack(4, [h]); if (t.length) return pack(3, [t[0], ...rest([t[0]], 2)]);
    if (p.length > 1) return pack(2, [p[0], p[1], ...rest([p[0], p[1]], 1)]); if (p.length) return pack(1, [p[0], ...rest([p[0]], 3)]); return pack(0, rest([], 5));
  }
  function name(C) {
    if (C.length < 5) { const [a, b] = C; return a % 13 === b % 13 ? 'par i ' + FL[a % 13] : Math.max(a % 13, b % 13) === 12 ? 'ess högst' : EN[Math.max(a % 13, b % 13)].replace(/en$|n$/, '') + ' högst'; }
    let v = worth(C); const a = []; for (let i = 0; i < 5; i++) { a.unshift(v % 13); v = v / 13 | 0; } const H = r => r === 12 ? 'ess' : EN[r].replace(/en$|n$/, '');
    return [() => H(a[0]) + ' högst', () => 'par i ' + FL[a[0]], () => `två par, ${FL[a[0]]} och ${FL[a[1]]}`, () => 'triss i ' + FL[a[0]], () => 'stege till ' + EN[a[0]], () => `färg, ${H(a[0])} högst`, () => `kåk, ${FL[a[0]]} och ${FL[a[1]]}`, () => 'fyrtal i ' + FL[a[0]], () => a[0] === 12 ? 'royal färgstege' : 'färgstege till ' + EN[a[0]]][v]();
  }
  function best5(C) { if (C.length <= 5) return C.slice(); const w = worth(C), n = C.length; for (let m = 0; m < 1 << n; m++) { const o = C.filter((_, i) => m >> i & 1); if (o.length === 5 && worth(o) === w) return o; } return C.slice(0, 5); }

  // ---- Bordet
  const create = () => ({ started: false, spel: 'holdem', tempo: 'snabb', players: [], phase: 'lobby', turn: null, winner: null, seq: 0, ev: null });
  function addPlayer(S, { name, token = null, bot = false }) { if (S.started || S.players.length >= 5) return null; const pl = { seat: ORDER.find(s => !S.players.some(p => p.seat === s)), name, token, bot, auto: false, online: !bot, chips: 0, hand: [], bet: 0, put: 0, fold: true, acted: false, locked: false, drawn: null, place: 0, say: '' }; S.players.push(pl); return pl; }
  const P = (S, seat) => S.players.find(p => p.seat === seat), mark = (S, ev) => { S.seq++; S.ev = { ...ev, seq: S.seq }; return true; };
  const inHand = S => S.players.filter(p => !p.fold), can = S => S.players.filter(p => !p.fold && p.chips > 0), level = S => NIVA[Math.min(NIVA.length - 1, (S.no - 1) / TAKT[S.tempo] | 0)], pot = S => S.players.reduce((a, p) => a + p.put, 0);
  const after = (S, i, ok) => { const N = S.players.length; for (let k = 1; k <= N; k++) { const p = S.players[(i + k) % N]; if (ok(p)) return p; } return null; }, idx = (S, p) => S.players.indexOf(p);
  const pay = (p, n) => { n = Math.min(n, p.chips); p.chips -= n; p.bet += n; p.put += n; return n; };
  function start(S) { if (S.players.length < 2) return false; S.players.forEach(p => Object.assign(p, { chips: START, place: 0 })); Object.assign(S, { started: true, no: 0, dealer: R(S.players.length), winner: null }); return deal(S); }
  function deal(S) {
    S.no++; const L = S.players.filter(p => p.chips > 0), d = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = R(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    for (const p of S.players) Object.assign(p, { hand: p.chips > 0 ? d.splice(0, S.spel === 'holdem' ? 2 : 5).sort((a, b) => b % 13 - a % 13) : [], bet: 0, put: 0, fold: p.chips <= 0, acted: false, locked: false, drawn: null, say: '', had: p.chips });
    S.dealer = idx(S, after(S, S.dealer, p => p.chips > 0)); const [sb, bb] = level(S);
    const s = L.length === 2 ? S.players[S.dealer] : after(S, S.dealer, p => p.chips > 0), b = after(S, idx(S, s), p => p.chips > 0); pay(s, sb); pay(b, bb);
    Object.assign(S, { deck: d, board: [], street: 0, cur: bb, min: bb, open: false, result: null, sb: s.seat, bb: b.seat, phase: 'bet' }); next(S, idx(S, b));
    return mark(S, { do: 'deal', from: S.players[S.dealer].seat, sb: s.seat, bb: b.seat, upp: S.no > 1 && level(S) !== NIVA[Math.min(NIVA.length - 1, (S.no - 2) / TAKT[S.tempo] | 0)] });
  }
  // Vem står på tur? Ingen: då är satsningsrundan slut och värden kör tick() för att gå vidare
  function next(S, i) {
    if (inHand(S).length > 1) { const p = after(S, i, p => !p.fold && p.chips > 0 && (p.bet < S.cur || !p.acted)); if (p && (p.bet < S.cur || can(S).length > 1)) { S.turn = p.seat; return; } }
    S.turn = null; S.phase = 'wait'; if (inHand(S).length > 1 && can(S).length < 2 && (S.spel === 'holdem' || S.street > 0)) S.open = true; // alla insatser är gjorda, korten vänds upp
  }
  const pending = S => S.phase === 'bet' || S.phase === 'draw' ? [S.turn] : [];
  const minTo = (S, p) => Math.min(p.bet + p.chips, S.cur + S.min), mayRaise = (S, p) => !p.locked && p.bet + p.chips > S.cur && S.players.some(q => q !== p && !q.fold && q.chips > 0);
  function act(S, seat, a) {
    const p = P(S, seat); if (!p || !a || !pending(S).includes(seat)) return false;
    if (S.phase === 'draw') {
      if (a.do !== 'draw' || !Array.isArray(a.c) || new Set(a.c).size !== a.c.length || !a.c.every(c => p.hand.includes(c))) return false;
      p.hand = [...p.hand.filter(c => !a.c.includes(c)), ...S.deck.splice(0, a.c.length)].sort((x, y) => y % 13 - x % 13); p.drawn = a.c.length; p.say = a.c.length ? 'bytte ' + a.c.length : 'står';
      const q = after(S, idx(S, p), q => !q.fold && q.drawn === null); if (q) S.turn = q.seat; else { S.phase = 'bet'; next(S, S.dealer); } return mark(S, { do: 'draw', seat, n: a.c.length });
    }
    const ev = { seat, n: 0 };
    if (a.do === 'fold') { if (p.bet >= S.cur) return false; p.fold = true; p.say = 'la sig'; ev.do = 'fold'; }
    else if (a.do === 'call') { ev.n = pay(p, S.cur - p.bet); p.acted = true; ev.do = ev.n ? 'call' : 'check'; p.say = ev.n ? 'synade' : 'passade'; }
    else if (a.do === 'raise') {
      const all = p.bet + p.chips; if (!mayRaise(S, p) || !Number.isInteger(a.to) || a.to <= S.cur || a.to > all || (a.to < S.cur + S.min && a.to !== all)) return false;
      const full = a.to - S.cur >= S.min, first = S.cur === 0; ev.n = pay(p, a.to - p.bet); ev.do = 'raise'; ev.to = a.to;
      // En all in som är mindre än en hel höjning ger inte dem som redan agerat rätt att höja igen
      for (const q of S.players) if (q !== p && !q.fold) { q.locked = full ? false : q.locked || q.acted; q.acted = false; } if (full) S.min = a.to - S.cur; S.cur = a.to; p.acted = true; p.say = (first ? 'satsade ' : 'höjde till ') + a.to;
    } else return false;
    if (!p.chips && !p.fold) { ev.all = true; p.say = 'all in'; } next(S, idx(S, p)); return mark(S, ev);
  }
  // Går vidare när ingen har något att göra: nästa kort, visning eller nästa giv
  function tick(S) {
    if (S.phase === 'show') { if (S.winner) return false; return S.over ? finish(S) : deal(S); }
    if (S.phase !== 'wait') return false; const swept = S.players.some(p => p.bet > 0);
    if (inHand(S).length < 2) return showdown(S, swept);
    S.players.forEach(p => { p.bet = 0; p.acted = false; p.locked = false; if (!p.fold && p.chips) p.say = ''; }); S.cur = 0; S.min = level(S)[1];
    if (S.spel === 'holdem') { if (S.street === 3) return showdown(S, swept); S.street++; const n = S.street === 1 ? 3 : 1; S.deck.shift(); const C = S.deck.splice(0, n); S.board.push(...C); S.phase = 'bet'; next(S, S.dealer); return mark(S, { do: 'board', cards: C, swept }); }
    if (S.street === 1) return showdown(S, swept); S.street = 1; S.phase = 'draw'; S.turn = after(S, S.dealer, p => !p.fold).seat; return mark(S, { do: 'swap', swept });
  }
  function showdown(S, swept) {
    // Den del av högsta insatsen som ingen synade går tillbaka
    const top = S.players.slice().sort((a, b) => b.put - a.put), back = top[0].put - top[1].put; if (back) { top[0].put -= back; top[0].chips += back; }
    const L = inHand(S), one = L.length === 1, hands = {}, pots = []; if (!one) for (const p of L) { const C = [...p.hand, ...S.board]; hands[p.seat] = { v: worth(C), name: name(C), best: best5(C) }; }
    for (let low = 0; ;) { const lv = Math.min(...L.map(p => p.put).filter(x => x > low)); if (!isFinite(lv)) { break; } let sum = 0; for (const p of S.players) sum += Math.max(0, Math.min(p.put, lv) - low); const E = L.filter(p => p.put >= lv), v = one ? 0 : Math.max(...E.map(p => hands[p.seat].v)), W = one ? E : E.filter(p => hands[p.seat].v === v), last = pots[pots.length - 1]; const ws = W.map(p => p.seat); if (last && last.elig === E.length) last.sum += sum; else pots.push({ sum, winners: ws, elig: E.length }); low = lv; }
    // Insatser från dem som lagt sig över den högsta nivån hamnar i den sista potten
    const rest = S.players.reduce((a, p) => a + p.put, 0) - pots.reduce((a, q) => a + q.sum, 0); pots[pots.length - 1].sum += rest;
    const won = {}; for (const q of pots) { const o = S.players.map((_, k) => S.players[(S.dealer + 1 + k) % S.players.length]).filter(p => q.winners.includes(p.seat)); let r = q.sum % o.length; for (const p of o) { const n = Math.floor(q.sum / o.length) + (r-- > 0 ? 1 : 0); p.chips += n; won[p.seat] = (won[p.seat] || 0) + n; } }
    S.open = !one; S.phase = 'show'; S.turn = null; S.result = { one, pots, won, hands }; S.players.forEach(p => { p.bet = 0; p.put = 0; });
    const left = S.players.filter(p => p.chips > 0), bust = S.players.filter(p => p.chips <= 0 && !p.place).sort((a, b) => a.had - b.had); bust.forEach((p, k) => p.place = left.length + bust.length - k); S.over = left.length === 1;
    return mark(S, { do: 'show', swept, back: back ? { seat: top[0].seat, n: back } : null, bust: bust.map(p => p.seat) });
  }
  function finish(S) { const w = S.players.find(p => p.chips > 0); w.place = 1; S.phase = 'over'; S.winner = [w.seat]; return mark(S, { do: 'over' }); }

  // ---- Datorspelaren: ser sina egna kort, bordet och insatserna. Gissar resten genom att dela ut många möjliga givar.
  const mix = d => { for (let i = d.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; } return d; };
  function throwOff(H) {
    const n = {}; H.forEach(c => (n[c % 13] ||= []).push(c)); const k = worth(H) / 13 ** 5 | 0; if (k >= 4 && k !== 7) return []; const keep = Object.values(n).filter(x => x.length > 1).flat(); if (keep.length) return H.filter(c => !keep.includes(c));
    for (let f = 0; f < 4; f++) { const s = H.filter(c => (c / 13 | 0) === f); if (s.length === 4) return H.filter(c => !s.includes(c)); }
    for (const c of H) { const r = H.filter(x => x !== c).map(x => x % 13).sort((a, b) => a - b); if (r[3] - r[0] === 3 && r[0] > 0 && r[3] < 12) return [c]; } const hi = H.slice().sort((a, b) => b % 13 - a % 13); return hi.slice(hi[1] % 13 >= 10 ? 2 : 1);
  }
  function equity(S, p, M = 160) {
    const known = new Set([...p.hand, ...S.board]), D = [...Array(52).keys()].filter(c => !known.has(c)), o = inHand(S).length - 1; let w = 0;
    for (let m = 0; m < M; m++) {
      const d = mix(D.slice()); let k = 0; const ta = n => d.slice(k, k += n); let me, v = [];
      if (S.spel === 'holdem') { const B = [...S.board, ...ta(5 - S.board.length)]; me = worth([...p.hand, ...B]); for (let i = 0; i < o; i++) v.push(worth([...ta(2), ...B])); }
      else { const byt = (h, done) => { if (done) return h; const x = throwOff(h); return [...h.filter(c => !x.includes(c)), ...ta(x.length)]; }; me = worth(byt(p.hand, S.street > 0)); for (let i = 0; i < o; i++) v.push(worth(byt(ta(5), false))); }
      const t = Math.max(...v); w += me > t ? 1 : me === t ? .5 : 0;
    } return w / M;
  }
  function think(S, seat) {
    const p = P(S, seat); if (S.phase === 'draw') return { do: 'draw', c: throwOff(p.hand) };
    const call = Math.min(p.chips, S.cur - p.bet), T = pot(S), e = equity(S, p), n = inHand(S).length, odds = call / (T + call), lat = [.02, -.03, .05, 0, -.05][seat], bra = 1 / n + .17 - lat * .5, bb = level(S)[1], x = Math.random();
    const höj = f => { if (!mayRaise(S, p)) return { do: 'call' }; let to = S.cur + Math.round((T + call) * f / 5) * 5; to = Math.max(minTo(S, p), to); if (to > p.bet + p.chips * .55) to = p.bet + p.chips; return { do: 'raise', to }; };
    if (!call) return e > bra && x < .75 ? höj(.45 + Math.random() * .4) : x < .07 + lat ? höj(.5) : { do: 'call' };
    const tryck = call / (p.chips + 1), need = odds + .05 + tryck * .14 - lat; // stora insatser betyder oftast bra kort
    if (e > bra + .14 && x < .6 && S.cur < bb * 12) return höj(.6 + Math.random() * .5); if (e > need) return { do: 'call' }; if (call <= bb / 2 && e > odds - .05) return { do: 'call' }; if (x < .025 && tryck < .15) return höj(.8); return { do: 'fold' };
  }
  function view(S, seat = null) {
    const v = { started: S.started, spel: S.spel, tempo: S.tempo, phase: S.phase, turn: S.turn, no: S.no || 0, dealer: S.started ? S.players[S.dealer].seat : null, board: S.board || [], street: S.street || 0, winner: S.winner, seq: S.seq, ev: S.ev, over: !!S.over, result: S.phase === 'show' || S.phase === 'over' ? S.result : null, blinds: S.started ? level(S) : NIVA[0], upp: S.started ? TAKT[S.tempo] - (S.no - 1) % TAKT[S.tempo] : 0, pot: pot(S), cur: S.cur || 0,
      players: S.players.map(p => ({ seat: p.seat, name: p.name, bot: p.bot, auto: p.auto, online: p.online, chips: p.chips, bet: p.bet, fold: p.fold, say: p.say, drawn: p.drawn, place: p.place, cards: p.hand.length, hand: S.open && !p.fold ? p.hand : null })) };
    const p = P(S, seat); if (p) { const mine = pending(S).includes(seat), bet = mine && S.phase === 'bet'; v.me = { seat, mine, hand: p.hand, name: p.hand.length ? name([...p.hand, ...(S.board || [])]) : '', call: bet ? Math.min(p.chips, S.cur - p.bet) : 0, raise: bet && mayRaise(S, p) ? { min: minTo(S, p), max: p.bet + p.chips } : null }; } return v;
  }
  const time = ev => !ev ? 0 : ({ deal: 1500, board: 700 + (ev.cards?.length || 0) * 260, swap: 700, show: 1600 }[ev.do] ?? 480) + (ev.upp ? 1000 : 0);
  return { create, addPlayer, start, act, tick, think, view, pending, time, worth, name, best5, pot, throwOff, START, NIVA, max: 5, keep: ['spel', 'tempo'] };
})();
if (typeof module !== 'undefined') module.exports = Poker;
