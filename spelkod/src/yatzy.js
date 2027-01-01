// Reglerna för Yatzy, utan skärm och nätverk. Körs bara hos värden.
const Yatzy = (() => {
  const ORDER = [0, 2, 1, 3, 4], die = () => 1 + crypto.getRandomValues(new Uint32Array(1))[0] % 6, sum = d => d.reduce((a, b) => a + b, 0);
  const KAT = ['Ettor', 'Tvåor', 'Treor', 'Fyror', 'Femmor', 'Sexor', 'Par', 'Två par', 'Tretal', 'Fyrtal', 'Liten stege', 'Stor stege', 'Kåk', 'Chans', 'Yatzy'];
  function score(k, d) {
    const n = [0, 0, 0, 0, 0, 0, 0]; d.forEach(x => n[x]++); const top = (m, not = 0) => { for (let i = 6; i; i--) if (n[i] >= m && i !== not) return i; return 0; };
    if (k < 6) return n[k + 1] * (k + 1);
    if (k === 6) return top(2) * 2;
    if (k === 7) { const a = top(2), b = top(2, a); return a && b ? (a + b) * 2 : 0; }
    if (k === 8) return top(3) * 3;
    if (k === 9) return top(4) * 4;
    if (k === 10) return [1, 2, 3, 4, 5].every(i => n[i]) ? 15 : 0;
    if (k === 11) return [2, 3, 4, 5, 6].every(i => n[i]) ? 20 : 0;
    if (k === 12) { const a = top(3), b = top(2, a); return a && b ? a * 3 + b * 2 : 0; }
    return k === 13 ? sum(d) : top(5) ? 50 : 0;
  }
  const upper = p => p.sheet.slice(0, 6).reduce((a, b) => a + (b || 0), 0), bonus = p => upper(p) >= 63 ? 50 : 0, total = p => p.sheet.reduce((a, b) => a + (b || 0), 0) + bonus(p);
  const create = () => ({ started: false, sim: false, players: [], turn: null, r: 0, phase: 'lobby', winner: null, seq: 0, ev: null });
  const fresh = p => Object.assign(p, { dice: [1, 1, 1, 1, 1], held: [false, false, false, false, false], rolls: 0, done: false });
  function addPlayer(S, { name, token = null, bot = false }) { if (S.started || S.players.length >= 5) return null; const pl = fresh({ seat: ORDER.find(s => !S.players.some(p => p.seat === s)), name, token, bot, auto: false, online: !bot, sheet: Array(15).fill(null) }); S.players.push(pl); return pl; }
  const P = (S, seat) => S.players.find(p => p.seat === seat), mark = (S, ev) => { S.seq++; S.ev = { ...ev, seq: S.seq }; return true; };
  function start(S) { if (S.players.length < 2) return false; S.players.forEach(p => { fresh(p); p.sheet = Array(15).fill(null); }); Object.assign(S, { started: true, phase: 'play', r: 0, winner: null, first: die() % S.players.length }); S.turn = S.sim ? null : S.players[S.first].seat; return mark(S, { do: 'start' }); }
  const pending = S => S.phase !== 'play' ? [] : S.sim ? S.players.filter(p => !p.done).map(p => p.seat) : [S.turn];
  const okHold = h => Array.isArray(h) && h.length === 5 && h.every(x => typeof x === 'boolean');
  function act(S, seat, a) {
    const p = P(S, seat); if (!p || !a || !pending(S).includes(seat)) return false;
    if (a.do === 'hold') { if (!okHold(a.h) || p.rolls < 1 || p.rolls > 2) return false; p.held = a.h.slice(); return mark(S, { do: 'hold', seat }); }
    if (a.do === 'roll') {
      if (p.rolls > 2 || a.n !== p.rolls) return false; // a.n skyddar mot dubbeltryck
      if (p.rolls && okHold(a.h)) p.held = a.h.slice(); if (!p.rolls) p.held.fill(false); if (p.held.every(Boolean)) return false;
      const rolled = p.held.map(h => !h); p.dice = p.dice.map((d, i) => rolled[i] ? die() : d); p.rolls++; if (p.rolls === 3) p.held.fill(false); return mark(S, { do: 'roll', seat, rolled, yatzy: score(14, p.dice) > 0 && p.sheet[14] === null });
    }
    if (a.do === 'score') {
      if (!p.rolls || !Number.isInteger(a.k) || a.k < 0 || a.k > 14 || p.sheet[a.k] !== null) return false;
      const had = bonus(p), v = score(a.k, p.dice), dice = p.dice.slice(); p.sheet[a.k] = v; p.done = true; const ev = { do: 'score', seat, k: a.k, v, dice, bonus: !had && bonus(p) > 0 };
      if (S.sim) { if (S.players.every(q => q.done)) { S.r++; S.players.forEach(fresh); } }
      else { fresh(p); const i = S.players.indexOf(p), j = (i + 1) % S.players.length; S.turn = S.players[j].seat; if (j === S.first) S.r++; }
      if (S.r > 14) { S.phase = 'over'; S.turn = null; const m = Math.max(...S.players.map(total)); S.winner = S.players.filter(q => total(q) === m).map(q => q.seat); }
      return mark(S, ev);
    }
    return false;
  }
  // Datorspelaren provar alla sätt att spara tärningar och väljer det som brukar ge mest
  const PAR = [1.9, 4.8, 8.2, 11.8, 15.4, 19.2, 10, 15, 13, 7, 6, 8, 12, 22, 9];
  function value(p, d) { let b = -99; for (let k = 0; k < 15; k++) if (p.sheet[k] === null) { const s = score(k, d); b = Math.max(b, s - PAR[k] + (k < 6 && s >= 3 * (k + 1) ? 3 + (k > 2 ? 1.5 : 0) : 0)); } return b; }
  function think(S, seat) {
    const p = P(S, seat); if (!p.rolls) return { do: 'roll', n: 0 };
    if (p.rolls < 3) {
      const R = () => 1 + Math.random() * 6 | 0; let best = { v: value(p, p.dice), m: 31 }; const two = p.rolls === 1;
      for (let m = 0; m < 31; m++) { let t = 0; for (let i = 0; i < 90; i++) { const d = p.dice.map((x, j) => m >> j & 1 ? x : R()); let v = value(p, d); if (two) { const c = [0, 0, 0, 0, 0, 0, 0]; d.forEach(x => c[x]++); const top = c.indexOf(Math.max(...c)); v = Math.max(v, value(p, d.map(x => x === top ? x : R()))); } t += v; } t /= 90; if (t > best.v + .2) best = { v: t, m }; }
      if (best.m !== 31) { const h = p.dice.map((_, j) => !!(best.m >> j & 1)); return h.some((x, j) => x !== p.held[j]) ? { do: 'hold', h } : { do: 'roll', n: p.rolls, h }; }
    }
    let k = -1, b = -99; for (let i = 0; i < 15; i++) if (p.sheet[i] === null) { const s = score(i, p.dice), v = s - PAR[i] + (i < 6 && s >= 3 * (i + 1) ? 4 : 0); if (v > b) { b = v; k = i; } } return { do: 'score', k };
  }
  function view(S, seat = null) { const v = { started: S.started, sim: S.sim, phase: S.phase, r: S.r, turn: S.turn, winner: S.winner, seq: S.seq, ev: S.ev, players: S.players.map(p => ({ seat: p.seat, name: p.name, bot: p.bot, auto: p.auto, online: p.online, dice: p.dice, held: p.held, rolls: p.rolls, done: p.done, sheet: p.sheet, upper: upper(p), bonus: bonus(p), total: total(p) })) }; if (P(S, seat)) v.me = { seat, mine: pending(S).includes(seat) }; return v; }
  const time = ev => !ev ? 0 : ev.do === 'roll' ? 1000 + (ev.yatzy ? 1000 : 0) : ev.do === 'score' ? 900 : ev.do === 'start' ? 600 : 0;
  return { create, addPlayer, start, act, think, view, pending, time, score, KAT, max: 5, keep: ['sim'] };
})();
if (typeof module !== 'undefined') module.exports = Yatzy;
