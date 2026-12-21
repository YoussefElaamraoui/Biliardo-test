// Online 1v1 with a room code.
//  - Room, invites and lobby state live in Firebase Realtime Database.
//  - Match packets travel phone to phone over WebRTC; if the network blocks that, they go through Firebase.
//  - Both phones run the whole simulation and exchange only inputs. The rival's next inputs are predicted;
//    when the real ones differ, the match rewinds to that frame and replays silently (rollback).
const VERSION = 3; // bump whenever gameplay numbers change: both players need the same rules
const FIREBASE = { apiKey: 'AIzaSyDXQc202pBgrRTwVzPp9og7tHkS9mUzlYQ', authDomain: 'biliardo-7ec2c.firebaseapp.com', databaseURL: 'https://biliardo-7ec2c-default-rtdb.europe-west1.firebasedatabase.app', projectId: 'biliardo-7ec2c' };
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478', 'stun:stun1.l.google.com:3478', 'stun:global.stun.twilio.com:3478'] }];
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', LIFE = 3 * 3600e3;
const DT = 1 / 60, WINDOW = 9, CHECK = 60;
const params = new URLSearchParams(location.search);

// ---------------------------------------------------------------- inputs <-> one integer
const BITS = ['up', 'down', 'shield', 'jumpHeld', 'heavyHeld', 'downP', 'jumpP', 'lightP', 'heavyP', 'grabP', 'specP', 'superP'];
const IDLE = 8, HELD = (1 << 10) - 1; // the first five flags can be predicted as still held; taps cannot
const enc = i => BITS.reduce((n, k, b) => i[k] ? n | 1 << (b + 5) : n, Math.round(Math.max(-1, Math.min(1, i.dx)) * 8) + 8);
const dec = n => { const o = { dx: ((n & 31) - 8) / 8 }; BITS.forEach((k, b) => o[k] = !!(n >> (b + 5) & 1)); return o; };

export function initOnline(api) {
  const { G, Q, CH, ALL, $, sfx, showOnly } = api;
  const BY = Object.fromEntries(CH.map(c => [c.k, c])), me = Math.random().toString(36).slice(2, 10);
  let fb, db, room = null;
  const NET = { active: false, playing: false, side: 0, stats: { desync: 0, rollbacks: 0, deepest: 0 } };

  // -------------------------------------------------------------- room
  const at = p => fb.ref(db, room.base + '/' + p);
  const within = (p, ms = 12000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('Il server non risponde. Controlla la connessione e riprova.')), ms))]);
  async function connect() {
    if (db) return; fb = await within(import('../lib/firebase.js?v=5'));
    const test = params.has('test') && params.get('db'); db = fb.getDatabase(fb.initializeApp(FIREBASE), test || undefined);
  }
  async function create() {
    await connect(); let code, meta;
    do { code = Array.from({ length: 5 }, () => LETTERS[Math.random() * LETTERS.length | 0]).join(''); room = { base: 'rooms/LC-' + code }; meta = (await within(fb.get(at('meta')))).val(); } while (meta && Date.now() - meta.t < LIFE);
    try { const old = localStorage.getItem('lc-room'); if (old) fb.remove(fb.ref(db, 'rooms/LC-' + old)).catch(() => {}); localStorage.setItem('lc-room', code); } catch (e) {}
    await within(fb.set(fb.ref(db, room.base), { meta: { v: VERSION, t: fb.serverTimestamp() } })); enter(code, 0);
  }
  async function join(code) {
    code = code.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 5) throw new Error('Il codice è di 5 caratteri.');
    await connect(); room = { base: 'rooms/LC-' + code };
    const [meta, guest, here] = (await within(Promise.all(['meta', 'guest', 'p1'].map(p => fb.get(at(p)))))).map(s => s.val());
    if (!meta || Date.now() - meta.t > LIFE) throw new Error('Stanza non trovata: controlla il codice o fatene una nuova.');
    if (meta.v !== VERSION) throw new Error('Avete due versioni diverse del gioco: ricaricate la pagina tutti e due.');
    if (guest && here) throw new Error('Questa stanza è già piena.');
    await within(fb.set(at('guest'), me)); await new Promise(r => setTimeout(r, 300));
    if ((await within(fb.get(at('guest')))).val() !== me) throw new Error('Questa stanza è già piena.');
    enter(code, 1);
  }
  function enter(code, side) {
    const prev = room.base; room = { base: prev, code, off: [], foe: null, here: false, rtt: null, lat: { d: [], r: [] }, rx: 0, rxDirect: 0, relayAt: {}, last: 0, mine: { id: me, k: side ? 'riccio' : 'meccanico', ar: 0, rdy: 0, ld: 0, m: null } };
    NET.side = side; NET.active = true; const on = (p, f) => room.off.push(fb.onValue(at(p), s => f(s.val()))), foe = 1 - side;
    room.off.push(fb.onValue(fb.ref(db, '.info/connected'), s => { if (s.val() === true && room) { fb.onDisconnect(at('p' + side)).remove(); fb.set(at('p' + side), me); publish(); } }));
    on('p' + foe, v => { room.here = !!v; refresh(); });
    on('s' + foe, v => { if (v) foeState(JSON.parse(v)); });
    for (const t of ['i', 'p', 'q']) on('r' + foe + '/' + t, v => { if (v) receive(v, false); });
    if (side) on('rs', v => { if (v) resync(JSON.parse(v)); });
    room.ping = setInterval(() => { if (room.foe) send('p', [me, Math.round(performance.now())]); netChip(); }, 200); // often enough to keep the phone's radio awake, or Wi-Fi power saving inflates the reading
    G.state = 'title'; G.F = []; NET.lobby();
  }
  function publish() { if (room) fb.set(at('s' + NET.side), JSON.stringify(room.mine)).catch(() => {}); }
  function foeState(s) {
    if (s.bye) { if (room.foe && s.id === room.foe.id) gone(); return; }
    const fresh = !room.foe || room.foe.id !== s.id; room.foe = s;
    if (fresh) { room.mine.rdy = 0; publish(); direct(); sfx('go'); }
    advance(); refresh();
  }
  // The host starts a match when both are ready; each side loads the fighters, then both start when both have loaded.
  function advance() {
    const a = room.mine, b = room.foe; if (!b) return; const next = room.last + 1;
    if (NET.side === 0 && a.rdy === next && b.rdy === next && a.m?.n !== next) {
      const lag = (room.rtt ?? 120) / 2 / 16.7; a.m = { n: next, p: [a.k, b.k], ar: a.ar < 0 ? Math.random() * ALL.length | 0 : a.ar, d: delayFor(lag * 2 * 16.7) }; publish();
    }
    const m = NET.side ? b.m : a.m;
    if (m && m.n === next && a.rdy === next && room.loading !== next) {
      room.loading = next; $('loading').hidden = false; $('loadBar').style.width = '60%'; $('tip').textContent = 'Carico i lottatori…';
      api.ensureFighters(m.p).then(() => { if (!room) return; a.ld = next; publish(); advance(); });
    }
    if (m && m.n === next && a.ld === next && b.ld >= next) { room.last = next; room.m = m; $('loading').hidden = true; api.setupMatch(m.p[0], m.p[1], ALL[m.ar], false, true); api.startVS(); }
  }
  function gone(msg = 'Il rivale è uscito dalla stanza.') {
    const guest = NET.side === 1, busy = NET.playing || G.state === 'vs'; $('loading').hidden = true;
    if (guest || busy) { NET.leave(); api.toTitle(); showOnly('online', 'soundBtn', 'fsBtn'); say(msg); return; }
    room.foe = null; room.here = false; Object.assign(room.mine, { rdy: 0, ld: 0, m: null }); room.last = 0; room.loading = 0; room.rtt = null; room.lat = { d: [], r: [] }; hangUp(); fb.remove(at('guest')); publish(); if (G.state === 'results') api.toTitle(); NET.lobby(); $('lbFoe').dataset.note = msg; refresh();
  }
  NET.leave = () => {
    if (!room) return; const r = room, side = NET.side; clearInterval(r.ping); clearInterval(r.flush); r.off.forEach(f => f()); hangUp(); NET.active = NET.playing = false; ses = null;
    fb.set(at('s' + side), JSON.stringify({ id: me, bye: 1 })).catch(() => {}); fb.remove(at('p' + side)); const ref = fb.ref(db, side ? r.base + '/guest' : r.base); setTimeout(() => { if (!side || !room || room.base !== r.base) fb.remove(ref).catch(() => {}); }, 1500); room = null;
  };

  // -------------------------------------------------------------- transport
  let pc = null, dc = null, sigOff = [];
  function hangUp() { sigOff.forEach(f => f()); sigOff = []; if (pc) { pc.onicecandidate = pc.onconnectionstatechange = null; pc.close(); } pc = dc = null; }
  function direct() { // WebRTC, signalled through the room
    hangUp(); if (!window.RTCPeerConnection || params.has('relay')) return;
    const host = NET.side === 0, gid = host ? room.foe.id : me, path = 'sig/' + gid + '/', say = o => fb.push(at(path + NET.side), JSON.stringify(o)), wait = []; let tries = 0; const p = pc = new RTCPeerConnection({ iceServers: ICE, iceCandidatePoolSize: 2 });
    const wire = c => { dc = c; c.onmessage = e => receive(e.data, true); };
    const offer = async restart => { await p.setLocalDescription(await p.createOffer({ iceRestart: restart })); say({ d: p.localDescription }); };
    p.onicecandidate = e => { if (e.candidate) say({ c: e.candidate }); };
    p.onconnectionstatechange = () => { if (host && p.connectionState === 'failed' && tries++ < 8) offer(true).catch(() => {}); netChip(); };
    if (host) { wire(p.createDataChannel('g', { ordered: false, maxRetransmits: 0 })); offer(false).catch(() => {}); } else p.ondatachannel = e => wire(e.channel);
    let q = Promise.resolve(); // signals are handled strictly in order
    sigOff.push(fb.onChildAdded(at(path + (1 - NET.side)), s => { const o = JSON.parse(s.val()); q = q.then(async () => { if (p !== pc) return;
      if (o.d) { await p.setRemoteDescription(o.d); if (o.d.type === 'offer') { await p.setLocalDescription(await p.createAnswer()); say({ d: p.localDescription }); } while (wait.length) await p.addIceCandidate(wait.shift()); }
      else if (p.remoteDescription) await p.addIceCandidate(o.c); else wait.push(o.c); }).catch(() => {}); }));
  }
  const isDirect = () => dc && dc.readyState === 'open' && performance.now() - room.rxDirect < 2000;
  function send(type, data) {
    const s = JSON.stringify([type, ...data]), now = performance.now(); if (dc && dc.readyState === 'open') try { dc.send(s); } catch (e) {}
    if (!isDirect() && now - (room.relayAt[type] || 0) > (type === 'i' ? 15 : 90)) { room.relayAt[type] = now; fb.set(at('r' + NET.side + '/' + type), s).catch(() => {}); }
  }
  function receive(raw, direct) {
    if (!room) return; const now = performance.now(), [t, ...d] = JSON.parse(raw); if (direct) room.rxDirect = now;
    if (t === 'p') { if (room.foe && d[0] === room.foe.id) { room.rx = now; if (direct && dc?.readyState === 'open') try { dc.send(JSON.stringify(['q', ...d])); } catch (e) {} else send('q', d); } }
    else if (t === 'q') { if (d[0] === me) { const v = now - d[1], a = room.lat[direct ? 'd' : 'r']; if (v < 5000) { a.push(v); if (a.length > 15) a.shift(); } if (!direct && isDirect()) return; const u = [...a].sort((x, y) => x - y); if (u.length) room.rtt = u[Math.floor(u.length * .4)]; } } // each route keeps its own readings; the middle one, not the worst, is the ping
    else if (t === 'i' && ses && d[0] === room.m.n) { room.rx = now; ses.receive(d, now); }
  }

  // -------------------------------------------------------------- match state snapshots
  const LOOK = new Set(['c', 'team', 'side', 'ai', 'aiT', 'aiHold', 'ghosts', 'pose', 'prevPose', 'poseT', 'dispPct', 'hudA', 'hitsT', 'pctShake']); // presentation only
  const GK = ['state', 't', 'count', 'hitstop', 'slow', 'slowT', 'focusT', 'impact', 'over', 'matchT0'];
  const saveF = f => { const o = {}; for (const k in f) { if (LOOK.has(k)) continue; const v = f[k]; if (v === undefined) continue; o[k] = k === 'mv' ? v && v.id : k === 'hitList' ? v && [...v] : k === 'staleQ' ? [...v] : k === 'buf' ? { ...v } : k === 'inp' ? { dx: v.dx, up: v.up, down: v.down } : v; } return o; };
  const loadF = (f, o) => { for (const k in f) if (!LOOK.has(k) && !(k in o)) delete f[k]; for (const k in o) { const v = o[k]; f[k] = k === 'mv' ? v && api.moveOf(f, v) : k === 'hitList' ? v && new Set(v) : k === 'staleQ' ? [...v] : k === 'buf' || k === 'inp' ? { ...v } : v; } };
  const save = () => ({ g: Object.fromEntries(GK.map(k => [k, G[k]])), focus: G.focus && { ...G.focus }, sup: G.sup && [G.F.indexOf(G.sup.f), G.sup.t], end: G.ending && [G.F.indexOf(G.ending.winner), G.ending.t], f: G.F.map(saveF), p: G.proj.map(p => ({ ...p, f: G.F.indexOf(p.f) })) });
  const load = s => { Object.assign(G, s.g); G.focus = s.focus && { ...s.focus }; G.sup = s.sup && { f: G.F[s.sup[0]], t: s.sup[1] }; G.ending = s.end && { winner: G.F[s.end[0]], t: s.end[1] }; s.f.forEach((o, i) => loadF(G.F[i], o)); G.proj = s.p.map(p => ({ ...p, f: G.F[p.f] })); };
  const hash = s => { const t = [s.g.state, s.p.length, ...s.f.flatMap(f => [f.x, f.y, f.vx, f.vy, f.pct, f.stocks, f.act, f.stun, f.meter, f.shield, f.face])].join(); let h = 7; for (let i = 0; i < t.length; i++) h = Math.imul(h, 31) + t.charCodeAt(i) | 0; return h; };
  // sin/exp/atan2 may differ in the last digit between Safari and Chrome: rounding every frame keeps both phones identical
  const round = o => { for (const k of ['x', 'y', 'vx', 'vy', 'stun', 'launch', 'sx', 'sy']) if (typeof o[k] === 'number') o[k] = Math.round(o[k] * 4096) / 4096 + 0; };

  // -------------------------------------------------------------- rollback session
  let ses = null;
  const delayFor = rtt => Math.max(1, Math.min(5, Math.round(rtt / 2 / 16.7 - 1)));
  function session(delay) {
    const L = {}, R = {}, used = {}, S = {}, sums = {}, packs = {}; let F = 0, lastR = delay - 1, acked = -1, wrong = Infinity, over = -1, rf = 0, rfAt = 0, rest = 0, nextCheck = CHECK, lastSum = [-1, 0], fixedAt = 0, turn = 0;
    for (let i = 0; i < delay; i++) L[i] = R[i] = IDLE;
    const X = { stalled: 0 };
    const run = (f, quiet) => {
      const r = used[f] = f in R ? R[f] : (R[lastR] ?? IDLE) & HELD; S[f] = save(); const a = dec(L[f]), b = dec(r);
      Q.f = f; Q.on = quiet; api.step(DT, NET.side ? [b, a] : [a, b]); Q.f = -1; Q.on = false; G.F.forEach(round); G.proj.forEach(round); if (G.over && over < 0) over = f;
    };
    const rewind = () => {
      const from = wrong; wrong = Infinity; if (from >= F || !S[from]) return; const c = G.cam, keep = [c.shake, c.punch, G.lines, G.hype]; Q.fresh = false;
      load(S[from]); if (over >= from) over = -1; for (let f = from; f < F; f++) run(f, true);
      if (!Q.fresh) [c.shake, c.punch, G.lines, G.hype] = keep; NET.stats.rollbacks++; NET.stats.deepest = Math.max(NET.stats.deepest, F - from);
    };
    // the line got better or worse: change our own input delay by one frame at a time (the rival does not need to know)
    const tune = now => { if (now - turn < 1500 || room.rtt == null) return; const want = delayFor(room.rtt), exact = room.rtt / 2 / 16.7 - 1; if (want === delay || Math.abs(exact - delay) < .75) return; turn = now;
      if (want > delay) { if (!(F + delay in L)) L[F + delay] = enc(api.readPlayer()); delay++; L[F + delay] = L[F + delay - 1] & HELD; } else delay--; };
    X.tick = () => {
      const now = performance.now(); rewind();
      while (nextCheck < F && lastR >= nextCheck - 1 && S[nextCheck]) { const s = S[nextCheck]; lastSum = [nextCheck, sums[nextCheck] = hash(s)]; if (!NET.side) { packs[nextCheck] = JSON.stringify(s); delete packs[nextCheck - 4 * CHECK]; } nextCheck += CHECK; }
      for (const k in S) if (k < F - 30) delete S[k]; else break; delete L[F - 500]; delete R[F - 500]; delete used[F - 500];
      if (over >= 0 && lastR >= over) { X.send(); finish(); return; }
      const ahead = F - (rf + (now - rfAt + (room.rtt ?? 60) / 2) * .06); // frames in front of the rival's clock: the one ahead waits
      if (F - lastR > WINDOW) X.stalled ||= now; else { X.stalled = 0; if (rfAt && ahead > 1.5 && rest <= 0) rest = 6; else { rest--; tune(now); if (!(F + delay in L)) L[F + delay] = enc(api.readPlayer()); run(F, false); F++; } }
      X.send();
    };
    X.send = () => { const a = Math.max(acked + 1, F + delay - 60), list = []; for (let f = a; f < F + delay; f++) list.push(L[f].toString(36)); send('i', [room.m.n, F, a, lastR, ...lastSum, list.join()]); };
    X.receive = ([, f, first, ack, cf, sum, list], now) => {
      if (f >= rf) { rf = f; rfAt = now; } acked = Math.max(acked, ack);
      if (list) list.split(',').forEach((v, i) => { const k = first + i; if (k !== lastR + 1) return; const n = parseInt(v, 36); R[k] = n; lastR = k; if (k < F && used[k] !== n) wrong = Math.min(wrong, k); });
      if (cf in sums && sums[cf] !== sum && now - fixedAt > 3000) { fixedAt = now; NET.stats.desync++; if (!NET.side && packs[cf]) fb.set(at('rs'), JSON.stringify({ n: room.m.n, f: cf, s: packs[cf] })); }
    };
    X.resync = (f, s) => { if (f >= F || !(f in L) || !(f in R)) return; S[f] = JSON.parse(s); wrong = Math.min(wrong, f); for (const k in sums) if (k >= f) delete sums[k]; nextCheck = f; };
    X.info = () => ({ F, lastR, delay });
    return X;
  }
  const resync = o => { if (ses && room.m && o.n === room.m.n) ses.resync(o.f, o.s); };
  NET.begin = () => { clearInterval(room.flush); Q.log.clear(); NET.stats = { desync: 0, rollbacks: 0, deepest: 0 }; ses = session(room.m.d); room.rx = performance.now(); NET.playing = true; };
  NET.tick = () => { if (performance.now() - room.rx > 12000) { gone('Connessione persa con il rivale.'); return; } ses.tick(); };
  function finish() { // keep sending the last inputs for a moment: the rival may still need them
    NET.playing = false; const old = ses, r = room; let n = 0; r.flush = setInterval(() => { if (room !== r || ses !== old || n++ > 40) clearInterval(r.flush); else old.send(); }, 75); api.showResults(); refresh();
  }
  NET.info = () => ({ ...NET.stats, ...(ses ? ses.info() : {}), direct: !!isDirect(), rtt: room && room.rtt });
  NET.hud = g => {
    if (!NET.playing) return; const { W, H, INK } = api, ms = Math.round(room.rtt ?? 0), col = ms < 90 ? '#22e6d4' : ms < 180 ? '#ffe14a' : '#ff7a1a', label = ms + ' ms' + (isDirect() ? '' : ' · via server');
    g.save(); g.textAlign = 'center'; g.font = 'italic 900 20px "Barlow Condensed"'; g.lineWidth = 5; g.strokeStyle = INK; g.strokeText(label, W / 2, 200 - G.oy); g.fillStyle = col; g.fillText(label, W / 2, 200 - G.oy); g.restore();
    if (ses.stalled && performance.now() - ses.stalled > 600) api.stampText('ASPETTO IL RIVALE…', '#ffe14a', .5);
  };

  // -------------------------------------------------------------- screens
  const say = t => $('onMsg').textContent = t;
  const pan = (el, c, who, team, stt, rdy) => { el.style.setProperty('--c', c.col); el.style.setProperty('--t', team); el.classList.toggle('rdy', rdy); el.innerHTML = `<img class="pf" src="sprites/${c.k}_face.jpg" alt=""><div class="pi"><span class="who">${who}</span><h3>${c.name}</h3><span class="sp">Super: ${c.super}</span><span class="stt">${stt}</span></div>`; };
  function netChip() {
    if (!room || $('lobby').hidden) return; const el = $('lbNet'), ok = room.foe && room.rtt != null;
    el.textContent = !room.foe ? 'In attesa' : !ok ? 'Collego…' : `${isDirect() ? 'Diretta' : 'Via server'} · ${Math.round(room.rtt)} ms`; el.className = 'chip ' + (ok ? room.rtt < 90 ? 'c' : 'y' : '');
  }
  function refresh() {
    if (!room) return; const a = room.mine, b = room.foe, next = room.last + 1, team = ['#ff3b4e', '#2f8bff'];
    if (G.state === 'results') $('resNet').textContent = !b ? '' : !room.here ? 'Il rivale si è allontanato.' : b.rdy === next && a.rdy !== next ? 'Il rivale vuole la rivincita!' : a.rdy === next ? 'Aspetto il rivale…' : '';
    if ($('lobby').hidden) return;
    $('lbCode').textContent = room.code; const rdy = a.rdy === next; if (b) delete $('lbFoe').dataset.note;
    pan($('lbMe'), BY[a.k], 'TU', team[NET.side], rdy ? 'Pronto!' : 'Scegli e premi Pronto', rdy);
    if (b) pan($('lbFoe'), BY[b.k], 'RIVALE', team[1 - NET.side], !room.here ? 'Si è allontanato…' : b.rdy === next ? 'Pronto!' : 'Sta scegliendo…', b.rdy === next);
    else { $('lbFoe').style.setProperty('--t', '#6b5f7e'); $('lbFoe').classList.remove('rdy'); $('lbFoe').innerHTML = `<div class="wait">${$('lbFoe').dataset.note || (NET.side ? 'Aspetto chi ha creato la stanza…' : `Manda il codice ${room.code} al tuo amico`)}</div>`; }
    document.querySelectorAll('#lbCards .fcard').forEach(el => el.classList.toggle('mine', el.dataset.k === a.k));
    const ar = NET.side ? b?.ar : a.ar; document.querySelectorAll('#lbArenas button').forEach(el => { el.disabled = NET.side === 1; el.classList.toggle('on', +el.dataset.i === ar); });
    $('lbArName').textContent = (ar == null ? '…' : ar < 0 ? 'Casuale' : ALL[ar].name);
    $('lbReady').firstElementChild.textContent = rdy ? 'ASPETTO IL RIVALE…' : 'PRONTO ▸'; $('lbReady').disabled = !b; $('lbReady').style.filter = b ? '' : 'grayscale(1) brightness(.7)'; netChip();
  }
  NET.lobby = () => {
    G.state = 'title'; showOnly('lobby'); if (room.mine.rdy > room.last) { room.mine.rdy = 0; publish(); }
    if (!$('lbCards').children.length) {
      $('lbCards').innerHTML = CH.map(c => `<button class="fcard" data-k="${c.k}" style="--c:${c.col}"><div class="burst"></div><img src="${api.idleImg(c.k)}" alt=""><div class="nm">${c.name}</div></button>`).join('');
      $('lbCards').onclick = e => { const k = e.target.closest('.fcard')?.dataset.k; if (!k || room.loading > room.last) return; sfx('click'); room.mine.k = k; room.mine.rdy = 0; publish(); refresh(); };
      $('lbArenas').innerHTML = ALL.map((a, i) => `<button data-i="${i}" aria-label="${a.name}" style="background-image:url(${a.thumb})"></button>`).join('') + '<button data-i="-1" aria-label="Arena casuale">?</button><span id="lbArName"></span>';
      $('lbArenas').onclick = e => { const i = e.target.closest('button')?.dataset.i; if (i == null || NET.side) return; sfx('click'); room.mine.ar = +i; publish(); refresh(); };
    }
    refresh();
  };
  const ready = () => { const next = room.last + 1; if (room.loading === next) return; room.mine.rdy = room.mine.rdy === next ? 0 : next; publish(); refresh(); advance(); };
  NET.rematch = () => { if (room.mine.rdy <= room.last) ready(); $('rematch').firstElementChild.textContent = 'ASPETTO…'; };
  let busy = false;
  const attempt = async (what, f) => { if (busy) return; busy = true; say(what); try { await f(); say(''); } catch (e) { room = null; NET.active = false; say(/permission/i.test(e.message) ? 'Il database rifiuta l’accesso: vanno aggiornate le regole di Firebase.' : e.message); } busy = false; };
  $('onlineBtn').onclick = () => { api.audio(); sfx('click'); say(''); showOnly('online', 'soundBtn', 'fsBtn'); };
  $('onBack').onclick = () => { sfx('click'); api.toTitle(); };
  $('onCreate').onclick = () => { sfx('click'); attempt('Creo la stanza…', create); };
  $('onForm').onsubmit = e => { e.preventDefault(); $('onCode').blur(); sfx('click'); attempt('Cerco la stanza…', () => join($('onCode').value)); };
  $('lbBack').onclick = () => { sfx('click'); NET.leave(); api.toTitle(); };
  $('lbReady').onclick = () => { sfx('click'); ready(); };
  $('lbShare').onclick = async () => { const url = location.origin + location.pathname + '?stanza=' + room.code, el = $('lbShare').firstElementChild;
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'La Cumpa', text: `Ti sfido a La Cumpa! Codice: ${room.code}`, url }); else { await navigator.clipboard.writeText(url); el.textContent = 'LINK COPIATO'; setTimeout(() => el.textContent = 'INVITA', 1800); } } catch (e) {} };
  NET.open = code => { showOnly('online', 'soundBtn', 'fsBtn'); $('onCode').value = code.toUpperCase().slice(0, 5); $('onForm').requestSubmit(); };
  addEventListener('pagehide', e => { if (!e.persisted) NET.leave(); });
  return NET;
}
