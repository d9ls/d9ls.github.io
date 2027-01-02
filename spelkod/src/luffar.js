// Luffarschack: fem i rad på rutat papper, eller tre i rad på nio rutor
const Luffar = (B => {
  const RIKT = [[1, 0], [0, 1], [1, 1], [1, -1]], antal = S => S.liten ? 3 : 15, mål = S => S.liten ? 3 : 5;
  // Raden genom i för den som ligger där, åt alla håll
  function rad(b, n, i, behov) { const x = i % n, y = i / n | 0, s = b[i]; let ut = []; for (const [dx, dy] of RIKT) { const L = [i]; for (const t of [1, -1]) for (let k = 1; ; k++) { const X = x + dx * k * t, Y = y + dy * k * t; if (X < 0 || Y < 0 || X >= n || Y >= n || b[Y * n + X] !== s) break; L.push(Y * n + X); } if (L.length >= behov && L.length > ut.length) ut = L.sort((a, c) => a - c); } return ut; }
  function start(S) { if (S.players.length !== 2) return false; S.n = antal(S); S.b = Array(S.n * S.n).fill(null); B.börja(S); return B.mark(S, { do: 'start' }); }
  function act(S, seat, a) {
    if (S.phase !== 'play' || seat !== S.turn || a?.do !== 'sätt' || !B.hel(a.i, 0, S.b.length - 1) || S.b[a.i] !== null) return false;
    S.b[a.i] = seat; S.drag++; const r = rad(S.b, S.n, a.i, mål(S)); if (r.length) B.vinn(S, seat); else if (S.drag === S.b.length) B.vinn(S, null); else S.turn = B.nästa(S); return B.mark(S, { do: 'sätt', seat, i: a.i, rad: r });
  }
  // Värderar en ruta: hur långa öppna rader den ger mig, och hur mycket den stoppar
  const VIKT = [0, 1, 12, 130, 1500, 100000];
  function värde(b, n, i, s, m) { const x = i % n, y = i / n | 0; let sum = 0; for (const [dx, dy] of RIKT) for (let k = -m + 1; k <= 0; k++) { let egna = 1, ok = true, kant = 0; for (let j = 0; j < m; j++) { const X = x + dx * (k + j), Y = y + dy * (k + j); if (X < 0 || Y < 0 || X >= n || Y >= n) { ok = false; break; } const q = b[Y * n + X]; if (k + j === 0) continue; if (q === s) { egna++; } else if (q !== null) { ok = false; break; } else kant++; } if (ok) sum += VIKT[m === 3 ? [0, 1, 4, 5][egna] : egna]; } return sum; }
  function think(S, seat) {
    const { b, n } = S, m = mål(S), du = S.players.find(p => p.seat !== seat).seat, tom = b.map((q, i) => q === null ? i : -1).filter(i => i >= 0); if (tom.length === b.length) return { do: 'sätt', i: (b.length - 1) / 2 }; if (S.liten && Math.random() < .18) return { do: 'sätt', i: tom[B.rnd(tom.length)] }; // en perfekt spelare vore bara tråkig
    const c = (n - 1) / 2, L = tom.filter(i => n === 3 || RIKT.some(([dx, dy]) => [-2, -1, 1, 2].some(k => { const X = i % n + dx * k, Y = (i / n | 0) + dy * k; return X >= 0 && Y >= 0 && X < n && Y < n && b[Y * n + X] !== null; }))).map(i => [värde(b, n, i, seat, m) * 1.15 + värde(b, n, i, du, m) - (Math.abs(i % n - c) + Math.abs((i / n | 0) - c)) * .15 + Math.random() * (m === 3 ? 3 : 1.5), i]).sort((a, d) => d[0] - a[0]);
    return { do: 'sätt', i: L[L.length > 1 && m === 5 && L[0][0] < 400 && Math.random() < .15 ? 1 : 0][1] };
  }
  const view = (S, seat = null) => B.view(S, seat, { n: S.n, b: S.b, liten: S.liten });
  const giltig = v => { if (!B.giltig(v)) return false; if (!v.started) return true; const T = v.players.map(p => p.seat), e = v.ev; return [3, 15].includes(v.n) && Array.isArray(v.b) && v.b.length === v.n * v.n && v.b.every(x => x === null || T.includes(x)) && (e === null || e.do === 'start' || (e.do === 'sätt' && T.includes(e.seat) && B.hel(e.i, 0, v.b.length - 1) && B.lista(e.rad, 20, 0, v.b.length - 1))); };
  return { ...B, start, act, think, view, giltig, rad, time: e => e?.do === 'sätt' ? 450 : 300, keep: ['liten', 'först'] };
})((typeof require === 'function' ? require('./grund.js') : Grund)(2, { liten: false, n: 15, b: null }));
if (typeof module !== 'undefined') module.exports = Luffar;
