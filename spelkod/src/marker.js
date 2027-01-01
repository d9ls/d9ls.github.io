// Spelmarker i travar. Valörerna har både färg och olika många kantfält.
const VALOR = [[500, '#3b2b52', '#d8c3ee'], [100, '#1d120a', '#e0b878'], [25, '#2f6b57', '#e8dcb8'], [5, '#8f2413', '#f0dfb6'], [1, '#d9c392', '#6b2115']];
function marker(n) {
  const T = []; let r = n; for (const [v, a, b] of VALOR) { let k = Math.floor(r / v); r -= k * v; if (k) T.push([Math.min(k, 6), a, b]); } const t = T.slice(0, 4); if (!t.length) return '';
  let h = `<svg class="marker" viewBox="0 0 ${t.length * 22 + 2} 34" aria-hidden="true">`;
  t.forEach(([k, a, b], i) => { const x = i * 22 + 12; h += `<ellipse cx="${x + 1.5}" cy="29" rx="10.500" ry="4.600" fill="#000" opacity=".4"/>`; for (let j = 0; j < k; j++) { const y = 27 - j * 3.1; h += `<path d="M${x - 10} ${y - 2.6}V${y}A10 4.200 0 0 0 ${x + 10} ${y}V${y - 2.6}Z" fill="${a}" stroke="#120a05" stroke-width=".5"/>${[-6.5, 0, 6.5].map(d => `<path d="M${x + d - 1.3} ${y + 3.3 - Math.abs(d) * .16}v-2.500h2.600v2.500Z" fill="${b}"/>`).join('')}<ellipse cx="${x}" cy="${y - 2.6}" rx="10" ry="4.200" fill="${a}" stroke="#120a05" stroke-width=".5"/>`; } const y = 24.4 - (k - 1) * 3.1; h += `<ellipse cx="${x}" cy="${y}" rx="8.400" ry="3.300" fill="none" stroke="${b}" stroke-width="1.100" stroke-dasharray="3 2.300"/><ellipse cx="${x}" cy="${y}" rx="5.200" ry="2" fill="none" stroke="${b}" stroke-width=".5"/>`; });
  return h + '</svg>';
}
