const F = require('../src/engine.js');
for (const kort of [true,false]) for (const n of [2, 3, 4]) for (const size of [2, 4]) {
  let turns = 0, max = 0, cards = {}, traps = 0, hits = 0, G = 400, wins = {};
  for (let g = 0; g < G; g++) {
    const S = F.create(); S.size = size; S.cards = kort;
    for (let i = 0; i < n; i++) F.addPlayer(S, { name: 'P' + i, bot: true });
    F.start(S); let t = 0;
    while (S.winner === null) {
      const a = F.stuck(S) ? { do: 'pass' } : F.think(S), L = S.log.length;
      if (a.do === 'card') cards[a.c] = (cards[a.c] || 0) + 1;
      if (a.do === 'roll') t++;
      if (!F.act(S, F.cur(S).seat, a)) throw Error('otillåtet ' + JSON.stringify(a));
      const last = S.log.slice(-4).map(l => l.text).join();
      for (const p of S.players) { const on = p.pos.filter(v => v >= 0 && v < 44); if (new Set(on.filter(v=>kort||v>0)).size !== on.filter(v=>kort||v>0).length) throw Error('dubbel pjäs'); if (p.pos.some(v => v > 44 || v < -1)) throw Error('utanför'); if (p.hand.length > 5) throw Error('hand'); }
      const occ = {}; for (const p of S.players) p.pos.forEach(v => { if (v >= 0 && v < 40) { const q = (p.seat * 10 + v) % 40; if (occ[q] !== undefined && !(!kort && occ[q]===p.seat)) throw Error('krock'); occ[q] = p.seat; } });
      if (++max > 3e7) throw Error('oändligt');
    }
    wins[S.winner] = (wins[S.winner] || 0) + 1; turns += t;
  }
  console.log(kort?'kort':'klassisk',n, 'spelare', size, 'pjäser: snitt', (turns / G).toFixed(0), 'slag', JSON.stringify(cards), 'vinster', JSON.stringify(wins));
}
