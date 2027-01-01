// Ett skepp uppifrån, tecknat i rutor om 10 enheter med fören åt höger
function skrov(n, x, y, färg = '#8a5a32', extra = '') {
  const L = n * 10, m = [1.3, 1.3, 1.5, 2, 2.6, 3][n] || 2, hull = `M1.500 2.600C1.500 1.600 2.500 1.200 4 1.200H${L - 8}C${L - 4} 1.400 ${L - 1.5} 3.600 ${L - .8} 5C${L - 1.5} 6.400 ${L - 4} 8.600 ${L - 8} 8.800H4C2.500 8.800 1.500 8.400 1.500 7.400Z`;
  let h = `<g transform="translate(${x} ${y})" ${extra}><path d="${hull}" fill="${färg}" stroke="#1d120a" stroke-width=".7"/><path d="M4 2.600H${L - 8}C${L - 5} 2.900 ${L - 3.2} 4 ${L - 2.6} 5C${L - 3.2} 6 ${L - 5} 7.100 ${L - 8} 7.400H4Z" fill="none" stroke="#1d120a" stroke-width=".3"/><path d="M5 3.800H${L - 6}M5 5H${L - 4}M5 6.200H${L - 6}" stroke="#1d120a" stroke-width=".22" opacity=".7"/>`;
  const k = n > 3 ? 3 : n > 2 ? 2 : 1; for (let i = 0; i < k; i++) { const q = L * (i + .9) / (k + .7); h += `<path d="M${q - .6} .2C${q + 2} 2.500 ${q + 2} 7.500 ${q - .6} 9.800" fill="#e9d9b2" stroke="#1d120a" stroke-width=".45"/><circle cx="${q}" cy="5" r=".9" fill="#1d120a"/>`; }
  for (let i = 1; i < n * 2 - 1; i++) h += `<path d="M${i * 5} 1.200v-.9M${i * 5} 8.800v.9" stroke="#1d120a" stroke-width=".55"/>`;
  return h + `</g>`;
}
