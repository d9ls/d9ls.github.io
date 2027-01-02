// Gemensam grund för spelen: startsida, lobby, värd och spelare.
const $ = id => document.getElementById(id);
const show = id => { for (const m of document.querySelectorAll('main')) m.hidden = m.id !== id; };
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k !== null && k !== undefined)); return e; };
// Spelar upp händelser i tur och ordning. Hamnar vi efter hoppas det fram.
function kö(scen) { const q = []; let on = false; return { push(v) { q.push(v); if (!on) (async () => { on = true; while (q.length) { const x = q.shift(); try { await scen(x, q.length > 3); } catch (e) { console.error(e); } } on = false; })(); }, töm() { q.length = 0; }, get på() { return on; } }; }

// med: värden spelar själv på samma skärm, så att det räcker med mobiler. Spelet ger då panel(v, api), som sköter knapparna som annars finns på stora skärmen.
const Rum = ({ id, G, bots, lobby, scen, slut, auto, hand, panel }) => {
  const PREFIX = `aftn-${id}-`, SPARA = PREFIX + 'parti';
  $('fil').hidden = !Net.local;
  const jag = () => { let t = store.get('aftn-fia-jag'); if (!t) { t = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); store.set('aftn-fia-jag', t); } return t; };
  function host(saved, med = null) {
    let S = saved?.S || G.create(), net, timer, egen = null; const seats = new Map(), P = s => S.players.find(p => p.seat === s), ko = kö((v, fort) => S.started && scen(v, fort, api));
    for (const p of S.players) p.online = false;
    const mig = () => med && S.players.find(p => p.token === jag());
    if (med) {
      const p = mig() || G.addPlayer(S, { name: med, token: jag() }); p.online = true; p.auto = false; document.body.classList.add('spelar', 'med'); $('hand').append(...['borta', 'slut'].map($), document.querySelector('.bord .fot'));
      egen = hand({ code: '', go: a => { setTimeout(() => { if (G.act(S, mig().seat, a)) sync(); else egen.view(structuredClone(G.view(S, mig().seat))); }); return true; } }); egen.up(true); addEventListener('pageshow', () => sync());
    }
    const api = { get S() { return S; }, sync, P, get code() { return net?.code; }, takeover(seat) { P(seat).auto = true; sync(); } };
    function sync() {
      store.set(SPARA, JSON.stringify({ S, med, code: net?.code || saved?.code }));
      for (const [c, seat] of seats) net.send(c, { t: 'vy', v: G.view(S, seat) });
      if (S.started && med) { const v = structuredClone(G.view(S, mig().seat)); show('hand'); $('spel').hidden = false; egen.view(v); panel(v, api); }
      else if (S.started) { show('bord'); ko.push(structuredClone(G.view(S))); } else { ko.töm(); show('lobby'); lob(); }
      clearTimeout(timer); const seq = S.seq, job = S.started && auto(S);
      if (job) timer = setTimeout(() => { if (S.seq === seq && job.run() !== false) sync(); }, (S.ev?.seq === seq ? G.time(S.ev) : 0) + job.ms);
    }
    function lob() {
      const ul = $('platser'); ul.replaceChildren();
      for (const p of S.players) ul.append(el('li', { className: 'blad', innerHTML: badge(p.seat) }, el('span', { textContent: p.name + (!p.bot && !p.online ? ' (frånkopplad)' : '') }), p === mig() ? el('small', { className: 'dov', textContent: 'du' }) : el('button', { textContent: 'Ta bort', ariaLabel: 'Ta bort ' + p.name, onclick: () => { for (const [c, s] of seats) if (s === p.seat) { seats.delete(c); net.send(c, { t: 'nej', text: 'Värden tog bort dig från partiet.' }); } S.players = S.players.filter(x => x !== p); sync(); } })));
      if (S.players.length < G.max) ul.append(el('li', { className: 'ledig' }, el('span', { textContent: 'Ledig plats' }), el('button', { textContent: 'Lägg till datorspelare', onclick: () => { G.addPlayer(S, { name: bots.find(n => !S.players.some(p => p.name === n)), bot: true }); sync(); } })));
      $('starta').disabled = S.players.length < 2; $('starthint').textContent = S.players.length < 2 ? 'Det behövs minst två spelare.' : ''; lobby(S);
    }
    Net.qrWait($('qr'), Net.local ? 'Ingen QR-kod här. Sidan är öppnad som fil eller förhandsvisning. Öppna den från aftn.se i stället.' : 'Hämtar QR-kod.');
    net = Net.host({
      prefix: PREFIX, code: saved?.code,
      onCode: c => { $('lkod').textContent = $('bkod').textContent = c; if (!Net.local) Net.qr($('qr'), Net.joinUrl(c)); store.set(SPARA, JSON.stringify({ S, med, code: c })); },
      onStatus: s => { if (s === 'förmedlare-borta' && !Net.local && !$('qr').querySelector('svg')) Net.qrWait($('qr'), 'Ingen QR-kod än. Når inte förmedlaren. Kontrollera internet, VPN och reklamblockerare.'); $('lstatus').textContent = { 'förmedlare': 'Öppnar rummet.', klar: Net.local ? '' : 'Rummet är öppet.', 'förmedlare-borta': 'Når inte förmedlaren. Du kan spela mot datorn medan sidan försöker igen.', 'återtar': 'Öppnar rummet igen.' }[s]; },
      onMessage: (c, m) => {
        if (m.t === 'hej') {
          const token = String(m.token || '').slice(0, 60), name = String(m.namn || '').trim().slice(0, 14) || 'Spelare'; if (token.length < 16) return;
          let p = S.players.find(p => p.token === token);
          if (!p) { if (S.started) return net.send(c, { t: 'nej', text: 'Partiet har redan börjat. Vänta på nästa.' }); p = G.addPlayer(S, { name, token }); if (!p) return net.send(c, { t: 'nej', text: 'Alla platser är upptagna.' }); }
          else for (const [o, s] of seats) if (s === p.seat && o !== c) { seats.delete(o); net.drop(o); }
          if (!S.started) p.name = name; p.online = true; p.auto = false; seats.set(c, p.seat); sync();
        } else if (m.t === 'gör' && seats.has(c)) { if (G.act(S, seats.get(c), m.a)) sync(); else net.send(c, { t: 'vy', v: G.view(S, seats.get(c)) }); }
      },
      onLeave: c => { const p = P(seats.get(c)); seats.delete(c); if (p && ![...seats.values()].includes(p.seat)) { p.online = false; sync(); } },
    });
    $('starta').onclick = $('igen').onclick = () => { if (G.start(S)) { for (const p of S.players) p.auto = !p.bot && !p.online; slut?.(); sync(); } };
    let sure = 0; $('avsluta').onclick = e => {
      const b = e.currentTarget;
      if (!sure && S.phase !== 'over') { b.textContent = 'Säker? Tryck igen'; sure = setTimeout(() => { sure = 0; b.textContent = 'Avsluta partiet'; }, 3000); return; }
      clearTimeout(sure); sure = 0; b.textContent = 'Avsluta partiet'; const old = S; S = G.create(); for (const k of G.keep || ['len', 'sim']) if (k in old) S[k] = old[k];
      for (const p of old.players) { const q = G.addPlayer(S, p); q.seat = p.seat; q.online = p.online; } slut?.(); sync();
    };
    const ljud = () => $('ljud').textContent = Snd.on ? 'Stäng av ljudet' : 'Slå på ljudet'; ljud(); $('ljud').onclick = () => { Snd.toggle(); ljud(); };
    Net.awake(); sync();
  }
  let saved = null; try { saved = JSON.parse(store.get(SPARA)); } catch {}
  if (saved?.S?.started && saved.S.phase !== 'over' && saved.code) { $('fortsatt').hidden = false; $('fortsatt').onclick = () => host(saved, saved.med || null); }
  $('nytt').onclick = () => host(null);
  const fråga = f => { show('namnval'); $('namn').value = store.get('aftn-fia-namn') || ''; $('namnform').onsubmit = e => { e.preventDefault(); const n = $('namn').value.trim(); if (!n) return; store.set('aftn-fia-namn', n); f(n); }; };
  if ($('nyttmed')) $('nyttmed').onclick = () => fråga(n => host(null, n));

  function player(code, name) {
    document.body.classList.add('spelar'); show('hand'); $('spel').hidden = true; Net.awake();
    const token = jag();
    let no = false; const fel = t => { $('mfel').hidden = !t; $('mfel').textContent = t || ''; };
    const net = Net.client({
      prefix: PREFIX, code,
      onStatus: s => {
        if (s === 'ansluten') { fel(''); h?.up(true); return; } if (no) return; h?.up(false);
        fel({ 'förmedlare-borta': 'Når inte förmedlaren. Kontrollera internet. Försöker igen.', 'inget-rum': `Hittar inte rum ${code}. Kontrollera att stora skärmen är öppen. Försöker igen.`, 'ingen-direktväg': 'Får ingen direktkontakt. Stäng av VPN, undvik gästnät eller prova en hotspot. Försöker igen.', tappad: 'Tappade kontakten. Ansluter igen.' }[s] || ($('mfel').hidden ? 'Ansluter.' : $('mfel').textContent));
      },
      onOpen: () => { no = false; net.send({ t: 'hej', token, namn: name }); },
      onMessage: m => { if (m.t === 'nej') { no = true; $('spel').hidden = true; $('jag').replaceChildren(); fel(m.text); } if (m.t === 'vy') { no = false; fel(''); $('spel').hidden = false; h.view(m.v); } },
    });
    var h = hand({ code, go: a => net.send({ t: 'gör', a }) });
  }
  $('anslut').onsubmit = e => { e.preventDefault(); const c = Net.cleanCode($('kod').value); if (c.length === 5) location.href = Net.joinUrl(c); else $('kod').focus(); };
  if (Net.room.length === 5) fråga(n => player(Net.room, n));
};
