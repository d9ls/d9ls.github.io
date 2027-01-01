// Det runda bordet, gemensamt för kortspelen
const bord = { skyltar: new Map(), kort: new Map(), n: 0 };
const plats = (i, n, r) => { const a = Math.PI / 2 + i * 2 * Math.PI / n; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r * .94]; };
const ställ = (e, [x, y], t = '') => { e.style.left = x + '%'; e.style.top = y + '%'; e.style.transform = t; };
function duka(v) {
  const box = $('plan'); document.body.classList.add('spelar');
  let h = `<svg viewBox="0 0 100 100" role="img" aria-label="Spelbord"><ellipse cx="51" cy="52" rx="48.500" ry="48" fill="#000" opacity=".45"/><circle cx="50" cy="50" r="48" fill="url(#ram)" stroke="#1a0f08" stroke-width=".5"/><g transform="scale(9)"><circle cx="5.555" cy="5.555" r="5.333" fill="url(#adring)"/></g><circle cx="50" cy="50" r="43.500" fill="#1b2a22" stroke="#d09a50" stroke-width=".6"/><g transform="scale(9)"><circle cx="5.555" cy="5.555" r="4.800" fill="url(#gravyr)" opacity=".7"/></g><circle cx="50" cy="50" r="41.800" fill="none" stroke="#d09a50" stroke-width=".25" opacity=".8"/><g fill="none" stroke="#d09a50" stroke-width=".3" opacity=".4"><circle cx="50" cy="50" r="19"/><circle cx="50" cy="50" r="20.200" stroke-dasharray=".8 1"/></g>`;
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .26; h += `<circle cx="${50 + 45.8 * Math.cos(a)}" cy="${50 + 45.8 * Math.sin(a)}" r=".75" fill="url(#massing)" stroke="#1a0f08" stroke-width=".15"/>`; }
  box.innerHTML = h + '</svg><div class="lykta"><i></i></div>'; bord.skyltar.clear(); bord.kort.clear(); bord.n = v.players.length; bord.start = v.players.map(p => p.seat).join();
  v.players.forEach((p, i) => { const s = el('div', { className: 'skylt' }, el('div', { className: 'blad' })); const [x, y] = plats(i, bord.n, 36.5); ställ(s, [x, y]); box.append(s); bord.skyltar.set(p.seat, { s, i, xy: [x, y] }); });
  box.append(el('div', { className: 'mitten' }));
}
const lampa = seat => { const q = bord.skyltar.get(seat), i = $('plan').querySelector('.lykta i'); if (i) i.style.transform = q ? `translate(${(q.xy[0] - 50) * .32}%,${(q.xy[1] - 50) * .32}%)` : 'none'; };
const mitt = (a = '', b = '') => { const m = $('plan').querySelector('.mitten'); m.replaceChildren(a, b ? el('small', { textContent: b }) : ''); };
const vila = i => `rotate(${[-7, 5, -3, 8, -5][i % 5]}deg)`;
