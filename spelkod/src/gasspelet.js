// Reglerna för Gåsspelet, utan skärm och nätverk. Körs bara hos värden.
const Gas = (() => {
  const ORDER = [0, 2, 1, 3, 4], MAL = 63, GASS = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59];
  const RUTA = { 6: 'bron', 19: 'värdshuset', 26: 'tärningarna', 31: 'brunnen', 42: 'labyrinten', 52: 'fängelset', 53: 'tärningarna', 58: 'döden' };
  const die = () => 1 + crypto.getRandomValues(new Uint32Array(1))[0] % 6, STEG = 170, VILA = 750;
  const create = () => ({ started: false, gammal: false, players: [], turn: null, kast: 0, phase: 'lobby', winner: null, seq: 0, ev: null });
  const fresh = p => Object.assign(p, { pos: 0, vila: 0, fast: false, vänt: 0 });
  function addPlayer(S, { name, token = null, bot = false }) { if (S.started || S.players.length >= 5) return null; const p = fresh({ seat: ORDER.find(s => !S.players.some(q => q.seat === s)), name, token, bot, auto: false, online: !bot }); S.players.push(p); return p; }
  const P = (S, seat) => S.players.find(p => p.seat === seat), mark = (S, ev) => { S.seq++; S.ev = { ...ev, seq: S.seq }; return true; };
  function start(S) { if (S.players.length < 2) return false; S.players.forEach(fresh); Object.assign(S, { started: true, phase: 'play', winner: null, kast: 0 }); S.turn = S.players[crypto.getRandomValues(new Uint32Array(1))[0] % S.players.length].seat; return mark(S, { do: 'start' }); }
  // Vägen för ett kast: en lista med sträckor, så att skärmen kan visa varje händelse för sig
  function väg(från, [a, b]) {
    const n = a + b, L = []; let pos = från, dir = 1;
    if (!från && n === 9) { const till = a === 3 || b === 3 ? 26 : 53; return [{ t: 'nio', till }]; }
    for (let k = 0, t = 'gå'; k < 20; k++, t = 'gås') {
      let till = pos + dir * n;
      if (till > MAL) { L.push({ t, till: MAL }); till = 2 * MAL - till; dir = -1; L.push({ t: 'studs', till }); } else L.push({ t, till: Math.max(0, till) });
      pos = L[L.length - 1].till; if (!GASS.includes(pos)) break;
    }
    if (pos === 6) L.push({ t: 'bro', till: 12 }); if (pos === 42) L.push({ t: 'vilse', till: 39 }); if (pos === 58) L.push({ t: 'död', till: 0 }); return L;
  }
  function nästa(S) { // hoppar över dem som vilar eller sitter fast, och berättar vilka
    const hopp = []; let i = S.players.indexOf(P(S, S.turn));
    for (let g = 0; g < 400; g++) {
      const p = S.players[i = (i + 1) % S.players.length];
      if (p.vila) { p.vila--; hopp.push({ seat: p.seat, var: 19 }); continue; }
      if (p.fast) {
        const alla = S.players.every(q => q.fast), längst = Math.max(...S.players.map(q => q.vänt)); p.vänt++;
        if (S.gammal ? alla && p.vänt > längst : p.vänt > 3) { p.fast = false; p.vänt = 0; hopp.push({ seat: p.seat, var: p.pos, fri: true }); } else { hopp.push({ seat: p.seat, var: p.pos }); continue; }
      }
      S.turn = p.seat; return hopp.slice(-8);
    }
  }
  function kasta(S, seat, d) {
    const p = P(S, seat), från = p.pos, steg = väg(från, d); p.pos = steg[steg.length - 1].till; S.kast++;
    const q = p.pos && p.pos < MAL && S.players.find(o => o !== p && o.pos === p.pos), ev = { do: 'kast', seat, d, från, steg, byt: null, hopp: [] };
    if (q) { ev.byt = { seat: q.seat, till: från }; q.pos = från; q.fast = false; q.vila = 0; q.vänt = 0; }
    if (p.pos === 19) p.vila = 1; if (p.pos === 31 || p.pos === 52) { p.fast = true; p.vänt = 0; }
    if (p.pos === MAL) { S.phase = 'over'; S.winner = seat; S.turn = null; } else ev.hopp = nästa(S);
    return mark(S, ev);
  }
  function act(S, seat, a) { if (S.phase !== 'play' || seat !== S.turn || !a || a.do !== 'kast' || a.n !== S.kast) return false; return kasta(S, seat, [die(), die()]); } // a.n skyddar mot dubbeltryck
  const view = (S, seat = null) => { const v = { started: S.started, gammal: S.gammal, phase: S.phase, kast: S.kast, turn: S.turn, winner: S.winner, seq: S.seq, ev: S.ev, players: S.players.map(({ seat, name, bot, auto, online, pos, vila, fast }) => ({ seat, name, bot, auto, online, pos, vila, fast })) }; if (P(S, seat)) v.me = { seat, mine: S.phase === 'play' && S.turn === seat }; return v; };
  // Mobilen litar inte på värden: bara vyer med rätt sorts värden släpps igenom
  function giltig(v) {
    const hel = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, plats = x => hel(x, 0, 4), T = ['gå', 'gås', 'studs', 'bro', 'vilse', 'död', 'nio']; if (!v || typeof v !== 'object' || !Array.isArray(v.players) || v.players.length > 5 || !['lobby', 'play', 'over'].includes(v.phase) || !hel(v.seq, 0, 1e9) || !hel(v.kast, 0, 1e9)) return false;
    const S = v.players.map(p => p?.seat); if (!S.every(plats) || new Set(S).size !== S.length || !v.players.every(p => typeof p.name === 'string' && p.name.length < 40 && hel(p.pos, 0, MAL))) return false;
    if (!S.includes(v.me?.seat) || (v.turn !== null && !S.includes(v.turn)) || (v.winner !== null && !S.includes(v.winner))) return false; const e = v.ev; if (e === null) return true; if (!e || !hel(e.seq, 0, 1e9)) return false; if (e.do !== 'kast') return e.do === 'start';
    return S.includes(e.seat) && Array.isArray(e.d) && e.d.length === 2 && e.d.every(x => hel(x, 1, 6)) && hel(e.från, 0, MAL) && Array.isArray(e.steg) && e.steg.length > 0 && e.steg.length < 45 && e.steg.every(s => s && T.includes(s.t) && hel(s.till, 0, MAL)) && (e.byt === null || (!!e.byt && S.includes(e.byt.seat) && hel(e.byt.till, 0, MAL))) && Array.isArray(e.hopp) && e.hopp.length < 9 && e.hopp.every(h => h && S.includes(h.seat) && [19, 31, 52].includes(h.var));
  }
  const hopptid = (a, b) => Math.min(1500, Math.abs(a - b) * STEG);
  const time = ev => { if (!ev || ev.do === 'start') return ev ? 500 : 0; let t = 1150, x = ev.från; for (const s of ev.steg) { t += (['gå', 'gås', 'studs'].includes(s.t) ? hopptid(x, s.till) : 700) + (s.t === 'gå' ? 120 : VILA); x = s.till; } return t + (ev.byt ? 900 : 0) + ([19, 31, 52].includes(x) ? VILA : 0) + 250; };
  return { create, addPlayer, start, act, kasta, view, giltig, time, hopptid, väg, VILA, GASS, RUTA, MAL, think: S => ({ do: 'kast', n: S.kast }), pending: S => S.phase === 'play' ? [S.turn] : [], max: 5, keep: ['gammal'] };
})();
if (typeof module !== 'undefined') module.exports = Gas;
