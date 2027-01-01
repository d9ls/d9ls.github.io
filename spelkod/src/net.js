// Gemensam nätverksdel: en värd, flera anslutna. Byggd på PeerJS (WebRTC).
// Egen förmedlare: lägg till ?server=min.server.se:443 i adressen.
const Net = (() => {
  const q = new URLSearchParams(location.search);
  const server = q.get('server');
  const ALF = 'ABCDEFGHJKLMNPRSTUVXYZ';
  const supported = typeof RTCPeerConnection !== 'undefined';

  function options() {
    const o = { debug: 0, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] } };
    if (server) {
      const [h, p] = server.split(':');
      Object.assign(o, { host: h, port: +p || 443, path: '/', secure: location.protocol === 'https:' });
    }
    return o;
  }
  function newCode() {
    const r = crypto.getRandomValues(new Uint32Array(5));
    return [...r].map(n => ALF[n % ALF.length]).join('');
  }
  const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
  function joinUrl(code) {
    const u = new URL(location.href);
    u.hash = ''; u.search = '';
    u.searchParams.set('rum', code);
    if (server) u.searchParams.set('server', server);
    return u.href;
  }
  // Vilken väg tar trafiken? 'direkt' eller 'relä'
  async function path(conn) {
    try {
      const st = await conn.peerConnection.getStats();
      let pair = null;
      st.forEach(r => { if (r.type === 'transport' && r.selectedCandidatePairId) pair = st.get(r.selectedCandidatePairId); });
      if (!pair) st.forEach(r => { if (r.type === 'candidate-pair' && r.state === 'succeeded' && (r.nominated || r.selected)) pair = r; });
      if (!pair) return null;
      const a = st.get(pair.localCandidateId)?.candidateType || '?';
      const b = st.get(pair.remoteCandidateId)?.candidateType || '?';
      return { kind: a === 'relay' || b === 'relay' ? 'relä' : 'direkt', detail: a + '/' + b };
    } catch { return null; }
  }

  // --- Värd ---
  function host({ prefix, code, onStatus, onJoin, onMessage, onLeave, onCode }) {
    const conns = new Map();
    let peer, stopped = false, tries = 0, resume = !!code;
    code = code || newCode();
    function start() {
      if (stopped) return;
      onStatus('förmedlare');
      const p = peer = new Peer(prefix + code, options());
      p.on('open', () => { tries = 0; resume = true; onCode?.(code); onStatus('klar'); });
      p.on('connection', c => {
        c.on('open', () => { conns.set(c.connectionId, { c, last: Date.now() }); onJoin?.(c.connectionId, c); });
        c.on('data', m => {
          const e = conns.get(c.connectionId);
          if (!e || !m || typeof m !== 'object') return;
          e.last = Date.now();
          if (m.t === 'ping') { send(c.connectionId, { t: 'pong', at: m.at }); if (m.rtt != null) onMessage(c.connectionId, { t: 'rtt', rtt: +m.rtt }); }
          else onMessage(c.connectionId, m);
        });
        c.on('close', () => drop(c.connectionId));
        c.on('error', () => drop(c.connectionId));
      });
      p.on('disconnected', () => { if (!stopped && p === peer && !p.destroyed) { onStatus('förmedlare-borta'); setTimeout(() => { if (!p.destroyed && p.disconnected && !stopped) p.reconnect(); }, 2500); } });
      p.on('error', e => {
        if (stopped || p !== peer) return;
        if (e.type === 'unavailable-id') {
          // Efter omladdning kan förmedlaren hålla kvar rummet en stund
          if (!resume || ++tries > 30) { code = newCode(); tries = 0; resume = false; }
          onStatus('återtar'); p.destroy(); setTimeout(start, resume ? 2000 : 100); return;
        }
        onStatus('förmedlare-borta', e.type);
        setTimeout(() => { if (p === peer && p.destroyed) start(); }, 3000);
      });
    }
    function drop(id) {
      const e = conns.get(id); if (!e) return;
      conns.delete(id); try { e.c.close(); } catch {}
      onLeave?.(id);
    }
    function send(id, m) { const e = conns.get(id); if (e && e.c.open) try { e.c.send(m); } catch {} }
    setInterval(() => { for (const [id, e] of conns) if (Date.now() - e.last > 9000) drop(id); }, 1500);
    addEventListener('pagehide', () => { stopped = true; try { peer.destroy(); } catch {} });
    addEventListener('pageshow', ev => { if (ev.persisted) { stopped = false; start(); } });
    start();
    return { send, drop, all: m => { for (const id of conns.keys()) send(id, m); }, conn: id => conns.get(id)?.c, get code() { return code; } };
  }

  // --- Ansluten enhet. Försöker igen tills det går. ---
  function client({ prefix, code, onStatus, onOpen, onMessage }) {
    let gen = 0, peer, conn, last = 0, rtt = null, retry;
    function again(ms) { clearTimeout(retry); retry = setTimeout(start, ms); }
    function start() {
      const g = ++gen; clearTimeout(retry);
      try { peer?.destroy(); } catch {}
      conn = null; rtt = null;
      onStatus('förmedlare');
      const fail = (s, d) => { if (g !== gen || conn?.open) return; gen++; onStatus(s, d); again(3000); };
      const slow = setTimeout(() => fail('förmedlare-borta', 'inget svar'), 10000);
      const p = peer = new Peer(options());
      p.on('open', () => {
        if (g !== gen) return;
        clearTimeout(slow); onStatus('ringer');
        const c = p.connect(prefix + code, { reliable: true, serialization: 'json' });
        const t = setTimeout(() => fail('ingen-direktväg'), 14000);
        c.on('open', () => { if (g !== gen) return; clearTimeout(t); conn = c; last = Date.now(); onStatus('ansluten'); onOpen?.(c); ping(); });
        c.on('data', m => {
          if (g !== gen || !m) return; last = Date.now();
          if (m.t === 'pong') rtt = Math.max(0, Math.round(performance.now() - m.at));
          else onMessage(m);
        });
        c.on('close', () => { if (g === gen && conn === c) lost(); });
      });
      p.on('error', e => {
        clearTimeout(slow);
        fail(e.type === 'peer-unavailable' ? 'inget-rum' : e.type === 'webrtc' || e.type === 'negotiation-failed' ? 'ingen-direktväg' : 'förmedlare-borta', e.type);
      });
    }
    function lost() { gen++; conn = null; onStatus('tappad'); again(800); }
    function ping() { if (conn?.open) try { conn.send({ t: 'ping', at: performance.now(), rtt }); } catch {} }
    setInterval(() => { if (!conn) return; if (Date.now() - last > 8000) lost(); else ping(); }, 1500);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && conn) { last = Math.max(last, Date.now() - 5000); ping(); } });
    start();
    return { send: m => { if (conn?.open) { conn.send(m); return true; } return false; }, get rtt() { return rtt; }, get conn() { return conn; } };
  }

  // Håll skärmen vaken
  async function awake() {
    const ask = async () => { try { await navigator.wakeLock?.request('screen'); } catch {} };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); });
    ask();
  }
  function qr(el, text) {
    el.classList.remove('vantar');
    const k = qrcode(0, 'M'); k.addData(text); k.make();
    el.innerHTML = k.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
    el.firstChild.setAttribute('role', 'img'); el.firstChild.setAttribute('aria-label', 'QR-kod för att ansluta');
  }
  // Öppnad som fil eller i en förhandsvisning: då kan andra enheter inte nå sidan
  let framed = false; try { framed = window.top !== window.self; } catch { framed = true; }
  const local = !/^https?:$/.test(location.protocol) || framed || location.origin === 'null';
  function qrWait(el, text) { const p = document.createElement('p'); p.textContent = text; el.replaceChildren(p); el.classList.add('vantar'); }
  return { local, qrWait, host, client, path, joinUrl, newCode, cleanCode, qr, awake, supported, room: cleanCode(q.get('rum')) };
})();
