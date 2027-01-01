// Spelreglerna, utan skärm och nätverk. Körs bara hos värden.
const Fia = (() => {
  const GOAL = 44, LAP = 40, MAXHAND = 5;
  const STARS = [5, 15, 25, 35];
  const ORDER = [0, 2, 1, 3];
  const CARDS = {
    omkast: { name: 'Omkast', when: 'Efter slaget', text: 'Slå om tärningen.' },
    medvind: { name: 'Medvind', when: 'Efter slaget', text: 'Gå tre steg extra.' },
    skold: { name: 'Sköld', when: 'Före slaget', text: 'Ingen kan slå hem dig före din nästa tur.' },
    falla: { name: 'Fälla', when: 'Före slaget', text: 'Göm en fälla under en egen pjäs. Nästa motståndare som landar där åker hem.' },
  };
  const KEYS = Object.keys(CARDS);
  const rnd = n => Math.floor(Math.random() * n);
  const create = () => ({ started: false, cards: true, size: 2, players: [], turn: 0, phase: 'lobby', die: 0, bonus: 0, carded: false, sixes: 0, traps: [], log: [], winner: null, seq: 0 });
  const abs = (pl, p) => (pl.seat * 10 + p) % LAP;
  const log = (S, text, seat = null) => { S.log.push({ text, seat }); if (S.log.length > 40) S.log.shift(); };

  function addPlayer(S, { name, token = null, bot = false }) {
    if (S.started || S.players.length >= 4) return null;
    const seat = ORDER.find(s => !S.players.some(p => p.seat === s));
    const pl = { seat, name, token, bot, auto: false, online: !bot, hand: [], pos: [], shield: false };
    S.players.push(pl); S.players.sort((a, b) => a.seat - b.seat);
    return pl;
  }
  function start(S) {
    if (S.players.length < 2) return false;
    Object.assign(S, { started: true, turn: rnd(S.players.length), phase: 'roll', die: 0, bonus: 0, carded: false, sixes: 0, traps: [], log: [], winner: null, ev: null });
    for (const p of S.players) {
      p.pos = Array.from({ length: S.size }, (_, i) => (S.cards && !i ? 0 : -1)); // Klassiskt: alla börjar i boet
      p.hand = []; p.shield = false;
      if (S.cards) for (let i = 0; i < 3; i++) p.hand.push(KEYS[rnd(4)]);
    }
    log(S, `${cur(S).name} börjar.`, cur(S).seat);
    S.seq++; return true;
  }
  const cur = S => S.players[S.turn];

  function at(S, sq, notSeat) {
    const r = [];
    for (const p of S.players) if (p.seat !== notSeat) p.pos.forEach((v, k) => { if (v >= 0 && v < LAP && abs(p, v) === sq) r.push({ p, k }); });
    return r;
  }
  function moves(S, bonus = S.bonus) {
    if (S.phase !== 'move') return [];
    const me = cur(S), out = []; let ute = false;
    me.pos.forEach((v, k) => {
      if (v === GOAL) return;
      let to, k2 = null;
      if (v < 0) {
        if (ute || (S.die !== 1 && S.die !== 6)) return;
        ute = true; to = 0;
        // Klassiskt: en sexa får ta ut två pjäser
        if (!S.cards && S.die === 6) { const n = me.pos.indexOf(-1, k + 1); if (n > 0) k2 = n; }
      } else to = v + S.die + bonus;
      if (to > GOAL || (to < GOAL && me.pos.includes(to) && (S.cards || to > 0))) return;
      if (!S.cards && v >= 0 && me.pos.some(o => o > v && o < to)) return; // inte förbi egna
      let hits = [];
      if (to < LAP) { hits = at(S, abs(me, to), me.seat); if (hits.some(h => h.p.shield)) return; }
      out.push({ k, k2, from: v, to, hit: hits.map(h => h.p.name), star: S.cards && to < LAP && STARS.includes(abs(me, to)) });
    });
    return out;
  }
  function trapSpots(S) {
    const me = cur(S);
    return me.pos.map((v, k) => ({ v, k })).filter(({ v }) => v >= 0 && v < LAP && !S.traps.some(t => t.owner === me.seat && t.sq === abs(me, v))).map(x => x.k);
  }
  function usable(S, c) {
    if (S.carded || !cur(S).hand.includes(c)) return false;
    if (c === 'skold') return S.phase === 'roll';
    if (c === 'falla') return S.phase === 'roll' && trapSpots(S).length > 0;
    if (c === 'omkast') return S.phase === 'move';
    return S.phase === 'move' && S.bonus === 0 && moves(S, 3).some(m => m.from >= 0);
  }
  const stuck = S => S.phase === 'move' && !moves(S).length && !cur(S).hand.some(c => usable(S, c));

  function draw(S, pl, why) {
    if (!S.cards) return;
    if (pl.hand.length >= MAXHAND) return log(S, `${pl.name} ${why}, men handen är full.`, pl.seat);
    pl.hand.push(KEYS[rnd(4)]); log(S, `${pl.name} ${why} och drar ett kort.`, pl.seat);
  }
  const sexa = S => S.die === 6 && (!S.cards || ++S.sixes < 3);
  function next(S, again) {
    Object.assign(S, { phase: 'roll', bonus: 0, carded: false });
    if (again) return log(S, `${cur(S).name} slog en sexa och får slå igen.`, cur(S).seat);
    S.sixes = 0; S.turn = (S.turn + 1) % S.players.length; cur(S).shield = false;
  }
  // Returnerar true om draget var tillåtet
  function act(S, seat, a, die = 1 + crypto.getRandomValues(new Uint32Array(1))[0] % 6) {
    if (!S.started || S.winner !== null || !a) return false;
    const me = cur(S);
    if (me.seat !== seat) return false;
    let ev = { do: a.do, seat };
    if (a.do === 'roll') {
      if (S.phase !== 'roll') return false;
      S.die = die; ev.die = die; S.phase = 'move'; log(S, `${me.name} slog ${die}.`, seat);
    } else if (a.do === 'pass') {
      if (S.phase !== 'move' || moves(S).length) return false;
      log(S, `${me.name} kan inte flytta.`, seat);
      next(S, sexa(S));
    } else if (a.do === 'card') {
      if (!usable(S, a.c)) return false;
      if (a.c === 'falla') {
        if (!trapSpots(S).includes(a.k)) return false;
        S.traps.push({ owner: seat, sq: abs(me, me.pos[a.k]) }); log(S, `${me.name} gömde en fälla någonstans.`, seat);
      }
      ev.c = a.c; // var en fälla göms avslöjas inte
      me.hand.splice(me.hand.indexOf(a.c), 1); S.carded = true;
      if (a.c === 'skold') { me.shield = true; log(S, `${me.name} höjde skölden.`, seat); }
      if (a.c === 'medvind') { S.bonus = 3; log(S, `${me.name} fick medvind: tre steg extra.`, seat); }
      if (a.c === 'omkast') { S.die = die; ev.die = die; log(S, `${me.name} slog om och fick ${die}.`, seat); }
    } else if (a.do === 'move') {
      const m = moves(S).find(m => m.k === a.k);
      if (!m) return false;
      ev = { ...ev, k: m.k, k2: m.k2, from: m.from, to: m.to, hits: [], trap: null };
      me.pos[m.k] = m.to; if (m.k2 !== null) me.pos[m.k2] = m.to;
      if (m.from < 0) log(S, `${me.name} tog ut ${m.k2 !== null ? 'två pjäser' : 'en pjäs'}.`, seat);
      if (m.to === GOAL) log(S, `${me.name} fick en pjäs i mål!`, seat);
      if (m.to < LAP) {
        const sq = abs(me, m.to);
        for (const h of at(S, sq, seat)) { h.p.pos[h.k] = -1; ev.hits.push({ seat: h.p.seat, k: h.k }); log(S, `${me.name} slog hem ${h.p.name}.`, seat); draw(S, me, 'får belöning'); }
        const t = S.traps.findIndex(t => t.sq === sq && t.owner !== seat);
        if (t >= 0) {
          const o = S.players.find(p => p.seat === S.traps[t].owner);
          ev.trap = o.seat; S.traps.splice(t, 1); me.pos[m.k] = -1; log(S, `${me.name} gick i fällan som ${o.name} gömt!`, o.seat);
        } else if (STARS.includes(sq)) draw(S, me, 'landar på en stjärna');
      }
      if (me.pos.every(v => v === GOAL)) { S.winner = seat; S.phase = 'over'; log(S, `${me.name} vann!`, seat); }
      else next(S, sexa(S));
    } else return false;
    S.seq++; S.ev = { ...ev, seq: S.seq }; return true;
  }
  // Datorspelaren
  function think(S) {
    const me = cur(S);
    if (S.phase === 'roll') {
      if (usable(S, 'falla') && Math.random() < .35) { const t = trapSpots(S); return { do: 'card', c: 'falla', k: t[rnd(t.length)] }; }
      if (usable(S, 'skold') && me.pos.some(v => v > 15 && v < LAP) && Math.random() < .5) return { do: 'card', c: 'skold' };
      return { do: 'roll' };
    }
    const score = m => (m.hit.length ? 100 : 0) + (m.to === GOAL ? 80 : 0) + (m.from < 0 ? 60 : 0) + (m.star ? 30 : 0) + (m.to >= LAP ? 20 : 0) + m.to / 4;
    const best = l => l.slice().sort((a, b) => score(b) - score(a))[0];
    const m = best(moves(S));
    if (usable(S, 'medvind')) { const w = best(moves(S, 3).filter(m => m.from >= 0)); if (w && (!m || score(w) > score(m) + 25)) return { do: 'card', c: 'medvind' }; }
    if (!m) return usable(S, 'omkast') ? { do: 'card', c: 'omkast' } : { do: 'pass' };
    return { do: 'move', k: m.k };
  }
  // Det en viss spelare får veta. seat = null ger bara det offentliga.
  function view(S, seat = null) {
    const v = {
      started: S.started, cards: S.cards, size: S.size, phase: S.phase, die: S.die, bonus: S.bonus, winner: S.winner, seq: S.seq, ev: S.ev || null,
      turn: S.started ? cur(S).seat : null, log: S.log.slice(-6),
      players: S.players.map(p => ({ seat: p.seat, name: p.name, bot: p.bot, auto: p.auto, online: p.online, pos: p.pos, cards: p.hand.length, shield: p.shield })),
    };
    const me = S.players.find(p => p.seat === seat);
    if (me) {
      v.me = { seat, hand: me.hand, traps: S.traps.filter(t => t.owner === seat).map(t => t.sq) };
      if (S.started && S.winner === null && cur(S) === me) Object.assign(v.me, { moves: moves(S), usable: KEYS.filter(c => usable(S, c)), spots: S.phase === 'roll' ? trapSpots(S) : [], stuck: stuck(S) });
    }
    return v;
  }
  // Hur länge händelsen tar att spela upp, i millisekunder
  const STEP = 190;
  function time(ev) {
    if (!ev) return 0;
    if (ev.do === 'roll') return 950;
    if (ev.do === 'card') return 1300 + (ev.c === 'omkast' ? 950 : 0);
    if (ev.do !== 'move') return 0;
    return (ev.from < 0 ? 420 : (ev.to - ev.from) * STEP) + (ev.hits.length ? 620 : 0) + (ev.trap !== null ? 950 : 0) + 260;
  }
  return { time, STEP, create, addPlayer, start, act, think, view, moves, stuck, cur, CARDS, STARS, GOAL, LAP };
})();
if (typeof module !== 'undefined') module.exports = Fia;
