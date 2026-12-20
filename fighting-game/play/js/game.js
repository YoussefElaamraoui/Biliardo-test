// LA CUMPA — platform fighter core (Canvas 2D, fixed 60 Hz step).
import { ARENAS, W, H } from './arenas.js';
import { ARENAS2 } from './arenas2.js';
const ALL = [...ARENAS2, ...ARENAS];
import * as FX from './fx.js';
import { makeIntro } from './intro.js';

const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const TEST = location.search.includes('test');
const INK = '#17121f';

// ---------------------------------------------------------------- characters
export const CH = [
  { k: 'nigo', name: 'NIGO', title: 'Lo Strizzacervelli dai Tricipiti', col: '#ff9a2a', ono: 'WHAM!', sfx: 'ink', elem: 'ink', h: 262, w: 1.22, run: 470, air: 380, jump: 1080,
    story: ['Psicologo di giorno. Un pendolo in una mano, tricipiti leggendari nell’altra.', 'Ogni pugno arriva con una diagnosi gratuita.'], quote: 'Parlami di tua madre... dopo questo.',
    stats: { Potenza: 5, Velocità: 2, Portata: 2, Peso: 5 }, special: 'Shock di Rorschach', super: 'SEDUTA DI TRICIPITI' },
  { k: 'emmanuel', name: 'EMMANUEL', title: 'Il Dottore Nano', col: '#22e6d4', ono: 'ZZRAK!', sfx: 'zap', elem: 'nano', h: 245, w: 1.0, run: 520, air: 420, jump: 1150,
    story: ['Scienziato dei materiali. Si è ricostruito il braccio con la nanotecnologia.', 'Sesia, il suo pit bull, morde prima e non fa mai domande.'], quote: 'Sesia. Riporta.',
    stats: { Potenza: 3, Velocità: 3, Portata: 5, Peso: 3 }, special: 'Raggio Nano', super: 'SESIA SCATENATA' },
  { k: 'riccio', name: 'YOUSSEF', title: 'L’Overclocker', col: '#b44dff', ono: 'KZZZT!', sfx: 'zap', elem: 'bolt', h: 238, w: .9, run: 600, air: 470, jump: 1200,
    story: ['I suoi occhiali girano su diecimila core.', 'Quando il chip va in overclock, parlano i fulmini.'], quote: 'Sto girando al 110%. Tu sei già in crash.',
    stats: { Potenza: 4, Velocità: 5, Portata: 3, Peso: 2 }, special: 'Arco Overclock', super: '10.000 CORE' },
  { k: 'analista', name: 'MATTY', title: 'Il Rompidati', col: '#3ab8ff', ono: 'KRSSSH!', sfx: 'glass', elem: 'shard', h: 252, w: 1.0, run: 540, air: 440, jump: 1150,
    story: ['Ha già calcolato come perderai.', 'Grafici, ologrammi e una proiezione di colpi a segno del 100%.'], quote: 'Statisticamente, non avevi chance.',
    stats: { Potenza: 3, Velocità: 4, Portata: 4, Peso: 3 }, special: 'Frantuma Dati', super: 'PROIEZIONE TOTALE' },
  { k: 'meccanico', name: 'MARIO', title: 'Il Re dell’Officina', col: '#ff5a1a', ono: 'KRA-KOOM!', sfx: 'boom', elem: 'spark', h: 255, w: 1.15, run: 480, air: 390, jump: 1080,
    story: ['L’officina è il suo castello, la chiave dinamometrica la sua corona.', 'Aggiusta tutto. A partire dalla tua faccia.'], quote: 'Coppia di serraggio: massima.',
    stats: { Potenza: 5, Velocità: 2, Portata: 3, Peso: 4 }, special: 'Schianto a Coppia', super: 'COPPIA MASSIMA' }];
const BY = Object.fromEntries(CH.map(c => [c.k, c]));
const TEAM = ['#ff3b4e', '#2f8bff'];

// moves: frames = [pose, until-time], hit = {t:[a,b], x,y (world px, x forward), r, d dmg, b base kb px/s, g growth per %, a angle deg}
const MV = {
  light: { dur: .32, frames: [['idle', .05], ['light', .32]], hit: { t: [.07, .17], x: 95, y: -140, r: 78, d: 6, b: 360, g: 5.5, a: 35 } },
  heavy: { dur: .74, frames: [['h1', .26], ['h2', .36], ['h3', .52], ['h4', .74]], hit: { t: [.27, .46], x: 125, y: -140, r: 92, d: 13, b: 640, g: 10.5, a: 40 } },
  air: { dur: .36, air: 1, frames: [['jump', .36]], hit: { t: [.04, .26], x: 70, y: -110, r: 88, d: 8, b: 400, g: 6.5, a: 48 } },
  rise: { dur: .45, air: 1, frames: [['jump', .45]], hit: { t: [.02, .25], x: 20, y: -180, r: 90, d: 5, b: 420, g: 3, a: 85 } },
};
const PER = { // per-character tuning of heavy hits
  nigo: { heavy: { d: 16, b: 690, g: 11 }, light: { d: 7 } },
  meccanico: { heavy: { d: 16, y: -70, a: 62, x: 135 }, light: { x: 110 } },
  riccio: { heavy: { d: 12, g: 10 }, light: { d: 5 } },
  analista: { heavy: { x: 150, r: 100 } },
  emmanuel: { heavy: { x: 160, r: 90, d: 12 } }};
function move(c, name) { const m = MV[name], o = (PER[c.k] || {})[name]; return o ? { ...m, hit: { ...m.hit, ...o } } : m; }
const SPECIAL = {
  ink: { dur: .65, frames: [['h2', .18], ['h3', .52], ['h4', .65]], at: .18 },
  nano: { dur: .55, frames: [['h1', .2], ['h2', .5], ['h4', .55]], at: .22 },
  bolt: { dur: .55, frames: [['h2', .15], ['h3', .45], ['h4', .55]], at: .15 },
  shard: { dur: .55, frames: [['h2', .18], ['h3', .48], ['h4', .55]], at: .2 },
  spark: { dur: .8, frames: [['h1', .36], ['h3', .62], ['h4', .8]], at: .36 }};

// ---------------------------------------------------------------- assets
const A = { spr: {}, face: {}, sesia: null, out: {}, white: {}, art: {}, xp: {} };
const has = k => !!A.spr[k];
async function loadAssets(onProgress) {
  const meta = await (await fetch('sprites/meta.json')).json();
  const jobs = []; let n = 0; const total = Object.keys(meta).length + CH.length + 10;
  const img = src => new Promise(r => { const i = new Image(); i.onload = () => { onProgress(++n / total); r(i); }; i.onerror = () => r(null); i.src = src; });
  for (const [k, m] of Object.entries(meta)) jobs.push(img(`sprites/${k}.webp`).then(i => A.spr[k] = { img: i, ...m }));
  for (const c of CH) jobs.push(img(`sprites/${c.k}_face.jpg`).then(i => A.face[c.k] = i));
  jobs.push(img('sprites/sesia.webp').then(i => A.sesia = i));
  for (const n of ['key_azione', 'key_tavolo', 'vs_bg', 'cutin_bg']) jobs.push(img(`art/${n}.jpg`).then(i => A.art[n] = i));
  for (const k of ['nigo', 'emmanuel']) for (const e of ['eyes', 'angry']) jobs.push(img(`sprites/${k}_face_${e}.jpg`).then(i => { if (i) A.xp[k + '_' + e] = i; })); jobs.push(img('sprites/sesia_face.jpg').then(i => A.face.sesia = i));
  await Promise.all(jobs);
  for (const c of CH) c.scale = c.h / A.spr[c.k + '_idle'].bh;
  await document.fonts.load('italic 900 40px "Barlow Condensed"').catch(() => {});
}
const OUTW = 6;
function outlined(key, col) { // team-coloured rim behind the sprite (pre-rendered once per colour)
  const id = key + col; if (A.out[id]) return A.out[id]; const s = A.spr[key].img; const c = document.createElement('canvas'); c.width = s.width + OUTW * 2; c.height = s.height + OUTW * 2; const x = c.getContext('2d');
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.drawImage(s, OUTW + Math.cos(a) * OUTW, OUTW + Math.sin(a) * OUTW); }
  x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; x.drawImage(s, OUTW, OUTW); return A.out[id] = c;
}
function tinted(key, col) { const id = key + '#t' + col; if (A.white[id]) return A.white[id]; const s = A.spr[key].img; const c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return A.white[id] = c; }

// ---------------------------------------------------------------- audio (procedural)
let AC = null, master = null, musicOn = true, musicT = 0, musicStep = 0;
function audio() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .55; master.connect(AC.destination); } catch (e) {} }
function noise(dur, f0, f1, vol, type = 'bandpass', q = 1) { if (!AC) return; const t = AC.currentTime, b = AC.createBuffer(1, AC.sampleRate * dur, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = AC.createBufferSource(); s.buffer = b; const f = AC.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const gg = AC.createGain(); gg.gain.value = vol; s.connect(f); f.connect(gg); gg.connect(master); s.start(t); }
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) { if (!AC) return; const t = AC.currentTime + delay, o = AC.createOscillator(), gg = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); gg.gain.setValueAtTime(vol, t); gg.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(gg); gg.connect(master); o.start(t); o.stop(t + dur + .02); }
export function sfx(k, v = 1) {
  if (!AC) return;
  if (k === 'hit') { tone(160, 50, .14, .5 * v, 'sine'); noise(.08, 3000, 800, .35 * v); }
  else if (k === 'big') { tone(120, 35, .32, .7, 'sine'); noise(.22, 2500, 200, .5); tone(80, 40, .3, .3, 'square'); }
  else if (k === 'whoosh') noise(.16, 500, 2500, .18, 'bandpass', 2);
  else if (k === 'jump') tone(300, 600, .09, .12, 'triangle');
  else if (k === 'land') noise(.06, 400, 150, .2, 'lowpass');
  else if (k === 'zap') { tone(1200, 200, .18, .18, 'sawtooth'); noise(.15, 6000, 2000, .2, 'highpass'); }
  else if (k === 'ink') { tone(140, 60, .25, .4, 'sine'); noise(.25, 800, 120, .35, 'lowpass'); }
  else if (k === 'glass') { for (let i = 0; i < 5; i++) tone(rnd(1800, 3600), rnd(900, 1800), .12, .08, 'triangle', i * .02); noise(.18, 7000, 3000, .2, 'highpass'); }
  else if (k === 'boom') { tone(90, 30, .6, .8, 'sine'); noise(.5, 1200, 80, .6, 'lowpass'); }
  else if (k === 'spark') { noise(.3, 5000, 1500, .3, 'highpass'); tone(220, 70, .2, .3, 'square'); }
  else if (k === 'shield') tone(900, 1300, .1, .12, 'triangle');
  else if (k === 'ko') { tone(200, 40, .9, .8, 'sawtooth'); noise(.9, 3000, 60, .7, 'lowpass'); }
  else if (k === 'super') { tone(200, 1600, .7, .25, 'sawtooth'); noise(.7, 300, 6000, .25, 'bandpass', 3); }
  else if (k === 'click') tone(700, 900, .05, .12, 'square');
  else if (k === 'cheer') { noise(1.4, 900, 1500, .25, 'bandpass', .6); }
  else if (k === 'count') tone(660, 660, .18, .25, 'square');
  else if (k === 'go') { tone(880, 1320, .35, .3, 'square'); tone(440, 660, .35, .2, 'sawtooth'); }
}
function music(dt) { // 140 bpm drum + bass loop, scheduled in 16th steps
  if (!AC || !musicOn || !(G.state === 'fight' || G.state === 'super')) return; musicT -= dt; if (musicT > 0) return; musicT += 60 / 140 / 4;
  const s = musicStep++ % 32, t = AC.currentTime + .02;
  if (s % 8 === 0 || s === 22) tone(110, 40, .18, .5, 'sine'); if (s % 8 === 4) noise(.12, 2200, 900, .25);
  if (s % 2 === 0) noise(.03, 9000, 7000, .05, 'highpass');
  const bass = [45, 45, 48, 43][Math.floor(s / 8)]; if (s % 4 !== 3) { const o = AC.createOscillator(), gg = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = 440 * Math.pow(2, (bass - 69) / 12); gg.gain.setValueAtTime(.06, t); gg.gain.exponentialRampToValueAtTime(.001, t + .12); const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; o.connect(f); f.connect(gg); gg.connect(master); o.start(t); o.stop(t + .14); }
}

// ---------------------------------------------------------------- input
const K = {}, prevK = {};
addEventListener('keydown', e => { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); K[e.code] = true; audio(); });
addEventListener('keyup', e => K[e.code] = false);
const T = { dx: 0, dy: 0, btn: {}, prev: {} }; // touch state
function pressed(code) { return K[code] && !prevK[code]; }
function readPlayer() {
  const kx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0);
  const up = K.KeyW || K.ArrowUp || T.dy < -.55, down = K.KeyS || K.ArrowDown || T.dy > .6;
  const tp = b => T.btn[b] && !T.prev[b];
  const inp = { dx: kx || (Math.abs(T.dx) > .25 ? Math.sign(T.dx) * Math.min(1, Math.abs(T.dx) * 1.3) : 0), up, down,
    downP: pressed('KeyS') || pressed('ArrowDown') || (T.dy > .6 && !T.wasDown),
    jumpP: pressed('Space') || pressed('KeyW') || pressed('ArrowUp') || tp('jump'), lightP: pressed('KeyJ') || tp('light'), heavyP: pressed('KeyK') || tp('heavy'),
    specP: pressed('KeyL') || tp('special'), superP: pressed('KeyI') || tp('super'), shield: K.ShiftLeft || K.ShiftRight || K.KeyU || T.btn.shield,
    jumpHeld: K.Space || K.KeyW || K.ArrowUp || T.btn.jump || T.dy < -.5 };
  if (T.dy < -.62 && !T.wasUp) inp.jumpP = true; T.wasUp = T.dy < -.62;
  T.wasDown = T.dy > .6; Object.assign(T.prev, T.btn); Object.assign(prevK, K); return inp;
}
// buffered presses survive a few frames so quick taps are never lost during hitstop or busy states
function buffer(f, inp) { for (const k of ['jumpP', 'lightP', 'heavyP', 'specP', 'superP']) { if (inp[k]) f.buf[k] = .15; else if (f.buf[k] > 0) { f.buf[k] -= 1 / 60; inp[k] = true; } } return inp; }
function consume(f, k) { f.buf[k] = 0; }

// ---------------------------------------------------------------- game state
const G = { state: 'boot', t: 0, arena: ALL[0], F: [], proj: [], cam: { x: 800, y: 450, z: 1, tx: 800, ty: 450, tz: 1, shake: 0 }, hitstop: 0, slow: 1, slowT: 0, sup: null, diff: 1, stocks: 3, demo: false, hype: 0, flash: 0, impact: 0 };
window.__T = TEST ? G : undefined;
function newFighter(ck, side, ai) {
  const c = BY[ck], a = G.arena;
  return { c, side, team: TEAM[side], ai, x: a.spawn[side], y: a.main.y, vx: 0, vy: 0, face: side ? -1 : 1, ground: 'main', jumps: 1, pct: 0, stocks: G.stocks, act: 'idle', at: 0, mv: null, hitList: null,
    stun: 0, inv: 0, shield: 1, meter: 0, sx: 1, sy: 1, rot: 0, ghosts: [], flash: 0, pose: 'idle', prevPose: 'idle', poseT: 0, upUsed: false, dropT: 0, ledgeCD: 0, kos: 0, dealt: 0, buf: {}, aiT: 0, aiHold: { dx: 0 }, pctShake: 0, dispPct: 0 };
}
const other = f => G.F[1 - G.F.indexOf(f)];
function setAct(f, a) { f.act = a; f.at = 0; }
function startMove(f, m, name) { f.slashed = false; setAct(f, 'atk'); f.mv = m; f.mvName = name; f.hitList = new Set(); f.fired = false; if (name === 'heavy' || name === 'special') sfx('whoosh'); }

// ---------------------------------------------------------------- physics + state machine
const GRAV = 2900;
function surfaces() { const a = G.arena; return [{ ...a.main, solid: 1 }, ...a.plats]; }
function update(f, dt, inp) {
  const o = other(f), a = G.arena, c = f.c;
  f.at += dt; f.coyote = (f.coyote || 0) - dt; f.inv = Math.max(0, f.inv - dt);
  if (f.jumpT > 0) { f.jumpT -= dt; if (!inp.jumpHeld && f.vy < -300 && !f.ai) { f.vy *= .5; f.jumpT = 0; } } f.flash = Math.max(0, f.flash - dt); f.dropT -= dt; f.ledgeCD -= dt; f.pctShake = Math.max(0, f.pctShake - dt);
  f.sx = lerp(f.sx, 1, 1 - Math.exp(-14 * dt)); f.sy = lerp(f.sy, 1, 1 - Math.exp(-14 * dt));
  if (f.act !== 'shield') f.shield = Math.min(1, f.shield + dt * .15);
  for (const gh of f.ghosts) gh.t += dt; f.ghosts = f.ghosts.filter(gh => gh.t < .22);
  if (f.act === 'dead') { if (f.at > 1.4 && f.stocks > 0) { setAct(f, 'respawn'); f.x = 800; f.y = a.respawnY; f.vx = f.vy = 0; f.pct = 0; f.inv = 2.5; } return; }
  if (f.act === 'respawn') { f.vx = f.vy = 0; if ((f.at > .6 && (inp.dx || inp.jumpP || inp.lightP || inp.down)) || f.at > 2.6) { setAct(f, 'air'); f.ground = null; } return; }
  if (f.act === 'ledge') { f.vx = f.vy = 0; f.jumps = 1; f.upUsed = false; if (inp.jumpP || inp.up) { consume(f, 'jumpP'); f.y = a.main.y; f.x = f.ledge < 0 ? a.main.x0 + 50 : a.main.x1 - 50; f.ground = 'main'; setAct(f, 'idle'); f.inv = .25; f.sy = 1.2; f.sx = .85; dust(f.x, f.y); } else if (inp.down || Math.sign(inp.dx) === f.ledge || f.at > 2.5) { setAct(f, 'air'); f.ledgeCD = .6; } return; }
  const actionable = f.act === 'idle' || f.act === 'run' || f.act === 'air' || (f.act === 'land' && f.at > .06);
  const grounded = f.ground != null;
  if (f.act === 'stun') { f.stun -= dt; if (f.stun <= 0) setAct(f, grounded ? 'idle' : 'air'); }
  if (f.act === 'shield') { f.shield -= dt * .18; if (!inp.shield) setAct(f, 'idle'); else if (inp.dx && Math.abs(inp.dx) > .6) roll(f, Math.sign(inp.dx)); else if (inp.jumpP) { consume(f, 'jumpP'); jump(f); } if (f.shield <= 0) { setAct(f, 'stun'); f.stun = 1.6; f.shield = .4; text(f.x, f.y - 280, 'SCUDO ROTTO!', '#ff4a4a'); sfx('big'); } }
  if (f.act === 'roll' && f.at > .36) setAct(f, grounded ? 'idle' : 'air');
  if (f.act === 'land' && f.at > .08) setAct(f, 'idle');
  if (f.act === 'down' && (f.at > .5 || (f.at > .2 && (inp.jumpP || inp.dx || inp.lightP)))) { setAct(f, 'getup'); f.inv = .35; }
  if (f.act === 'getup' && f.at > .22) setAct(f, 'idle');
  f.afterSup = Math.max(0, (f.afterSup || 0) - dt);
  if (f.act === 'atk') {
    const m = f.mv; if (m.upd) m.upd(f, dt, inp);
    if (m.hit && f.at >= m.hit.t[0] && f.at <= m.hit.t[1]) { if (!f.slashed) { f.slashed = true; const hv = f.mvName === 'heavy'; FX.slash(f.x + f.face * (m.hit.x * .55), f.y + m.hit.y, f.face, c.col, hv ? 1.25 : .8, f.mvName === 'rise'); if (hv) f.ghosts.push(ghost(f)); } tryHit(f, o, m.hit); }
    if (f.at >= m.dur) { f.mv = null; setAct(f, grounded ? 'idle' : 'air'); if (grounded) f.lag = 0; }
  }
  if (actionable) {
    if (inp.superP && f.meter >= 100 && o.act !== 'dead') { consume(f, 'superP'); startSuper(f); return; }
    if (inp.specP) { consume(f, 'specP'); if (!grounded && inp.up && !f.upUsed) { f.upUsed = true; startMove(f, move(c, 'rise'), 'rise'); f.vy = -1350; f.vx = inp.dx * 300; f.sy = 1.3; f.sx = .8; elemTrail(f); sfx('jump'); } else startSpecial(f, inp); }
    else if (inp.heavyP) { consume(f, 'heavyP'); if (inp.dx) f.face = Math.sign(inp.dx); startMove(f, move(c, grounded ? 'heavy' : 'air'), grounded ? 'heavy' : 'air'); }
    else if (inp.lightP) { consume(f, 'lightP'); if (inp.dx) f.face = Math.sign(inp.dx); if (grounded && inp.up) { startMove(f, move(c, 'rise'), 'rise'); f.vy = -620; f.ground = null; f.sy = 1.2; f.sx = .85; } else if (grounded) startMove(f, move(c, 'light'), 'light'); else startMove(f, move(c, inp.up ? 'rise' : 'air'), 'air'); }
    else if (inp.shield) { if (grounded) { if (inp.dx && Math.abs(inp.dx) > .6) roll(f, Math.sign(inp.dx)); else { setAct(f, 'shield'); sfx('shield'); } } else if (!f.airDodged) { f.airDodged = true; roll(f, Math.sign(inp.dx) || 0); } }
    else if (inp.jumpP && (grounded || f.coyote > 0 || f.jumps > 0)) { consume(f, 'jumpP'); jump(f); }
    else if (grounded && inp.downP && f.ground !== 'main') { f.dropT = .3; f.ground = null; f.y += 4; setAct(f, 'air'); }
  }
  // movement
  const moveOK = actionable || (f.act === 'atk' && f.mv.air);
  if (grounded) {
    if (moveOK && f.act !== 'atk') { const tv = inp.dx * c.run; f.vx += clamp(tv - f.vx, -4200 * dt, 4200 * dt); if (inp.dx) { f.face = Math.sign(inp.dx); if (f.act !== 'land') setAct2(f, 'run'); } else if (f.act === 'run') setAct2(f, 'idle'); }
    else f.vx *= Math.exp(-9 * dt);
    if (f.act === 'run' && Math.abs(f.vx) > 300 && Math.random() < dt * 6) FX.dust(f.x - f.face * 30, f.y, f.face, .6);
  } else {
    if (f.act === 'stun') { f.vx *= Math.exp(-1.5 * dt); f.vx += inp.dx * 500 * dt; f.vy += GRAV * .55 * dt; f.rot += (f.tumble ? f.face * -10 : 0) * dt; }
    else { if (moveOK || f.act === 'atk') { const tv = inp.dx * c.air; f.vx += clamp(tv - f.vx, -2600 * dt, 2600 * dt); } if (f.act !== 'roll') { f.vy += GRAV * dt; if (inp.down && f.vy > -100 && moveOK) f.vy = Math.max(f.vy, 1700); } }
    f.vy = Math.min(f.vy, f.act === 'stun' ? 2600 : 1500);
  }
  if (f.act === 'roll') { f.vx = f.rollDir * (grounded ? 760 : 600) * (1 - f.at / .36); if (!grounded) f.vy = f.rollDir ? 0 : f.vy * .5; if (f.at % .05 < dt) f.ghosts.push(ghost(f)); }
  // integrate
  const py = f.y; f.x += f.vx * dt; f.y += f.vy * dt;
  // collisions
  const was = f.ground; f.ground = null;
  if (f.vy >= 0) for (const s of surfaces()) { if (!s.solid && f.dropT > 0) continue; if (py <= s.y + 1 && f.y >= s.y && f.x > s.x0 - 8 && f.x < s.x1 + 8) { f.y = s.y; f.ground = s.solid ? 'main' : s; break; } }
  const m = a.main; if (f.y > m.y + 4 && f.x > m.x0 - 30 && f.x < m.x1 + 30) { const left = f.x - m.x0 < m.x1 - f.x; f.x = left ? m.x0 - 30 : m.x1 + 30; f.vx = f.act === 'stun' ? -f.vx * .5 : 0; }
  if (f.ground) { if (!was) land(f); f.vy = 0; } else if (was && f.act !== 'stun') { if (f.act === 'idle' || f.act === 'run') { setAct(f, 'air'); f.coyote = .09; } f.jumps = Math.max(f.jumps, 1); }
  // ledge grab
  if (!f.ground && f.vy > 0 && f.ledgeCD <= 0 && (f.act === 'air' || (f.act === 'atk' && f.mvName === 'rise'))) for (const s of [-1, 1]) { const ex = s < 0 ? m.x0 : m.x1; if (Math.abs(f.x - (ex + s * 30)) < 55 && f.y > m.y + 10 && f.y < m.y + 150 && o.act !== 'ledge') { setAct(f, 'ledge'); f.ledge = s; f.x = ex + s * 28; f.y = m.y + 120; f.face = -s; f.inv = .4; f.mv = null; } }
  // blast zones
  const b = a.blast; if (f.x < b.l || f.x > b.r || f.y > b.b || f.y < b.t) koFighter(f);
}
function setAct2(f, a) { if (f.act !== a) setAct(f, a); }
function jump(f) { const gnd = f.ground != null || f.coyote > 0; f.coyote = 0; f.jumpT = .16; f.vy = -(gnd ? f.c.jump : f.c.jump * .92); if (!gnd) { f.jumps--; FX.dust(f.x, f.y + 10, 0, .7); FX.shock(f.x, f.y, '#ffffffaa', 60); } else { f.jumps = 1; FX.dust(f.x, f.y); } f.ground = null; setAct(f, 'air'); f.sy = 1.25; f.sx = .8; sfx('jump'); }
function land(f) { f.jumps = 1; f.upUsed = false; f.airDodged = false; f.sy = .78; f.sx = 1.2; FX.dust(f.x, f.y, 0, .8); sfx('land'); if (f.act === 'atk' && f.mv.air) { f.mv = null; setAct(f, 'land'); } else if (f.act === 'air') setAct(f, 'land'); else if (f.act === 'stun' && f.tumble) { f.rot = 0; f.tumble = false; setAct(f, 'down'); FX.dust(f.x, f.y, 0, 1.3); } }
function roll(f, dir) { setAct(f, 'roll'); f.rollDir = dir; f.inv = .3; if (dir) f.face = dir; sfx('whoosh'); FX.dust(f.x, f.y, dir); }
function ghost(f) { return { k: f.c.k + '_' + f.pose, x: f.x, y: f.y, face: f.face, rot: f.rot, t: 0 }; }
function dust(x, y) { FX.dust(x, y); }
function text(x, y, s, c, sc) { FX.text(x, y, s, c, sc); }

// ---------------------------------------------------------------- combat
function hurt(o) { return { x0: o.x, y0: o.y - 25, y1: o.y - o.c.h * .85, r: 58 }; }
function overlap(x, y, r, o) { const h = hurt(o); const cy = clamp(y, h.y1, h.y0); return Math.hypot(x - h.x0, y - cy) < r + h.r; }
function tryHit(f, o, h, key = 'h') { if (f.hitList.has(key) || o.act === 'dead' || o.act === 'respawn') return; const hx = f.x + f.face * h.x, hy = f.y + h.y; if (overlap(hx, hy, h.r, o)) { f.hitList.add(key); applyHit(f, o, h, hx, hy); } }
function applyHit(f, o, h, hx, hy, opts = {}) {
  if (o.inv > 0 && !opts.force) return false;
  if (o.act === 'shield' && !opts.force) { o.shield -= h.d * .045; o.vx = f.face * 260; G.hitstop = .06; FX.shock(o.x, o.y - 130, '#8ffcff', 110); sfx('shield'); f.vx = -f.face * 180; return false; }
  o.pct = Math.min(999, o.pct + h.d); f.dealt += h.d; o.pctShake = .35; f.meter = Math.min(100, f.meter + h.d * 1.6); o.meter = Math.min(100, o.meter + h.d * .8);
  const kb = (h.b + o.pct * h.g) / o.c.w, ang = h.a * Math.PI / 180, dir = opts.dir || f.face;
  o.vx = Math.cos(ang) * kb * dir; o.vy = -Math.sin(ang) * kb; if (o.ground && o.vy > -200) o.vy = -260; o.ground = null;
  setAct(o, 'stun'); o.mv = null; o.stun = .1 + kb * .00036; o.tumble = kb > 1100; o.face = -dir; o.flash = .14; o.rot = 0; o.launch = kb;
  const big = kb > 1150 || h.d >= 14;
  G.hitstop = Math.min(.2, .05 + h.d * .0045 + (big ? .06 : 0)); G.cam.shake = Math.min(40, 6 + h.d * 1.3 + (big ? 14 : 0));
  if (big) { G.impact = .07; G.cam.punch = .07; }
  const e = f.c.elem;
  if (opts.fx !== false) {
    if (e === 'ink' && h.d > 9) FX.ink(hx, hy, .55); else if (e === 'spark' && h.d > 9) FX.sparks(hx, hy, 34); else if ((e === 'nano' || e === 'shard') && h.d > 8) { FX.pixels(hx, hy, f.c.col, 18, 1.2); if (e === 'shard') FX.shards(hx, hy, 8); }
    else if (e === 'bolt' && h.d > 8) { FX.bolt(hx - dir * 120, hy - 40, hx + dir * 80, hy + 20); FX.pixels(hx, hy, '#b44dff', 12); }
    FX.burst(hx, hy, { size: .55 + h.d * .045, c1: f.c.col, c2: '#fff27a' }); FX.flare(hx, hy, f.c.col, .6 + h.d * .05); if (big) { G.lines = { t: .35, col: f.c.col, x: hx, y: hy }; }
    if (h.d >= 9 || big) FX.text(hx, hy - 110, big ? f.c.ono : ['POW!', 'BAM!', 'WHACK!', 'SMACK!'][(Math.random() * 4) | 0], big ? f.c.col : '#ffd23f', big ? 1.15 : .85);
  }
  sfx(big ? 'big' : 'hit'); if (big) { G.hype = 1; sfx('cheer'); }
  if (navigator.vibrate && !f.ai) try { navigator.vibrate(big ? 40 : 15); } catch (e) {}
  return true;
}
function koFighter(f) {
  if (f.act === 'dead') return; const b = G.arena.blast, cm = G.cam;
  const vw = W / cm.z / 2, vh = H / cm.z / 2; const x = clamp(f.x, cm.x - vw + 40, cm.x + vw - 40), y = clamp(f.y - 120, cm.y - vh + 40, cm.y + vh - 40);
  FX.ko(x, y, Math.atan2(f.vy, f.vx) + Math.PI, f.team); FX.text(clamp(x, cm.x - vw + 200, cm.x + vw - 200), clamp(y, cm.y - vh + 150, cm.y + vh - 120), 'K.O.!', '#ff3b4e', 1.6);
  sfx('ko'); G.cam.shake = 40; G.impact = .1; G.hype = 1; f.stocks--; setAct(f, 'dead'); f.vx = f.vy = 0; f.x = 800; f.y = -2000; other(f).kos++;
  if (f.stocks <= 0) { G.slow = .25; G.slowT = 1.4; G.ending = { winner: other(f), t: 0 }; }
}
function startSpecial(f, inp) {
  const sp = SPECIAL[f.c.elem]; if (inp.dx) f.face = Math.sign(inp.dx);
  startMove(f, { ...sp, air: 0, upd: (f, dt) => { if (!f.fired && f.at >= sp.at) { f.fired = true; fireSpecial(f); } if (f.ground == null) { f.vy = Math.min(f.vy, 200); } } }, 'special');
}
function fireSpecial(f) {
  const o = other(f), e = f.c.elem, hx = f.x + f.face * 120, hy = f.y - 150; sfx(f.c.sfx === 'boom' ? 'spark' : f.c.sfx);
  if (e === 'ink') { FX.ink(f.x + f.face * 110, hy + 20, .8); G.cam.shake = 14; if (Math.abs(o.x - (f.x + f.face * 90)) < 230 && Math.abs(o.y - f.y) < 200) applyHit(f, o, { d: 12, b: 560, g: 9, a: 58 }, o.x, o.y - 130); }
  else if (e === 'nano') { G.proj.push({ k: 'nano', f, x: hx, y: hy, vx: f.face * 1500, vy: 0, life: .9, r: 46, h: { d: 9, b: 380, g: 6.5, a: 25 } }); FX.pixels(hx, hy, '#4ff6ff', 16, 1, f.face); }
  else if (e === 'bolt') { const L = 470; FX.bolt(hx, hy, hx + f.face * L, hy + 10, .22); FX.pixels(hx + f.face * L, hy, '#b44dff', 14); const dx = (o.x - hx) * f.face; if (dx > -40 && dx < L + 40 && Math.abs(o.y - 130 - hy) < 150) applyHit(f, o, { d: 11, b: 520, g: 8.5, a: 35 }, o.x, o.y - 130); }
  else if (e === 'shard') { for (const a of [-.22, 0, .22]) G.proj.push({ k: 'shard', f, x: hx, y: hy, vx: Math.cos(a) * 1250 * f.face, vy: Math.sin(a) * 1250, life: .7, r: 34, rot: 0, h: { d: 5, b: 300, g: 5.2, a: 30 } }); FX.shards(hx, hy, 6); }
  else if (e === 'spark') { FX.sparks(f.x + f.face * 120, f.y, 46, 1.3); FX.shock(f.x, f.y - 20, '#ffd23f', 200); G.cam.shake = 22; if (f.ground != null && Math.abs(o.x - f.x) < 260 && Math.abs(o.y - f.y) < 160) applyHit(f, o, { d: 15, b: 600, g: 10, a: 75 }, o.x, o.y - 80, { dir: Math.sign(o.x - f.x) || f.face }); }
}
function elemTrail(f) { const e = f.c.elem; if (e === 'ink') FX.ink(f.x, f.y, .5); else if (e === 'spark') FX.sparks(f.x, f.y, 16, .7); else if (e === 'bolt') FX.bolt(f.x, f.y + 40, f.x, f.y - 200, .2); else FX.pixels(f.x, f.y - 60, f.c.col, 16); }
function updateProj(dt) {
  for (const p of G.proj) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.rot != null) p.rot += dt * 14;
    if (Math.random() < .7) FX.parts.push({ k: 'pix', x: p.x - Math.sign(p.vx) * 20, y: p.y + rnd(-14, 14), vx: -p.vx * .1, vy: rnd(-40, 40), life: .3, t: 0, col: p.k === 'nano' ? '#4ff6ff' : '#bff8ff', r: rnd(5, 10), g: 0 });
    const o = other(p.f); if (overlap(p.x, p.y, p.r, o) && o.act !== 'dead') { if (applyHit(p.f, o, p.h, p.x, p.y, { dir: Math.sign(p.vx) })) FX.pixels(p.x, p.y, '#4ff6ff', 14); p.life = 0; }
  }
  G.proj = G.proj.filter(p => p.life > 0);
}

// ---------------------------------------------------------------- super moves (cut-in + cinematic)
function startSuper(f) {
  const o = other(f); f.meter = 0; G.sup = { f, o, t: 0, hit: Math.abs(o.x - f.x) < 900 && o.inv <= 0 && o.act !== 'dead', ox: o.x, oy: o.y, fx0: f.x, fy0: f.y, done: false }; G.state = 'super'; sfx('super'); setAct(f, 'atk'); f.mv = { dur: 99, frames: [['h1', 99]] };
}
const SUPMAP = { h1: 'sup0', h2: 'sup1', h3: 'sup2', jump: 'sup1' };
function supPose(f) { const m = SUPMAP[f.pose]; if (m && has(f.c.k + '_' + m)) f.pose = m; }
function updateSuper(dt) { updateSuper0(dt); if (G.sup) supPose(G.sup.f); }
function updateSuper0(dt) {
  const S = G.sup, f = S.f, o = S.o, e = f.c.elem; S.t += dt; const t = S.t;
  const CUT = 1.0, END = 2.6;
  if (t < CUT) { f.pose = 'h1'; return; }
  const u = t - CUT;
  if (S.hit) { o.act = 'stun'; o.stun = 1; o.vx = 0; o.vy = 0; }
  f.face = Math.sign(o.x - f.x) || f.face; const side = f.face;
  if (e === 'ink') { if (S.hit) { f.x = lerp(f.x, o.x - side * 140, .3); f.y = o.y; f.pose = Math.floor(u / .08) % 2 ? 'h2' : 'h3'; if (u % .08 < dt) { FX.ink(o.x + rnd(-40, 40), o.y - rnd(80, 200), .4); FX.text(o.x + rnd(-120, 120), o.y - rnd(150, 320), ['PAF', 'BAM', 'POW'][(Math.random() * 3) | 0], '#ffd23f', .6); sfx('hit', .6); f.ghosts.push(ghost(f)); G.cam.shake = 10; } } }
  else if (e === 'nano') { f.pose = u < .7 ? 'h1' : 'h2'; S.dog = { x: lerp(f.x, o.x + side * 60, Math.min(1, u / .6)), y: o.y }; if (u > .55 && u < .6 && S.hit) { FX.burst(o.x, o.y - 100, { size: 1.2, c1: '#ff9a2a' }); FX.text(o.x, o.y - 260, 'GRRRAH!', '#ff9a2a'); sfx('big'); } if (u > .75) { S.beam = 1; if (u % .05 < dt) FX.pixels(o.x, o.y - 140, '#4ff6ff', 10, 1.4); } }
  else if (e === 'bolt') { f.pose = u < .3 ? 'h2' : 'h3'; S.glitch = 1; if (u % .22 < dt) { const x = (S.hit ? o.x : f.x + side * 400) + rnd(-80, 80); FX.bolt(x + rnd(-60, 60), -400, x, o.y - 40, .2); FX.burst(x, o.y - 60, { size: .8, c1: '#b44dff', c2: '#7ff6ff' }); sfx('zap'); G.cam.shake = 16; } }
  else if (e === 'shard') { f.pose = u < .8 ? 'h2' : 'h3'; S.cage = u; if (u % .06 < dt) FX.parts.push({ k: 'shard', x: o.x + rnd(-200, 200), y: o.y - rnd(0, 320), vx: 0, vy: 0, life: .6, t: 0, col: '#8ffcff', r: rnd(14, 26), rot: rnd(0, 6), vr: 8, g: 0 }); }
  else if (e === 'spark') { const p = Math.min(1, u / .9); f.pose = p < 1 ? 'jump' : 'h3'; f.x = lerp(S.fx0, o.x - side * 120, p); f.y = lerp(S.fy0, o.y, p) - Math.sin(p * Math.PI) * 520; if (p >= 1 && !S.slam) { S.slam = 1; G.cam.shake = 40; sfx('boom'); for (let i = -4; i <= 4; i++) FX.sparks(o.x + i * 120, o.y, 18, 1.2); FX.shock(o.x, o.y, '#ffd23f', 420); } }
  if (t >= END && !S.done) {
    S.done = true; f.ghosts = [];
    if (S.hit) { o.act = 'idle'; applyHit(f, o, { d: 28, b: 950, g: 12.5, a: e === 'spark' ? 80 : 40 }, o.x, o.y - 140, { force: true, dir: side }); G.impact = .14; G.hitstop = .25; G.cam.shake = 50; FX.text(o.x, o.y - 330, 'SUPER!', f.c.col, 1.6); FX.burst(o.x, o.y - 140, { size: 2.2, c1: f.c.col }); }
    else FX.text(f.x, f.y - 300, 'MANCATO!', '#ffffff', 1);
    f.mv = null; setAct(f, f.ground ? 'idle' : 'air'); f.afterSup = .55; if (e === 'spark') { f.ground = null; } G.sup = null; G.state = 'fight';
  }
}
function drawCutIn(t) {
  const S = G.sup, f = S.f, c = f.c; const u = Math.min(1, t / .22), out = t > .82 ? (t - .82) / .18 : 0;
  g.fillStyle = `rgba(10,6,20,${.7 * (1 - out)})`; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2, H / 2); g.rotate(-.1); const bh = 380 * (1 - out); g.translate(-W, -bh / 2);
  g.save(); g.beginPath(); g.rect(0, 0, W * 2 * u, bh); g.clip();
  const bgi = A.art.cutin_bg; if (bgi) { g.drawImage(bgi, W * .3 - t * 120, -bh * .6, W * 1.9, bh * 2.2); g.globalCompositeOperation = 'color'; g.fillStyle = c.col; g.globalAlpha = .55; g.fillRect(0, 0, W * 2, bh); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } else { g.fillStyle = c.col; g.fillRect(0, 0, W * 2, bh); }
  g.fillStyle = '#ffffff40'; for (let i = 0; i < 40; i++) { const y = (i * 37) % bh, x = ((t * 3200 + i * 173) % (W * 2)); g.fillRect(x, y, 140 + (i % 4) * 60, 4); }
  const eyes = A.xp[c.k + '_eyes'], fimg = eyes || A.face[c.k];
  if (fimg) { if (eyes) { const h = bh * .86, w = h * eyes.width / eyes.height, x = W * 1.1 + (1 - u) * 700 - t * 50; g.drawImage(eyes, x - w / 2, bh * .07, w, h); g.lineWidth = 8; g.strokeStyle = INK; g.strokeRect(x - w / 2, bh * .07, w, h); } else { const s = bh * 1.2, x = W * 1.12 + (1 - u) * 600 - t * 50; g.drawImage(fimg, x - s / 2, bh / 2 - s / 2, s, s); } }
  g.restore();
  g.lineWidth = 10; g.strokeStyle = '#ffe14a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * 2 * u, 0); g.moveTo(0, bh); g.lineTo(W * 2 * u, bh); g.stroke();
  g.restore();
  // title block
  const k = t < .3 ? t / .3 : 1, sc = (k < 1 ? .6 + k * .5 : 1.1 - Math.min(.1, (t - .3) * .2)) * (1 - out);
  g.save(); g.translate(W * .3, H * .5 + 40); g.rotate(-.1); g.scale(sc, sc);
  g.font = 'italic 900 22px "Barlow Condensed"'; const tag = 'SUPER ATTIVATA · 100%'; const tw = g.measureText(tag).width + 24; g.fillStyle = '#ffe14a'; g.fillRect(-10, -150, tw, 34); g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(-10, -150, tw, 34); g.fillStyle = INK; g.fillText(tag, 2, -126);
  g.font = 'italic 900 96px "Barlow Condensed"'; const words = c.super.split(' '); const lines = words.length > 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [c.super];
  const bw = Math.max(...lines.map(l => g.measureText(l).width)) + 50, bhh = lines.length * 92 + 30; g.fillStyle = INK; g.fillRect(-10 + 12, -100 + 12, bw, bhh); g.fillStyle = '#17121f'; g.fillRect(-10, -100, bw, bhh); g.lineWidth = 6; g.strokeStyle = '#ffe14a'; g.strokeRect(-10, -100, bw, bhh);
  g.fillStyle = '#ffe14a'; lines.forEach((l, i) => g.fillText(l, 14, -18 + i * 92));
  g.font = 'italic 900 26px "Barlow Condensed"'; const nm = c.name + ' — ' + c.title.toUpperCase(); const nw = g.measureText(nm).width + 26; g.fillStyle = INK; g.fillRect(-10, -100 + bhh + 12, nw, 40); g.lineWidth = 4; g.strokeStyle = c.col; g.strokeRect(-10, -100 + bhh + 12, nw, 40); g.fillStyle = c.col; g.fillText(nm, 3, -100 + bhh + 42);
  g.restore();
}
// ---------------------------------------------------------------- AI
const DIFF = [{ react: .32, shield: .08, spec: .15 }, { react: .2, shield: .25, spec: .25 }, { react: .11, shield: .45, spec: .35 }];
function aiInput(f, dt) {
  const o = other(f), D = DIFF[G.diff], a = G.arena, m = a.main; const inp = { dx: f.aiHold.dx, up: false, down: false, shield: f.aiHold.shield > 0 };
  f.aiHold.shield -= dt;
  if (f.act === 'ledge') { if (f.at > D.react * 2) inp.jumpP = true; return inp; }
  if (f.act === 'respawn') { if (f.at > 1) inp.dx = Math.sign(o.x - f.x) || 1; return inp; }
  const off = f.x < m.x0 - 10 || f.x > m.x1 + 10;
  if (off && !f.ground) { inp.dx = f.x < 800 ? 1 : -1; inp.shield = false; if (f.vy > 0 && f.y > m.y - 220 && f.jumps > 0) inp.jumpP = true; else if (f.jumps <= 0 && f.y > m.y - 60 && !f.upUsed && (f.act === 'air')) { inp.up = true; inp.specP = true; } return inp; }
  if (f.meter >= 100 && Math.abs(o.x - f.x) < 700 && o.act !== 'dead' && Math.random() < .5) { inp.superP = true; return inp; }
  f.aiT -= dt; if (f.aiT > 0) return inp; f.aiT = D.react * rnd(.7, 1.3);
  const dx = o.x - f.x, ad = Math.abs(dx), dy = o.y - f.y, reach = f.c.k === 'analista' || f.c.k === 'emmanuel' ? 210 : 175;
  f.aiHold.dx = 0;
  if (o.act === 'dead' || o.act === 'respawn') { f.aiHold.dx = Math.sign(800 - f.x) * (Math.abs(800 - f.x) > 80); return inp; }
  if (o.act === 'atk' && ad < 260 && Math.random() < D.shield) { f.aiHold.shield = .3; inp.shield = true; return inp; }
  f.face = Math.sign(dx) || f.face;
  if (ad < reach && Math.abs(dy) < 160) { const r = Math.random(); inp.dx = Math.sign(dx) * .01; if (!f.ground) inp.lightP = true; else if (o.pct > 90 && r < .55) inp.heavyP = true; else if (r < .45) inp.lightP = true; else if (r < .8) inp.heavyP = true; else inp.specP = true; return inp; }
  if (ad > 360 && Math.random() < D.spec && (f.c.elem === 'nano' || f.c.elem === 'shard' || f.c.elem === 'bolt')) { inp.specP = true; return inp; }
  if (dy < -150 && ad < 300 && f.ground) { inp.jumpP = true; f.aiHold.dx = Math.sign(dx); return inp; }
  if (dy > 150 && f.ground && f.ground !== 'main') { inp.downP = true; return inp; }
  f.aiHold.dx = Math.sign(dx); if (Math.random() < .06 && f.ground) inp.jumpP = true; inp.dx = f.aiHold.dx; return inp;
}

// ---------------------------------------------------------------- drawing
function P(f, ...names) { for (const n of names) if (has(f.c.k + '_' + n)) return n; return 'idle'; }
function cyc(f, base, n, fps, ping) { if (!has(f.c.k + '_' + base + '0')) return null; let i = Math.floor((G.t + f.side * .37) * fps); if (ping) { const m = (n - 1) * 2; i %= m; if (i >= n) i = m - i; } else i %= n; return base + i; }
function pickPose(f) {
  if (f.afterSup > 0) return P(f, 'sup3', 'h4');
  if (G.ending && G.ending.winner === f && f.ground) return P(f, Math.floor(G.t * 3) % 2 ? 'win1' : 'win0', 'idle');
  if (f.act === 'atk' && f.mv) { for (const [p, until] of f.mv.frames) if (f.at < until) return p; return f.mv.frames[f.mv.frames.length - 1][0]; }
  if (f.act === 'run') return cyc(f, 'run', 4, clamp(Math.abs(f.vx) / 46, 7, 13)) || 'run';
  if (f.act === 'roll') return P(f, f.at < .18 ? 'roll0' : 'roll1', 'run');
  if (f.act === 'stun') return f.ground ? P(f, 'hurt0', 'h4') : P(f, f.tumble ? 'hurt1' : 'hurt0', 'jump');
  if (f.act === 'down') return P(f, 'down', 'hurt1', 'jump');
  if (f.act === 'getup') return P(f, 'getup', 'idle');
  if (f.act === 'ledge') return P(f, 'ledge', 'jump');
  if (f.act === 'shield') return P(f, 'block', 'h4');
  if (f.act === 'land') return P(f, 'jump0', 'idle');
  if (f.act === 'air') { if (!has(f.c.k + '_jump1')) return 'jump'; if (f.at < .07 && f.vy < 0) return 'jump0'; return f.vy < -380 ? 'jump1' : f.vy < 260 ? 'jump2' : 'jump3'; }
  return cyc(f, 'idle', 4, 6, true) || 'idle';
}
function drawFighter(f) {
  if (f.act === 'dead') return; const c = f.c;
  if (!((G.state === 'super' && G.sup.f === f) || G.state === 'entrance')) { const p = pickPose(f); if (p !== f.pose) { f.prevPose = f.pose; f.pose = p; f.poseT = 0; } }
  f.poseT += 1 / 60;
  for (const gh of f.ghosts) { const s = A.spr[gh.k]; if (!s) continue; g.save(); g.globalAlpha = (1 - gh.t / .22) * .55; g.translate(gh.x, gh.y); g.rotate(gh.rot); g.scale(gh.face * c.scale, c.scale); g.drawImage(tinted(gh.k, c.col), -s.ax, -s.ay); g.restore(); }
  g.globalAlpha = 1;
  // shadow
  if (f.ground || f.act === 'atk') { g.fillStyle = '#0003'; g.beginPath(); g.ellipse(f.x, f.ground ? f.y : G.arena.main.y, 70, 12, 0, 0, 7); g.fill(); }
  if (f.act === 'respawn') { g.save(); g.fillStyle = f.team; g.globalAlpha = .8; g.beginPath(); g.ellipse(f.x, f.y + 6, 90, 18, 0, 0, 7); g.fill(); g.restore(); }
  const key = c.k + '_' + f.pose, s = A.spr[key]; if (!s) return;
  const breathe = f.act === 'idle' ? Math.sin(G.t * 3.2 + f.side) * .012 : 0, runBob = f.act === 'run' ? Math.abs(Math.sin(G.t * 14)) * -6 : 0;
  const lean = f.act === 'run' ? f.face * clamp(f.vx / 3000, -.12, .12) : f.act === 'stun' && !f.tumble ? -f.face * .18 : 0;
  const shk = G.hitstop > 0 && f.act === 'stun' ? rnd(-6, 6) : 0;
  g.save(); g.translate(f.x + shk, f.y + runBob); g.rotate(f.rot + lean);
  const blink = f.inv > 0 && f.act !== 'roll' && Math.floor(G.t * 20) % 2 ? .55 : 1; g.globalAlpha = blink;
  // smear: previous pose for 2 frames after a change
  if (f.poseT < .05 && A.spr[c.k + '_' + f.prevPose]) { const ps = A.spr[c.k + '_' + f.prevPose]; g.save(); g.scale(f.face * c.scale * f.sx, c.scale * f.sy); g.globalAlpha = .35; g.drawImage(ps.img, -ps.ax, -ps.ay); g.restore(); }
  g.scale(f.face * c.scale * f.sx, c.scale * (f.sy + breathe));
  g.drawImage(outlined(key, f.team), -s.ax - OUTW, -s.ay - OUTW);
  if (f.flash > 0) { g.globalAlpha = Math.min(1, f.flash / .14); g.drawImage(tinted(key, f.flash > .07 ? '#ffffff' : '#ff3b4e'), -s.ax, -s.ay); }
  g.restore(); g.globalAlpha = 1;
  if (f.act === 'shield') { const r = 150 * (.55 + f.shield * .45); g.save(); g.translate(f.x, f.y - c.h * .45); for (let i = 0; i < 3; i++) { g.rotate(G.t * (2 + i)); g.strokeStyle = i ? '#8ffcffaa' : '#ffffffcc'; g.lineWidth = 8 - i * 2; g.beginPath(); g.arc(0, 0, r - i * 14, 0, 4.6); g.stroke(); } g.fillStyle = '#7ff6ff22'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }
  // P1 / CPU marker
  if (G.state === 'fight' && !G.demo) { g.save(); g.translate(f.x, f.y - c.h - 40); g.fillStyle = f.team; g.beginPath(); g.moveTo(-14, -18); g.lineTo(14, -18); g.lineTo(0, 0); g.closePath(); g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.font = 'italic 900 22px "Barlow Condensed"'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeText(f.ai ? 'CPU' : 'P1', 0, -26); g.fillStyle = '#fff'; g.fillText(f.ai ? 'CPU' : 'P1', 0, -26); g.restore(); }
}
function drawProj() {
  for (const p of G.proj) {
    if (p.k === 'nano') { g.save(); g.translate(p.x, p.y); g.fillStyle = '#4ff6ff55'; g.beginPath(); g.arc(0, 0, 54, 0, 7); g.fill(); g.fillStyle = '#4ff6ff'; for (let i = 0; i < 9; i++) { const s = 14 - i; g.fillRect(-Math.sign(p.vx) * i * 14 - s / 2, rnd(-10, 10) - s / 2, s, s); } g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.restore(); }
    else { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = '#8ffcffaa'; g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -30); g.lineTo(18, 0); g.lineTo(0, 26); g.lineTo(-14, 0); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  }
}
function face(x, y, r, k, ring) { const im = A.face[k]; g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.clip(); if (im) g.drawImage(im, x - r * 1.15, y - r * 1.05, r * 2.3, r * 2.3); g.restore(); g.lineWidth = 6; g.strokeStyle = ring; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = 2.5; g.strokeStyle = INK; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.stroke(); }
function drawHUD() {
  const plate = (f, x) => {
    const c = f.c; g.save(); g.translate(x, 16); g.transform(1, 0, -.14, 1, 0, 0);
    g.fillStyle = INK; g.fillRect(8, 8, 380, 116); g.fillStyle = '#211a2d'; g.fillRect(0, 0, 380, 116); g.fillStyle = f.team; g.fillRect(0, 0, 380, 9); g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(0, 0, 380, 116);
    g.save(); g.beginPath(); g.rect(12, 18, 88, 88); g.fillStyle = c.col; g.fill(); g.clip(); const im = A.face[c.k]; if (im) g.drawImage(im, 8, 14, 96, 96); g.restore(); g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(12, 18, 88, 88);
    g.font = 'italic 900 26px "Barlow Condensed"'; g.fillStyle = '#fff'; g.fillText(c.name, 112, 42);
    const tag = f.ai ? 'CPU' : 'P1'; g.font = 'italic 900 15px "Barlow Condensed"'; const tw = g.measureText(tag).width + 12, tx = 112 + g.measureText(c.name).width * 26 / 15 * 0 + 0; g.fillStyle = f.team; const nx = 112 + (() => { g.font = 'italic 900 26px "Barlow Condensed"'; return g.measureText(c.name).width; })() + 22; g.fillRect(nx, 24, tw, 20); g.fillStyle = '#fff'; g.font = 'italic 900 15px "Barlow Condensed"'; g.fillText(tag, nx + 6, 40);
    f.dispPct = lerp(f.dispPct, f.pct, .3); const p = Math.round(f.dispPct), col = p < 35 ? '#ffffff' : p < 70 ? '#ffe14a' : p < 110 ? '#ff9a2a' : '#ff3b4e';
    const sh = f.pctShake > 0 ? rnd(-5, 5) : 0; g.save(); g.translate(112 + sh, 100 + sh); const sc = 1 + f.pctShake * .8; g.scale(sc, sc); g.font = 'italic 900 64px "Barlow Condensed"'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = INK; g.strokeText(p + '%', 0, 0); g.fillStyle = col; g.fillText(p + '%', 0, 0); g.restore();
    for (let i = 0; i < G.stocks; i++) { const sx = 360 - i * 26, sy = 34; g.fillStyle = i < f.stocks ? f.team : '#ffffff22'; g.beginPath(); g.arc(sx, sy, 9, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
    const full = f.meter >= 100; for (let i = 0; i < 4; i++) { const v = clamp(f.meter / 25 - i, 0, 1), x0 = 232 + i * 34; g.fillStyle = INK; g.fillRect(x0, 86, 30, 16); g.fillStyle = full ? (Math.sin(G.t * 12) > 0 ? '#fff' : '#ffe14a') : c.col; g.fillRect(x0 + 2, 88, 26 * v, 12); }
    if (full) { g.font = 'italic 900 16px "Barlow Condensed"'; g.fillStyle = '#ffe14a'; g.fillText('SUPER PRONTA!' + (f.ai ? '' : '  (I / ★)'), 232, 78); }
    g.restore();
  };
  plate(G.F[0], 34); plate(G.F[1], W - 420);
  for (const f of G.F) { if (f.act === 'dead') continue; const s = toScreen(f.x, f.y - f.c.h / 2); if (s.x < 0 || s.x > W || s.y < 0 || s.y > H) { const x = clamp(s.x, 60, W - 60), y = clamp(s.y, 170, H - 60); g.fillStyle = f.team; g.beginPath(); g.arc(x, y, 50, 0, 7); g.fill(); face(x, y, 40, f.c.k, '#fff'); } }
}
function toScreen(x, y) { const c = G.cam; return { x: (x - c.x) * c.z + W / 2, y: (y - c.y) * c.z + H / 2 }; }
const STAMP = { 'VIA!': ['#ffe14a', INK], 'FINE!': ['#2f8bff', '#fff'], 'K.O.!': ['#ff3b4e', '#fff'], 'SUPER!': ['#b44dff', '#fff'], 'VITTORIA!': ['#ffe14a', INK], '3': ['#2b223b', '#22e6d4'], '2': ['#2b223b', '#ff7a1a'], '1': ['#2b223b', '#ff3b4e'], 'PREPARATI!': ['#ffe14a', INK] };
function stampText(txt, col, sc, y = H / 2, rot = -.06) {
  const [bg, fg] = STAMP[txt] || [col, INK]; g.save(); g.translate(W / 2, y); g.rotate(rot); g.scale(sc, sc);
  g.font = 'italic 900 150px "Barlow Condensed",Impact,sans-serif'; const w = Math.max(220, g.measureText(txt).width + 110), h = 190;
  g.fillStyle = INK; g.fillRect(-w / 2 + 14, -h / 2 + 14, w, h); g.fillStyle = bg; g.fillRect(-w / 2, -h / 2, w, h); g.lineWidth = 8; g.strokeStyle = INK; g.strokeRect(-w / 2, -h / 2, w, h);
  g.fillStyle = '#ffffff22'; for (let x = -w / 2 + 8; x < w / 2; x += 14) for (let yy = -h / 2 + 8; yy < h / 2; yy += 14) g.fillRect(x, yy, 3, 3);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (fg !== INK) { g.lineWidth = 14; g.strokeStyle = INK; g.strokeText(txt, 0, 8); } g.fillStyle = fg; g.fillText(txt, 0, 8); g.restore();
}
// ---------------------------------------------------------------- camera
function updateCam(dt) {
  const c = G.cam, live = G.F.filter(f => f.act !== 'dead');
  if (G.focus) { c.tx = G.focus.x; c.ty = G.focus.y; c.tz = G.focus.z; }
  else if (live.length) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const f of live) { x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); y0 = Math.min(y0, f.y - f.c.h); y1 = Math.max(y1, f.y); }
    c.tx = clamp((x0 + x1) / 2, 300, 1300); c.ty = clamp((y0 + y1) / 2 + 20, 150, 560);
    c.tz = clamp(Math.min(W / (x1 - x0 + 900), H / (y1 - y0 + 520)), .62, 1.3);
  }
  const k = 1 - Math.exp(-(G.focus ? 7 : 4) * dt); c.x = lerp(c.x, c.tx, k); c.y = lerp(c.y, c.ty, k); c.z = lerp(c.z, c.tz + (c.punch > 0 ? .08 : 0), k);
  c.punch = (c.punch || 0) - dt; c.shake *= Math.exp(-9 * dt); if (c.shake < .3) c.shake = 0;
}
function render(dt) {
  const c = G.cam, a = G.arena;
  // backdrop with mild parallax
  g.save(); const bs = Math.max(1.06, 1.08 + (c.z - 1) * .25); g.translate(W / 2, H / 2); g.scale(bs, bs); g.translate(-W / 2 - (c.x - 800) * .18, -H / 2 - (c.y - 450) * .1);
  a.bg(g, G.t, dt, G.hype); g.restore();
  g.save(); const sh = c.shake; g.translate(W / 2 + rnd(-sh, sh), H / 2 + rnd(-sh, sh)); g.scale(c.z, c.z); g.translate(-c.x, -c.y);
  a.fg(g, G.t);
  if (G.sup && G.sup.dog && A.sesia) { const d = G.sup.dog, s = A.sesia, sc = .55; g.save(); g.translate(d.x, d.y); g.scale(G.sup.f.face * sc, sc); g.drawImage(s, -s.width / 2, -s.height * .95); g.restore(); }
  for (const f of G.F) drawFighter(f);
  if (G.sup && G.sup.beam) { const S = G.sup, f = S.f, y = f.y - 150; g.save(); const w = 60 + Math.sin(G.t * 60) * 10; const x0 = f.x + f.face * 120, x1 = S.o.x + f.face * 80; g.fillStyle = '#4ff6ffaa'; g.fillRect(Math.min(x0, x1), y - w, Math.abs(x1 - x0), w * 2); g.fillStyle = '#ffffff'; g.fillRect(Math.min(x0, x1), y - w * .35, Math.abs(x1 - x0), w * .7); g.restore(); }
  if (G.sup && G.sup.cage != null) { const o = G.sup.o, u = G.sup.cage; g.save(); g.translate(o.x, o.y - 150); g.rotate(G.t * 2); g.strokeStyle = '#8ffcff'; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.strokeRect(-150 * Math.min(1, u * 2), -150 * Math.min(1, u * 2), 300 * Math.min(1, u * 2), 300 * Math.min(1, u * 2)); } g.restore(); }
  drawProj(); FX.draw(g);
  g.restore();
  a.over(g, G.t, dt);
  if (G.sup && G.sup.glitch) { for (let i = 0; i < 6; i++) { const y = rnd(0, H), h = rnd(10, 40); g.drawImage(cv, 0, y, W, h, rnd(-40, 40), y, W, h); } g.fillStyle = '#b44dff22'; g.fillRect(0, 0, W, H); }
  if (G.lines && G.lines.t > 0) { const L = G.lines, p = toScreen(L.x, L.y), k = L.t / .35; g.save(); g.translate(p.x, p.y); for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + Math.sin(i * 3.7) * .06, r0 = 260 + (i % 5) * 40; g.fillStyle = i % 3 ? `rgba(255,255,255,${.5 * k})` : L.col; g.globalAlpha = i % 3 ? 1 : .55 * k; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a - .012) * 1800, Math.sin(a - .012) * 1800); g.lineTo(Math.cos(a + .012) * 1800, Math.sin(a + .012) * 1800); g.fill(); } g.restore(); g.globalAlpha = 1; }
  if (G.impact > 0) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
}

// ---------------------------------------------------------------- flow
function setupMatch(p1, p2, arena, demo = false) {
  G.arena = arena; G.demo = demo; G.F = [newFighter(p1, 0, demo), newFighter(p2, 1, true)]; G.proj = []; FX.FX.items.length = 0; FX.parts.length = 0; G.ending = null; G.slow = 1; G.sup = null; G.hype = 0;
  G.cam.x = 800; G.cam.y = 450; G.cam.z = 1;
}
function startVS() { G.state = 'vs'; G.vsT = 0; showOnly('skipBtn'); sfx('super'); }
function drawVS(dt) {
  const t = G.vsT, [a, b] = G.F; const bg = A.art.vs_bg; g.fillStyle = INK; g.fillRect(0, 0, W, H); if (bg) { const s = Math.max(W / bg.width, H / bg.height) * (1.05 + t * .02); g.drawImage(bg, W / 2 - bg.width * s / 2, H / 2 - bg.height * s / 2, bg.width * s, bg.height * s); }
  const slide = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
  for (const [f, side] of [[a, 0], [b, 1]]) { const k = f.c.k + '_' + (has(f.c.k + '_intro') ? 'intro' : 'idle'), s = A.spr[k], sc = 600 / A.spr[f.c.k + '_idle'].bh, p = slide(t / .4); g.save(); g.translate(side ? W - 330 + (1 - p) * 600 : 330 - (1 - p) * 600, H + 10); g.scale((side ? -1 : 1) * sc, sc); g.drawImage(outlined(k, f.team), -s.ax - OUTW, -s.ay - OUTW); g.restore();
    const px = side ? W - 40 - 520 : 40; g.save(); g.translate(px + (side ? 1 : -1) * (1 - p) * 700, H - 150); g.transform(1, 0, -.14, 1, 0, 0); g.fillStyle = INK; g.fillRect(10, 10, 520, 120); g.fillStyle = '#211a2d'; g.fillRect(0, 0, 520, 120); g.lineWidth = 5; g.strokeStyle = f.team; g.strokeRect(0, 0, 520, 120); g.font = 'italic 900 18px "Barlow Condensed"'; g.fillStyle = f.team; g.fillRect(16, 12, 110, 26); g.fillStyle = '#fff'; g.fillText(f.ai ? 'CPU' : 'GIOCATORE 1', 24, 32); g.font = 'italic 900 70px "Barlow Condensed"'; g.lineWidth = 10; g.strokeStyle = INK; g.strokeText(f.c.name, 16, 104); g.fillStyle = f.c.col; g.fillText(f.c.name, 16, 104); g.restore(); }
  const r = slide((t - .3) / .25); if (r > 0) { g.save(); g.translate(W / 2, H * .44); g.scale(r, r); g.rotate(-.08); g.fillStyle = INK; g.beginPath(); g.arc(10, 10, 110, 0, 7); g.fill(); g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(0, 0, 110, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); g.font = 'italic 900 130px "Barlow Condensed"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText('VS', 0, 8); g.restore(); }
  if (t > .7) stampText('PREPARATI!', '#ffe14a', .42, H * .7, -.05);
  g.save(); g.font = 'italic 900 26px "Barlow Condensed"'; const an = 'ARENA: ' + G.arena.name.toUpperCase(), aw = g.measureText(an).width + 30; g.translate(W / 2 - aw / 2, 30); g.fillStyle = INK; g.fillRect(0, 0, aw, 44); g.lineWidth = 4; g.strokeStyle = '#ffe14a'; g.strokeRect(0, 0, aw, 44); g.fillStyle = '#fff'; g.fillText(an, 15, 31); g.restore();
}
function startEntrances() { G.state = 'entrance'; G.ent = { i: 0, t: 0 }; showOnly('skipBtn'); }
function updateEntrance(dt) {
  const E = G.ent, f = G.F[E.i]; E.t += dt; const t = E.t;
  G.focus = { x: f.x + f.face * 60, y: f.y - f.c.h * .55, z: 1.55 };
  f.act = 'idle'; const hasIntro = has(f.c.k + '_intro'); f.pose = hasIntro ? (t < .45 ? (cyc(f, 'idle', 4, 6, true) || 'idle') : t < 1.6 ? 'intro' : (cyc(f, 'idle', 4, 6, true) || 'idle')) : (t < .55 ? 'h1' : t < .95 ? 'h3' : t < 1.3 ? 'h4' : 'idle');
  if (t > .45 && t < .5 && hasIntro) { f.sy = .8; f.sx = 1.2; }
  if (t > (has(f.c.k + '_intro') ? .45 : .55) && !E.fx) { E.fx = 1; const hx = f.x + f.face * 130, hy = f.y - 150; const e = f.c.elem; if (e === 'ink') FX.ink(hx, hy, 1.2); else if (e === 'spark') FX.sparks(hx, f.y, 50, 1.3); else if (e === 'bolt') { FX.bolt(hx, -300, hx, f.y, .3); FX.pixels(hx, hy, '#b44dff', 20); } else { FX.pixels(hx, hy, f.c.col, 30, 1.4); if (e === 'shard') FX.shards(hx, hy, 12); } FX.burst(hx, hy, { size: 1.1, c1: f.c.col }); G.cam.shake = 20; sfx(f.c.sfx === 'boom' ? 'spark' : f.c.sfx); G.impact = .05; }
  if (t > 2.1) { E.i++; E.t = 0; E.fx = 0; if (E.i > 1) { G.focus = null; G.state = 'count'; G.count = 0; showOnly('pauseBtn', 'touch'); } }
}
function drawEntranceCard() {
  const E = G.ent; if (!E || G.state !== 'entrance') return; const f = G.F[E.i], c = f.c, t = E.t; const p = Math.min(1, t / .3), side = E.i ? 1 : 0;
  g.save(); const x = side ? W - 40 - (1 - p) * -700 : 40 - (1 - p) * 700; g.translate(side ? x - 760 : x, H - 250); g.fillStyle = '#0b0814dd'; g.beginPath(); g.moveTo(0, 0); g.lineTo(760, 0); g.lineTo(720, 200); g.lineTo(0, 200); g.closePath(); g.fill(); g.lineWidth = 6; g.strokeStyle = c.col; g.stroke();
  g.fillStyle = c.col; g.fillRect(0, 0, 14, 200);
  g.font = 'italic 900 96px "Barlow Condensed",Impact'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = INK; g.strokeText(c.name, 40, 100); g.fillStyle = '#fff'; g.fillText(c.name, 40, 100);
  g.font = 'italic 800 30px "Barlow Condensed"'; g.fillStyle = c.col; g.fillText(c.title.toUpperCase(), 44, 142); g.font = 'italic 600 26px Georgia'; g.fillStyle = '#e8e0f4'; g.fillText('“' + c.quote + '”', 44, 182); g.restore();
}
function drawTitle(dt) { const im = A.art.key_azione; g.fillStyle = INK; g.fillRect(0, 0, W, H); if (!im) return; const z = 1.06 + Math.sin(G.t * .15) * .03; G.t += dt; const s = Math.max(W / im.width, H / im.height) * z; g.drawImage(im, W * .62 - im.width * s / 2, H / 2 - im.height * s / 2, im.width * s, im.height * s); }
function updateCount(dt) { const prev = G.count; G.count += dt; for (const [s, k] of [[0, 'count'], [.6, 'count'], [1.2, 'count'], [1.8, 'go']]) if (prev < s && G.count >= s) sfx(k); if (G.count > 2.4) { G.state = 'fight'; G.matchT0 = G.t; } }
function drawCount() { const t = G.count; const lbl = t < .6 ? '3' : t < 1.2 ? '2' : t < 1.8 ? '1' : 'VIA!'; const u = (t % .6) / .6; stampText(lbl, lbl === 'VIA!' ? '#ff3b4e' : '#ffe14a', lbl === 'VIA!' ? 1 + (1 - Math.min(1, u * 3)) * .6 : 1.4 - u * .4); }

let intro = null;
function showOnly(...ids) { for (const el of document.querySelectorAll('.screen,.hudbtn,#touch,#skipBtn')) el.hidden = !ids.includes(el.id); if (ids.includes('touch') && !matchMedia('(pointer:coarse)').matches) $('touch').hidden = true; }

let last = performance.now(), acc = 0;
function frame(now) {
  let dt = Math.min(.05, (now - last) / 1000); last = now; acc += dt;
  if (G.state === 'intro') { intro.draw(dt); if (intro.done) toTitle(); }
  else if (G.state === 'vs') { G.vsT += dt; drawVS(dt); if (G.vsT > 2.6) startEntrances(); }
  else if (G.state === 'title') drawTitle(dt);
  else if (G.state !== 'boot') {
    while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; }
    render(dt);
    if (G.state === 'super' && G.sup && G.sup.t < 1) drawCutIn(G.sup.t);
    if (['fight', 'super', 'count', 'paused'].includes(G.state) && !G.demo) drawHUD();
    if (G.state === 'count') drawCount(); drawEntranceCard();
    if (G.ending && G.ending.t > .3 && G.state !== 'results') stampText('FINE!', '#ffe14a', Math.min(1.3, .6 + G.ending.t * 1.5));
    if (G.state === 'results') drawResults();
  }
  acc = Math.min(acc, .1); requestAnimationFrame(frame);
}
function step(dt) {
  G.t += dt; if (G.lines) G.lines.t -= dt; G.hype = Math.max(0, G.hype - dt * .4); G.impact = Math.max(0, G.impact - dt);
  if (G.state === 'paused') return;
  let sdt = dt * G.slow; if (G.slowT > 0) { G.slowT -= dt; if (G.slowT <= 0) G.slow = 1; }
  if (G.state === 'entrance') { updateEntrance(dt); for (const f of G.F) { f.sx = lerp(f.sx, 1, .2); f.sy = lerp(f.sy, 1, .2); } FX.update(dt); updateCam(dt); return; }
  if (G.state === 'count') { updateCount(dt); FX.update(dt); updateCam(dt); readPlayer(); return; }
  if (G.state === 'super') { updateSuper(sdt); FX.update(sdt); updateCam(dt); readPlayer(); music(dt); return; }
  if (G.state === 'fight' || G.state === 'demo') {
    const p1 = G.demo ? null : buffer(G.F[0], readPlayer());
    if (G.hitstop > 0) { G.hitstop -= dt; FX.update(sdt * .2); updateCam(dt); return; }
    G.F.forEach((f, i) => update(f, sdt, f.ai ? buffer(f, aiInput(f, sdt)) : p1));
    updateProj(sdt); FX.update(sdt); updateCam(dt); music(dt);
    if (G.ending) { G.ending.t += dt; if (G.ending.t > 2.2) { { G.state = 'results'; G.resT = 0; showOnly('results'); sfx('cheer'); fillResults(); } } }
  }
  if (G.state === 'results') { G.resT += dt; FX.update(dt); }
}

// ---------------------------------------------------------------- results
function fillResults() {
  const w = G.ending.winner, l = other(w), dur = Math.round(G.t - (G.matchT0 || 0)); $('resWho').textContent = (w.ai ? 'CPU ' : 'P1 ') + w.c.name + ' VINCE!'; $('resWho').style.color = w.c.col; $('resQuote').textContent = '“' + w.c.quote + '”';
  const rank = w.ai ? 'K.O.' : (w.stocks >= 3 ? 'S' : w.stocks === 2 ? 'A' : 'B'); $('resRank').textContent = w.ai ? 'SCONFITTA' : 'RANK ' + rank;
  $('resStats').innerHTML = [['K.O. inflitti', w.kos, w.c.col], ['Danno inflitto', Math.round(w.dealt) + '%', '#ff9a2a'], ['Vite rimaste', Math.max(0, w.stocks), '#22e6d4'], ['Durata', `${(dur / 60) | 0}:${String(dur % 60).padStart(2, '0')}`, '#fff']].map(([n, v, c]) => `<div class="rbox" style="--c:${c}"><span>${n}</span><b>${v}</b></div>`).join('');
}
function drawResults() {
  const w = G.ending.winner, c = w.c, t = G.resT; g.fillStyle = '#0b0814cc'; g.fillRect(0, 0, W, H);
  g.fillStyle = c.col; g.fillRect(0, 0, W * .5, H); g.save(); g.translate(W * .27, H * .55); g.rotate(t * .3); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = i % 2 ? c.col + '55' : '#ffffff18'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -1100); g.lineTo(90, -1100); g.fill(); } g.restore();
  const wk = c.k + '_' + (has(c.k + '_win1') ? (t % 1.6 < .8 ? 'win1' : 'win0') : (t % 2.4 < .5 ? 'h3' : 'idle')); const s = A.spr[wk], sc = 560 / A.spr[c.k + '_idle'].bh, bob = Math.sin(t * 3) * 6; g.save(); g.translate(W * .27, H * .95 + bob); g.scale(sc, sc); g.drawImage(outlined(wk, w.team), -s.ax - OUTW, -s.ay - OUTW); g.restore();
  stampText('VITTORIA!', c.col, Math.min(1, t * 3) * .6, 110, -.08);
}

// ---------------------------------------------------------------- menus
let sel = { p1: 'nigo', p2: 'meccanico', arena: 0, diff: 1, stage: 'p1' };
const ROLE = { nigo: 'Picchiatore', emmanuel: 'Evocatore', riccio: 'Velocista', analista: 'Tattico', meccanico: 'Colosso' };
function toTitle() { G.state = 'title'; G.F = []; G.ending = null; showOnly('title', 'soundBtn', 'fsBtn'); }
function idleImg(k) { return `sprites/${k}_${has(k + '_idle0') ? 'idle0' : 'idle'}.webp`; }
function buildSelect() {
  $('cards').innerHTML = CH.map(c => `<button class="fcard" data-k="${c.k}" style="--c:${c.col}"><div class="burst"></div><img src="${idleImg(c.k)}" alt=""><span class="tg">${ROLE[c.k]}</span><div class="nm">${c.name}</div></button>`).join('');
  document.querySelectorAll('.fcard').forEach(b => b.onclick = () => { sfx('click'); sel[sel.stage] = b.dataset.k; renderSel(); });
  $('panP1').onclick = () => { sel.stage = 'p1'; renderSel(); }; $('panP2').onclick = () => { sel.stage = 'p2'; renderSel(); };
  renderSel();
}
function panel(el, k, who, team) { const c = BY[k]; el.style.setProperty('--c', c.col); el.style.setProperty('--t', team); el.innerHTML = `<img class="pf" src="sprites/${k}_face.jpg" alt=""><div class="pi"><span class="who">${who}</span><h3>${c.name}</h3><span class="sp">Super: ${c.super}</span><div class="st">${Object.entries(c.stats).map(([n, v]) => `<span>${n}</span><i><b style="width:${v * 20}%"></b></i>`).join('')}</div></div>`; }
function renderSel() {
  $('selStage').textContent = sel.stage === 'p1' ? 'Scegli il tuo lottatore' : 'Scegli l’avversario'; $('selHint').textContent = sel.stage === 'p1' ? 'P1 sceglie' : 'CPU sceglie'; $('selHint').className = 'chip ' + (sel.stage === 'p1' ? 'r' : 'b');
  document.querySelectorAll('.fcard').forEach(b => { b.classList.toggle('p1', b.dataset.k === sel.p1); b.classList.toggle('p2', b.dataset.k === sel.p2); b.querySelector('.tg').textContent = b.dataset.k === sel.p1 && b.dataset.k === sel.p2 ? 'P1 · CPU' : b.dataset.k === sel.p1 ? 'P1' : b.dataset.k === sel.p2 ? 'CPU' : ROLE[b.dataset.k]; });
  panel($('panP1'), sel.p1, 'GIOCATORE 1', TEAM[0]); panel($('panP2'), sel.p2, 'CPU', TEAM[1]); $('panP1').classList.toggle('active', sel.stage === 'p1'); $('panP2').classList.toggle('active', sel.stage === 'p2');
  $('nextBtn').firstElementChild.textContent = sel.stage === 'p1' ? 'AVANTI ▸' : 'SCEGLI L’ARENA ▸';
}
function thumbOf(a) { if (a.thumb) return a.thumb; if (!a._th) { const c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = c.getContext('2d'); x.scale(.2, .2); a.bg(x, 3, 0); a.fg(x, 3); a._th = c.toDataURL('image/jpeg', .8); } return a._th; }
function buildArenas() {
  $('arGrid').innerHTML = ALL.map((a, i) => `<button class="acard" data-i="${i}"><div class="im" style="background-image:url(${thumbOf(a)})"></div><b>${a.name}</b></button>`).join('') + `<button class="acard" data-i="-1"><div class="im" style="background:#2b223b;display:flex;align-items:center;justify-content:center;font:italic 900 48px var(--D);color:#ffe14a">?</div><b>Arena casuale</b></button>`;
  document.querySelectorAll('.acard').forEach(b => b.onclick = () => { sfx('click'); const i = +b.dataset.i; sel.arena = i < 0 ? (Math.random() * ALL.length) | 0 : i; renderArena(); });
  document.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { sfx('click'); sel.diff = +b.dataset.diff; renderArena(); });
  $('arVs').textContent = BY[sel.p1].name + ' VS ' + BY[sel.p2].name; renderArena();
}
function renderArena() { const a = ALL[sel.arena]; $('arImg').style.backgroundImage = `url(${a.thumb ? a.thumb.replace('th_', 'bg_') : thumbOf(a)})`; $('arName').textContent = a.name; $('arSub').textContent = a.sub;
  document.querySelectorAll('.acard').forEach(b => b.classList.toggle('on', +b.dataset.i === sel.arena)); document.querySelectorAll('[data-diff]').forEach(b => b.classList.toggle('on', +b.dataset.diff === sel.diff)); }
$('playBtn').onclick = () => { audio(); sfx('click'); sel.stage = 'p1'; showOnly('select'); buildSelect(); };
$('onlineBtn').onclick = () => { sfx('click'); $('onlineBtn').querySelector('small').textContent = 'PROSSIMO AGGIORNAMENTO'; };
$('storyBtn').onclick = () => { audio(); sfx('click'); startIntro(); };
$('howBtn').onclick = () => { sfx('click'); showOnly('how', 'soundBtn', 'fsBtn'); };
$('howBack').onclick = () => { sfx('click'); toTitle(); };
$('selBack').onclick = () => { sfx('click'); if (sel.stage === 'p2') { sel.stage = 'p1'; renderSel(); } else toTitle(); };
$('nextBtn').onclick = () => { sfx('click'); if (sel.stage === 'p1') { sel.stage = 'p2'; if (sel.p2 === sel.p1) sel.p2 = CH[(CH.findIndex(c => c.k === sel.p1) + 4) % 5].k; renderSel(); } else { showOnly('arenaScr'); buildArenas(); } };
$('arBack').onclick = () => { sfx('click'); sel.stage = 'p2'; showOnly('select'); buildSelect(); };
$('fightBtn').onclick = () => { sfx('click'); go(); };
function go() { G.diff = sel.diff; setupMatch(sel.p1, sel.p2, ALL[sel.arena]); startVS(); }
$('skipBtn').onclick = () => { if (G.state === 'vs') { startEntrances(); return; } if (G.state === 'intro') { intro.skip(); } else if (G.state === 'entrance') { G.focus = null; G.state = 'count'; G.count = 0; showOnly('pauseBtn', 'touch'); } };
$('pauseBtn').onclick = () => { if (G.state === 'fight') { G.state = 'paused'; showOnly('pause', 'soundBtn', 'fsBtn'); } };
$('resume').onclick = () => { G.state = 'fight'; showOnly('pauseBtn', 'touch'); };
$('quit').onclick = () => toTitle();
$('restart').onclick = () => { sfx('click'); go(); };
$('rematch').onclick = () => { sfx('click'); go(); };
$('reselect').onclick = () => { sfx('click'); sel.stage = 'p1'; showOnly('select'); buildSelect(); };
$('toMenu').onclick = () => toTitle();
$('soundBtn').onclick = () => { audio(); musicOn = !musicOn; if (master) master.gain.value = musicOn ? .55 : 0; $('soundBtn').textContent = musicOn ? '♪' : '✕'; };
$('fsBtn').onclick = () => { const d = document.documentElement; if (!document.fullscreenElement) (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d)?.catch?.(() => {}); else document.exitFullscreen?.(); try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} };
cv.addEventListener('pointerdown', () => { audio(); if (G.state === 'intro') { if (intro.final) intro.next(); else intro.next(); } });
addEventListener('keydown', e => { if (G.state === 'intro' && (e.code === 'Enter' || e.code === 'Space')) intro.next(); if (e.code === 'Escape' || e.code === 'KeyP') { if (G.state === 'fight') $('pauseBtn').onclick(); else if (G.state === 'paused') $('resume').onclick(); } });
function startIntro() { G.state = 'intro'; intro = makeIntro(g, A, CH, k => sfx(k)); showOnly('skipBtn'); }

// touch controls: floating joystick + buttons
{
  const pad = $('pad'), knob = $('knob'); let id = null, ox = 0, oy = 0;
  pad.addEventListener('pointerdown', e => { audio(); id = e.pointerId; ox = e.clientX; oy = e.clientY; pad.setPointerCapture(id); knob.style.left = ox + 'px'; knob.style.top = oy + 'px'; knob.hidden = false; });
  pad.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const dx = e.clientX - ox, dy = e.clientY - oy, r = 60, d = Math.hypot(dx, dy), k = d > r ? r / d : 1; T.dx = dx * k / r; T.dy = dy * k / r; knob.firstElementChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; });
  const end = e => { if (e.pointerId !== id) return; id = null; T.dx = T.dy = 0; knob.hidden = true; }; pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  for (const b of document.querySelectorAll('[data-b]')) { b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); T.btn[b.dataset.b] = true; b.classList.add('dn'); }); const up = () => { T.btn[b.dataset.b] = false; b.classList.remove('dn'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); }
}
setInterval(() => { const sb = document.querySelector('[data-b="super"]'); if (sb && G.F[0]) sb.classList.toggle('ready', G.F[0].meter >= 100); }, 200);

// ---------------------------------------------------------------- boot
(async () => {
  const TIPS = ['<b>Consiglio:</b> più alto è il danno %, più lontano voli.', '<b>Consiglio:</b> riempi la barra e premi ★ per la super con primo piano.', '<b>Consiglio:</b> cadendo vicino al bordo ti aggrappi: premi su per risalire.', '<b>Consiglio:</b> un tocco breve del salto fa un saltello, tenerlo premuto salta più in alto.'];
  $('tip').innerHTML = TIPS[(Math.random() * TIPS.length) | 0];
  await loadAssets(p => $('loadBar').style.width = (p * 100) + '%');
  for (const a of ALL) a.build();
  $('loading').hidden = true; G.state = 'boot';
  if (TEST && location.search.includes('skip')) toTitle(); else { $('startOverlay').hidden = false; }
  $('startOverlay').onclick = () => { $('startOverlay').hidden = true; audio(); startIntro(); };
  requestAnimationFrame(frame);
  if (TEST) Object.assign(window, { __go: (a, b, ar = 0, d = 1) => { sel = { ...sel, p1: a, p2: b, arena: ar, diff: d }; go(); }, __ALL: ALL, __G: G, __intro: () => intro, __sfx: sfx, __startIntro: startIntro, __toTitle: toTitle });
})();
