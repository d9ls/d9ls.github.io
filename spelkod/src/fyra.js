// Fyra i rad: sju kolumner, sex rader. Ruta = rad * 7 + kolumn, rad 0 är överst
const Fyra = (B => {
  const W = 7, H = 6, LINJER = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const X = x + dx * 3, Y = y + dy * 3; if (X >= 0 && X < W && Y >= 0 && Y < H) LINJER.push([0, 1, 2, 3].map(k => (y + dy * k) * W + x + dx * k)); }
  const GENOM = Array.from({ length: 42 }, (_, i) => LINJER.filter(l => l.includes(i)));
  const fall = (b, k) => { for (let y = H - 1; y >= 0; y--) if (b[y * W + k] === null) return y * W + k; return -1; };
  const vann = (b, i) => [...new Set(GENOM[i].filter(l => l.every(j => b[j] === b[i])).flat())].sort((a, c) => a - c);
  function start(S) { if (S.players.length !== 2) return false; S.b = Array(42).fill(null); B.börja(S); return B.mark(S, { do: 'start' }); }
  function act(S, seat, a) {
    if (S.phase !== 'play' || seat !== S.turn || a?.do !== 'släpp' || !B.hel(a.k, 0, 6) || a.n !== S.drag) return false; const i = fall(S.b, a.k); if (i < 0) return false;
    S.b[i] = seat; S.drag++; const r = vann(S.b, i); if (r.length) B.vinn(S, seat); else if (S.drag === 42) B.vinn(S, null); else S.turn = B.nästa(S); return B.mark(S, { do: 'släpp', seat, i, rad: r });
  }
  const ORD = [3, 2, 4, 1, 5, 0, 6], POÄNG = [0, 1, 6, 30];
  const ställning = (b, s) => { let t = 0; for (const l of LINJER) { let a = 0, c = 0; for (const j of l) if (b[j] === s) a++; else if (b[j] !== null) c++; if (!c) t += POÄNG[a]; else if (!a) t -= POÄNG[c]; } return t; };
  function sök(b, s, du, djup, al, be) { let bäst = -Infinity; for (const k of ORD) { const i = fall(b, k); if (i < 0) continue; b[i] = s; const v = GENOM[i].some(l => l.every(j => b[j] === s)) ? 1e5 + djup : djup ? -sök(b, du, s, djup - 1, -be, -al) : ställning(b, s); b[i] = null; if (v > bäst) bäst = v; if (v > al) al = v; if (al >= be) break; } return bäst === -Infinity ? 0 : bäst; }
  function think(S, seat) { const du = S.players.find(p => p.seat !== seat).seat, b = S.b.slice(); let L = []; for (const k of ORD) { const i = fall(b, k); if (i < 0) continue; b[i] = seat; const v = GENOM[i].some(l => l.every(j => b[j] === seat)) ? 1e6 : -sök(b, du, seat, 4, -Infinity, Infinity); b[i] = null; L.push([v + Math.random() * 5, k]); } L.sort((a, c) => c[0] - a[0]); return { do: 'släpp', k: L[0][1], n: S.drag }; }
  const view = (S, seat = null) => B.view(S, seat, { b: S.b });
  const giltig = v => { if (!B.giltig(v)) return false; if (!v.started) return true; const T = v.players.map(p => p.seat), e = v.ev; return Array.isArray(v.b) && v.b.length === 42 && v.b.every(x => x === null || T.includes(x)) && (e === null || e.do === 'start' || (e.do === 'släpp' && T.includes(e.seat) && B.hel(e.i, 0, 41) && B.lista(e.rad, 20, 0, 41))); };
  return { ...B, start, act, think, view, giltig, fall, time: e => e?.do === 'släpp' ? 750 : 300, keep: ['först'] };
})((typeof require === 'function' ? require('./grund.js') : Grund)(2, { b: null }));
if (typeof module !== 'undefined') module.exports = Fyra;
