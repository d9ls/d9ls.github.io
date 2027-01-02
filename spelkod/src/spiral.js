// Gåsspelets bräde: en spiral med 62 rutor in till målet. Ritas likadant på stora skärmen och i mobilen.
const Spiral = (() => {
  const R0 = 10.8, D = 2.15, C = 1.9, OX = .5, OY = -.5, f = x => x.toFixed(2), P = (r, a) => [OX + Math.cos(a) * r, OY + Math.sin(a) * r], mitt = a => R0 - D / 2 - D * (a - A0) / (2 * Math.PI), A0 = Math.PI * .5; // börjar längst ner och går medurs
  const K = [A0]; for (let i = 0; i < 62; i++) { let a = K[i]; for (let k = 0; k < 4; k++) a = K[i] + C / mitt((K[i] + a) / 2); K.push(a); }
  const XY = [null]; for (let i = 0; i < 62; i++) { const a = (K[i] + K[i + 1]) / 2; XY.push(P(mitt(a), a)); } XY.push([OX + 1.1, OY + .9]);
  const START = [[-9.4, 7.5], [-8.1, 8.6], [-9.6, 9.2], [-6.7, 9.7], [-8.2, 10.1]];
  const plats = (n, seat) => n ? XY[n] : START[seat];
  const gås = '<path d="M-.1-.62C.05-.9.5-.88.52-.55L.86-.44.5-.36C.42-.2.3-.08.34.06.5.42.1.62-.3.55-.62.5-.86.24-.98-.12-.7.02-.5-.02-.28-.12-.06-.22.06-.34-.02-.5Z" fill="#f4e6c4" stroke="#21160d" stroke-width=".07" stroke-linejoin="round"/><circle cx=".24" cy="-.58" r=".055" fill="#21160d"/><path d="M-.5.12C-.3.32 0 .32.16.12M-.12.56V.84H.06M.1.52V.8H.28" fill="none" stroke="#21160d" stroke-width=".06" stroke-linecap="round"/><path d="M.52-.55L.86-.44.5-.36Z" fill="#c8742a" stroke="#21160d" stroke-width=".05"/>';
  const linje = (d, x = '') => `<path d="${d}" fill="none" stroke="#21160d" stroke-width=".09" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const prick = L => L.map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".08" fill="#21160d"/>`).join(''), tarn = (x, y, L) => `<g transform="translate(${x} ${y})"><rect x="-.34" y="-.34" width=".68" height=".68" rx=".1" fill="#f4e6c4" stroke="#21160d" stroke-width=".07"/>${prick(L)}</g>`;
  const q = .19, T = { 3: [[-q, -q], [0, 0], [q, q]], 4: [[-q, -q], [q, -q], [-q, q], [q, q]], 5: [[-q, -q], [q, -q], [0, 0], [-q, q], [q, q]], 6: [[-q, -q], [q, -q], [-q, 0], [q, 0], [-q, q], [q, q]] };
  const BILD = {
    6: linje('M-.85.35C-.5-.4.5-.4.85.35M-.85-.05C-.5-.75.5-.75.85-.05M-.85.35V-.05M.85.35V-.05M-.42-.06V-.46M0-.2V-.58M.42-.06V-.46M-.8.65c.2-.14.35-.14.53 0s.35.14.53 0 .35-.14.53 0'),
    19: '<path d="M-.5-.45H.3V.6H-.5Z" fill="#c8944a" stroke="#21160d" stroke-width=".08" stroke-linejoin="round"/>' + linje('M.3-.2H.62V.32H.3M-.3-.2V.4M-.1-.2V.4M.1-.2V.4') + '<path d="M-.58-.42C-.66-.7-.34-.82-.2-.68-.06-.88.28-.8.28-.62.5-.62.46-.38.3-.4Z" fill="#f4e6c4" stroke="#21160d" stroke-width=".07"/>',
    26: tarn(-.38, .1, T[6]) + tarn(.4, -.12, T[3]), 53: tarn(-.38, .1, T[5]) + tarn(.4, -.12, T[4]),
    31: '<path d="M-.62.05H.62L.52.68H-.52Z" fill="#9c8a68" stroke="#21160d" stroke-width=".08" stroke-linejoin="round"/><path d="M-.78-.42L0-.85.78-.42Z" fill="#8f2f1e" stroke="#21160d" stroke-width=".08" stroke-linejoin="round"/>' + linje('M-.5-.4V.05M.5-.4V.05M0-.42V-.12M-.6.36H.56M-.2.05V.36M.2.36V.66'),
    42: linje('M0 0V-.2H.22V.22H-.24V-.44H.46V.46H-.48V-.68H.7V.7H-.72V-.3'),
    52: '<rect x="-.6" y="-.66" width="1.2" height="1.3" fill="#3a2a1a" stroke="#21160d" stroke-width=".08"/><path d="M-.3-.66V.64M0-.66V.64M.3-.66V.64M-.6 0H.6" stroke="#cbb08a" stroke-width=".1"/>',
    58: '<path d="M-.5-.1C-.5-.82.5-.82.5-.1.5.12.36.2.34.34V.52H-.34V.34C-.36.2-.5.12-.5-.1Z" fill="#f4e6c4" stroke="#21160d" stroke-width=".08" stroke-linejoin="round"/><circle cx="-.2" cy="-.1" r=".13" fill="#21160d"/><circle cx=".2" cy="-.1" r=".13" fill="#21160d"/>' + linje('M0 .1V.2M-.14.36V.5M.05.36V.5'),
  };
  class Bräde {
    constructor(box) {
      this.box = box; this.P = new Map(); let h = '';
      for (let i = 0; i < 62; i++) {
        const a = K[i], b = K[i + 1], n = 6, ut = [], inn = []; for (let k = 0; k <= n; k++) { const t = a + (b - a) * k / n; ut.push(P(mitt(t) + D / 2, t)); inn.unshift(P(mitt(t) - D / 2, t)); }
        const nr = i + 1, g = Gas.GASS.includes(nr), sp = BILD[nr], [x, y] = XY[nr], fyll = g ? '#c8944a' : nr === 58 ? '#7d3a28' : sp ? '#b08a58' : i % 2 ? '#d9c294' : '#cdb382', v = (a + b) / 2, [nx, ny] = P(mitt(v) + D * .3, v);
        h += `<path d="M${[...ut, ...inn].map(p => p.map(f).join(' ')).join('L')}Z" fill="${fyll}" stroke="#3a2415" stroke-width=".07"/>`;
        h += g || sp ? `<g transform="translate(${f(x)} ${f(y)}) scale(.92)">${g ? gås : BILD[nr]}</g>` : '';
        h += g || sp ? '' : `<text x="${f(nx * .5 + x * .5)}" y="${f(ny * .5 + y * .5 + .28)}" text-anchor="middle" font-size=".82" fill="#21160d">${nr}</text>`;
      }
      const spår = []; for (let i = 0; i <= 62 * 5; i++) { const k = Math.min(61, i / 5 | 0), a = K[k] + (K[k + 1] - K[k]) * (i / 5 - k); spår.push(P(mitt(a) - D / 2, a).map(f).join(' ')); }
      const m = mitt(K[62]) - D / 2;
      box.innerHTML = `<svg viewBox="-11 -11 22 22.400" role="img" aria-label="Gåsspelets bräde, en spiral med 63 rutor"><rect x="-10.900" y="-10.800" width="21.800" height="22" rx=".4" fill="url(#ram)" stroke="${INK}" stroke-width=".08"/><rect x="-10.500" y="-10.400" width="21" height="21.200" rx=".2" fill="#2c1b10" stroke="#d09a50" stroke-width=".06"/>
      <g font-family="IM Fell English,Georgia,serif"><text x="-10.200" y="6.300" font-size=".95" fill="#ecd9b4">Start</text>${h}<path d="M${spår.join('L')}" fill="none" stroke="#21160d" stroke-width=".13"/>
      <g transform="translate(${OX} ${OY})"><circle r="${f(m - .05)}" fill="#6b2115" stroke="#d09a50" stroke-width=".14"/><circle r="${f(m - .3)}" fill="url(#gravyr)" stroke="#d09a50" stroke-width=".05"/><g transform="translate(-.1 -.35) scale(1.700)">${gås}</g><text y="${f(m - .62)}" text-anchor="middle" font-size=".95" fill="#f6e6c4">63</text></g></g><circle class="ring" r="1.050" fill="none" stroke="#fff0c0" stroke-width=".16" visibility="hidden"/><g class="pjaser"></g></svg>`.replace(/(\.\d)00\b/g, '$1');
      this.g = box.querySelector('.pjaser'); this.ring = box.querySelector('.ring');
    }
    put(e, x, y, lyft = 0) { e.x = x; e.y = y; e.n.setAttribute('transform', `translate(${f(x)} ${f(y + .45)}) scale(1.35)`); e.n.lastChild.setAttribute('transform', `translate(0 ${f(-lyft)})`); }
    ställ(v) { // alla pjäser på sina platser, direkt
      const med = new Set(v.players.map(p => p.seat)); for (const [s, e] of this.P) if (!med.has(s)) { e.n.remove(); this.P.delete(s); }
      for (const p of v.players) { let e = this.P.get(p.seat); if (!e) { const n = document.createElementNS('http://www.w3.org/2000/svg', 'g'); n.innerHTML = `<ellipse cx=".14" cy=".2" rx=".4" ry=".15" fill="#080402" opacity=".5"/><g>${figure(p.seat)}</g>`; this.g.append(n); this.P.set(p.seat, e = { n }); } this.put(e, ...plats(p.pos, p.seat)); }
      this.sortera(); this.märk(v);
    }
    märk(v) { const e = v.turn === null ? null : this.P.get(v.turn); this.ring.setAttribute('visibility', e ? 'visible' : 'hidden'); if (e) { this.ring.setAttribute('cx', f(e.x)); this.ring.setAttribute('cy', f(e.y)); } }
    sortera(sist) { [...this.P.values()].sort((a, b) => (a === sist) - (b === sist) || a.y - b.y).forEach(e => this.g.append(e.n)); }
    async hopp(seat, till, ms, h = .5) { const e = this.P.get(seat), { x, y } = e, [a, b] = plats(till, seat); await tween(ms, t => this.put(e, x + (a - x) * t, y + (b - y) * t, 4 * h * t * (1 - t))); this.put(e, a, b); }
    // Går sträckorna i ett kast. säg(text) visar vad som händer
    async gå(ev, säg, namn) {
      this.ring.setAttribute('visibility', 'hidden'); const e = this.P.get(ev.seat); if (!e) return; this.sortera(e); let x = ev.från; this.put(e, ...plats(x, ev.seat));
      for (const s of ev.steg) {
        if (s.t !== 'gå') { säg({ gås: 'Gås! Samma steg en gång till.', studs: 'För långt. Studsar tillbaka.', bro: 'Bron leder till ruta 12.', vilse: 'Vilse i labyrinten. Tillbaka till 39.', död: 'Döden! Börja om från start.', nio: `Nio i första kastet! Rakt till ${s.till}.` }[s.t]); s.t === 'död' || s.t === 'vilse' ? Snd.hit() : s.t === 'studs' ? Snd.blot() : Snd.goal(); await sleep(Gas.VILA); }
        if (['gå', 'gås', 'studs'].includes(s.t)) { const d = Math.sign(s.till - x), n = Math.abs(s.till - x), ms = Gas.hopptid(x, s.till) / (n || 1); for (let k = 1; k <= n; k++) { await this.hopp(ev.seat, x + d * k, ms); Snd.step(k); } Skrivbord.turn(n / 12); } else { await this.hopp(ev.seat, s.till, 700, 1.6); Snd.step(0); }
        x = s.till;
      }
      if (ev.byt) { säg(`${namn(ev.byt.seat)} ${[31, 52].includes(x) ? 'blir fri och' : ''} byter plats.`.replace('  ', ' ')); Snd.card(); await this.hopp(ev.byt.seat, ev.byt.till, 800, 1.6); }
      if ([19, 31, 52].includes(x)) { säg({ 19: 'Värdshuset. Vilar ett varv.', 31: 'Ramlade i brunnen!', 52: 'Hamnade i fängelset!' }[x]); Snd.blot(); await sleep(Gas.VILA); }
      this.sortera();
    }
  }
  return { Bräde, gås };
})();
