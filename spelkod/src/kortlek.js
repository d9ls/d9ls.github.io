// Kortleken, tecknad som gravyrer. c är 0 till 51: färg = c / 13, valör = c % 13.
const Kort = (() => {
  const S = [
    '<path d="M0-10C2-5 9-2 9 4 9 9 3 9.500 1.200 6 1.500 9 2.500 10.500 4 11.500H-4C-2.500 10.500-1.500 9-1.200 6-3 9.500-9 9-9 4-9-2-2-5 0-10Z"/>',
    '<path d="M0 10C-2 5-9.500 1-9.500-4.500-9.500-10-2-11 0-5.500 2-11 9.500-10 9.500-4.500 9.500 1 2 5 0 10Z"/>',
    '<path d="M1.200 3.500C1.500 7.500 2.500 10 4 11.500H-4C-2.500 10-1.500 7.500-1.200 3.500-3 7-9.500 6.500-9.500 1.500-9.500-2.500-6-4-3.500-2.800-6-6-3.500-10 0-10S6-6 3.500-2.800C6-4 9.500-2.500 9.500 1.500 9.500 6.500 3 7 1.200 3.500Z"/>',
    '<path d="M0-11C2-6 5-2.500 8.500 0 5 2.500 2 6 0 11-2 6-5 2.500-8.500 0-5-2.500-2-6 0-11Z"/>'];
  const R = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Kn', 'D', 'K', 'E'], col = s => s % 2 ? '#8f2413' : '#1d120a';
  const pip = (s, x, y, k, v) => `<g transform="translate(${x} ${y}) scale(${k} ${v ? -k : k})">${S[s]}</g>`;
  const X = [34, 50, 66], P = { 0: [[1, 32], [1, 108]], 1: [[1, 32], [1, 70], [1, 108]], 2: [[0, 32], [2, 32], [0, 108], [2, 108]], 3: [[0, 32], [2, 32], [1, 70], [0, 108], [2, 108]], 4: [[0, 32], [2, 32], [0, 70], [2, 70], [0, 108], [2, 108]], 5: [[0, 32], [2, 32], [1, 51], [0, 70], [2, 70], [0, 108], [2, 108]], 6: [[0, 32], [2, 32], [1, 51], [0, 70], [2, 70], [1, 89], [0, 108], [2, 108]], 7: [[0, 30], [2, 30], [0, 56], [2, 56], [1, 70], [0, 84], [2, 84], [0, 110], [2, 110]], 8: [[0, 30], [2, 30], [1, 43], [0, 56], [2, 56], [0, 84], [2, 84], [1, 97], [0, 110], [2, 110]] };
  // Halva klädda kort: kung med krona, dam med diadem, knekt med fjäder. Speglas nedtill.
  const face = {
    9: '<path d="M37 36C37 27 63 27 63 36L60 41H40Z"/><path d="M60 34C72 30 77 20 74 13 66 15 60 23 60 34M63 30L73 15" /><path d="M41 41V51C41 58 46 62 50 62S59 58 59 51V41"/><path d="M45 49h3M52 49h3M47 56h6"/><path d="M40 50C34 52 34 58 38 61M60 50C66 52 66 58 62 61"/>',
    10: '<path d="M36 36L41 27 45 33 50 22 55 33 59 27 64 36Z"/><circle cx="50" cy="20" r="2.200"/><path d="M41 36V49C41 57 46 61 50 61S59 57 59 49V36"/><path d="M45 47h3M52 47h3M48 55c1 1 3 1 4 0"/><path d="M41 38C31 42 33 54 29 62M59 38C69 42 67 54 71 62M37 44c-3 6-1 11-4 18M63 44c3 6 1 11 4 18"/>',
    11: '<path d="M34 37V21L42 29 50 17 58 29 66 21V37Z"/><path d="M34 33H66"/><circle cx="50" cy="15" r="2.200"/><circle cx="34" cy="19" r="1.800"/><circle cx="66" cy="19" r="1.800"/><path d="M39 37V48M61 37V48"/><path d="M39 47C38 62 46 66 50 66S62 62 61 47C57 52 43 52 39 47Z"/><path d="M44 43h4M52 43h4M50 44v4M45 55v6M50 56v8M55 55v6"/>' };
  function svg(c) {
    const s = c / 13 | 0, r = c % 13, f = col(s), t = R[r];
    const cor = `<text x="12.500" y="21" text-anchor="middle" font-size="${t.length > 1 ? 18 : 22}" letter-spacing="-1">${t}</text>${pip(s, 12.5, 32, .62)}`;
    let mid;
    if (r === 12) mid = `<circle cx="50" cy="70" r="27" fill="none" stroke="${f}" stroke-width="1"/><circle cx="50" cy="70" r="30" fill="none" stroke="${f}" stroke-width="1.600" stroke-dasharray="2.200 2.513"/>${pip(s, 50, 70, 1.85)}`;
    else if (r > 8) { const h = `<g fill="none" stroke="${f}" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round">${face[r]}<path d="M26 70V67C30 61 40 62 50 66 60 62 70 61 74 67V70" /></g>${pip(s, 31, 22, .5)}`; mid = `<rect x="23" y="10" width="54" height="120" fill="url(#kgrav)" stroke="${f}" stroke-width="1"/>${h}<g transform="rotate(180 50 70)">${h}</g><path d="M23 70H77" stroke="${f}" stroke-width="1"/>`; }
    else mid = P[r].map(([x, y]) => pip(s, X[x], y, .78, y > 70)).join('');
    return `<svg viewBox="0 0 100 140" aria-hidden="true" fill="${f}" font-family="Baskerville,Times New Roman,Tinos,serif">${mid}${cor}<g transform="rotate(180 50 70)">${cor}</g></svg>`;
  }
  const BACK = `<svg viewBox="0 0 100 140" aria-hidden="true" fill="none" stroke="#e0b878"><rect x="7" y="7" width="86" height="126" rx="3" stroke-width="1.500"/><rect x="11" y="11" width="78" height="118" stroke-width=".7"/><path d="${cog(30, 12)}" transform="translate(50 70)" stroke-width="1.500"/><circle cx="50" cy="70" r="17"/><path d="M50 53V87M33 70H67M38 58L62 82M62 58L38 82"/><circle cx="50" cy="70" r="5" fill="#5b1c10"/><path d="M14 14L26 26M86 14L74 26M14 126L26 114M86 126L74 114"/></svg>`;
  const symbol = s => `<svg viewBox="-11 -12 22 24" role="img" aria-label="${['spader', 'hjärter', 'klöver', 'ruter'][s]}" fill="${col(s)}">${S[s]}</svg>`;
  return { symbol, svg, make: (c, cls = '') => el('div', { className: 'kortet ' + cls, innerHTML: svg(c), role: 'img', ariaLabel: Plump.cardName(c) }), back: () => el('div', { className: 'kortet baksida', innerHTML: BACK }) };
})();
// Bläckplumpen: samma spelare och giv får alltid samma fläck
function plumpen(seed) {
  let s = seed * 7919 + 13; const r = () => (s = s * 16807 % 2147483647) / 2147483647; r(); r(); let d = ''; const n = 11, pts = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, q = 10 + r() * 7; return [Math.cos(a) * q, Math.sin(a) * q * .9]; });
  pts.forEach((p, i) => { const q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; d += (i ? 'Q' : `M${((pts[n - 1][0] + p[0]) / 2).toFixed(1)} ${((pts[n - 1][1] + p[1]) / 2).toFixed(1)}Q`) + `${p[0].toFixed(1)} ${p[1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`; });
  let drops = ''; for (let i = 0; i < 4; i++) { const a = r() * 6.283, q = 17 + r() * 5; drops += `<circle cx="${(Math.cos(a) * q).toFixed(1)}" cy="${(Math.sin(a) * q).toFixed(1)}" r="${(.8 + r() * 1.6).toFixed(1)}"/>`; }
  return `<svg class="plump" viewBox="-23 -23 46 46" role="img" aria-label="Plump"><g fill="#120b12"><path d="${d}Z"/>${drops}</g><path d="M-6-6C-4-9 0-9 2-8" stroke="#6d6178" stroke-width="1.500" fill="none" stroke-linecap="round"/></svg>`;
}
