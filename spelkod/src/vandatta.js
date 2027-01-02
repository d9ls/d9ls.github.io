// Vändåtta. Kort 0 till 51: färg = c / 13, valör = c % 13 (0 är tvåan, 6 är åttan, 12 är esset)
const Vandatta = (B => {
  const rank = c => c % 13, färg = c => c / 13 | 0, ÅTTA = 6, ESS = 12, poäng = c => rank(c) === ÅTTA ? 10 : rank(c) === ESS ? 5 : 1, sort = h => h.sort((a, b) => färg(a) - färg(b) || rank(a) - rank(b));
  const blanda = d => { for (let i = d.length - 1; i > 0; i--) { const j = B.rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; }, topp = S => S.pile[S.pile.length - 1];
  const addPlayer = (S, p) => { const q = B.addPlayer(S, p); if (q) Object.assign(q, { hand: [], poäng: 0, fick: 0 }); return q; };
  function start(S) {
    if (S.players.length < 2) return false; const d = blanda([...Array(52).keys()]); for (const p of S.players) { p.hand = sort(d.splice(0, 7)); p.fick = 0; } while (rank(d[d.length - 1]) === ÅTTA) blanda(d);
    Object.assign(S, { stock: d, pile: [d.pop()], krav: null, dragna: 0, pass: 0 }); B.börja(S); if (S.alla && rank(topp(S)) === ESS) for (const p of S.players) ta(S, p, 1); return B.mark(S, { do: 'deal' });
  }
  function fyll(S) { if (!S.stock.length && S.pile.length > 1) { const t = S.pile.pop(); S.stock = blanda(S.pile); S.pile = [t]; } return S.stock.length; }
  function ta(S, p, n) { let k = 0; while (k < n && fyll(S)) { p.hand.push(S.stock.pop()); k++; } sort(p.hand); return k; }
  // Går kortet att lägga först i en omgång? Med alla regler: inget specialkort på en åtta, ess bara i färg, och aldrig specialkort sist
  function passar(S, p, c) { const t = topp(S), r = rank(c); if (S.alla && (r === ÅTTA || r === ESS) && (S.krav !== null || p.hand.length === 1)) return false; if (r === ÅTTA) return true; if (S.krav !== null) return färg(c) === S.krav; return färg(c) === färg(t) || (r === rank(t) && !(S.alla && r === ESS)); }
  const ok = (S, p) => p.hand.filter(c => passar(S, p, c)), kanDra = S => S.dragna < 3 && (S.stock.length > 0 || S.pile.length > 1), kanPassa = S => S.dragna >= 3 || (!S.stock.length && S.pile.length < 2);
  function slut(S, seat) { for (const p of S.players) { p.fick = p.hand.reduce((s, c) => s + poäng(c), 0); p.poäng += p.fick; } B.vinn(S, seat); }
  const vidare = S => { S.turn = B.nästa(S); S.dragna = 0; };
  function act(S, seat, a) {
    const p = B.P(S, seat); if (S.phase !== 'play' || seat !== S.turn || !a) return false;
    if (a.do === 'dra') { if (a.n !== S.dragna || !kanDra(S)) return false; ta(S, p, 1); S.dragna++; S.pass = 0; return B.mark(S, { do: 'dra', seat, n: S.dragna }); }
    if (a.do === 'pass') { if (!kanPassa(S)) return false; S.pass++; if (S.pass >= S.players.length && !S.stock.length) { const m = S.players.map(q => q.hand.reduce((s, c) => s + poäng(c), 0)); slut(S, S.players[m.indexOf(Math.min(...m))].seat); } else vidare(S); return B.mark(S, { do: 'pass', seat }); }
    if (a.do !== 'lägg') return false; const C = a.c; if (!Array.isArray(C) || !C.length || C.length > 4 || new Set(C).size !== C.length || !C.every(c => p.hand.includes(c)) || !C.every(c => rank(c) === rank(C[0])) || !passar(S, p, C[0])) return false;
    const r = rank(C[0]), sär = r === ÅTTA || (S.alla && r === ESS); if (sär && C.length > 1) return false; if (r === ÅTTA && !B.hel(a.färg, 0, 3)) return false;
    p.hand = p.hand.filter(c => !C.includes(c)); S.pile.push(...C); S.krav = r === ÅTTA ? a.färg : null; S.pass = 0; S.drag++; const ev = { do: 'lägg', seat, cards: C.slice(), krav: S.krav, ess: false, straff: 0, sista: false };
    if (!p.hand.length) slut(S, seat); else { if (S.alla && r === ESS) { ev.ess = true; for (const q of S.players) if (q !== p) ta(S, q, 1); } if (S.alla && p.hand.length === 1) { if (a.säg === true) ev.sista = true; else ev.straff = ta(S, p, 3); } vidare(S); }
    return B.mark(S, ev);
  }
  function think(S, seat) {
    const p = B.P(S, seat), L = ok(S, p); if (!L.length) return kanDra(S) ? { do: 'dra', n: S.dragna } : { do: 'pass' };
    const n = Array(4).fill(0); for (const c of p.hand) if (rank(c) !== ÅTTA) n[färg(c)]++; const vanliga = L.filter(c => rank(c) !== ÅTTA), val = vanliga.map(c => { const r = rank(c), sär = S.alla && r === ESS, M = sär ? [] : p.hand.filter(x => x !== c && rank(x) === r).sort((a, b) => n[färg(a)] - n[färg(b)]); return [c, ...M]; }).sort((a, b) => b.length - a.length || n[färg(b[b.length - 1])] - n[färg(a[a.length - 1])] + Math.random() - .5)[0];
    if (val) return { do: 'lägg', c: val, säg: true }; return { do: 'lägg', c: [L[0]], färg: n.indexOf(Math.max(...n)), säg: true };
  }
  const view = (S, seat = null) => { const v = B.view(S, seat, { alla: S.alla, pile: (S.pile || []).slice(-4), high: (S.pile || []).length, stock: (S.stock || []).length, krav: S.krav, dragna: S.dragna }, p => ({ hand: p.hand.length, poäng: p.poäng, fick: p.fick })); if (v.me) { const p = B.P(S, seat), min = v.me.mine; Object.assign(v.me, { hand: p.hand, ok: min ? ok(S, p) : [], dra: min && kanDra(S), pass: min && kanPassa(S) }); } return v; };
  const giltig = v => { const kort = (L, n) => B.lista(L, n, 0, 51) && new Set(L).size === L.length; if (!B.giltig(v) || !v.players.every(p => B.hel(p.hand, 0, 52) && B.hel(p.poäng, 0, 1e6) && B.hel(p.fick, 0, 999)) || !kort(v.me.hand, 52) || !kort(v.me.ok, 52)) return false; if (!v.started) return true; const e = v.ev; return kort(v.pile, 4) && v.pile.length > 0 && B.hel(v.high, 1, 52) && B.hel(v.stock, 0, 52) && (v.krav === null || B.hel(v.krav, 0, 3)) && B.hel(v.dragna, 0, 3) && (e === null || e.do === 'deal' || (['dra', 'pass'].includes(e.do) && B.hel(e.seat, 0, 5)) || (e.do === 'lägg' && B.hel(e.seat, 0, 5) && kort(e.cards, 4) && e.cards.length > 0 && (e.krav === null || B.hel(e.krav, 0, 3)) && B.hel(e.straff, 0, 3))); };
  return { ...B, addPlayer, start, act, think, view, giltig, rank, färg, ÅTTA, ESS, time: e => !e ? 0 : e.do === 'deal' ? 1300 : e.do === 'lägg' ? 650 + (e.krav !== null ? 700 : 0) + (e.ess || e.straff ? 800 : 0) + (e.sista ? 500 : 0) : 380, keep: ['alla', 'först'] };
})((typeof require === 'function' ? require('./grund.js') : Grund)(5, { alla: false }));
if (typeof module !== 'undefined') module.exports = Vandatta;
