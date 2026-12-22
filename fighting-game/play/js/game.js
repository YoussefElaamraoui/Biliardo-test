// LA CUMPA — platform fighter core (Canvas 2D, fixed 60 Hz step).
import { ARENAS, W, H } from './arenas.js?v=21';
import { ARENAS2 } from './arenas2.js?v=21';
const ALL = [...ARENAS2];
import * as FXM from './fx.js?v=21';
import * as SPX from './spec.js?v=21';
import { initOnline } from './online.js?v=21';
import { makeIntro } from './intro.js?v=21';

// While an online match re-simulates past frames (Q.on), effects and sounds already played for those frames stay silent.
const Q = { on: false, f: -1, log: new Map(), fresh: false };
function gate(kind) {
  if (Q.f < 0) return true;
  if (Q.on) { for (let i = Q.f - 3; i <= Q.f + 3; i++) if (Q.log.get(i)?.has(kind)) return false; Q.fresh = true; }
  let s = Q.log.get(Q.f); if (!s) { Q.log.set(Q.f, s = new Set()); Q.log.delete(Q.f - 40); } s.add(kind); return true;
}
const FX = { ...FXM }; for (const n of ['toon', 'sheet', 'burst', 'ink', 'sparks', 'pixels', 'shards', 'dust', 'smoke', 'elec', 'bolt', 'shock', 'text', 'ko', 'slash', 'aura']) FX[n] = (...a) => gate(n + (typeof a[0] === 'string' ? a[0] : '')) ? FXM[n](...a) : false;

const SP = { ...SPX }; for (const n of ['gather', 'blot', 'hexburst', 'circuit', 'pillar', 'shatter', 'quake', 'plate', 'riser', 'jab', 'shieldBreak', 'parry']) SP[n] = (...a) => { if (gate('sp' + n)) SPX[n](...a); };

const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const TEST = location.search.includes('test'), TOUCH = matchMedia('(pointer:coarse)').matches;
const INK = '#17121f'; document.body.classList.toggle('touch', TOUCH);

// ---------------------------------------------------------------- drawing engine: fighters, stage and backdrop in WebGL under this canvas (?basic = plain canvas fallback)
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
let gfx3 = !location.search.includes('basic'), V3 = null, V3p = null;
const in3 = () => V3 && V3.on, full3 = () => S3 && V3 && V3.on && !Q.on; let S3 = false, LIGHT = location.search.includes('leggera') || store('lc_leggera') === '1'; // LIGHT: the flat drawn stage, for phones that cannot hold the room in depth
function load3() { // engine first, then the fighters asked for; any failure falls back to the drawn version
  return V3p ??= import(LIGHT ? './r2d.js?v=21' : './scene.js?v=21').then(m => { V3 = new m.View($('gl'), TOUCH); S3 = !LIGHT; FXM.FX.lite = S3; V3.onSwing = FXM.ribbon; V3.onPuff = FXM.trail; V3.onJump = FXM.takeoff; V3.onLand = FXM.touchdown; V3.onSwirl = FXM.swirl; V3.on = false; fitCanvas(); return V3; }).catch(e => { console.warn('WebGL off', e.message); if (!LIGHT) { LIGHT = true; const c = $('gl'), n = c.cloneNode(); c.replaceWith(n); V3 = null; V3p = null; return load3(); } gfx3 = false; V3 = null; });
}
async function ensureFighters(ks) { if (gfx3) { const v = await load3(); if (v) try { await v.load(ks); return; } catch (e) { console.warn(e.message); gfx3 = false; } } await Promise.all(ks.map(ensureChar)); }

// ---------------------------------------------------------------- characters
export const CH = [
  { k: 'nigo', name: 'NIGO', title: 'Lo Strizzacervelli dai Tricipiti', col: '#ff9a2a', ono: 'WHAM!', sfx: 'ink', elem: 'ink', h: 262, w: 1.06, run: 470, air: 380, jump: 1080,
    story: ['Psicologo di giorno. Un pendolo in una mano, tricipiti leggendari nell’altra.', 'Ogni pugno arriva con una diagnosi gratuita.'], quote: 'Parlami di tua madre... dopo questo.',
    stats: { Potenza: 5, Velocità: 2, Portata: 2, Peso: 5 }, special: 'Shock di Rorschach', super: 'SEDUTA DI TRICIPITI' },
  { k: 'emmanuel', name: 'EMMANUEL', title: 'Il Dottore Nano', col: '#22e6d4', ono: 'ZZRAK!', sfx: 'zap', elem: 'nano', h: 245, w: 1.07, run: 520, air: 420, jump: 1150,
    story: ['Scienziato dei materiali. Si è ricostruito il braccio con la nanotecnologia.', 'Sesia, il suo pit bull, morde prima e non fa mai domande.'], quote: 'Sesia. Riporta.',
    stats: { Potenza: 3, Velocità: 3, Portata: 5, Peso: 3 }, special: 'Raggio Nano', super: 'SESIA SCATENATA' },
  { k: 'riccio', name: 'YOUSSEF', title: 'L’Overclocker', col: '#b44dff', ono: 'KZZZT!', sfx: 'zap', elem: 'bolt', h: 238, w: 1.07, run: 600, air: 470, jump: 1200,
    story: ['I suoi occhiali girano su diecimila core.', 'Quando il chip va in overclock, parlano i fulmini.'], quote: 'Sto girando al 110%. Tu sei già in crash.',
    stats: { Potenza: 4, Velocità: 5, Portata: 3, Peso: 2 }, special: 'Arco Overclock', super: '10.000 CORE' },
  { k: 'analista', name: 'MATTY', title: 'Il Rompidati', col: '#3ab8ff', ono: 'KRSSSH!', sfx: 'glass', elem: 'shard', h: 252, w: 1.06, run: 540, air: 440, jump: 1150,
    story: ['Ha già calcolato come perderai.', 'Grafici, ologrammi e una proiezione di colpi a segno del 100%.'], quote: 'Statisticamente, non avevi chance.',
    stats: { Potenza: 3, Velocità: 4, Portata: 4, Peso: 3 }, special: 'Frantuma Dati', super: 'PROIEZIONE TOTALE' },
  { k: 'meccanico', name: 'MARIO', title: 'Il Re dell’Officina', col: '#ff5a1a', ono: 'KRA-KOOM!', sfx: 'boom', elem: 'spark', h: 255, w: 1.08, run: 500, air: 390, jump: 1080,
    story: ['L’officina è il suo castello, la chiave dinamometrica la sua corona.', 'Aggiusta tutto. A partire dalla tua faccia.'], quote: 'Coppia di serraggio: massima.',
    stats: { Potenza: 5, Velocità: 2, Portata: 3, Peso: 4 }, special: 'Schianto a Coppia', super: 'COPPIA MASSIMA' }];
for (const [k, run, air] of [['nigo', 700, 530], ['emmanuel', 790, 590], ['riccio', 920, 680], ['analista', 820, 620], ['meccanico', 750, 560]]) Object.assign(CH.find(c => c.k === k), { run, air }); // the deck is crossed in about a second and a half
for (const c of CH) c.jump = Math.round(c.jump * 1.22 * 1.09 * 1.09); // clears the platforms, which now sit above head height
const BY = Object.fromEntries(CH.map(c => [c.k, c]));
const HOME = { nigo: 'mente', emmanuel: 'lab', riccio: 'server', analista: 'strategia', meccanico: 'garage' };
const TEAM = ['#ff3b4e', '#2f8bff'];

// Defence: every fighter guards in his own way. wear = how fast blows consume it, drain = cost of holding it, regen = recovery per second
const DEF = {
  ink: { name: 'Bende incrociate', tip: 'dura a lungo e carica la super', wear: .7, drain: .15, regen: .14, parry: .1, charge: 1 },
  nano: { name: 'Nanocupola', tip: 'assorbe i proiettili e si ripara da sola', wear: 1, drain: .18, regen: .24, parry: .1, absorb: 1 },
  bolt: { name: 'Gabbia elettrica', tip: 'chi la tocca prende la scossa, ma dura poco', wear: 1.15, drain: .26, regen: .18, parry: .1, shock: 4 },
  shard: { name: 'Specchio dati', tip: 'rimanda i proiettili, scoperto alle spalle', wear: 1, drain: .18, regen: .16, parry: .12, reflect: 1, front: 1 },
  spark: { name: 'Lastra d’acciaio', tip: 'non arretra mai, ma è lenta e scoperta dietro', wear: .6, drain: .12, regen: .1, parry: 0, solid: 1, front: 1, raise: .07 }};
const COOL = { ink: .8, nano: .9, bolt: 1, shard: 1, spark: 1 }; // seconds before the next special; every blow that lands takes a quarter of a second off
// Repetition works as in Smash: only blows that connect are remembered, and a repeated one loses damage and push, never speed
const CODE = { light: 'l', light2: 'm', light3: 'n', dash: 'd', lift: 'i', heavy: 'h', air: 'a', sweep: 's', uph: 'u', spike: 'k', rise: 'r', special: 'x', throw: 't' }, STALE = [.09, .0855, .0764, .0679, .0595, .0505, .0426, .0335, .025];
const codeOf = f => CODE[f.mv && f.mv.id] || CODE[f.mvName] || '?';
const reps = f => { const c = codeOf(f); return (f.used || '').split(c).length - 1; };
const fresh = f => { if (f.mvName === 'super') return 1; const c = codeOf(f), u = f.used || ''; let k = 1; for (let i = 0; i < u.length; i++) if (u[u.length - 1 - i] === c) k -= STALE[i] || 0; return k === 1 ? 1.05 : k; };
// Combos shown in the guide and asked for in training. Keys: j light, k heavy, l special, w jump; v = down, u = up, r = running
const COMBOS = [['Serie', 'lmn', 'j j j'], ['Pesante', 'lmh', 'j j k'], ['Speciale', 'lmx', 'j j l'], ['In aria', 'sia', 'vj uj j'], ['Salto', 'sau', 'vj w j uk'], ['Rincorsa', 'diau', 'rj uj j uk'], ['Completa', 'lmsiau', 'j j vj uj j uk']];
const PADS = { j: ['J', 'Att'], k: ['K', 'Pesante'], l: ['L', 'Spec'], w: ['W', 'Salto'] }, stepText = t => { const m = t.length > 1 ? t[0] : '', b = PADS[t[t.length - 1]][TOUCH ? 1 : 0]; return (m === 'v' ? '↓ ' : m === 'u' ? '↑ ' : m === 'r' ? 'Corri ' : '') + b; };
// Chains: a blow that lands (or is blocked) can be cut short by a stronger one. light x3 > low > lift > heavy > special > super
const RANK = { light: 1, dash: 1, sweep: 2, air: 2, lift: 3, rise: 3, heavy: 4, uph: 4, spike: 4, throw: 9, special: 5, super: 6 };
function chains(f, to) {
  if (f.act !== 'atk') return true; const m = f.mv, cur = f.mvName; if (!m || !m.hit) return false;
  if (cur === 'light' && to === 'light') return f.chain < 2 && f.at >= m.hit.t[1]; // the string also goes on when it misses
  if (!f.hitOK || f.at < m.hit.t[1] - .02) return false;
  if (to === 'jump') return cur === 'sweep' || cur === 'lift' || cur === 'dash' || cur === 'air';
  if (to === 'air') return cur === 'lift' || (cur === 'air' && (f.airs || 0) < 3);
  if (to === 'light') return cur === 'dash';
  return (RANK[to] || 0) > (RANK[cur] || 9);
}

// moves: frames = [pose, until-time], hit = {t:[a,b], x,y (world px, x forward), r, d dmg, b base kb px/s, g growth per %, a angle deg}
const MV = {
  light: { dur: .22, lunge: 230, frames: [['light', .22]], hit: { t: [.035, .095], x: 86, y: -140, r: 62, d: 2, b: 170, g: .5, a: 18 } },
  light2: { dur: .23, lunge: 260, frames: [['h2', .23]], hit: { t: [.035, .1], x: 92, y: -140, r: 68, d: 2, b: 190, g: .5, a: 18 } },
  light3: { dur: .34, lunge: 280, frames: [['h3', .2], ['h4', .34]], hit: { t: [.045, .12], x: 102, y: -140, r: 76, d: 4, b: 860, g: 5, a: 40 } },
  dash: { dur: .38, lunge: 1020, frames: [['h2', .24], ['h4', .38]], hit: { t: [.055, .2], x: 80, y: -110, r: 84, d: 7, b: 500, g: 2.8, a: 76, s: .06 } },
  lift: { dur: .34, air: 1, frames: [['jump', .34]], hit: { t: [.03, .16], x: 40, y: -170, r: 96, d: 5, b: 640, g: 3, a: 84, s: .06 } },
  heavy: { dur: .58, lunge: 330, frames: [['h1', .11], ['h2', .18], ['h3', .38], ['h4', .58]], hit: { t: [.11, .21], x: 125, y: -140, r: 94, d: 13, b: 640, g: 10.5, a: 40 } },
  air: { dur: .3, air: 1, frames: [['jump', .3]], hit: { t: [.035, .16], x: 70, y: -115, r: 92, d: 6, b: 390, g: 4.8, a: 62, s: .1 } },
  grab: { dur: .48, frames: [['h1', .1], ['h2', .48]], grab: 1, hit: { t: [.07, .16], x: 85, y: -130, r: 62, d: 0, b: 0, g: 0, a: 0 } },
  sweep: { dur: .32, frames: [['h3', .16], ['h4', .32]], hit: { t: [.05, .14], x: 105, y: -34, r: 74, d: 5, b: 590, g: 2.8, a: 82, s: .05 } },
  uph: { dur: .52, air: 1, frames: [['h1', .08], ['h3', .3], ['h4', .46]], hit: { t: [.08, .2], x: 40, y: -225, r: 116, d: 13, b: 640, g: 10, a: 86 } },
  spike: { dur: .46, air: 1, frames: [['h2', .1], ['h3', .42]], hit: { t: [.1, .24], x: 34, y: -36, r: 80, d: 12, b: 430, g: 8.5, a: -72 } },
  rise: { dur: .36, air: 1, frames: [['jump', .36]], hit: { t: [.02, .2], x: 20, y: -180, r: 92, d: 5, b: 420, g: 3, a: 85 } },
};
const PER = { // per-character tuning of heavy hits
  nigo: { heavy: { d: 15, b: 680, g: 10.6 }, light: { d: 3 } },
  meccanico: { heavy: { d: 17, b: 680, g: 11.3, y: -70, a: 62, x: 135 }, light: { x: 96 }, light2: { x: 102 }, light3: { x: 112 } },
  riccio: { heavy: { d: 13, g: 11.4, x: 132 }, light: { x: 92 }, light2: { x: 98 }, air: { d: 7 }, spike: { d: 13 }, uph: { d: 14, g: 10.8 } },
  analista: { heavy: { x: 148, r: 98, d: 14 } },
  emmanuel: { heavy: { x: 160, r: 92, d: 14, g: 11 }, light: { d: 3 } }};
function seq(c, name, m) { const k = c.k;
  if (name === 'light' && has(k + '_L0')) return { ...m, frames: [['L0', .03], ['L1', .07], ['L2', .15], ['L3', m.dur]] };
  if (name === 'heavy' && has(k + '_H0')) return { ...m, frames: [['H0', .04], ['H1', .08], ['H2', .12], ['H3', .17], ['H4', .3], ['H5', m.dur]] };
  return m; }
function move(c, name) { const m = seq(c, name, MV[name]), o = (PER[c.k] || {})[name]; return o ? { ...m, hit: { ...m.hit, ...o } } : m; }
const SPECIAL = { // wind-up, release at `at`, held strike, recovery
  ink: { dur: .54, frames: [['h1', .15], ['h2', .18], ['h3', .4], ['h4', .54]], at: .155 },
  nano: { dur: .5, frames: [['h1', .13], ['h2', .2], ['h3', .36], ['h4', .5]], at: .135 },
  bolt: { dur: .5, frames: [['h1', .13], ['h2', .17], ['h3', .38], ['h4', .5]], at: .135 },
  shard: { dur: .5, frames: [['h1', .13], ['h2', .2], ['h3', .4], ['h4', .5]], at: .135 },
  spark: { dur: .64, frames: [['h1', .22], ['h2', .25], ['h3', .52], ['h4', .64]], at: .25 }};

// ---------------------------------------------------------------- assets
const A = { spr: {}, face: {}, sesia: null, out: {}, white: {}, art: {}, xp: {}, hero: {} };
const has = k => !!A.spr[k];
const HEROES = [['nigo', 'idle'], ['nigo', 'h2'], ['nigo', 'win1'], ['emmanuel', 'idle'], ['emmanuel', 'win1'], ['riccio', 'idle'], ['riccio', 'intro'], ['riccio', 'win1'], ['analista', 'idle'], ['meccanico', 'idle'], ['meccanico', 'h1'], ['meccanico', 'win1']];
const heroOf = (k, ...p) => k + '_' + (p.find(q => HEROES.some(h => h[0] === k && h[1] === q)) || 'idle');
async function loadAssets(onProgress) {
  const meta = {}; await Promise.all(CH.map(async c => { const m = await fetch(`spr/${c.k}.json?v=21`).then(r => r.json()); for (const n in m) if (!m[n].v || m[n].b) meta[n] = { ax: m[n].b ? m[n].b[0] : m[n].ax, ay: m[n].b ? m[n].b[1] : m[n].ay, bh: 707 }; }));
  const jobs = []; let n = 0; const total = Object.keys(meta).length + CH.length + 10;
  const img = src => new Promise(r => { const i = new Image(); i.onload = () => { onProgress(++n / total); r(i); }; i.onerror = () => r(null); i.src = src; });
  A.meta = meta; A.loading = {}; A.seq = {};
  const boot = /_(idle|idle0)$/;
  for (const [k, m] of Object.entries(meta)) if (boot.test(k)) jobs.push(img(`spr/${k}.webp?v=21`).then(i => A.spr[k] = { img: i, ...m }));
  for (const c of CH) jobs.push(img(`faces/${c.k}.webp?v=21`).then(i => A.face[c.k] = i));
  jobs.push(img('sprites/sesia.webp?v=21').then(i => A.sesia = i)); SPX.dogImg();
  img('art/key_hd.webp?v=21').then(i => A.art.key = i); for (const n of ['st_bg', 'st_fg', 'sh_server', 'sh_mente', 'sh_lab', 'sh_strategia', 'sh_garage']) img(`art/${n}.webp?v=21`).then(i => A.art[n] = i).catch(() => {}); // the story starts even if these are still on their way
  for (const [k, p] of HEROES) A.hero[k + '_' + p] = null, jobs.push(img(`hero/${k}_${p}.webp?v=21`).then(i => { A.hero[k + '_' + p] = i; }));
  jobs.push(img('sprites/sesia_face.jpg?v=21').then(i => A.face.sesia = i));
  jobs.push(FX.loadVFX().catch(() => {}));
  await Promise.all(jobs); for (const c of CH) A.spr[c.k + '_idle'] ??= A.spr[c.k + '_idle0'];
  for (const c of CH) c.scale = c.h / A.spr[c.k + '_idle'].bh;
  await Promise.all([document.fonts.load('italic 900 40px Kanit'), document.fonts.load('italic 700 40px Kanit')]).catch(() => {});
}
// load every sprite of one fighter (once); resolves when ready
function ensureChar(k) { if (A.loading[k]) return A.loading[k]; const keys = Object.keys(A.meta).filter(n => n.startsWith(k + '_') && !A.spr[n]);
  return A.loading[k] = Promise.all(keys.map(n => new Promise(r => { const i = new Image(); i.onload = () => { A.spr[n] = { img: i, ...A.meta[n] }; r(); }; i.onerror = r; i.src = `spr/${n}.webp?v=21`; }))); }
function art(k, pose) { return A.spr[`${k}_2d_${pose}`] ? `${k}_2d_${pose}` : `${k}_${pose}`; }   // drawn 2D art for menus, VS and results
function tinted(key, col) { const id = key + '#t' + col; if (A.white[id]) return A.white[id]; const s = A.spr[key].img; const c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return A.white[id] = c; }

// ---------------------------------------------------------------- audio (procedural)
let AC = null, master = null, sfxOn = store('lc-snd') !== '2', musicOn = !store('lc-snd') || store('lc-snd') === '0';
const SND = {}, SND_LIST = ['hit', 'big', 'ko', 'whoosh', 'swing', 'jump', 'land', 'shield', 'spark', 'glass', 'zap', 'ink', 'super', 'click', 'count', 'go'];
function audio() { if (AC) { if (AC.state === 'suspended') AC.resume(); return; } try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination);
  for (const n of [...SND_LIST, 'theme']) fetch(`sfx/${n}.${n === 'theme' ? 'mp3' : 'wav'}?v=21`).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => AC.decodeAudioData(b, ok, no))).then(buf => SND[n] = buf).catch(() => {}); } catch (e) {} }
function play(n, vol = 1, rate = 1) { const b = SND[n]; if (!b) return false; const s = AC.createBufferSource(), gg = AC.createGain(); s.buffer = b; s.playbackRate.value = rate * (0.94 + Math.random() * .12); gg.gain.value = vol; s.connect(gg); gg.connect(master); s.start(); return true; }
function noise(dur, f0, f1, vol, type = 'bandpass', q = 1) { if (!AC) return; const t = AC.currentTime, b = AC.createBuffer(1, AC.sampleRate * dur, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = AC.createBufferSource(); s.buffer = b; const f = AC.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const gg = AC.createGain(); gg.gain.value = vol; s.connect(f); f.connect(gg); gg.connect(master); s.start(t); }
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) { if (!AC) return; const t = AC.currentTime + delay, o = AC.createOscillator(), gg = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); gg.gain.setValueAtTime(vol, t); gg.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(gg); gg.connect(master); o.start(t); o.stop(t + dur + .02); }
export function sfx(k, v = 1) {
  if (!gate('s' + k)) return;
  if (!AC || !sfxOn) return;
  const map = { hit: ['hit', .9 * v], big: ['big', 1], whoosh: ['whoosh', .5], jump: ['jump', .45], land: ['land', .5], zap: ['zap', .6], ink: ['ink', .8], glass: ['glass', .55], boom: ['spark', .9], spark: ['spark', .9], shield: ['shield', .5], ko: ['ko', 1], super: ['super', .7], click: ['click', .5], count: ['count', .6], go: ['go', .7] }[k];
  if (map && play(map[0], map[1])) return;
  if (k === 'hit') { tone(150, 70, .09, .32 * v); noise(.05, 1800, 500, .12 * v, 'lowpass'); }
  else if (k === 'big') { tone(110, 45, .22, .45); noise(.12, 1200, 200, .2, 'lowpass'); }
  else if (k === 'whoosh') noise(.12, 600, 1800, .06, 'bandpass', 1.5);
  else if (k === 'jump') tone(260, 420, .07, .06, 'triangle');
  else if (k === 'land') noise(.05, 300, 120, .1, 'lowpass');
  else if (k === 'zap') { tone(700, 300, .12, .07, 'triangle'); noise(.1, 4000, 2500, .05, 'bandpass', 2); }
  else if (k === 'ink') { tone(120, 60, .18, .3); noise(.15, 600, 150, .12, 'lowpass'); }
  else if (k === 'glass') { for (let i = 0; i < 3; i++) tone(rnd(1600, 2600), rnd(1200, 1800), .1, .04, 'sine', i * .03); }
  else if (k === 'boom' || k === 'spark') { tone(80, 35, .4, .5); noise(.3, 900, 80, .22, 'lowpass'); }
  else if (k === 'shield') tone(700, 900, .08, .06, 'sine');
  else if (k === 'ko') { tone(160, 40, .6, .5); noise(.5, 1500, 60, .3, 'lowpass'); }
  else if (k === 'super') { tone(220, 880, .45, .12, 'triangle'); }
  else if (k === 'click') tone(620, 760, .04, .06, 'sine');
  else if (k === 'count') tone(520, 520, .14, .12, 'triangle');
  else if (k === 'go') { tone(660, 990, .3, .15, 'triangle'); }
}
// fight theme: one seamless loop, softer in pause, faded out when the match ends
let MUS = null;
function music() {
  if (!AC || AC.state !== 'running') return; const on = musicOn && sfxOn && SND.theme && ['vs', 'entrance', 'count', 'fight', 'super', 'paused'].includes(G.state), t = AC.currentTime;
  if (on && !MUS) { const b = AC.createBufferSource(), v = AC.createGain(); b.buffer = SND.theme; b.loop = true; b.loopStart = .2; b.loopEnd = .2 + 25.6; v.gain.value = 0; b.connect(v); v.connect(AC.destination); b.start(t, .4); MUS = { b, v, g: -1 }; }
  if (!MUS) return; const g = !on ? 0 : G.state === 'paused' ? .06 : G.state === 'super' ? .10 : .20; if (g !== MUS.g) { MUS.g = g; MUS.v.gain.setTargetAtTime(g, t, on ? .15 : .25); if (!on) { MUS.b.stop(t + 1.2); MUS = null; } }
}

// ---------------------------------------------------------------- input
const K = {}, prevK = {};
const KL = {}; let lastX = 0;
addEventListener('keydown', e => { if (!e.repeat) { KL[e.code] = true; if (e.code === 'KeyA' || e.code === 'ArrowLeft') lastX = -1; if (e.code === 'KeyD' || e.code === 'ArrowRight') lastX = 1; } if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); K[e.code] = true; audio(); });
addEventListener('keyup', e => K[e.code] = false);
const T = { dx: 0, dy: 0, btn: {}, prev: {}, hit: {} }; // touch state
function pressed(code) { return !!KL[code]; }
function readPlayer() {
  const kr = K.KeyD || K.ArrowRight, kl = K.KeyA || K.ArrowLeft, kx = kr && kl ? lastX : kr ? 1 : kl ? -1 : 0;
  const up = K.KeyW || K.ArrowUp || T.dy < -.55, down = K.KeyS || K.ArrowDown || T.dy > .6;
  const tp = b => !!T.hit[b], ax = Math.abs(T.dx);
  const inp = { dx: kx || (ax > .22 ? Math.sign(T.dx) * Math.min(1, .55 + (ax - .22) * 1.6) : 0), up, down,
    downP: pressed('KeyS') || pressed('ArrowDown') || (T.dy > .6 && !T.wasDown),
    jumpP: pressed('Space') || pressed('KeyW') || pressed('ArrowUp') || tp('jump'), lightP: pressed('KeyJ') || tp('light'), heavyP: pressed('KeyK') || tp('heavy'), heavyHeld: K.KeyK || T.btn.heavy, lightHeld: K.KeyJ || T.btn.light, grabP: pressed('KeyO') || ((K.ShiftLeft || K.ShiftRight || K.KeyU || T.btn.shield) && (pressed('KeyJ') || tp('light'))),
    specP: pressed('KeyL') || tp('special'), superP: pressed('KeyI') || tp('super'), shield: K.ShiftLeft || K.ShiftRight || K.KeyU || T.btn.shield,
    jumpHeld: K.Space || K.KeyW || K.ArrowUp || T.btn.jump || T.dy < -.5 };
  if (T.dy < -.62 && !T.wasUp) inp.jumpP = true; T.wasUp = T.dy < -.62;
  T.wasDown = T.dy > .6; Object.assign(T.prev, T.btn); Object.assign(prevK, K); for (const k in KL) delete KL[k]; for (const k in T.hit) delete T.hit[k]; return inp;
}
// buffered presses survive a few frames so quick taps are never lost during hitstop or busy states
function buffer(f, inp) { for (const k of ['jumpP', 'lightP', 'heavyP', 'specP', 'superP', 'grabP']) {
    const aim = k === 'lightP' || k === 'heavyP'; // the direction held with a blow is remembered with it
    if (inp[k]) { f.buf[k] = .16; if (aim) { f.buf.u = inp.up ? 1 : 0; f.buf.d = inp.down ? 1 : 0; } }
    else if (f.buf[k] > 0) { if (!(G.hitstop > 0)) f.buf[k] -= 1 / 60; inp[k] = true; if (aim) { if (f.buf.u) inp.up = true; if (f.buf.d) inp.down = true; } } } return inp; }
function consume(f, k) { f.buf[k] = 0; }

// ---------------------------------------------------------------- game state
const G = { sl: 0, sr: 0, ox: 0, oy: 0, ks: 1, state: 'boot', t: 0, arena: ALL[0], F: [], proj: [], cam: { x: 800, y: 450, z: 1, tx: 800, ty: 450, tz: 1, shake: 0 }, hitstop: 0, slow: 1, slowT: 0, sup: null, diff: 1, stocks: 3, demo: false, hype: 0, flash: 0, impact: 0 };
window.__T = TEST ? G : undefined;
function newFighter(ck, side, ai) {
  const c = BY[ck], a = G.arena;
  return { c, side, team: TEAM[side], ai, x: a.spawn[side], y: a.main.y, vx: 0, vy: 0, face: side ? -1 : 1, ground: 'main', jumps: 1, pct: 0, stocks: G.stocks, act: 'idle', at: 0, mv: null, hitList: null,
    stun: 0, inv: 0, shield: 1, meter: 0, sx: 1, sy: 1, rot: 0, ghosts: [], flash: 0, pose: 'idle', prevPose: 'idle', poseT: 0, upUsed: false, dropT: 0, ledgeCD: 0, kos: 0, dealt: 0, buf: {}, aiT: 0, aiHold: { dx: 0 }, pctShake: 0, dispPct: 0 };
}
const other = f => G.F[1 - G.F.indexOf(f)];
let NET = null; // set by initOnline: { active, side, tick(), hud() ... }
const online = () => !!(NET && NET.active), me = () => G.F[online() ? NET.side : 0];
const tagOf = f => online() ? (f === me() ? 'TU' : 'RIVALE') : f.ai ? (G.train ? 'SPALLA' : 'CPU') : 'P1';
// Every move object is built once per character and carries its id, so snapshots only store the id.
const MOVES = {};
function moveOf(f, id) {
  const key = f.c.k + ':' + id; if (MOVES[key]) return MOVES[key];
  const m = id === 'grab' ? { ...MV.grab } : id === 'throw' ? { dur: .3, frames: [['h3', .2], ['h4', .3]] } : id === 'special' ? specialMove(f.c) : id === 'super' ? superMove(f) : { ...move(f.c, id) };
  m.id = id; return MOVES[key] = m;
}
function setAct(f, a) { f.act = a; f.at = 0; }
function startMove(f, m, name) { f.charge = 0; f.chain = m.id === 'light2' ? 1 : m.id === 'light3' ? 2 : 0; if (name === 'air') f.airs = (f.airs || 0) + 1; f.lastN = -1; f.strk = 0; f.hitOK = false; if (m.lunge && f.ground != null) f.vx = f.face * m.lunge; f.slashed = false; setAct(f, 'atk'); f.mv = m; f.mvName = name; f.hitList = new Set(); f.fired = false; if (AC && sfxOn && (name === 'heavy' || name === 'uph' || name === 'spike' || name === 'special') && gate('swing')) play('swing', .55); else if (AC && sfxOn && (name === 'light' || name === 'sweep' || name === 'dash' || name === 'lift') && gate('jab')) play('whoosh', .3, 1.25); }

// ---------------------------------------------------------------- physics + state machine
const GRAV = 3750, FLOAT = 1732; // normal fall, and fall while reeling from a blow
function surfaces() { const a = G.arena; return [{ ...a.main, solid: 1 }, ...a.plats]; }
function update(f, dt, inp) {
  const o = other(f), a = G.arena, c = f.c;
  f.inp = inp; if (inp.shield && !f.shPrev) f.techBuf = .25; f.shPrev = inp.shield; f.techBuf = (f.techBuf || 0) - dt;
  if (f.act === 'stun' && f.tumble) dt *= 1 + .8 * Math.max(0, 1 - f.at / .45); // hard launches start fast and ease out: same path, more punch
  f.at += dt; f.coyote = (f.coyote || 0) - dt; f.inv = Math.max(0, f.inv - dt);
  if (f.jumpT > 0) { f.jumpT -= dt; if (!inp.jumpHeld && f.vy < -300 && !f.ai) { f.vy *= .5; f.jumpT = 0; } } f.flash = Math.max(0, f.flash - dt); f.dropT -= dt; f.ledgeCD -= dt; f.pctShake = Math.max(0, f.pctShake - dt);
  f.sx = lerp(f.sx, 1, 1 - Math.exp(-14 * dt)); f.sy = lerp(f.sy, 1, 1 - Math.exp(-14 * dt));
  if (f.act !== 'shield') f.shield = Math.min(1, f.shield + dt * DEF[c.elem].regen); f.cool = Math.max(0, (f.cool || 0) - dt); f.dodge = Math.max(0, (f.dodge || 0) - dt * .55); f.noGrab = Math.max(0, (f.noGrab || 0) - dt);
  if (f.act === 'stun' && f.launch > 850 && f.ground == null && (f.smokeT = (f.smokeT || 0) - dt) <= 0) { f.smokeT = .05; FX.smoke(f.x, f.y - f.c.h * .5); if (!Q.on) f.ghosts.push(ghost(f)); }
  if (!Q.on) { for (const gh of f.ghosts) gh.t += dt; f.ghosts = f.ghosts.filter(gh => gh.t < .22); }
  if (f.act === 'dead') { if (f.at > 1.4 && f.stocks > 0) { setAct(f, 'respawn'); f.x = 800; f.y = a.respawnY; f.vx = f.vy = 0; f.pct = 0; f.inv = 2.5; } return; }
  if (f.act === 'respawn') { f.vx = f.vy = 0; if ((f.at > .6 && (inp.dx || inp.jumpP || inp.lightP || inp.down)) || f.at > 2.6) { setAct(f, 'air'); f.ground = null; } return; }
  if (f.act === 'ledge') { f.vx = f.vy = 0; f.jumps = 1; f.airs = 0; f.upUsed = false; const la = inp.lightP || inp.heavyP, back = f.ledge; if (inp.jumpP || inp.up || la || inp.shield) { consume(f, 'jumpP'); consume(f, 'lightP'); consume(f, 'heavyP'); f.y = a.main.y; f.x = f.ledge < 0 ? a.main.x0 + 50 : a.main.x1 - 50; f.ground = 'main'; setAct(f, 'idle'); f.inv = .25; f.sy = 1.2; f.sx = .85; dust(f.x, f.y); if (la) { f.face = -back; startMove(f, moveOf(f, 'sweep'), 'sweep'); f.vx = -back * 420; } else if (inp.shield) roll(f, -back); } else if (inp.down || Math.sign(inp.dx) === f.ledge || f.at > 2.5) { setAct(f, 'air'); f.ledgeCD = .6; } return; }
  const cancel = f.act === 'atk' && f.mv && f.mv.hit && (chains(f, 'super') || chains(f, 'light')), ok = to => !cancel || chains(f, to); // a blow can flow into the next one
  const actionable = f.act === 'idle' || f.act === 'run' || f.act === 'air' || (f.act === 'land' && !(f.lag > 0)) || cancel;
  if (inp.lightHeld && !inp.lightP && !f.ai && f.ground != null && !inp.up && !inp.down && ((f.act === 'atk' && f.mvName === 'light') || (f.act === 'idle' && f.mvLast === 'light' && G.t - f.mvLastT < .12))) inp.lightP = true; // held: the string keeps going
  const grounded = f.ground != null;
  if (f.act === 'stun') { f.stun -= dt; if (f.stun <= 0) setAct(f, grounded ? 'idle' : 'air'); }
  if (f.act === 'grabbed') { f.vx = f.vy = 0; if (o.act !== 'hold') setAct(f, grounded ? 'idle' : 'air'); return; }
  if (f.act === 'hold') { f.vx = 0; o.x = f.x + f.face * 95; o.y = f.y; o.face = -f.face; if (f.at > .3 || (f.at > .12 && (inp.lightP || inp.heavyP || inp.dx))) throwFoe(f, o, inp.dx && Math.sign(inp.dx) !== f.face ? -1 : 1); return; }
  if (f.act === 'shield') { f.shield -= dt * DEF[c.elem].drain; if (inp.grabP) { consume(f, 'grabP'); startMove(f, moveOf(f, 'grab'), 'grab'); } else if (!inp.shield) setAct(f, 'idle'); else if (inp.dx && Math.abs(inp.dx) > .6) roll(f, Math.sign(inp.dx)); else if (inp.jumpP) { consume(f, 'jumpP'); jump(f); } if (f.shield <= 0) { setAct(f, 'stun'); f.stun = 1.6; f.shield = .4; text(f.x, f.y - 280, 'SCUDO ROTTO!', '#ff4a4a'); SP.shieldBreak(f, Math.sign(o.x - f.x) || f.face); G.cam.shake = 10; sfx('glass'); sfx('big'); } }
  if (f.act === 'roll' && f.at > .26) setAct(f, grounded ? 'idle' : 'air');
  if (f.act === 'land' && f.at > (f.lag || .03)) { f.lag = 0; setAct(f, 'idle'); }
  if (f.act === 'down' && (f.at > .4 || (f.at > .12 && (inp.jumpP || inp.dx || inp.lightP)))) { setAct(f, 'getup'); f.inv = .35; }
  if (f.act === 'down' && f.at > .1 && (inp.lightP || inp.heavyP)) { consume(f, 'lightP'); consume(f, 'heavyP'); f.face = Math.sign(o.x - f.x) || f.face; f.inv = .16; startMove(f, moveOf(f, 'sweep'), 'sweep'); }
  if (f.act === 'down' && f.at > .1 && Math.abs(inp.dx) > .6) roll(f, Math.sign(inp.dx));
  if (f.act === 'getup' && f.at > .15) setAct(f, 'idle');
  if (f.act === 'atk') {
    const m = f.mv; if (m.upd) m.upd(f, dt, inp);
    if (f.mvName === 'heavy' && f.ground != null && inp.heavyHeld && f.at > .05 && f.charge < 1 && !f.ai) { f.at = .05; f.charge = Math.min(1, f.charge + dt); if ((f.chT = (f.chT || 0) - dt) <= 0) { f.chT = .12; FX.aura(f, .2, .55 + .5 * f.charge); } f.flash = f.charge > .99 && Math.floor(G.t * 16) % 2 ? .05 : f.flash; }
    if (m.grab) { if (f.at >= m.hit.t[0] && f.at <= m.hit.t[1] && !f.hitOK && o.act !== 'dead' && o.act !== 'respawn' && o.act !== 'grabbed' && o.inv <= 0 && !(o.noGrab > 0) && o.act !== 'roll' && overlap(f.x + f.face * m.hit.x, f.y + m.hit.y, m.hit.r, o)) { f.hitOK = true; setAct(f, 'hold'); f.mv = null; setAct(o, 'grabbed'); o.mv = null; sfx('shield'); FX.shock(o.x, o.y - 130, c.col, 90); return; } }
    else if (m.hit && f.at >= m.hit.t[0] && f.at <= m.hit.t[1]) { if (!f.slashed) { f.slashed = true; const hv = f.mvName === 'heavy' || f.mvName === 'uph' || f.mvName === 'spike'; if (!in3()) FX.slash(f.x + f.face * (m.hit.x * .45), f.y + m.hit.y, f.face, c.col, in3() ? .78 : hv ? 1.4 : 1, f.mvName === 'rise' || f.mvName === 'uph', c.k); } tryHit(f, o, m.hit); }
    if (f.at >= m.dur) { f.mvLast = f.mvName; f.mvLastT = G.t; f.mv = null; setAct(f, grounded ? 'idle' : 'air'); if (grounded) f.lag = 0; }
  }
  if (actionable) {
    const turn = () => { if (inp.dx) f.face = Math.sign(inp.dx); }, strike = (id, name = id) => { startMove(f, moveOf(f, id), name); const d = (o.x - f.x) * f.face; if (!grounded && o.act === 'stun' && (name === 'air' || name === 'uph') && d > -40 && d < 270 && Math.abs(o.y - f.y) < 260) { f.vx = f.face * clamp((d - 70) * 5, 0, 460); f.vy = Math.min(f.vy, o.y < f.y - 40 ? -400 : -150); } }; // a follow-up in the air leans towards the foe who is still reeling
    // up is also jump: when the blow follows at once the player wanted an upward blow, so the jump is taken back
    const tap = !grounded && inp.up && (inp.lightP || inp.heavyP) && f.act === 'air' && f.jT != null && G.t - f.jT < .1; if (tap) { f.jT = null; f.jumpT = 0; if (f.jg) f.vy = -420; else { f.vy = Math.min(f.jvy, -240); f.jumps++; } }
    if (inp.superP && f.meter >= 100 && o.act !== 'dead' && ok('super')) { consume(f, 'superP'); startSuper(f); return; }
    if (inp.grabP && grounded && !cancel) { consume(f, 'grabP'); consume(f, 'lightP'); strike('grab'); }
    else if (inp.specP && !grounded && inp.up && !f.upUsed && ok('special')) { consume(f, 'specP'); f.upUsed = true; strike('rise'); f.vy = -1480; f.vx = inp.dx * 420; f.sy = 1.3; f.sx = .8; SP.riser(f, c.elem); FX.dust(f.x, f.y, 0, 1); sfx('jump'); sfx(c.sfx === 'boom' ? 'spark' : c.sfx, .6); }
    else if (inp.specP && !(f.cool > 0) && ok('special')) { consume(f, 'specP'); startSpecial(f, inp); }
    else if (inp.heavyP && ok('heavy')) { consume(f, 'heavyP'); turn(); strike(inp.up ? 'uph' : grounded ? 'heavy' : 'spike'); if (f.mvName === 'spike') f.vy = Math.min(f.vy, -260); }
    else if (inp.lightP && (grounded || (tap && f.jg)) && inp.up && ok('lift')) { consume(f, 'lightP'); turn(); strike('lift'); f.vy = -760; f.ground = null; f.sy = 1.2; f.sx = .85; }
    else if (inp.lightP && grounded && inp.down && ok('sweep')) { consume(f, 'lightP'); turn(); strike('sweep'); }
    else if (inp.lightP && grounded && f.act === 'run' && Math.abs(f.vx) > c.run * .72) { consume(f, 'lightP'); turn(); strike('dash'); }
    else if (inp.lightP && grounded && !inp.up && !inp.down && ok('light')) { consume(f, 'lightP'); if (!cancel) turn(); const n = f.act === 'atk' && f.mvName === 'light' ? f.chain + 1 : 0; strike(['light', 'light2', 'light3'][n], 'light'); }
    else if (inp.lightP && !grounded && ok('air')) { consume(f, 'lightP'); turn(); strike('air'); }
    else if (inp.jumpP && (grounded || f.coyote > 0 || f.jumps > 0) && ok('jump')) { consume(f, 'jumpP'); f.mv = null; jump(f); }
    else if (cancel) ;
    else if (inp.shield) { if (grounded) { if (inp.dx && Math.abs(inp.dx) > .6) roll(f, Math.sign(inp.dx)); else { f.shOK = G.t - (f.shLast ?? -9) > .55; f.shLast = G.t; setAct(f, 'shield'); sfx('shield'); if (c.elem === 'spark') { FX.dust(f.x + f.face * 100, f.y, 0, .5); sfx('land'); } } } else if (!f.airDodged) { f.airDodged = true; roll(f, Math.sign(inp.dx) || 0); } }
    else if (grounded && inp.downP && f.ground !== 'main') { f.dropT = .3; f.ground = null; f.y += 4; setAct(f, 'air'); }
  }
  // movement
  const moveOK = (actionable && f.act !== 'atk') || (f.act === 'atk' && f.mv && f.mv.air);
  if (f.ground != null) {
    if (moveOK && f.act !== 'atk') { const tv = inp.dx * c.run, d = Math.sign(tv); if (d && f.vx * d < c.run * .72 * Math.abs(inp.dx)) f.vx = d * c.run * .72 * Math.abs(inp.dx); f.vx += clamp(tv - f.vx, -9000 * dt, 9000 * dt); if (inp.dx) { f.face = Math.sign(inp.dx); if (f.act !== 'land') setAct2(f, 'run'); } else if (f.act === 'run') setAct2(f, 'idle'); }
    else f.vx *= Math.exp(-(f.act === 'atk' && f.mv && f.mv.hit && f.mv.lunge && f.at >= f.mv.hit.t[f.mvName === 'dash' ? 1 : 0] ? 34 : 9) * dt);
  } else {
    if (f.act === 'stun') { f.vx *= Math.exp(-1.5 * dt); f.vx += inp.dx * 900 * dt; f.vy += FLOAT * dt; }
    else { if (moveOK || f.act === 'atk') { const tv = inp.dx * c.air; const ac = inp.dx ? 7800 : 3000; f.vx += clamp(tv - f.vx, -ac * dt, ac * dt); } if (f.act !== 'roll') { f.vy += GRAV * dt; if (inp.down && f.vy > -100 && moveOK) f.vy = Math.max(f.vy, 2050); } }
    f.vy = Math.min(f.vy, f.act === 'stun' ? 2600 : 1700);
  }
  if (f.act === 'roll') { f.vx = f.rollDir * (grounded ? 1130 : 860) * (1 - f.at / .26); if (!grounded) f.vy = f.rollDir ? 0 : f.vy * .5; if (f.at % .05 < dt && !Q.on) f.ghosts.push(ghost(f)); }
  // integrate
  const py = f.y; f.x += f.vx * dt; f.y += f.vy * dt;
  // collisions
  const was = f.ground; f.ground = null;
  if (f.vy >= 0) for (const s of surfaces()) { if (!s.solid && f.dropT > 0) continue; if (py <= s.y + 1 && f.y >= s.y && f.x > s.x0 - 8 && f.x < s.x1 + 8) { f.y = s.y; f.ground = s.solid ? 'main' : 'plat'; break; } }
  const m = a.main; if (f.y > m.y + 4 && f.x > m.x0 - 30 && f.x < m.x1 + 30) { const left = f.x - m.x0 < m.x1 - f.x; f.x = left ? m.x0 - 30 : m.x1 + 30; f.vx = f.act === 'stun' ? -f.vx * .5 : 0; }
  if (f.ground) { if (!was) land(f); f.vy = 0; } else if (was && f.act !== 'stun') { if (f.act === 'idle' || f.act === 'run') { setAct(f, 'air'); f.coyote = .09; } f.jumps = Math.max(f.jumps, 1); }
  // ledge grab
  if (!f.ground && f.vy > 0 && f.ledgeCD <= 0 && (f.act === 'air' || (f.act === 'atk' && f.mvName === 'rise'))) for (const s of [-1, 1]) { const ex = s < 0 ? m.x0 : m.x1; if (Math.abs(f.x - (ex + s * 30)) < 55 && f.y > m.y + 10 && f.y < m.y + 150 && o.act !== 'ledge') { setAct(f, 'ledge'); f.ledge = s; f.x = ex + s * 28; f.y = m.y + 120; f.face = -s; f.inv = (f.ledgeN = (f.ledgeN || 0) + 1) > 1 ? 0 : .4; f.mv = null; } }
  // blast zones
  const b = a.blast; if (f.x < b.l || f.x > b.r || f.y > b.b || f.y < b.t) koFighter(f);
}
function training(dt) { // damage goes back to zero, the super refills, the asked combo is followed step by step
  const T = G.train, [a, b] = G.F, C = COMBOS[T.i], cool = f => { f.calm = f.act === 'stun' || f.act === 'grabbed' || f.act === 'dead' || f.act === 'down' ? 0 : (f.calm || 0) + dt; };
  cool(b); cool(a); if (b.calm > 1.2 && b.pct > 0) b.pct = 0; if (a.calm > 1.2) a.pct = 0; if (b.calm > .8) a.used = ''; if (a.meter < 100 && b.calm > 2) a.meter = Math.min(100, a.meter + dt * 60);
  if (T.t > 0) { if ((T.t -= dt) <= 0) { T.i = (T.i + 1) % COMBOS.length; T.step = 0; } return; }
  const q = a.seq || '', live = b.act === 'stun' && b.stun > 0; let n = 0; if (live || G.t - (a.seqT ?? -9) < .25) while (n < C[1].length && q[n] === C[1][n]) n++; T.step = live || n ? n : 0;
  if (n === C[1].length) { T.t = 1.1; T.ok.add(T.i); sfx('go'); }
}
function drawTraining() {
  const T = G.train, C = COMBOS[T.i], st = C[2].split(' '), won = T.t > 0; let hit = won ? 99 : T.step; const y = 212 - G.oy; g.save(); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = 'italic 900 30px Kanit';
  const lab = st.map(stepText), w = lab.map(t => g.measureText(t).width + 40), tot = w.reduce((p, q) => p + q + 8, -8); let x = W / 2 - tot / 2; g.font = 'italic 900 34px Kanit'; g.lineWidth = 9; g.strokeStyle = INK; g.textAlign = 'center'; const tit = won ? 'Fatta!' : `${T.i + 1}/${COMBOS.length} ${C[0]}`; g.strokeText(tit, W / 2, y - 44); g.fillStyle = won ? '#ffd91f' : '#fff'; g.fillText(tit, W / 2, y - 44); g.font = 'italic 900 30px Kanit';
  let k = 0; st.forEach((t, i) => { const jump = t === 'w', on = jump ? hit > k - 1 && (hit >= k + 1 || (hit === k && G.F[0].act === 'air')) : hit > k; if (!jump) k++; const X = x, ww = w[i]; g.beginPath(); g.moveTo(X + 7, y - 24); g.lineTo(X + ww, y - 24); g.lineTo(X + ww - 7, y + 24); g.lineTo(X, y + 24); g.closePath(); g.fillStyle = on ? '#ffd91f' : '#140d1fd9'; g.fill(); g.lineWidth = 3; g.strokeStyle = on ? INK : '#ffffff66'; g.stroke(); g.fillStyle = on ? INK : '#fff'; g.fillText(lab[i], X + ww / 2, y + 2); x += ww + 8; });
  for (let i = 0; i < COMBOS.length; i++) { g.fillStyle = T.ok.has(i) ? '#ffd91f' : i === T.i ? '#fff' : '#ffffff40'; g.fillRect(W / 2 - COMBOS.length * 13 + i * 26, y + 36, 20, 6); } g.restore();
}
function throwFoe(f, o, side) { o.noGrab = 1.9; const th = stale(f, { d: 9, b: 560, g: 7.2, a: 42 }); const dir = f.face * side; if (side < 0) f.face = -f.face; setAct(f, 'atk'); f.mv = moveOf(f, 'throw'); f.mvName = 'throw'; f.hitList = new Set(); setAct(o, 'idle'); applyHit(f, o, th, o.x, o.y - 130, { force: true, dir }); if (!in3()) FX.slash(f.x + dir * 60, f.y - 140, dir, f.c.col, 1.2, 0, f.c.k); }
function setAct2(f, a) { if (f.act !== a) setAct(f, a); }
function jump(f) { const gnd = f.ground != null || f.coyote > 0; f.jvy = f.vy; f.jg = gnd ? 1 : 0; f.jT = G.t; f.coyote = 0; f.jumpT = .16; f.vy = -(gnd ? f.c.jump : f.c.jump * .92); if (!gnd) { f.jumps--; if (!V3?.on) FX.dust(f.x, f.y + 14, 0, .8); } else { f.jumps = 1; if (!V3?.on) FX.dust(f.x, f.y); } f.ground = null; setAct(f, 'air'); f.sy = 1.25; f.sx = .8; sfx('jump'); }
function land(f) { f.airs = 0; f.jumps = 1; f.upUsed = false; f.airDodged = false; f.sy = .85; f.sx = 1.12; FX.dust(f.x, f.y, 0, .5); sfx('land'); if (f.act === 'atk' && f.mv.air) { f.lag = f.mvName === 'spike' ? (f.hitOK ? .1 : .2) : f.hitOK ? .04 : .1; f.mv = null; setAct(f, 'land'); } else if (f.act === 'air') setAct(f, 'land'); else if (f.act === 'stun' && f.tumble) { f.rot = 0; f.tumble = false; if (f.techBuf > 0) { setAct(f, 'getup'); f.inv = .4; f.vx = 0; FX.shock(f.x, f.y - 60, '#ffffff', 110); text(f.x, f.y - 260, 'TECH!', '#7ff6ff', .7); sfx('shield'); } else { setAct(f, 'down'); FX.dust(f.x, f.y, 0, 1.3); } } f.ledgeN = 0; }
function roll(f, dir) { setAct(f, 'roll'); f.rollDir = dir; f.dodge = Math.min(3, (f.dodge || 0) + 1); f.inv = f.dodge <= 1.6 ? .3 : f.dodge <= 2.4 ? .19 : .1; if (dir) f.face = dir; sfx('whoosh'); FX.dust(f.x, f.y, dir); }
function ghost(f) { return { k: f.c.k + '_' + f.pose, x: f.x, y: f.y, face: f.face, rot: f.rot, t: 0 }; }
function dust(x, y) { FX.dust(x, y); }
function text(x, y, s, c, sc) { FX.text(x, y, s, c, sc); }

// ---------------------------------------------------------------- combat
function hurt(o) { return { x0: o.x, y0: o.y - 25, y1: o.y - o.c.h * .85, r: 58 }; }
function overlap(x, y, r, o) { const h = hurt(o); const cy = clamp(y, h.y1, h.y0); return Math.hypot(x - h.x0, y - cy) < r + h.r; }
function stale(f, h) { const k = fresh(f), ch = f.mvName === 'heavy' ? f.charge || 0 : 0; return { ...h, d: Math.max(1, Math.round(h.d * k * (1 + .4 * ch))), b: h.b * (.8 + .2 * k) * (1 + .15 * ch), g: h.g * k }; }
function tryHit(f, o, h, key = 'h') { h = stale(f, h); if (f.hitList.has(key) || o.act === 'dead' || o.act === 'respawn') return; const hx = f.x + f.face * h.x, hy = f.y + h.y; if (overlap(hx, hy, h.r, o)) { f.hitList.add(key); if (applyHit(f, o, h, hx, hy) || (o.act === 'shield' && f.act === 'atk')) f.hitOK = true; } }
function applyHit(f, o, h, hx, hy, opts = {}) {
  if (o.inv > 0 && !opts.force) return false;
  const Df = DEF[o.c.elem], from = opts.proj ? -(opts.dir || f.face) : Math.sign(f.x - o.x) || -f.face;
  if (o.act === 'shield' && !opts.force && !(Df.front && from !== o.face) && !(Df.raise && o.at < Df.raise)) {
    o.shT = G.t; o.shX = o.x + from * 100; o.shP = o.at < Df.parry && o.shOK; const sup = f.mvName === 'super' || h.d >= 20;
    if (o.shP) { // raised at the very last moment: nothing lost, and a close attacker is left open
      o.vx = 0; o.meter = Math.min(100, o.meter + 6); G.hitstop = .13; SP.parry(o.x + from * 90, o.y - 140, from, o.c.col); text(o.x, o.y - 290, 'PARATA!', '#ffffff', .9); sfx('shield'); sfx('glass');
      if (!opts.proj) { f.vx = from * 260; if (!sup) { setAct(f, 'stun'); f.mv = null; f.stun = .34; f.tumble = false; f.launch = 0; } } }
    else {
      if (opts.proj && Df.absorb && !sup) { o.shield = Math.min(1, o.shield + .08); o.meter = Math.min(100, o.meter + 4); }
      else o.shield -= h.d * .045 * Df.wear * (sup ? .7 : 1);
      if (Df.charge) o.meter = Math.min(100, o.meter + h.d * .7);
      o.vx = Df.solid ? 0 : -from * 260; if (!opts.proj) f.vx = from * (Df.solid ? 420 : 180); G.hitstop = .06; sfx(o.c.elem === 'spark' ? 'spark' : 'shield'); if (o.c.elem === 'spark') FX.sparks(o.x + from * 110, hy, 24);
      if (Df.shock && !opts.proj && !sup) { f.pct = Math.min(999, f.pct + Df.shock); f.pctShake = .3; f.flash = .08; setAct(f, 'stun'); f.mv = null; f.stun = .2; f.tumble = false; f.launch = 0; f.vx = from * 420; FX.elec(f.x, f.y - 130, .8); sfx('zap'); } }
    if (opts.proj && Df.reflect && !sup) opts.back = 1;
    return false; }
  const cont = o.act === 'stun' && o.stun > 0, counter = !cont && !opts.force && o.act === 'atk' && o.mv && o.mv.hit && !o.hitOK && o.at < o.mv.hit.t[1] && h.d < 20; // caught while striking
  if (cont && h.d < 20) h = { ...h, d: Math.max(1, Math.round(h.d * Math.max(.5, 1 - .05 * (o.combo || 0)))) }; if (counter) { h = { ...h, d: Math.round(h.d * 1.2) + 1, b: h.b * 1.12 }; text(o.x, o.y - 300, 'CONTRO!', '#ffd91f', .8); }
  const code = codeOf(f); f.used = ((f.used || '') + code).slice(-9); f.seq = cont ? (f.seq || '') + code : code; f.seqD = cont ? (f.seqD || 0) + h.d : h.d; f.seqT = G.t; if (f.mvName !== 'special') f.cool = Math.max(0, (f.cool || 0) - .25);
  o.pct = Math.min(999, o.pct + h.d); f.dealt += h.d; o.pctShake = .35; if (f.mvName !== 'super' && h.d < 20) f.meter = Math.min(100, f.meter + h.d * .62); o.meter = Math.min(100, o.meter + h.d * .4);
  const kb = (h.b + o.pct * h.g) / o.c.w, ang = h.a * Math.PI / 180, dir = opts.dir || f.face;
  o.vx = Math.cos(ang) * kb * dir; o.vy = -Math.sin(ang) * kb;
  if (o.inp && kb > 500) { const ix = o.inp.dx || 0, iy = o.inp.up ? -1 : o.inp.down ? 1 : 0, cr = clamp((o.vx * iy - o.vy * ix) / kb, -1, 1), da = .17 * cr, cs = Math.cos(da), sn = Math.sin(da), vx = o.vx; o.vx = vx * cs - o.vy * sn; o.vy = vx * sn + o.vy * cs; } // directional influence
  o.hitG = o.ground != null; if (o.ground && o.vy > -200) o.vy = -260; o.ground = null;
  if (o.act === 'hold') { const v = other(o); if (v.act === 'grabbed') setAct(v, 'idle'); }
  o.combo = cont ? (o.combo || 0) + 1 : 0; f.hits = o.combo ? (f.hits || 1) + 1 : 1; f.best = Math.max(f.best || 0, f.hits); f.hitsT = 1.3; setAct(o, 'stun'); o.mv = null; o.stun = (.13 + kb * .00036) * Math.pow(.93, o.combo) + (h.s || 0) + (counter ? .08 : 0); o.tumble = kb > 1100; o.face = -dir; o.flash = .08; o.rot = 0; o.launch = kb; o.smokeT = 0;
  if (G.log) G.log(f, h.d); const big = kb > 1150 || h.d >= 14;
  G.hitstop = G.hs0 = Math.min(.3, (h.d * .5 + 3.4) / 60 * .72 + (big ? .035 : 0)); G.cam.shake = Math.min(18, 3 + h.d * .5 + (big ? 6 : 0));
  if (big && h.d >= 11) G.cam.punch = .03;
  if (opts.fx !== false) {
    if (full3()) V3.hit(f, o, h, big, hx, hy);
    FX.burst(hx, hy, { size: big ? .72 + Math.min(.3, h.d * .012) : .36 + h.d * .02, c1: f.c.col, k: f.c.k, ang: Math.atan2(o.vy, o.vx) }); // the attacker's own element, scaled by damage
    if (big) { if (!Q.on) G.dim = Math.max(G.dim || 0, Math.min(.62, .3 + h.d * .014)); } // the world steps back on a big hit
  }
  sfx(big ? 'big' : 'hit'); if (big) G.hype = 1;
  if (o.stocks === 1 && kb > 1900 && !G.ending) { G.slow = .12; G.slowT = .55; G.focus = { x: o.x, y: o.y - 120, z: 1.7 }; G.focusT = .55; G.lines = { t: .35, col: f.c.col, x: o.x, y: o.y - 120 }; }
  if (navigator.vibrate && !Q.on && f === me()) try { navigator.vibrate(big ? 40 : 15); } catch (e) {}
  return true;
}
function koFighter(f) {
  if (f.act === 'dead') return; const b = G.arena.blast, cm = G.cam;
  const vw = W / cm.z / 2, vh = H / cm.z / 2; const x = clamp(f.x, cm.x - vw + 40, cm.x + vw - 40), y = clamp(f.y - 120, cm.y - vh + 40, cm.y + vh - 40);
  if (full3()) V3.blast(x, y, Math.atan2(y - cm.y, cm.x - x), f.team);
  FX.ko(x, y, Math.atan2(f.vy, f.vx) + Math.PI, f.team); FX.burst(x, y, { size: 1.9, c1: f.team, k: other(f).c.k }); if (!Q.on) G.dim = .6; FX.text(clamp(x, cm.x - vw + 200, cm.x + vw - 200), clamp(y, cm.y - vh + 150, cm.y + vh - 120), 'K.O.!', '#ff3b4e', 1.6);
  sfx('ko'); G.cam.shake = 22; G.impact = .06; G.lines = { t: .35, col: f.team, x: f.x, y: f.y }; G.hype = 1; if (!G.train) f.stocks--; setAct(f, 'dead'); f.vx = f.vy = 0; f.x = 800; f.y = -2000; other(f).kos++;
  if (f.stocks <= 0) { G.slow = .25; G.slowT = 1.4; G.ending = { winner: other(f), t: 0 }; }
}
function startSpecial(f, inp) {
  if (inp.dx) f.face = Math.sign(inp.dx); const flow = f.act === 'atk'; startMove(f, moveOf(f, 'special'), 'special'); if (flow) f.at = Math.max(0, f.mv.at - .055); f.cool = COOL[f.c.elem]; SP.gather(f, f.c.elem, f.mv.at || .15);
}
function specialMove(c) {
  let sp = SPECIAL[c.elem];
  if (has(c.k + '_S0')) sp = { ...sp, frames: [['S0', sp.at * .6], ['S1', sp.at + .04], ['S2', sp.dur * .75], ['S3', sp.dur]] };
  return { ...sp, air: 0, upd: (f, dt) => { if (!f.fired && f.at >= sp.at) { f.fired = true; fireSpecial(f); } if (f.ground == null) { f.vy = Math.min(f.vy, 200); } } };
}
function fireSpecial(f) {
  const o = other(f), S = h => stale(f, h), e = f.c.elem, hx = f.x + f.face * 120, hy = f.y - 150; sfx(f.c.sfx === 'boom' ? 'spark' : f.c.sfx); if (full3()) V3.spec(e, f, hx, hy); if (e === 'spark') FX.dust(f.x + f.face * 120, f.y, f.face, 1.3); G.cam.shake = Math.max(G.cam.shake, 4);
  if (e === 'ink') { SP.blot(f.x + f.face * 150, hy + 8, full3() ? .5 : 1.05, 5 + (f.x | 0) % 5, full3() ? .22 : .36); G.cam.shake = 7; if (Math.abs(o.x - (f.x + f.face * 90)) < 230 && Math.abs(o.y - f.y) < 200) applyHit(f, o, S({ d: 12, b: 560, g: 9, a: 58 }), o.x, o.y - 130); }
  else if (e === 'nano') { G.proj.push({ k: 'nano', f, x: hx, y: hy, vx: f.face * 1500, vy: 0, life: .9, r: 46, h: S({ d: 11, b: 400, g: 7, a: 28 }) }); SP.hexburst(hx, hy, full3() ? .42 : .8); }
  else if (e === 'bolt') { const L = 470; if (!full3()) { SP.circuit(hx - f.face * 10, hy, f.face, L, .4, 1 + (f.x | 0) % 7); FX.pixels(hx + f.face * L, hy, '#b44dff', 14); } const dx = (o.x - hx) * f.face; if (dx > -40 && dx < L + 40 && Math.abs(o.y - 130 - hy) < 150) applyHit(f, o, S({ d: 13, b: 560, g: 9.2, a: 38 }), o.x, o.y - 130); }
  else if (e === 'shard') { for (const a of [-.22, 0, .22]) G.proj.push({ k: 'shard', f, x: hx, y: hy, vx: Math.cos(a) * 1250 * f.face, vy: Math.sin(a) * 1250, life: .7, r: 34, rot: 0, h: S({ d: 4, b: 290, g: 4.8, a: 30 }) }); SP.shatter(hx + f.face * 30, hy, f.face, full3() ? .45 : .8); }
  else if (e === 'spark') { FX.sparks(f.x + f.face * 120, f.y, 40, 1.2); if (f.ground != null) if (!in3() || !S3) SP.quake(f.x + f.face * 110, f.y); G.cam.shake = 10; if (f.ground != null && Math.abs(o.x - f.x) < 290 && Math.abs(o.y - f.y) < 170) applyHit(f, o, S({ d: 15, b: 600, g: 10, a: 75 }), o.x, o.y - 80, { dir: Math.sign(o.x - f.x) || f.face }); }
}
function updateProj(dt) {
  const m = G.arena.main;
  for (const p of G.proj) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.rot != null) p.rot += dt * 14;
    if (p.k === 'wave' && (p.x < m.x0 - 30 || p.x > m.x1 + 30)) { p.life = 0; continue; } // shockwaves run along the stage floor only
    if (p.k === 'wave' && (p.fxT = (p.fxT || 0) - dt) <= 0) { p.fxT = .06; FX.dust(p.x, p.gy, Math.sign(p.vx), .5); SP.plate(p.x, p.gy, Math.sign(p.vx)); }
    if (p.k === 'strike') { if (p.delay > 0) { p.delay -= dt; if (p.delay <= 0) { SP.pillar(p.x, p.y + 116, .36, 3 + (p.x | 0) % 9); FX.pixels(p.x, p.y + 90, '#b44dff', 16); if (!Q.on) G.dim = .4; sfx('zap'); G.cam.shake = 6; } continue; } }
    else if ((p.k === 'nano' || p.k === 'shard') && !Q.on && Math.random() < .3) FX.parts.push({ k: 'pix', x: p.x - Math.sign(p.vx) * 20, y: p.y + rnd(-14, 14), vx: -p.vx * .1, vy: rnd(-40, 40), life: .3, t: 0, col: p.k === 'nano' ? '#4ff6ff' : '#bff8ff', r: rnd(5, 10), g: 0 });
    const o = other(p.f); if (p.done || o.act === 'dead' || !overlap(p.x, p.y, p.r, o)) continue;
    const dir = p.vx ? Math.sign(p.vx) : Math.sign(o.x - p.x) || p.f.face;
    const op = { dir, proj: 1 }; if (applyHit(p.f, o, p.h, p.x, p.y, op) && p.h.d >= 20) FX.text(o.x, o.y - 300, 'SUPER!', p.f.c.col, 1.2);
    if (op.back && !p.back) { p.back = 1; p.f = o; p.vx *= -1.15; p.vy *= -1; p.life = .8; SP.hexburst(p.x, p.y, .5, '#eafaff', .16); sfx('glass'); continue; } // sent back to its owner
    p.done = true; if (p.k !== 'strike') p.life = 0; if (p.k === 'nano' || p.k === 'dog') SP.hexburst(p.x, p.y, p.k === 'dog' ? 1.5 : 1); else if (p.k === 'shard') SP.shatter(p.x, p.y, dir, .55, .28);
  }
  for (const p of G.proj) if (p.k === 'wall' && p.life <= 0) SP.shatter(p.x, p.y, Math.sign(p.vx), 1.5, .38);
  G.proj = G.proj.filter(p => p.life > 0);
}

// ---------------------------------------------------------------- super moves (cut-in + cinematic)
// Supers: a short cut-in freezes the screen, then the move plays out from where the fighter stands.
// The opponent is never frozen or pulled: it lands only if they are in its path.
function startSuper(f) { f.meter = 0; G.sup = { f, t: 0 }; G.state = 'super'; sfx('super'); f.vx = 0; G.focus = { x: f.x + f.face * 40, y: f.y - f.c.h * .55, z: 1.8 }; FX.aura(f, CUT + .1, 1.25); FX.burst(f.x, f.y - 140, { size: 1.5, c1: f.c.col, k: f.c.k }); }
const CUT = .85;
function updateSuper(dt) { const S = G.sup; S.t += dt; if (S.t >= CUT) { G.sup = null; G.state = 'fight'; G.focus = null; startMove(S.f, moveOf(S.f, 'super'), 'super'); S.f.inv = Math.max(S.f.inv, .25); FX.aura(S.f, .5, 1); } }
function superMove(f) {
  const e = f.c.elem, sp = (a, b, c, d) => [[P(f, 'sup0', 'h1'), a], [P(f, 'sup1', 'h2'), b], [P(f, 'sup2', 'h3'), c], [P(f, 'sup3', 'h4'), d]];
  const fin = { d: 24, b: 900, g: 11, a: 40 };
  if (e === 'ink') return { dur: 1.12, frames: sp(.12, .7, .9, 1.12), upd: (f, dt) => { // rapid punches in place, then a launcher
    const n = Math.floor((f.at - .12) / .1); if (n >= 0 && n < 6 && f.lastN !== n) { f.lastN = n; SP.jab(f.x + f.face * 165, f.y - 150 + [-34, 14, -8][n % 3], f.face, n); superBox(f, 'r' + n, 150, -140, 125, { d: 2, b: 160, g: 0, a: 15 }); }
    if (f.at > .72 && f.lastN !== 9) { f.lastN = 9; SP.blot(f.x + f.face * 200, f.y - 150, 1.7, 2, .5); G.cam.shake = 14; superBox(f, 'fin', 160, -140, 140, fin, true); } } };
  if (e === 'nano') return { dur: .7, frames: sp(.15, .45, .6, .7), upd: f => { if (!f.fired && f.at > .15) { f.fired = true; // Sesia charges along the floor
    G.proj.push({ k: 'dog', f, x: f.x + f.face * 60, y: f.y - 70, gy: f.y, vx: f.face * 1500, vy: 0, life: 1.1, r: 88, h: fin }); SP.hexburst(f.x + f.face * 90, f.y - 80, 1.4); FX.dust(f.x + f.face * 60, f.y, f.face, 1.4); sfx('big'); } } };
  if (e === 'bolt') return { dur: .95, frames: sp(.15, .5, .8, .95), upd: f => { // three strikes, called where the foe stands at that moment: the mark on the floor leaves time to move
    [.15, .35, .55].forEach((at, i) => { const d = clamp((other(f).x - f.x) * f.face, 150, 780); if (f.at > at && !(f.strk & (1 << i))) { f.strk = (f.strk || 0) | (1 << i); G.proj.push({ k: 'strike', f, x: f.x + f.face * d, y: f.y - 120, vx: 0, vy: 0, life: .36, delay: .16, r: 118, h: i < 2 ? { d: 9, b: 380, g: 3, a: 80 } : fin }); } }); } };
  if (e === 'shard') return { dur: .65, frames: sp(.15, .45, .55, .65), upd: f => { if (!f.fired && f.at > .15) { f.fired = true; // data wall sliding forward
    G.proj.push({ k: 'wall', f, x: f.x + f.face * 120, y: f.y - 140, vx: f.face * 950, vy: 0, life: .9, r: 120, h: fin }); sfx('glass'); } } };
  return { dur: .9, frames: sp(.12, .45, .7, .9), upd: f => { // jump straight up, slam, shockwaves both ways along the floor
    if (f.at < .05 && f.ground != null) { f.vy = -950; f.ground = null; }
    if (f.at > .3 && f.at < .45) f.vy = Math.max(f.vy, 2200);
    if (!f.fired && (f.at > .45 || (f.at > .2 && f.ground != null))) { f.fired = true; G.cam.shake = 14; sfx('boom'); if (full3()) V3.slam({ x: f.x - f.face * 110, y: f.y, face: f.face }); else SP.quake(f.x, f.y, 1.5, .7); FX.sparks(f.x, f.y, 40, 1.4);
      superBox(f, 'slam', 0, -60, 215, { d: 16, b: 600, g: 6, a: 80 });
      for (const s of [-1, 1]) G.proj.push({ k: 'wave', f, x: f.x + s * 80, y: f.y - 40, gy: f.y, vx: s * 1150, vy: 0, life: .55, r: 80, h: { ...fin, a: 70 } }); } } };
}
function superBox(f, key, x, y, r, h, big) { const o = other(f); if (f.hitList.has(key)) return; const hx = f.x + f.face * x, hy = f.y + y; if (big && !in3()) FX.slash(hx, hy, f.face, f.c.col, 1.5, 0, f.c.k); if (overlap(hx, hy, r, o)) { f.hitList.add(key); if (applyHit(f, o, h, hx, hy) && big) FX.text(o.x, o.y - 300, 'SUPER!', f.c.col, 1.2); } }
// Super activation: time stops, the camera rushes onto the fighter, the world dims to the fighter's colour,
// speed lines converge on them and the super's name slams in. The fighter stays in the world at full resolution.
function drawCutIn(t) {
  const S = G.sup, f = S.f, c = f.c, p = toScreen(f.x, f.y - c.h * .55), out = t > .88 ? (t - .88) / .12 : 0, inn = Math.min(1, t / .1);
  g.save();
  const R = Math.max(W, H) * 1.1, gr = g.createRadialGradient(p.x, p.y, 140, p.x, p.y, R); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.25, c.col + '55'); gr.addColorStop(1, '#05030cee');
  g.globalAlpha = inn * (1 - out); g.fillStyle = gr; g.fillRect(-G.ox, -G.oy, W + 2 * G.ox, H + 2 * G.oy);
  for (let i = 0; i < 70; i++) { const a = i * 2.39996 + i * .07, ph = 1 - ((t * 2.6 + i * .113) % 1), r0 = 220 + ph * 900, r1 = r0 + 90 + ph * 260;
    g.strokeStyle = i % 4 ? 'rgba(255,255,255,.75)' : c.col; g.lineWidth = 1.5 + ph * 4; g.beginPath(); g.moveTo(p.x + Math.cos(a) * r0, p.y + Math.sin(a) * r0); g.lineTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1); g.stroke(); }
  // super name: letters slam in one after another
  const name = c.super, k0 = .18; g.textAlign = 'left'; g.lineJoin = 'round'; g.font = 'italic 900 150px Kanit'; const Z = Math.min(150, 150 * (TOUCH ? 1130 : 1500) / g.measureText(name).width), x0 = 60 + G.sl - G.ox, y0 = H + G.oy - 60; let x = x0; g.font = `italic 900 ${Z}px Kanit`;
  for (let i = 0; i < name.length; i++) { const ch = name[i], w = g.measureText(ch).width, lt = (t - k0 - i * .022) / .08; if (lt > 0) { const sc = lt < 1 ? 1.8 - .8 * lt : 1; g.save(); g.translate(x + w / 2, y0 - Z * .35); g.scale(sc, sc); g.globalAlpha = Math.min(1, lt) * (1 - out);
    g.lineWidth = Z * .16; g.strokeStyle = INK; g.strokeText(ch, -w / 2, Z * .35); g.fillStyle = '#fff'; g.fillText(ch, -w / 2, Z * .35); g.restore(); } x += w; }
  g.restore();
  if (out > 0) full(`rgba(255,255,255,${(1 - out) * .85})`);
}
// ---------------------------------------------------------------- AI
const DIFF = [{ react: .32, shield: .08, spec: .15, combo: .25, punish: .12 }, { react: .2, shield: .22, spec: .25, combo: .55, punish: .5 }, { react: .11, shield: .4, spec: .35, combo: .8, punish: .85 }];
function aiInput(f, dt) {
  if (G.train) { const m = G.arena.main, off = f.x < m.x0 + 60 || f.x > m.x1 - 60, home = f.act === 'idle' && Math.abs(f.x - 800) > 420; if (f.act === 'ledge') return { dx: 0, jumpP: true }; return { dx: off || home ? Math.sign(800 - f.x) : 0, jumpP: off && f.ground == null && f.vy > 0 && f.jumps > 0, up: off && f.jumps <= 0, specP: off && f.ground == null && f.jumps <= 0 && f.vy > 0 }; } // training partner: stands there and comes back
  if (f.spam) { const q = other(f), i = { dx: 0, [f.spam === 'air' ? 'lightP' : f.spam]: f.spam === 'shield' ? f.shield > .3 : true }; const m = G.arena.main; if (f.act === 'ledge') return { dx: 0, jumpP: true }; if (f.x < m.x0 - 10 || f.x > m.x1 + 10) return { dx: f.x < 800 ? 1 : -1, jumpP: f.jumps > 0 && f.vy > 0, up: true, specP: f.jumps <= 0 }; i.dx = Math.abs(q.x - f.x) > 150 ? Math.sign(q.x - f.x) : Math.sign(q.x - f.x) * .3; if (f.spam === 'air') i.jumpP = f.ground != null; return i; } // test only: one move over and over
  const o = other(f), D = DIFF[G.diff], a = G.arena, m = a.main; const inp = { dx: f.aiHold.dx, up: false, down: false, shield: f.aiHold.shield > 0 };
  f.aiHold.shield -= dt;
  if (f.act === 'stun' && f.tumble && f.vy > 0 && Math.random() < D.shield * .15) inp.shield = true;
  if (f.act === 'ledge') { if (f.at > D.react * 2) inp.jumpP = true; return inp; }
  if (f.act === 'respawn') { if (f.at > 1) inp.dx = Math.sign(o.x - f.x) || 1; return inp; }
  const off = f.x < m.x0 - 10 || f.x > m.x1 + 10;
  if (off && !f.ground) { inp.dx = f.x < 800 ? 1 : -1; inp.shield = false; if (f.vy > 0 && f.y > m.y - 220 && f.jumps > 0) inp.jumpP = true; else if (f.jumps <= 0 && f.y > m.y - 60 && !f.upUsed && (f.act === 'air')) { inp.up = true; inp.specP = true; } return inp; }
  if (f.meter >= 100 && Math.abs(o.x - f.x) < 700 && o.act !== 'dead' && Math.random() < .5) { inp.superP = true; return inp; }
  if (f.act === 'stun' || f.act === 'down') f.aiHurt = 1; else if (f.aiHurt) { f.aiHurt = 0; if (Math.random() < D.punish * (.7 + .1 * reps(o)) && Math.abs(o.x - f.x) < 280 && Math.abs(o.y - f.y) < 200) { f.face = Math.sign(o.x - f.x) || f.face; if (f.ground != null) f.aiHold.shield = .28; else if (Math.random() < .5) { inp.dx = Math.sign(f.x - o.x) || 1; } inp.shield = true; return inp; } } // just out of a hit: guard, or slip away
  if (f.act === 'shield' && f.shT != null && G.t - f.shT < .2 && f.aiSh !== f.shT) { f.aiSh = f.shT; if (Math.random() < D.punish && Math.abs(o.x - f.x) < 190) { f.aiHold.shield = 0; f.face = Math.sign(o.x - f.x) || f.face; inp.grabP = true; return inp; } } // blocked: answer with a grab
  if (f.act === 'atk' && f.hitOK && f.mv && f.mv.hit && f.at >= f.mv.hit.t[1] - .02) { // a blow landed: go on with the combo, or not
    if (f.aiK === f.mv) return inp; f.aiK = f.mv; if (Math.random() > D.combo) return inp; const r = Math.random(), n = f.mvName;
    if (n === 'light') { if (f.chain < 2 && r < .55) inp.lightP = true; else if (r < .7) { inp.lightP = inp.down = true; } else if (r < .85) inp.heavyP = true; else inp.specP = true; }
    else if (n === 'sweep' || n === 'dash') { if (r < .5) { inp.lightP = inp.up = true; } else { inp.jumpP = true; f.aiT = .05; } }
    else if (n === 'lift') inp.lightP = true; else if (n === 'air') { if (r < .55) inp.lightP = true; else { inp.heavyP = true; inp.up = o.y < f.y - 30; } } else if (n === 'heavy' || n === 'uph') inp.specP = r < .3;
    return inp; }
  if (f.act !== 'atk') f.aiK = null;
  f.aiT -= dt; if (f.aiT > 0) return inp; f.aiT = D.react * rnd(.7, 1.3);
  const dx = o.x - f.x, ad = Math.abs(dx), dy = o.y - f.y, reach = f.c.k === 'analista' || f.c.k === 'emmanuel' ? 210 : 175;
  f.aiHold.dx = 0;
  if (o.act === 'dead' || o.act === 'respawn') { f.aiHold.dx = Math.sign(800 - f.x) * (Math.abs(800 - f.x) > 80); return inp; }
  if (o.act === 'atk' && ad > 150 && ad < 460 && f.ground && Math.abs(dy) < 120 && Math.random() < D.punish * .8) { // the foe is swinging at the air: go over, go through or outreach him
    const r = Math.random(); f.face = Math.sign(dx) || f.face; if (!(f.cool > 0) && r < .4 && (f.c.elem === 'nano' || f.c.elem === 'shard' || f.c.elem === 'bolt')) inp.specP = true; else if (ad < 270 && r < .65) inp.heavyP = true; else { inp.jumpP = true; inp.dx = f.aiHold.dx = Math.sign(dx); f.aiDive = 1; f.aiT = .1; } return inp; }
  if (f.aiDive && !f.ground) { inp.dx = Math.sign(dx); if (ad < 95 && dy > 40) { inp.heavyP = inp.down = true; f.aiDive = 0; } else if (ad < 190 && f.vy > 100) { inp.lightP = true; f.aiDive = 0; } else f.aiT = .02; return inp; }
  if (o.act === 'atk' && o.mv && o.mv.hit && !o.hitOK && o.at > o.mv.hit.t[1] && ad < 260 && f.ground && Math.random() < D.punish) { inp.dx = Math.sign(dx); if (ad > 150) f.aiHold.dx = Math.sign(dx); else if (Math.random() < .5) inp.heavyP = true; else inp.lightP = true; return inp; } // a miss gets punished
  if (o.act === 'shield' && ad < 150 && f.ground && Math.random() < .5 + D.shield) { inp.grabP = true; return inp; }
  if (o.act === 'atk' && ad < 260 && Math.random() < Math.min(.8, D.shield * (1 + reps(o) * .3))) { f.face = Math.sign(dx) || f.face; f.aiHold.shield = .3; inp.shield = true; return inp; }
  f.face = Math.sign(dx) || f.face;
  if (ad < reach && Math.abs(dy) < 160) { const r = Math.random(); inp.dx = Math.sign(dx) * .01; if (dy < -120) { inp.up = true; inp.heavyP = true; } else if (!f.ground && dy > 60) { inp.down = true; inp.heavyP = true; } else if (!f.ground) { if (r < .55) inp.lightP = true; } else if (r < .14) { inp.down = true; inp.lightP = true; } else if (o.pct > 90 && r < .55) inp.heavyP = true; else if (r < .45) inp.lightP = true; else if (r < .8 || f.cool > 0) inp.heavyP = true; else inp.specP = true; return inp; }
  if (ad > 360 && !(f.cool > 0) && Math.random() < D.spec && (f.c.elem === 'nano' || f.c.elem === 'shard' || f.c.elem === 'bolt')) { inp.specP = true; return inp; }
  if (dy < -150 && ad < 300 && f.ground) { inp.jumpP = true; f.aiHold.dx = Math.sign(dx); return inp; }
  if (dy > 150 && f.ground && f.ground !== 'main') { inp.downP = true; return inp; }
  f.aiHold.dx = Math.sign(dx); if (Math.random() < .06 && f.ground) inp.jumpP = true; inp.dx = f.aiHold.dx; return inp;
}

// ---------------------------------------------------------------- drawing
function P(f, ...names) { for (const n of names) if (has(f.c.k + '_' + n)) return n; return 'idle'; }
function cyc(f, base, n, fps, ping) { if (!has(f.c.k + '_' + base + '0')) return null; let i = Math.floor((G.t + f.side * .37) * fps); if (ping) { const m = (n - 1) * 2; i %= m; if (i >= n) i = m - i; } else i %= n; return base + i; }
function pickPose(f) {
  if (G.state === 'super' && G.sup && G.sup.f === f) return P(f, 'sup0', 'h1');
  if (G.ending && G.ending.winner === f && f.ground) return has(f.c.k + '_dance0') ? P(f, 'dance' + (Math.floor(G.t * 7) % 8), 'idle') : P(f, Math.floor(G.t * 3) % 2 ? 'win1' : 'win0', 'idle');   // motion-captured victory dance when the fighter has one
  if (f.act === 'atk' && f.mv) { for (const [p, until] of f.mv.frames) if (f.at < until) return p; return f.mv.frames[f.mv.frames.length - 1][0]; }
  const sq = A.seq[f.c.k]; if (f.act === 'run' && sq?.run) return sq.run[Math.floor(f.runP = ((f.runP || 0) + Math.abs(f.vx) / 60 / RUNSTEP) % sq.run.length)];
  if (f.act === 'run') { const n = has(f.c.k + '_run5') ? 6 : 4; return cyc(f, 'run', n, clamp(Math.abs(f.vx) / 46, 7, 13) * n / 4) || 'run'; }
  if (f.act === 'roll') return P(f, f.at < .18 ? 'roll0' : 'roll1', 'run');
  if (f.act === 'hold') return P(f, 'h2');
  if (f.act === 'grabbed') return P(f, 'hurt0', 'h4');
  if (f.act === 'stun') return f.ground ? P(f, 'hurt0', 'h4') : P(f, f.tumble ? 'hurt1' : 'hurt0', 'jump');
  if (f.act === 'down') return P(f, 'down', 'hurt1', 'jump');
  if (f.act === 'getup') return P(f, 'getup', 'idle');
  if (f.act === 'ledge') return P(f, 'ledge', 'jump');
  if (f.act === 'shield') return P(f, 'block', 'h4');
  if (f.act === 'land') return P(f, 'jump0', 'idle');
  if (f.act === 'air') { if (!has(f.c.k + '_jump1')) return 'jump'; if (f.at < .07 && f.vy < 0) return 'jump0'; return f.vy < -380 ? 'jump1' : f.vy < 260 ? 'jump2' : 'jump3'; }
  if (sq?.idle) return sq.idle[Math.floor((G.t + f.side * .37) * 13) % sq.idle.length];
  return cyc(f, 'idle', 4, 6, true) || 'idle';
}
const RUNSTEP = 21; // px travelled per run drawing, so feet follow the ground
function drawFighter(f) {
  if (f.act === 'dead') return; const c = f.c;
  if (!in3()) drawSprite(f, c);
  if (f.act === 'respawn') { g.save(); g.fillStyle = f.team; g.globalAlpha = .8; g.beginPath(); g.ellipse(f.x, f.y + 6, 90, 18, 0, 0, 7); g.fill(); g.restore(); }
  SPX.drawShield(g, f, other(f), G.state === 'paused' ? 0 : G.rdt || 0, G.t);
  // P1 / CPU marker
  if (G.state === 'fight' && !G.demo) { g.save(); g.translate(f.x, f.y - c.h - 58); g.fillStyle = f.team; g.beginPath(); g.moveTo(-11, -14); g.lineTo(11, -14); g.lineTo(0, 0); g.closePath(); g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.font = 'italic 900 22px Kanit'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeText(tagOf(f), 0, -26); g.fillStyle = '#fff'; g.fillText(tagOf(f), 0, -26); g.restore(); }
}
function drawSprite(f, c) {
  if (G.state !== 'entrance') { const p = pickPose(f); if (p !== f.pose) { f.prevPose = f.pose; f.pose = p; f.poseT = 0; } }
  f.poseT += 1 / 60; const base = n => /^(idle|i)\d/.test(n) ? 'idle0' : n, tw = f.poseT < .04 && f.act !== 'stun' && A.seq[c.k]?.tw[(has(c.k + '_idle0') ? base(f.prevPose) : base(f.prevPose).replace('idle0', 'idle')) + '>' + base(f.pose)], shown = tw && has(c.k + '_' + tw) ? tw : f.pose;
  for (const gh of f.ghosts) { const s = A.spr[gh.k]; if (!s) continue; g.save(); g.globalAlpha = (1 - gh.t / .22) * .55; g.translate(gh.x, gh.y); g.rotate(gh.rot); g.scale(gh.face * c.scale, c.scale); g.drawImage(tinted(gh.k, c.col), -s.ax, -s.ay); g.restore(); }
  g.globalAlpha = 1;
  // shadow
  if (f.ground) { g.fillStyle = '#0004'; g.beginPath(); g.ellipse(f.x, f.y, 66, 12, 0, 0, 7); g.fill(); if (G.state === 'fight' && !G.demo) { g.strokeStyle = f.team; g.lineWidth = 5; g.beginPath(); g.ellipse(f.x, f.y, 66, 12, 0, 0, 7); g.stroke(); } }
  const key = c.k + '_' + shown, s = A.spr[key]; if (!s) return;
  const breathe = f.act === 'idle' && !A.seq[c.k]?.idle ? Math.sin(G.t * 3.2 + f.side) * .012 : 0, runBob = f.act === 'run' && !A.seq[c.k]?.run ? Math.abs(Math.sin(G.t * 14)) * -6 : 0;
  const lean = 0; f.rot = 0;
  const shk = G.hitstop > 0 && f.act === 'stun' ? rnd(-6, 6) : 0;
  g.save(); g.translate(f.x + shk, f.y + runBob); g.rotate(f.rot + lean);
  const blink = f.inv > 0 && f.act !== 'roll' && Math.floor(G.t * 20) % 2 ? .55 : 1; g.globalAlpha = blink;
  g.scale(f.face * c.scale * f.sx, c.scale * (f.sy + breathe));
  g.drawImage(A.spr[key].img, -s.ax, -s.ay);
  if (f.flash > .03) { g.globalAlpha = .9; g.drawImage(tinted(key, '#ffffff'), -s.ax, -s.ay); }
  g.restore(); g.globalAlpha = 1;
}
function drawProj() {
  for (const p of G.proj) {
    const d = Math.sign(p.vx) || 1; if (SPX.drawProj(g, p, d, G.t)) continue;
    if (p.k === 'wave') FX.loop(g, 'pr_flame', G.t, p.x, p.gy - 118, d * 1.05, 1.05, Math.min(1, p.life * 6), 30);
  }
}
function face(x, y, r, k, ring) { const im = A.face[k]; g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = BY[k].col; g.fill(); g.clip(); if (im) g.drawImage(im, x - r * 1.05, y - r * 1.02, r * 2.1, r * 2.1); g.restore(); g.lineWidth = 6; g.strokeStyle = ring; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = 2.5; g.strokeStyle = INK; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.stroke(); }
function drawHUD() {
  // portrait, damage, lives, super meter: nothing else, and it stays in the corners
  const plate = (f, sd) => {
    const c = f.c, ax = sd > 0 ? G.sl - G.ox + 20 : W + G.ox - 20 - G.sr, y0 = 18 - G.oy, X = v => ax + sd * v, right = sd > 0 ? 'left' : 'right';
    const poly = (pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(X(x), y0 + y) : g.moveTo(X(x), y0 + y)); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } };
    const gr = g.createLinearGradient(X(0), 0, X(640), 0); gr.addColorStop(0, '#140d1fd9'); gr.addColorStop(.6, '#140d1fa6'); gr.addColorStop(1, '#140d1f00'); poly([[0, 0], [664, 0], [630, 142], [0, 142]], gr);
    poly([[0, 0], [156, 0], [128, 142], [0, 142]], c.col); g.save(); g.clip(); const im = A.face[c.k]; if (im) { g.translate(X(68), y0 - 4); g.scale(sd, 1); g.drawImage(im, -88, 0, 176, 176); } g.restore(); poly([[0, 132], [130, 132], [128, 142], [0, 142]], f.team);
    g.lineJoin = 'round'; g.textAlign = right; f.dispPct = lerp(f.dispPct, f.pct, .45); const p = Math.round(f.dispPct);
    const col = p < 35 ? '#ffffff' : p < 70 ? '#ffd91f' : p < 110 ? '#ff8a2a' : '#ff3b4e', sh = f.pctShake > 0 ? rnd(-5, 5) : 0, sc = 1 + Math.max(0, f.pctShake) * .6;
    g.save(); g.translate(X(166) + sh, y0 + 88 + sh); g.font = 'italic 900 112px Kanit'; const dw = g.measureText(p).width; g.font = 'italic 900 58px Kanit'; const pw = g.measureText('%').width + 6, fit = Math.min(1, 222 / (dw + pw)); g.scale(sc * fit, sc * fit); g.textAlign = 'left'; g.strokeStyle = INK; const tx = sd > 0 ? 0 : -dw - pw; for (const [z, t, x] of [[58, '%', tx + dw + 6], [112, p, tx]]) { g.font = `italic 900 ${z}px Kanit`; g.lineWidth = z > 60 ? 16 : 13; g.strokeText(t, x, 0); g.fillStyle = col; g.fillText(t, x, 0); } g.restore(); g.textAlign = right;
    const x0 = 432; g.font = 'italic 900 32px Kanit'; g.lineWidth = 8; g.strokeStyle = INK; g.strokeText(c.name, X(x0), y0 + 38); g.fillStyle = '#fff'; g.fillText(c.name, X(x0), y0 + 38);   // lives keep their place whatever the damage
    for (let i = 0; i < G.stocks; i++) { const x = x0 + 4 + i * 44; poly([[x - 3, 50], [x + 37, 50], [x + 31, 84], [x - 9, 84]], INK); poly([[x + 1, 54], [x + 32, 54], [x + 27, 80], [x - 4, 80]], i < f.stocks ? f.team : '#ffffff2b'); }
    const full = f.meter >= 100, mw = 440, m0 = 150, v = clamp(f.meter / 100, 0, 1), sk = (a, b, i, fill) => poly([[m0 + a + i, 102 + i], [m0 + b - i, 102 + i], [m0 + b - 6 - i, 132 - i], [m0 + a - 6 + i, 132 - i]], fill); sk(-4, mw + 4, 0, INK); sk(0, mw, 4, '#4a3c60'); if (v > .02) sk(0, mw * v, 4, full ? (Math.sin(G.t * 12) > 0 ? '#fff' : '#ffd91f') : c.col);
    if (full) { g.font = 'italic 900 23px Kanit'; g.fillStyle = INK; g.fillText(f === me() && !TOUCH ? 'Super pronta: I' : 'Super pronta', X(m0 + 14), y0 + 125); }
    if (!TOUCH && f === me()) { const q = 1 - clamp((f.cool || 0) / COOL[c.elem], 0, 1); poly([[0, 142], [260, 142], [258, 152], [0, 152]], INK); if (q > .03) poly([[0, 144], [256 * q, 144], [255 * q, 150], [0, 150]], q < 1 ? '#8b7fa3' : '#2fe6d6'); }
    g.textAlign = 'left';
  };
  for (const [f, sd] of [[G.F[0], 1], [G.F[1], -1]]) { const behind = G.F.some(o => { if (o.act === 'dead') return false; const p = toScreen(o.x, o.y - o.c.h); return p.y < 170 - G.oy && (sd > 0 ? p.x < 660 - G.ox + G.sl : p.x > W + G.ox - 660 - G.sr); }); f.hudA = lerp(f.hudA ?? 1, behind ? .35 : 1, .2); g.save(); g.globalAlpha = f.hudA; plate(f, sd); g.restore(); }
  for (const f of G.F) { f.hitsT = (f.hitsT || 0) - 1 / 60; if (f.hits >= 2 && f.hitsT > 0) { const left = f === G.F[0], x = left ? 30 + G.sl - G.ox : W + G.ox - 30 - G.sr; g.save(); g.translate(x, 236 - G.oy); g.globalAlpha = Math.min(1, f.hitsT * 3); g.textAlign = left ? 'left' : 'right'; g.font = 'italic 900 64px Kanit'; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = INK; g.strokeText(f.hits, 0, 0); g.fillStyle = '#ffe14a'; g.fillText(f.hits, 0, 0); const w = g.measureText(f.hits + ' ').width * (left ? 1 : -1); g.font = 'italic 900 28px Kanit'; g.strokeText('colpi', w, 0); g.fillStyle = '#fff'; g.fillText('colpi', w, 0); const dm = `${Math.round(f.seqD || 0)} danni`; g.strokeText(dm, 0, 36); g.fillStyle = '#ffe14a'; g.fillText(dm, 0, 36); g.restore(); } }
  for (const f of G.F) { if (f.act === 'dead') continue; const s = toScreen(f.x, f.y - f.c.h / 2); if (s.x < -G.ox || s.x > W + G.ox || s.y < -G.oy || s.y > H + G.oy) { const x = clamp(s.x, 60 - G.ox, W + G.ox - 60), y = clamp(s.y, 170 - G.oy, H + G.oy - 60); g.fillStyle = f.team; g.beginPath(); g.arc(x, y, 50, 0, 7); g.fill(); face(x, y, 40, f.c.k, '#fff'); } }
}
function toScreen(x, y) { const c = G.cam; return { x: (x - c.x) * c.z + W / 2, y: (y - c.y) * c.z + H / 2 }; }
const STAMP = { '3': '#ffffff', '2': '#ffffff', '1': '#ffffff', 'VIA!': '#ffd91f' };
// one voice for every big word: heavy italic, ink outline; words that close something sit on a full-width band
function stampText(txt, col, sc, y = H / 2, band = !(txt in STAMP)) {
  g.save(); g.font = 'italic 900 230px Kanit'; const k = Math.min(sc, (W + 2 * G.ox - 160) / g.measureText(txt).width); g.translate(W / 2, y); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (band) { const h = 150 * k, e = W / 2 + G.ox + 60; g.fillStyle = INK; g.beginPath(); g.moveTo(-e, -h + 26 * k); g.lineTo(e, -h - 26 * k); g.lineTo(e, h - 26 * k); g.lineTo(-e, h + 26 * k); g.fill(); }
  g.scale(k, k); g.lineWidth = 34; g.strokeStyle = INK; if (!band) g.strokeText(txt, 0, 10); g.fillStyle = STAMP[txt] || col; g.fillText(txt, 0, 10); g.restore();
}
// ---------------------------------------------------------------- camera
function updateCam(dt) {
  const c = G.cam, live = G.F.filter(f => f.act !== 'dead');
  if (G.focus) { c.tx = G.focus.x; c.ty = G.focus.y; c.tz = G.focus.z; }
  else if (live.length) {
    // frame both fighters, the floor under them and room to jump; the box is centred in the part of the screen free from HUD and buttons
    const m = G.arena.main; let x0 = 1e9, x1 = -1e9, y0 = m.y - 420, y1 = m.y + 40; for (const f of live) { x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); y0 = Math.min(y0, f.y - f.c.h - 60); y1 = Math.max(y1, Math.min(f.y, m.y + 520) + 40); }
    x0 = Math.max(x0, -560) - 300; x1 = Math.min(x1, 2160) + 300; y0 = Math.max(y0, -330); if (x1 - x0 < 1250) { const q = (x0 + x1) / 2; x0 = q - 625; x1 = q + 625; }
    const top = 150, bot = TOUCH ? 235 : 150, vw = W + 2 * G.ox, vh = H + 2 * G.oy; c.tz = clamp(Math.min(vw / (x1 - x0), (vh - top - bot) / (y1 - y0)), .62, TOUCH ? 1.12 : 1.18);
    c.tx = clamp((x0 + x1) / 2, 100, 1500) + (TOUCH ? 75 / c.tz : 0); c.ty = (y0 + y1) / 2 + (bot - top) / 2 / c.tz; const fl = (vh / 2 - bot) / c.tz; if (c.ty < y1 - fl) c.ty = y1 - fl;
    if (G.state === 'fight') { const mx = 95 / c.tz, my = 45 / c.tz; c.tx = c.hx = clamp(c.hx ?? c.tx, c.tx - mx, c.tx + mx); c.ty = c.hy = clamp(c.hy ?? c.ty, c.ty - my, c.ty + my); c.tz = c.hz = clamp(c.hz ?? c.tz, c.tz - .05, c.tz + .012); } else c.hx = c.hy = c.hz = null;   // inside this margin the frame does not move
  }
  const k = 1 - Math.exp(-(G.focus ? 7 : 5.5) * dt); c.x = lerp(c.x, c.tx, k); c.y = lerp(c.y, c.ty, k); c.z = lerp(c.z, c.tz + (c.punch > 0 ? .08 : 0), k);
  c.punch = (c.punch || 0) - dt; c.shake *= Math.exp(-9 * dt); if (c.shake < .3) c.shake = 0;
}
// drifting specks give each room its air: embers, dust, spores, bits, city lights
const AIR = { garage: ['#ffb35a', -46, 1], mente: ['#ffe2a0', -9, 0], lab: ['#a6ffe0', -20, 0], server: ['#7feaff', -34, 2], strategia: ['#cfe2ff', 14, 0] }, SPECK = Array.from({ length: 26 }, (_, i) => ({ x: i * .61803 % 1, y: i * .75488 % 1, s: .5 + i * .56984 % 1, p: i * 2.4 }));
function drawAir(dt) {
  const q = AIR[G.arena.key]; if (!q) return; const c = G.cam, vw = W + 2 * G.ox, vh = H + 2 * G.oy; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = q[0];
  for (const s of SPECK) { s.y += q[1] * s.s * dt / vh; const m = v => v - Math.floor(v), x = m(s.x + Math.sin(G.t * .5 * s.s + s.p) * .02 - c.x * c.z * s.s * .9 / vw) * vw - G.ox, y = m(s.y - c.y * c.z * s.s * .9 / vh) * vh - G.oy, r = (q[2] === 2 ? 3 : 2.2) + s.s * 2.6; g.globalAlpha = (.22 + .5 * Math.max(0, Math.sin(G.t * (q[2] === 1 ? 5 : 1.3) * s.s + s.p))) * (1 - Math.min(.8, G.dim || 0)); if (q[2] === 2) g.fillRect(x, y, r * 1.6, r * 1.6); else { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  g.restore();
}
function render(dt) {
  G.rdt = dt;
  const c = G.cam, a = G.arena;
  const sh = Math.max(0, c.shake - 6) * .55; G.shx = Math.sin(performance.now() * .075) * sh; G.shy = Math.sin(performance.now() * .061 + 1) * sh * .7; G.dim = Math.max(0, (G.dim || 0) - dt * 1.5);
  if (in3()) { V3.render(G, dt, W, H); g.save(); g.translate(W / 2 + G.shx * -1, H / 2 + G.shy * -1); g.scale(c.z, c.z); g.translate(-c.x, -c.y); }
  else {
  // backdrop with mild parallax
  g.save(); const px = Math.abs(c.x - 800) * .18 * 2 / W, py = Math.abs(c.y - 450) * .1 * 2 / H, bs = Math.max(1.06, 1.08 + (c.z - 1) * .25, (W + 2 * G.ox) / W * (1.03 + px), (H + 2 * G.oy) / H * (1.03 + py)); g.translate(W / 2, H / 2); g.scale(bs, bs); g.translate(-W / 2 - (c.x - 800) * .18, -H / 2 - (c.y - 450) * .1);
  a.bg(g, G.t, dt, G.hype); g.restore();
  full(`rgba(18,10,34,${(.1 + (G.state === 'super' ? 0 : G.dim)).toFixed(3)})`);
  g.save(); g.translate(W / 2 + G.shx, H / 2 + G.shy); g.scale(c.z, c.z); g.translate(-c.x, -c.y);
  a.fg(g, G.t);
  }
  for (const f of G.F) drawFighter(f);
  drawProj(); FX.draw(g);
  g.restore(); if (!(S3 && in3())) drawAir(dt);
  if (!in3()) a.over(g, G.t, dt);

  if (G.lines && G.lines.t > 0 && !(S3 && in3())) { const L = G.lines, p = toScreen(L.x, L.y), k = L.t / .35; g.save(); g.translate(p.x, p.y); for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + Math.sin(i * 3.7) * .06, r0 = 260 + (i % 5) * 40; g.fillStyle = i % 3 ? `rgba(255,255,255,${.5 * k})` : L.col; g.globalAlpha = i % 3 ? 1 : .55 * k; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a - .012) * 1800, Math.sin(a - .012) * 1800); g.lineTo(Math.cos(a + .012) * 1800, Math.sin(a + .012) * 1800); g.fill(); } g.restore(); g.globalAlpha = 1; }

}

// ---------------------------------------------------------------- flow
function setupMatch(p1, p2, arena, demo = false, net = false) {
  G.train = !net && !demo && sel.train ? { i: 0, ok: new Set(), t: 0, step: 0 } : null;
  for (const k in MOVES) delete MOVES[k];
  G.arena = arena; G.demo = demo; G.F = [newFighter(p1, 0, demo), newFighter(p2, 1, !net)]; G.hitstop = 0; G.slowT = 0; G.over = false; G.lines = null; G.proj = []; FX.FX.items.length = 0; FX.parts.length = 0; G.ending = null; G.focus = null; G.focusT = 0; G.slow = 1; G.sup = null; G.hype = 0;
  G.cam.x = 800; G.cam.y = 430; G.cam.z = .9; G.dim = 0;
  if (V3) { V3.on = gfx3; if (gfx3) { try { V3.setStage(arena); } catch (e) { if (S3) { store('lc_leggera', '1'); location.reload(); } throw e; } V3.setFighters(G.F, true); } }
}
function startVS() { G.state = 'vs'; G.vsT = 0; showOnly(online() ? '' : 'skipBtn'); sfx('super'); }
// a flat field in the fighter's colour, cut by the diagonal every screen shares
function field(col, a0, b0, a1, b1) { const T = -G.oy - 4, B = H + G.oy + 4; g.beginPath(); g.moveTo(a0, T); g.lineTo(b0, T); g.lineTo(b1, B); g.lineTo(a1, B); g.closePath(); g.fillStyle = col; g.fill(); }
function heroAt(key, x, foot, h, flip = 1) { const im = A.hero[key]; if (!im) return; const k = h / im.height; g.save(); g.translate(x, foot); g.scale(k * flip, k); g.drawImage(im, -im.width / 2, -im.height); g.restore(); }
function word(t, x, y, size, col = '#fff', al = 'left', weight = 900) { g.font = `400 ${size}px Kanit`; g.textAlign = al; g.fillStyle = col; g.fillText(t, x, y); g.textAlign = 'left'; }
function drawVS(dt) {
  const t = G.vsT, L = -G.ox, Rr = W + G.ox, B = H + G.oy, vw = Rr - L, ease = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3), cx = W / 2, sl = vw * .06, p = ease(t / .35), d = (1 - p) * vw * .6;
  G.F.forEach((f, i) => { const s = i ? 1 : -1, c = f.c; g.save(); g.translate(s * d, 0);
    if (i) field(c.col, cx + sl, Rr + 4, cx - sl, Rr + 4); else field(c.col, L - 4, cx + sl, L - 4, cx - sl); g.save(); g.clip(); { const b = A.art['sh_' + HOME[c.k]]; if (b) { const vh = H + 2 * G.oy, z = Math.max(vw / b.width, vh / b.height) * (1.12 + t * .02), w = b.width * z, h = b.height * z; g.drawImage(b, cx + s * vw * .26 - w / 2, -G.oy + (vh - h) * .3, w, h); g.fillStyle = c.col; g.globalAlpha = .42; g.fillRect(L - 9, -G.oy - 9, vw + 18, vh + 18); g.globalAlpha = 1; } }
    heroAt(heroOf(c.k, i ? 'h1' : 'h2', 'intro'), cx + s * vw * (c.k === 'emmanuel' ? .235 : .255) + s * -t * 14, B + H * .30, H * 1.32, -s);
    const gr = g.createLinearGradient(0, B - 420, 0, B); gr.addColorStop(0, '#140d1f00'); gr.addColorStop(1, '#140d1ff0'); g.fillStyle = gr; g.fillRect(L - 9, B - 420, vw + 18, 424); g.restore();
    const x = i ? Rr - 50 - G.sr : L + 50 + G.sl; g.font = 'italic 900 168px Kanit'; word(c.name, x, B - 52, Math.min(168, 168 * (vw * .40 - 60) / g.measureText(c.name).width), '#fff', i ? 'right' : 'left'); word(tagOf(f) === 'P1' ? 'Giocatore 1' : tagOf(f), x, B - 200, 40, '#fff', i ? 'right' : 'left', 700); g.restore(); });
  const q = ease((t - .3) / .18); if (q > 0) { g.save(); g.translate(cx, H * .43); g.scale(2.2 - 1.2 * q, 2.2 - 1.2 * q); g.globalAlpha = q; g.font = 'italic 900 300px Kanit'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 44; g.strokeStyle = INK; g.strokeText('VS', 0, 10); g.fillStyle = '#fff'; g.fillText('VS', 0, 10); g.restore(); }
  g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = INK; g.font = 'italic 700 40px Kanit'; g.textAlign = 'center'; g.strokeText(G.arena.name, cx, 70 - G.oy); g.fillStyle = '#fff'; g.fillText(G.arena.name, cx, 70 - G.oy); g.textAlign = 'left';
}
function startCount() { G.focus = null; G.state = 'count'; G.count = 0; showOnly('pauseBtn', 'touch'); if (online()) { G.t = 0; NET.begin(); } }
function startEntrances() { G.state = 'entrance'; G.ent = { i: 0, t: 0 }; showOnly('skipBtn'); }
function updateEntrance(dt) {
  const E = G.ent, f = G.F[E.i]; E.t += dt; const t = E.t;
  G.focus = { x: f.x + f.face * 60, y: f.y - f.c.h * .55, z: 1.55 };
  f.act = 'idle'; const hasIntro = has(f.c.k + '_intro'); f.pose = hasIntro ? (t < .45 ? (cyc(f, 'idle', 4, 6, true) || 'idle') : t < 1.6 ? 'intro' : (cyc(f, 'idle', 4, 6, true) || 'idle')) : (t < .55 ? 'h1' : t < .95 ? 'h3' : t < 1.3 ? 'h4' : 'idle');
  if (t > .45 && t < .5 && hasIntro) { f.sy = .8; f.sx = 1.2; }
  if (t > (has(f.c.k + '_intro') ? .45 : .55) && !E.fx) { E.fx = 1; const hx = f.x + f.face * 130, hy = f.y - 150; const e = f.c.elem; if (e === 'ink') FX.ink(hx, hy, 1.2); else if (e === 'spark') FX.sparks(hx, f.y, 50, 1.3); else if (e === 'bolt') { FX.bolt(hx, -300, hx, f.y, .3); FX.pixels(hx, hy, '#b44dff', 20); } else { FX.pixels(hx, hy, f.c.col, 30, 1.4); if (e === 'shard') FX.shards(hx, hy, 12); } FX.burst(hx, hy, { size: 1.1, c1: f.c.col }); G.cam.shake = 8; sfx(f.c.sfx === 'boom' ? 'spark' : f.c.sfx); }
  if (t > 2.1) { E.i++; E.t = 0; E.fx = 0; if (E.i > 1) startCount(); }
}
function drawEntranceCard() {
  const E = G.ent; if (!E || G.state !== 'entrance') return; const c = G.F[E.i].c, r = E.i, p = 1 - Math.pow(1 - Math.min(1, E.t / .25), 3), B = H + G.oy, x = r ? W + G.ox - 60 - G.sr + (1 - p) * 700 : 60 + G.sl - G.ox - (1 - p) * 700, al = r ? 'right' : 'left';
  const gr = g.createLinearGradient(0, B - 380, 0, B); gr.addColorStop(0, '#140d1f00'); gr.addColorStop(1, '#140d1fe6'); g.fillStyle = gr; g.fillRect(-G.ox, B - 380, W + 2 * G.ox, 380); word(c.name, x, B - 112, 170, c.col, al); word('“' + c.quote + '”', x, B - 50, 42, '#fff', al, 700);
}
function drawTitle(dt) { G.t += dt; }
function updateCount(dt) { const prev = G.count; G.count += dt; for (const [s, k] of [[0, 'count'], [.6, 'count'], [1.2, 'count'], [1.8, 'go']]) if (prev < s && G.count >= s) sfx(k); if (G.count > 2.4) { G.state = 'fight'; G.matchT0 = G.t; } }
function drawCount() { const t = G.count; const lbl = t < .6 ? '3' : t < 1.2 ? '2' : t < 1.8 ? '1' : 'VIA!'; const u = (t % .6) / .6; stampText(lbl, lbl === 'VIA!' ? '#ff3b4e' : '#ffe14a', lbl === 'VIA!' ? 1 + (1 - Math.min(1, u * 3)) * .6 : 1.4 - u * .4); }

let intro = null;
function showOnly(...ids) { if (ids.includes('pause')) { const c = me().c; $('paDef').textContent = `${c.name[0] + c.name.slice(1).toLowerCase()}: ${DEF[c.elem].name.toLowerCase()}`; $('paTip').textContent = DEF[c.elem].tip[0].toUpperCase() + DEF[c.elem].tip.slice(1) + '.'; $('pause').style.setProperty('--c', c.col); const o = online(); $('restart').hidden = o; $('pauseTag').textContent = o ? 'La partita online continua mentre leggi.' : ''; } for (const el of document.querySelectorAll('.screen,.hudbtn,#touch,#skipBtn')) el.hidden = !ids.includes(el.id); if (ids.includes('touch') && !matchMedia('(pointer:coarse)').matches) $('touch').hidden = true; }

let last = performance.now(), acc = 0;
function fitCanvas() { // canvas covers the whole screen; the 1600x900 stage stays fully visible and wide phones see more of the arena
  const r = cv.getBoundingClientRect(); if (!r.width) return; const dpr = Math.min(window.devicePixelRatio || 1, (TOUCH ? 1920 : 2560) / r.width); const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const k = Math.min(r.width / W, r.height / H), d = cv.width / r.width; G.ox = (r.width / k - W) / 2; G.oy = (r.height / k - H) / 2; G.ks = k * d;
  if (V3 && sized !== r.width + 'x' + r.height) { sized = r.width + 'x' + r.height; V3.resize(r.width, r.height); }
  g.setTransform(G.ks, 0, 0, G.ks, G.ox * G.ks, G.oy * G.ks); g.imageSmoothingQuality = 'high';
  const vh = innerHeight, st = document.documentElement.style; st.setProperty('--u', Math.min(innerWidth / 190, vh <= 430 ? vh / 100 : 4.3 + (vh - 430) / 145).toFixed(3) + 'px'); const cs = getComputedStyle($('safe')); G.sl = parseFloat(cs.paddingLeft) / k || 0; G.sr = parseFloat(cs.paddingRight) / k || 0; }
function full(fill) { g.fillStyle = fill; g.fillRect(-G.ox, -G.oy, W + 2 * G.ox, H + 2 * G.oy); }
addEventListener('resize', fitCanvas);
let fitN = 0;
// keeps phones fluid: if frames run long for two seconds, the 3D layer drops resolution, then shadows
const PACE = { t: 0, n: 0, bad: 0, flat: 0, ms0: 0 };
function pace(now) { if (document.hidden || TEST) { PACE.n = 0; return; } if (!PACE.n) PACE.t = now; if (++PACE.n < 120) return; const ms = (now - PACE.t) / (PACE.n - 1); PACE.n = 0; if (ms > 21 && ms < 200 && !PACE.stop) { PACE.flat = PACE.ms0 && ms > PACE.ms0 * .93 ? PACE.flat + 1 : 0; PACE.ms0 = ms; if (PACE.flat > 1 && ms < 38) { V3.q = 1; PACE.stop = 1; sized = ''; fitCanvas(); return; } if (V3.q > .55) { V3.q *= .82; sized = ''; fitCanvas(); } else if (S3 && ms > 38 && ++PACE.bad > 1) store('lc_leggera', '1'); } }
let sized = '';
// The match advances 60 times a second. On faster screens (90, 120 Hz) the frames in between carry on along the last movement, so nothing stutters.
const PV = [], CV = {}; function mark() { G.F.forEach((f, i) => { const p = PV[i] ||= {}; p.x = f.x; p.y = f.y; }); CV.x = G.cam.x; CV.y = G.cam.y; CV.z = G.cam.z; }
function ahead(k) {
  if (k < .05 || G.state !== 'fight' || G.hitstop > 0) return () => {}; k = Math.min(k, 1); const c = G.cam, o = [c.x, c.y, c.z], at = G.F.map(f => [f.x, f.y]);
  G.F.forEach((f, i) => { const p = PV[i]; if (!p) return; const dx = f.x - p.x, dy = f.y - p.y; if (Math.abs(dx) < 60 && Math.abs(dy) < 60) { f.x += dx * k; if (f.ground == null) f.y += dy * k; } });
  if (Math.abs(c.x - CV.x) < 60) { c.x += (c.x - CV.x) * k; c.y += (c.y - CV.y) * k; c.z += (c.z - CV.z) * k; }
  return () => { [c.x, c.y, c.z] = o; G.F.forEach((f, i) => { if (at[i]) [f.x, f.y] = at[i]; }); };
}
function frame(now) {
  let dt = Math.min(.05, (now - last) / 1000); last = now; acc += Math.abs(dt - 1 / 60) < .0015 ? 1 / 60 : dt; if (fitN++ % 20 === 0) fitCanvas(); if (G.state === 'intro') { intro.draw(); if (intro.done) toTitle(); music(); acc = 0; requestAnimationFrame(frame); return; } if (in3() && !['title', 'vs', 'intro', 'boot'].includes(G.state)) { g.clearRect(-G.ox - 2, -G.oy - 2, W + 2 * G.ox + 4, H + 2 * G.oy + 4); pace(now); } else full(INK);
  if (G.state === 'vs') { G.vsT += dt; drawVS(dt); if (G.vsT > 2.6) { if (online()) startCount(); else startEntrances(); } }
  else if (G.state === 'title') drawTitle(dt);
  else if (G.state !== 'boot') {
    while (acc >= 1 / 60 - 1e-6) { mark(); if (online() && NET.playing) NET.tick(); else step(1 / 60); acc -= 1 / 60; }
    const undo = ahead(acc * 60); render(dt);
    if (G.state === 'super' && G.sup) drawCutIn(G.sup.t / CUT);
    if (['fight', 'super', 'count', 'paused'].includes(G.state) && !G.demo) { drawHUD(); if (G.train) drawTraining(); if (online()) NET.hud(g); } undo();
    if (G.state === 'count') drawCount(); drawEntranceCard();
    if (G.ending && G.ending.t > .3 && G.state !== 'results') stampText('Fine!', '#ffffff', Math.min(.62, .3 + G.ending.t));
    if (G.state === 'results') drawResults();
  }
  music(); acc = Math.min(acc, .1); requestAnimationFrame(frame);
}
const seen = (dt, cam = true) => { if (Q.on) return; FX.update(dt); if (cam) updateCam(dt); }; // effects and camera advance once per displayed frame
function step(dt, net) { // net: [input of side 0, input of side 1] in an online match
  G.t += dt; if (G.lines && !Q.on) G.lines.t -= dt; if (G.focusT > 0 && (G.focusT -= dt) <= 0 && G.state !== 'entrance') G.focus = null; if (!Q.on) G.hype = Math.max(0, G.hype - dt * .4); G.impact = Math.max(0, G.impact - dt);
  if (G.state === 'paused') return;
  let sdt = dt * G.slow; if (G.slowT > 0) { G.slowT -= dt; if (G.slowT <= 0) G.slow = 1; }
  if (G.state === 'entrance') { updateEntrance(dt); for (const f of G.F) { f.sx = lerp(f.sx, 1, .2); f.sy = lerp(f.sy, 1, .2); } seen(dt); return; }
  if (G.state === 'count') { updateCount(dt); seen(dt); if (!net) readPlayer(); return; }
  if (G.state === 'super') { updateSuper(dt); seen(dt); if (!net) readPlayer(); return; }
  if (G.state === 'fight' || G.state === 'demo') {
    const inp = net ? G.F.map((f, i) => buffer(f, net[i])) : [G.demo ? null : buffer(G.F[0], readPlayer())];
    if (G.hitstop > 0) { G.hitstop -= dt; seen(sdt * .2, false); if (!Q.on) updateCam(dt); return; }
    G.F.forEach((f, i) => update(f, sdt, f.ai ? buffer(f, aiInput(f, sdt)) : inp[i]));
    updateProj(sdt); if (G.train) training(sdt); seen(sdt, false); if (!Q.on) { updateCam(dt); }
    if (G.ending) { G.ending.t += dt; if (G.ending.t > 2.2) { if (net) G.over = true; else showResults(); } }
  }
  if (G.state === 'results') { G.resT += dt; FX.update(dt); }
}
function showResults() { G.state = 'results'; G.resT = 0; showOnly('results'); sfx('cheer'); fillResults(); }

// ---------------------------------------------------------------- results
function fillResults() {
  const w = G.ending.winner, c = w.c, l = other(w), dur = Math.round(G.t - (G.matchT0 || 0)), mine = w === me(); $('results').style.setProperty('--c', c.col); $('results').style.setProperty('--bg', `url(art/sh_${G.arena.key}.webp?v=21)`); const hk = heroOf(c.k, 'win1'); $('resFig').src = `hero/${hk}.webp?v=21`; $('resFig').className = 'fig' + (c.k === 'emmanuel' ? ' dog' : '');
  $('resWho').innerHTML = (mine ? 'Hai vinto con' : 'Ti ha battuto') + `<span>${c.name}</span>`; $('rematch').firstElementChild.textContent = 'Rivincita'; $('resNet').textContent = '';
  $('resStats').innerHTML = [['K.O.', `${w.kos} a ${l.kos}`], ['Danno inflitto', `${Math.round(w.dealt)}% a ${Math.round(l.dealt)}%`], ['Combo più lunga', [w, l].map(f => f.best > 1 ? f.best : 0).join(' a ')], ['Durata', `${(dur / 60) | 0}:${String(dur % 60).padStart(2, '0')}`]].map(([n, v]) => `<div><span>${n}</span><b>${v}</b></div>`).join('');
}
function drawResults() {
  full(G.ending.winner.c.col);
}

// ---------------------------------------------------------------- menus
let sel = { p1: 'nigo', p2: 'meccanico', arena: 0, diff: 1, stage: 'p1' };
const ROLE = { nigo: 'Picchiatore', emmanuel: 'Evocatore', riccio: 'Velocista', analista: 'Tattico', meccanico: 'Colosso' };
function toTitle() { if (V3) V3.on = false; G.state = 'title'; G.F = []; G.ending = null; showOnly('title', 'soundBtn', 'fsBtn'); }
// half of a face-to-face screen: the fighter fills it, in his own colour
function side(el, k, who, team, extra = '') { const c = BY[k], fresh = el.dataset.k !== k; el.dataset.k = k; el.style.setProperty('--c', c.col); el.style.setProperty('--t', team); el.style.setProperty('--bg', `url(art/sh_${HOME[k]}.webp?v=21)`); el.style.setProperty('--f', el.classList.contains('r') ? '8vw' : '-8vw');
  el.innerHTML = `<div class="dots"></div><img class="fig${fresh ? ' new' : ''}${k === 'emmanuel' ? ' dog' : ''}" src="hero/${k}_idle.webp?v=21" alt=""><div class="meta"><span class="who">${who}</span><h2>${c.name}</h2>${extra || `<p class="sup">Super: ${c.super.toLowerCase().replace(/^./, x => x.toUpperCase())}</p><p class="sup df"><b>${DEF[c.elem].name}:</b> ${DEF[c.elem].tip}</p>`}</div>`; }
const tiles = () => CH.map(c => `<button class="tile" data-k="${c.k}" style="--c:${c.col}" aria-label="${c.name}"><img src="faces/${c.k}.webp?v=21" alt=""><b><i>${c.name[0] + c.name.slice(1).toLowerCase()}</i></b></button>`).join('');
function buildSelect() {
  $('cards').innerHTML = tiles(); document.querySelectorAll('#cards .tile').forEach(b => b.onclick = () => { sfx('click'); sel[sel.stage] = b.dataset.k; renderSel(); });
  $('panP1').onclick = () => { sel.stage = 'p1'; renderSel(); }; $('panP2').onclick = () => { sel.stage = 'p2'; renderSel(); }; renderSel();
}
function renderSel() {
  const one = sel.stage === 'p1'; $('selStage').textContent = one ? 'Scegli il tuo lottatore' : sel.train ? 'Scegli la spalla' : 'Scegli l’avversario'; $('nextBtn').firstElementChild.textContent = 'Avanti';
  document.querySelectorAll('#cards .tile').forEach(b => { b.classList.toggle('p1', b.dataset.k === sel.p1); b.classList.toggle('p2', !one && b.dataset.k === sel.p2); });
  side($('panP1'), sel.p1, 'Tu', TEAM[0]); side($('panP2'), sel.p2, sel.train ? 'Spalla' : 'CPU', TEAM[1]); $('panP1').classList.toggle('off', !one); $('panP2').classList.toggle('off', one);
  const c = BY[sel[sel.stage]]; $('selStats').style.setProperty('--c', c.col); $('selStats').innerHTML = Object.entries(c.stats).map(([n, v]) => `<span>${n}</span><i>${[1, 2, 3, 4, 5].map(i => `<u class="${i <= v ? 'on' : ''}"></u>`).join('')}</i>`).join('');
}
function thumbOf(a) { if (a.thumb) return a.thumb; if (!a._th) { const c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = c.getContext('2d'); x.scale(.2, .2); a.bg(x, 3, 0); a.fg(x, 3); a._th = c.toDataURL('image/jpeg', .8); } return a._th; }
function buildArenas() {
  $('arGrid').innerHTML = ALL.map((a, i) => `<button class="ar" data-i="${i}" aria-label="${a.name}" style="background-image:url(${thumbOf(a)})"></button>`).join('') + '<button class="ar" data-i="-1" aria-label="Arena a caso">?</button>';
  document.querySelectorAll('.ar').forEach(b => b.onclick = () => { sfx('click'); const i = +b.dataset.i; sel.arena = i < 0 ? (sel.arena + 1 + Math.random() * (ALL.length - 1) | 0) % ALL.length : i; renderArena(); });
  document.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { sfx('click'); sel.diff = +b.dataset.diff; renderArena(); }); renderArena();
}
function renderArena() { $('arenaScr').classList.toggle('train', !!sel.train); $('fightBtn').firstElementChild.textContent = sel.train ? 'Allenati' : 'Combatti'; const a = ALL[sel.arena]; $('arImg').style.backgroundImage = `url(art/sh_${a.key}.webp?v=21)`; $('arName').textContent = a.name; $('arSub').textContent = a.sub;
  document.querySelectorAll('.ar').forEach(b => b.classList.toggle('on', +b.dataset.i === sel.arena)); document.querySelectorAll('[data-diff]').forEach(b => { b.classList.toggle('on', +b.dataset.diff === sel.diff); b.setAttribute('aria-pressed', +b.dataset.diff === sel.diff); }); }
$('trainBtn').onclick = () => { audio(); sfx('click'); sel.train = true; sel.stage = 'p1'; showOnly('select'); buildSelect(); };
$('playBtn').onclick = () => { audio(); sfx('click'); sel.train = false; sel.stage = 'p1'; showOnly('select'); buildSelect(); };
$('storyBtn').onclick = () => { audio(); sfx('click'); startIntro(); };
$('howBtn').onclick = () => { sfx('click'); showOnly('how'); };
const tab = c => { $('how').classList.toggle('co', c); $('tabCmd').classList.toggle('on', !c); $('tabCo').classList.toggle('on', c); };
$('paCo').innerHTML = $('coList').innerHTML = COMBOS.map(c => `<div><h3>${c[0]}</h3><p>${c[2].split(' ').map(t => `<b>${stepText(t)}</b>`).join('')}</p></div>`).join(''); $('tabCmd').onclick = () => { sfx('click'); tab(false); }; $('tabCo').onclick = () => { sfx('click'); tab(true); };
$('gfxBtn').textContent = LIGHT ? 'Grafica leggera' : 'Grafica completa'; $('gfxBtn').onclick = () => { sfx('click'); store('lc_leggera', LIGHT ? '0' : '1'); location.reload(); };
$('howBack').onclick = () => { sfx('click'); toTitle(); };
$('selBack').onclick = () => { sfx('click'); if (sel.stage === 'p2') { sel.stage = 'p1'; renderSel(); } else toTitle(); };
$('nextBtn').onclick = () => { sfx('click'); if (sel.stage === 'p1') { sel.stage = 'p2'; if (sel.p2 === sel.p1) sel.p2 = CH[(CH.findIndex(c => c.k === sel.p1) + 4) % 5].k; renderSel(); } else { showOnly('arenaScr'); buildArenas(); } };
$('arBack').onclick = () => { sfx('click'); sel.stage = 'p2'; showOnly('select'); buildSelect(); };
$('fightBtn').onclick = () => { sfx('click'); go(); };
async function go() { G.diff = sel.diff; const L = $('loading'), need = gfx3 || !(A.loading[sel.p1] && A.loading[sel.p2]); if (need) { L.hidden = false; $('loadBar').style.width = '60%'; $('tip').textContent = 'Carico i lottatori'; } await ensureFighters([sel.p1, sel.p2]); L.hidden = true; setupMatch(sel.p1, sel.p2, ALL[sel.arena]); startVS(); }
$('skipBtn').onclick = () => { if (G.state === 'vs' && !online()) { startEntrances(); return; } if (G.state === 'intro') { intro.skip(); } else if (G.state === 'entrance') startCount(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'fight' && !G.demo && !online()) $('pauseBtn').onclick(); });
$('pauseBtn').onclick = () => { if (online()) { showOnly('pause'); return; } if (G.state === 'fight') { G.state = 'paused'; showOnly('pause', 'soundBtn', 'fsBtn'); } };
$('resume').onclick = () => { if (!online()) G.state = 'fight'; showOnly('pauseBtn', 'touch'); };
$('quit').onclick = () => { if (online()) NET.leave(); toTitle(); };
$('restart').onclick = () => { sfx('click'); go(); };
$('rematch').onclick = () => { sfx('click'); if (online()) NET.rematch(); else go(); };
$('reselect').onclick = () => { sfx('click'); if (online()) { NET.lobby(); return; } sel.stage = 'p1'; showOnly('select'); buildSelect(); };
$('toMenu').onclick = () => { if (online()) NET.leave(); toTitle(); };
const SVG = { on: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>', fx: '<path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>', no: '<path d="M4 9v6h4l5 4V5L8 9zM17 9.5l5 5M22 9.5l-5 5"/>' };
const sndLabel = () => { const m = musicOn && sfxOn ? 'on' : sfxOn ? 'fx' : 'no'; $('soundBtn').innerHTML = `<svg viewBox="0 0 24 24">${SVG[m]}</svg>`; $('soundBtn').setAttribute('aria-label', { on: 'Musica ed effetti', fx: 'Solo effetti', no: 'Muto' }[m]); }; sndLabel();
$('soundBtn').onclick = () => { audio(); if (musicOn && sfxOn) musicOn = false; else if (sfxOn) sfxOn = false; else sfxOn = musicOn = true; store('lc-snd', sfxOn ? musicOn ? '0' : '1' : '2'); sndLabel(); }; // music + effects, effects only, silence
const IOS = /iP(hone|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (IOS && !navigator.standalone && !matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) $('iosHint').hidden = false;
$('fsBtn').onclick = () => { if (IOS && !document.documentElement.requestFullscreen) { $('iosHint').hidden = false; $('iosHint').animate([{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }], 300); return; } const d = document.documentElement; if (!document.fullscreenElement) (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d)?.catch?.(() => {}); else document.exitFullscreen?.(); try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} };
cv.addEventListener('pointerdown', () => { audio(); if (G.state === 'intro') { if (intro.final) intro.next(); else intro.next(); } });
addEventListener('keydown', e => { if (G.state === 'intro' && (e.code === 'Enter' || e.code === 'Space')) intro.next(); if (e.code === 'Escape' || e.code === 'KeyP') { if (online() && NET.playing) { $('pause').hidden ? $('pauseBtn').onclick() : $('resume').onclick(); } else if (G.state === 'fight') $('pauseBtn').onclick(); else if (G.state === 'paused') $('resume').onclick(); } });
function startIntro() { G.state = 'intro'; intro = makeIntro(g, A, CH, k => sfx(k), G); showOnly('skipBtn'); }

// touch controls: floating joystick + buttons
{
  const pad = $('pad'), knob = $('knob'); let id = null, ox = 0, oy = 0;
  pad.addEventListener('pointerdown', e => { audio(); id = e.pointerId; ox = e.clientX; oy = e.clientY; pad.setPointerCapture(id); knob.style.left = ox + 'px'; knob.style.top = oy + 'px'; knob.hidden = false; });
  pad.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let dx = e.clientX - ox, dy = e.clientY - oy; const r = 40, d = Math.hypot(dx, dy); if (d > r) { ox += dx * (1 - r / d); oy += dy * (1 - r / d); dx *= r / d; dy *= r / d; knob.style.left = ox + 'px'; knob.style.top = oy + 'px'; } T.dx = dx / r; T.dy = dy / r; knob.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; }); // the base follows the thumb: turning back is always immediate
  const end = e => { if (e.pointerId !== id) return; id = null; T.dx = T.dy = 0; knob.hidden = true; }; pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  const press = (b, on) => { T.btn[b.dataset.b] = on; if (on) T.hit[b.dataset.b] = true; b.classList.toggle('dn', on); }, held = new Map();   // the thumb can also slide from one button to the next
  for (const b of document.querySelectorAll('[data-b]')) { b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); held.set(e.pointerId, b); press(b, true); }); b.addEventListener('pointermove', e => { const was = held.get(e.pointerId); if (!was) return; const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-b]'); if (el && el !== was) { press(was, false); held.set(e.pointerId, el); press(el, true); } }); const up = e => { const was = held.get(e.pointerId); if (was) press(was, false); held.delete(e.pointerId); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); }
}
setInterval(() => { const sb = document.querySelector('[data-b="super"]'); if (sb && G.F[0]) { sb.classList.toggle('ready', me().meter >= 100); const x = document.querySelector('[data-b="special"]'), q = clamp((me().cool || 0) / COOL[me().c.elem], 0, 1); x.classList.toggle('cool', q > 0); x.style.setProperty('--f', (1 - q) * 100 + '%'); sb.style.setProperty('--f', Math.min(100, me().meter) + '%'); $('touch').style.opacity = G.state === 'super' ? 0 : 1; } }, 100);

// ---------------------------------------------------------------- boot
(async () => {
  const TIPS = ['Più alto è il danno %, più lontano voli.', 'Riempi la barra e premi ★ per la super con primo piano.', 'Cadendo vicino al bordo ti aggrappi: premi su per risalire.', 'Un tocco breve del salto fa un saltello, tenerlo premuto salta più in alto.'];
  $('tip').innerHTML = TIPS[(Math.random() * TIPS.length) | 0];
  await loadAssets(p => $('loadBar').style.width = (p * 100) + '%');
  for (const a of ALL) a.build();
  $('loading').hidden = true; G.state = 'boot';
  if (TEST && location.search.includes('skip')) toTitle(); else { $('startOverlay').hidden = false; }
  NET = initOnline({ G, Q, CH, ALL, $, sfx, audio, showOnly, toTitle, side, tiles, readPlayer, step, setupMatch, startVS, startCount, showResults, ensureFighters, moveOf, stampText, W, H, INK });
  const invited = new URLSearchParams(location.search).get('stanza');
  $('startOverlay').onclick = () => { $('startOverlay').hidden = true; audio(); if (invited) { toTitle(); NET.open(invited); } else startIntro(); };
  requestAnimationFrame(frame); if (gfx3) load3();
  if (TEST) Object.assign(window, { __go: (a, b, ar = 0, d = 1, tr = false) => { sel = { ...sel, p1: a, p2: b, arena: ar, diff: d, train: tr }; go(); }, __ALL: ALL, __G: G, __intro: () => intro, __sfx: sfx, __startIntro: startIntro, __toTitle: toTitle, __net: NET, __v: () => V3, __up: (f, dt, i) => update(f, dt, { ...i }), __proj: updateProj, __setup: (a, b) => { setupMatch(a, b, ALL[4], true); G.demo = false; }, __sim: (a, b, ar, d, max = 180, spam) => { sel.diff = d; G.diff = d; G.stocks = 3; setupMatch(a, b, ALL[ar], true); G.demo = false; G.F.forEach(f => f.ai = true); G.state = 'fight'; G.F[0].spam = spam; Q.on = true; Q.f = -1; let n = 0; const u = [{}, {}], ko = [[], []], hd = [{}, {}]; G.log = (f, d) => { const q = hd[G.F.indexOf(f)], k = f.mvName || '-'; q[k] = q[k] || [0, 0]; q[k][0]++; q[k][1] += d; }; while (n++ < max * 60 && !G.ending) { const was = G.F.map(f => f.mv); step(1 / 60, null); FX.FX.items.length = FX.parts.length = 0; G.F.forEach((f, i) => { if (f.act === 'dead' && !f.__d) { f.__d = 1; ko[i].push([Math.round(f.pct), f.__t ? 1 : 0]); } if (f.act !== 'dead') { f.__d = 0; if (f.act === 'stun') f.__t = 1; else if (f.ground != null || f.act === 'ledge') f.__t = 0; } if (f.mv && f.mv !== was[i]) u[i][f.mvName] = (u[i][f.mvName] || 0) + 1; }); } const w = G.ending ? G.F.indexOf(G.ending.winner) : G.F[0].stocks === G.F[1].stocks ? (G.F[0].pct < G.F[1].pct ? 0 : 1) : G.F[0].stocks > G.F[1].stocks ? 0 : 1; Q.on = false; G.log = null; const r = { hd, ko, w, t: n / 60, u, left: G.F.map(f => f.stocks), dealt: G.F.map(f => f.dealt) }; G.ending = null; G.F = []; G.proj = []; G.state = 'title'; return r; }, __hit: (f, o, h) => applyHit(f, o, h, o.x, o.y - 130) });
})();
