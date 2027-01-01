// Reglerna för Sänka skepp, utan skärm och nätverk. Körs bara hos värden.
const Skepp = (() => {
  const ORDER = [0, 2, 1, 3], LEN = [5, 4, 3, 3, 2], NAMN = ['regalskeppet', 'linjeskeppet', 'fregatten', 'korvetten', 'briggen'], R = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const cells = (s, i) => Array.from({ length: LEN[i] }, (_, k) => s.v ? (s.y + k) * 10 + s.x : s.y * 10 + s.x + k), ruta = c => 'ABCDEFGHIJ'[c % 10] + (1 + (c / 10 | 0));
  function valid(F) {
    if (!Array.isArray(F) || F.length !== 5) return false; const seen = new Set();
    for (let i = 0; i < 5; i++) { const s = F[i]; if (!s || !Number.isInteger(s.x) || !Number.isInteger(s.y) || s.x < 0 || s.y < 0 || s.x + (s.v ? 1 : LEN[i]) > 10 || s.y + (s.v ? LEN[i] : 1) > 10) return false; for (const c of cells(s, i)) { if (seen.has(c)) return false; seen.add(c); } }
    return true;
  }
  function random() { for (;;) { const F = LEN.map(n => { const v = !!R(2); return { x: R(v ? 10 : 11 - n), y: R(v ? 11 - n : 10), v }; }); if (valid(F)) return F; } }
  const side = () => ({ fleet: random(), shots: [], ready: false, i: 0 });
  const create = () => ({ started: false, mode: 'ett', players: [], sides: [side(), side()], at: 0, n: 0, phase: 'lobby', winner: null, seq: 0, ev: null });
  const team = (S, k) => S.players.filter(p => p.side === k), P = (S, seat) => S.players.find(p => p.seat === seat);
  function addPlayer(S, { name, token = null, bot = false, side: k = null }) { if (S.started || S.players.length >= 4) return null; const pl = { seat: ORDER.find(s => !S.players.some(p => p.seat === s)), name, token, bot, auto: false, online: !bot, side: k ?? (team(S, 0).length <= team(S, 1).length ? 0 : 1) }; S.players.push(pl); return pl; }
  const mark = (S, ev) => { S.seq++; S.ev = { ...ev, seq: S.seq }; return true; };
  function start(S) {
    if (S.players.length < 2) return false;
    for (const k of [0, 1]) if (!team(S, k).length) S.players[S.players.length - 1].side = k; // någon måste stå på varje sida
    Object.assign(S, { started: true, sides: [side(), side()], phase: 'place', at: R(2), n: 0, winner: null }); return mark(S, { do: 'start' });
  }
  const hit = (sd, c) => sd.shots.includes(c), sunk = (sd, i) => cells(sd.fleet[i], i).every(c => hit(sd, c)), alive = sd => LEN.filter((_, i) => !sunk(sd, i)).length;
  const shooter = S => { const t = team(S, S.at); return t[S.sides[S.at].i % t.length].seat; };
  const shotsNow = S => S.mode !== 'salva' ? 1 : Math.min(S.n ? alive(S.sides[S.at]) : 3, 100 - S.sides[1 - S.at].shots.length); // första salvan är halverad, annars får den som börjar för stort försprång
  const pending = S => S.phase === 'place' ? S.players.filter(p => !S.sides[p.side].ready).map(p => p.seat) : S.phase === 'play' ? [shooter(S)] : [];
  function act(S, seat, a) {
    const p = P(S, seat); if (!p || !a || !pending(S).includes(seat)) return false; const own = S.sides[p.side];
    if (S.phase === 'place') {
      if (!['place', 'ready'].includes(a.do) || (a.fleet !== undefined && !valid(a.fleet)) || (a.do === 'place' && !a.fleet)) return false;
      if (a.fleet) own.fleet = a.fleet.map(s => ({ x: s.x, y: s.y, v: !!s.v }));
      if (a.do === 'place') return mark(S, { do: 'place', seat });
      own.ready = true; if (S.sides.every(s => s.ready)) { S.phase = 'play'; return mark(S, { do: 'go' }); } return mark(S, { do: 'ready', seat });
    }
    if (a.do !== 'fire') return false; const C = a.c, T = S.sides[1 - p.side];
    if (!Array.isArray(C) || C.length !== shotsNow(S) || new Set(C).size !== C.length || !C.every(c => Number.isInteger(c) && c >= 0 && c < 100 && !hit(T, c))) return false;
    const shots = C.map(c => { const before = LEN.map((_, i) => sunk(T, i)); T.shots.push(c); const i = T.fleet.findIndex((s, i) => cells(s, i).includes(c)), s = i >= 0 && !before[i] && sunk(T, i); return { c, hit: i >= 0, sunk: s ? i : null }; });
    S.n++; if (!alive(T)) { S.phase = 'over'; S.winner = team(S, p.side).map(q => q.seat); S.won = p.side; }
    else if (!(S.mode === 'igen' && shots[0].hit)) { own.i++; S.at = 1 - S.at; }
    return mark(S, { do: 'fire', seat, to: 1 - p.side, shots });
  }
  // Datorspelaren räknar på hur många sätt de kvarvarande skeppen kan ligga, utifrån det alla ser
  function think(S, seat) {
    const p = P(S, seat); if (S.phase === 'place') return { do: 'ready' };
    const T = S.sides[1 - p.side], dead = new Set(), W = Array(100).fill(0), want = shotsNow(S), out = []; LEN.forEach((_, i) => sunk(T, i) && cells(T.fleet[i], i).forEach(c => dead.add(c)));
    const all = T.fleet.flatMap(cells), open = new Set(T.shots.filter(c => all.includes(c) && !dead.has(c))), miss = new Set(T.shots.filter(c => !open.has(c)));
    LEN.forEach((n, i) => { if (sunk(T, i)) return; for (const v of [false, true]) for (let y = 0; y <= (v ? 10 - n : 9); y++) for (let x = 0; x <= (v ? 9 : 10 - n); x++) { const C = cells({ x, y, v }, i); if (C.some(c => miss.has(c))) continue; const k = C.filter(c => open.has(c)).length; for (const c of C) if (!open.has(c)) W[c] += k ? 60 ** k : 1; } });
    while (out.length < want) { let b = -1, s = -1; for (let c = 0; c < 100; c++) if (!hit(T, c) && !out.includes(c)) { const near = out.some(o => Math.abs(o % 10 - c % 10) + Math.abs((o / 10 | 0) - (c / 10 | 0)) === 1), w = W[c] * (near && W[c] < 60 ? .5 : 1) * (.45 + Math.random() * 1.1); if (w > s) { s = w; b = c; } } out.push(b); }
    return { do: 'fire', c: out };
  }
  // Den egna flottan visas bara för den egna sidan. Det som syns för alla är skott, träffar och sänkta skepp.
  function view(S, seat = null) {
    const me = P(S, seat);
    const v = { started: S.started, mode: S.mode, phase: S.phase, at: S.at, turn: S.phase === 'play' ? shooter(S) : null, count: S.phase === 'play' ? shotsNow(S) : 0, winner: S.winner, won: S.won ?? null, n: S.n, seq: S.seq, ev: S.ev, players: S.players.map(p => ({ seat: p.seat, name: p.name, bot: p.bot, auto: p.auto, online: p.online, side: p.side })),
      sides: S.sides.map((sd, k) => { const all = sd.fleet.flatMap(cells); return { ready: sd.ready, shots: sd.shots.map(c => ({ c, hit: all.includes(c) })), sunk: LEN.map((_, i) => sunk(sd, i) ? sd.fleet[i] : null), fleet: S.phase === 'over' || me?.side === k ? sd.fleet : null }; }) };
    if (me) v.me = { seat, side: me.side, mine: pending(S).includes(seat) }; return v;
  }
  const time = ev => !ev ? 0 : ev.do === 'go' ? 1000 : ev.do === 'fire' ? 950 + (ev.shots.length - 1) * 420 + (ev.shots.some(s => s.sunk !== null) ? 1100 : 250) : 0;
  return { create, addPlayer, start, act, think, view, pending, time, cells, valid, random, ruta, LEN, NAMN, max: 4, keep: ['mode'] };
})();
if (typeof module !== 'undefined') module.exports = Skepp;
