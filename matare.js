// Besöksräknare utan kakor. Skickar sidvisningar och några händelser till GoatCounter.
// Inget sparas i besökarens webbläsare. KOD är namnet på kontot: 'aftn' ger aftn.goatcounter.com. Tom = avstängd.
(() => {
  const KOD = 'aftn';
  const n = navigator;
  if (!KOD || location.hostname !== 'aftn.se' || n.webdriver || n.globalPrivacyControl || n.doNotTrack === '1') return;
  const sida = location.pathname.replace(/index\.html$/, '');
  const skicka = (d) => {
    const u = `https://${KOD}.goatcounter.com/count?` + new URLSearchParams({ ...d, s: [window.screen?.width || innerWidth, window.screen?.height || innerHeight, window.devicePixelRatio || 1].join(), rnd: Math.random().toString(36).slice(2, 7) });
    fetch(u, { mode: 'no-cors', credentials: 'omit', keepalive: true }).catch(() => {});
  };
  const handelse = (namn) => skicka({ p: namn, t: namn, e: 'true' });
  const sedda = new Set();
  // En händelse räknas högst en gång per besök på sidan
  window.matare = (namn) => { if (!sedda.has(namn)) { sedda.add(namn); handelse(namn); } };
  const start = () => skicka({ p: sida, t: document.title, r: document.referrer.startsWith(location.origin) ? '' : document.referrer });
  if (document.visibilityState === 'hidden') addEventListener('visibilitychange', start, { once: true, capture: true }); else start();
  // Hur länge sidan verkligen används: bara tid då den syns och någon har rört den den senaste minuten
  let sek = 0, rord = Date.now(); ['pointerdown', 'keydown', 'pointermove', 'touchstart'].forEach((t) => addEventListener(t, () => { rord = Date.now(); }, { passive: true, capture: true }));
  const GRANS = [[60, '1 minut'], [300, '5 minuter'], [900, '15 minuter']];
  const t = setInterval(() => { if (document.hidden || Date.now() - rord > 60000) return; sek += 5; const g = GRANS.find((x) => x[0] === sek); if (g) window.matare(`${sida} använd minst ${g[1]}`); if (sek >= 900) clearInterval(t); }, 5000);
  // Vilka föremål på skrivbordet som öppnas, och vad som laddas ner
  addEventListener('hashchange', () => { if (sida === '/' || sida === '/en/') { const h = location.hash.slice(1); if (h) window.matare(`${sida} öppnade ${h}`); } });
  addEventListener('click', (e) => { const a = e.target.closest?.('a[href]'); if (a && /\.(zip|pdf)$/.test(a.pathname)) window.matare(`Laddade ner ${a.pathname.split('/').pop()}`); }, true);
})();
