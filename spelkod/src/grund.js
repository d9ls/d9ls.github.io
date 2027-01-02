// Gemensam grund för de nyare spelens regler: platser, turer, vyer och kontroll av det som kommer från värden
const Grund = (max, extra = {}) => {
  const ORDER = [0, 2, 1, 3, 4, 5], rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const create = () => ({ started: false, players: [], turn: null, phase: 'lobby', winner: null, drag: 0, seq: 0, ev: null, först: null, ...structuredClone(extra) });
  const P = (S, seat) => S.players.find(p => p.seat === seat), mark = (S, ev) => { S.seq++; S.ev = { ...ev, seq: S.seq }; return true; };
  function addPlayer(S, { name, token = null, bot = false, vinster = 0 }) { if (S.started || S.players.length >= max) return null; const p = { seat: ORDER.find(s => !S.players.some(q => q.seat === s)), name, token, bot, auto: false, online: !bot, vinster }; S.players.push(p); return p; }
  const nästa = (S, seat = S.turn) => S.players[(S.players.indexOf(P(S, seat)) + 1) % S.players.length].seat;
  // Nästa spelare får börja nästa parti
  const börja = S => { S.först = S.först === null || !P(S, S.först) ? S.players[rnd(S.players.length)].seat : nästa(S, S.först); Object.assign(S, { started: true, phase: 'play', winner: null, drag: 0, turn: S.först }); };
  const vinn = (S, seat) => { S.phase = 'over'; S.winner = seat; S.turn = null; if (seat !== null) P(S, seat).vinster++; };
  const pending = S => S.phase === 'play' ? [S.turn] : [];
  const view = (S, seat, mer = {}, sp = () => ({})) => { const v = { started: S.started, phase: S.phase, turn: S.turn, winner: S.winner, drag: S.drag, seq: S.seq, ev: S.ev, ...mer, players: S.players.map(p => ({ seat: p.seat, name: p.name, bot: p.bot, auto: p.auto, online: p.online, vinster: p.vinster, ...sp(p) })) }; if (P(S, seat)) v.me = { seat, mine: pending(S).includes(seat) }; return v; };
  const hel = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, lista = (L, n, a, b) => Array.isArray(L) && L.length <= n && L.every(x => hel(x, a, b));
  function giltig(v) { // mobilen litar inte på värden
    if (!v || typeof v !== 'object' || !Array.isArray(v.players) || v.players.length > max || !['lobby', 'play', 'over'].includes(v.phase) || !hel(v.seq, 0, 1e9) || !hel(v.drag, 0, 1e9)) return false;
    const T = v.players.map(p => p?.seat), med = s => T.includes(s); if (!T.every(s => hel(s, 0, 5)) || new Set(T).size !== T.length || !v.players.every(p => typeof p.name === 'string' && p.name.length < 40 && hel(p.vinster, 0, 1e6))) return false;
    if (!med(v.me?.seat) || (v.turn !== null && !med(v.turn)) || (v.winner !== null && !med(v.winner)) || (v.phase === 'play' && v.turn === null)) return false; const e = v.ev;
    return e === null || (!!e && typeof e === 'object' && hel(e.seq, 0, 1e9) && typeof e.do === 'string' && (e.seat === undefined || med(e.seat)));
  }
  return { create, addPlayer, P, mark, nästa, börja, vinn, pending, view, giltig, hel, lista, rnd, max };
};
if (typeof module !== 'undefined') module.exports = Grund;
