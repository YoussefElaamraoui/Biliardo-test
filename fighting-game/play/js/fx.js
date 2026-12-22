// Hit effects: short, sharp and readable. Every effect lives 0.1–0.5 s and has a hard particle cap.
const rnd = (a, b) => a + Math.random() * (b - a);
export const FX = { items: [], parts: [] };
const P = FX.parts;
export const parts = P;
const CAP = 220;

// ---- pre-rendered effect sheets (vfx/*.webp, built by the offline baker): colour mask tinted per fighter + white/ink layer
const SH = {}; const TINT = {};
export async function loadVFX(base = 'vfx/') {
  const meta = await (await fetch(base + 'meta.json?v=21')).json();
  const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  await Promise.all(Object.entries(meta).map(async ([k, m]) => { if (m.one) { const w = await img(base + k + '.webp?v=21'); if (w) SH[k] = { ...m, c: null, w }; return; } const [c, w] = await Promise.all([img(base + k + '_c.webp?v=21'), img(base + k + '_w.webp?v=21')]); if (c && w) SH[k] = { ...m, c, w }; }));
}
function tint(name, col) { const id = name + col; if (TINT[id]) return TINT[id]; const s = SH[name].c, c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return TINT[id] = c; }
// toon volume effects (fire, energy, smoke, sparks, spirals): pre-coloured, no tint
export function toon(name, x, y, sc = 1, rot = 0, fps = 30) { return sheet(name, x, y, { col: null, sx: sc, sy: sc, rot, fps }); }
export function sheet(name, x, y, o = {}) { if (!SH[name]) return false; FX.items.push({ k: 'sheet', name, x, y, t: 0, life: SH[name].n / (o.fps || 30), col: o.col === null ? null : (o.col || '#fff5e2'), rot: o.rot || 0, sx: o.sx || 1, sy: o.sy || 1 }); return true; }

// ---- drawn by hand: cream clouds and drops with a brown pen line, redrawn 15 times a second like the rest of the film
const PEN = '#54382c', CREAM = '#fff4de', SHADE = '#dcc3a2', step = t => Math.floor(t * 15) / 15;
// six cloud shapes, each a cluster of uneven lobes
const LOBES = [[[0, 0, 1], [.95, .22, .62], [-.8, .3, .55], [.35, -.6, .5]], [[0, 0, .9], [-.95, .1, .7], [.8, .35, .5], [-.3, -.55, .55]], [[0, 0, .85], [.8, -.05, .75], [1.6, .3, .42], [-.7, .32, .5]], [[0, 0, .8], [-.75, -.1, .72], [-1.5, .28, .4], [.6, .3, .55]], [[0, 0, 1], [.75, -.42, .5], [-.85, -.15, .55], [.1, .5, .7]], [[0, 0, .75], [.7, .15, .8], [-.6, .3, .6], [.2, -.5, .62]]];
// a cloud that travels: circles melt together because outline, shade and light are three separate passes
function cloudlet(x, y, vx, vy, r, life, o = {}) { if (FX.lite) return; P.push({ k: 'puff', x, y, vx, vy, life, t: -(o.wait || 0), r, g: o.g || 0, col: o.col || CREAM, sh: o.sh || SHADE, L: LOBES[Math.floor(Math.random() * 6)] }); }
export function drops(x, y, ang, n, s = 1, col = '#f2b43c', spread = .9) { if (FX.lite) return; for (let i = 0; i < n; i++) { const a = ang + rnd(-spread, spread), v = rnd(420, 1250) * s; P.push({ k: 'drop', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 2100, life: rnd(.28, .55), t: 0, r: rnd(5, 11) * Math.sqrt(s), col: i % 3 ? col : CREAM }); } }
export function ringCloud(x, y, r = 90, n = 11, flat = .3, sz = 1) { const q = rnd(0, 1); for (let i = 0; i < n; i++) { const a = (i + q) / n * 6.283, c = Math.cos(a), d = Math.sin(a), w = rnd(.8, 1.2); cloudlet(x + c * r * .3, y + d * r * .3 * flat, c * r * 6.2 * w, d * r * 6.2 * flat * w, (flat > .6 ? 8 : 7 + 4 * Math.abs(c)) * sz * rnd(.75, 1.2), rnd(.24, .4)); } }
// the blow pushes the air: tapering arcs open along the push, three drawings long, never a filled star
function arcs(x, y, s, ang, col) { if (FX.lite) return; const L = [[-.10, 1.05, 1], [.95, .62, .72], [-1.15, .55, .66]].map(([a, w, r]) => ({ a: a + rnd(-.12, .12), w: w * rnd(.85, 1.1), r }));
  FX.items.push({ k: 'fn', t: 0, life: .2, draw: (g, u) => { const f = Math.min(3, Math.floor(u * 4)), R = [40, 64, 80, 90][f] * s, T = [9, 13, 8, 4][f] * s, arc = (p, e) => { const r = R * p.r, w = p.w * (1 - f * .08) + e / r, t = T * p.r; g.beginPath(); g.arc(0, 0, r + e, p.a - w, p.a + w); const n = 10; for (let i = 0; i <= n; i++) { const q = 1 - i / n * 2, a = p.a + q * w, d = r + e - (t + e * 2) * (1 - q * q); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fill(); };
    g.translate(x, y); g.rotate(ang); for (const p of L) { g.fillStyle = PEN; arc(p, 2.4); g.fillStyle = p.r === 1 ? CREAM : col; arc(p, 0); } } }); }
// Main hit: splash, a ring of cloud, drops of the fighter's colour along the push
export function burst(x, y, o = {}) {
  const s = Math.min(1.7, o.size || 1), col = o.c1 || '#f2b43c', ang = o.ang == null ? 0 : o.ang; arcs(x, y, .42 + s * .85, ang, col);
  drops(x, y, ang, Math.round(3 + s * 7), .55 + s * .6, col, o.ang == null ? 3.1 : .75); for (let i = 0; i < 2 + Math.round(s * 5); i++) { const a = ang + rnd(-.8, .8), v = rnd(180, 620) * (.6 + s * .5); cloudlet(x + Math.cos(a) * 26 * s, y + Math.sin(a) * 26 * s, Math.cos(a) * v, Math.sin(a) * v, rnd(10, 17) * (.6 + s * .5), rnd(.24, .44)); }
}
// Element variants all reduce to the same clean spark, tinted.
export function ink(x, y, s = 1) { burst(x, y, { size: s * .9, c1: '#ba99d9' }); }
export function sparks(x, y, n = 12, s = 1) { drops(x, y, -Math.PI / 2, Math.min(9, Math.round(n / 4)), .7 * s, '#f2b43c', 1.3); }
export function pixels(x, y, col = '#6ccdcd', n = 8, s = 1, dir = 0) { n = Math.min(8, Math.round(n / 2)); for (let i = 0; i < n; i++) { const a = dir ? (dir > 0 ? rnd(-.5, .5) : Math.PI + rnd(-.5, .5)) : rnd(0, 6.28), v = rnd(200, 600) * s; P.push({ k: 'pix', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.15, .3), t: 0, col: i % 2 ? col : '#fff5e2', r: rnd(5, 9), g: 0 }); } }
export function shards(x, y, n = 6, s = 1) { n = Math.min(5, n); for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(300, 700) * s; P.push({ k: 'shard', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.2, .35), t: 0, col: '#bfe7e2', r: rnd(9, 15), rot: rnd(0, 6), vr: rnd(-12, 12), g: 0 }); } }
export function dust(x, y, dir = 0, s = 1) { const n = 4 + Math.round(s * 4); for (let i = 0; i < n; i++) { const d = dir ? -dir : i % 2 ? 1 : -1, q = Math.random(); cloudlet(x + d * (6 + 26 * q), y - 5 - rnd(0, 7), d * (90 + 320 * q) * s, -rnd(20, 120) * s, (11 - 5 * q) * Math.sqrt(s) * rnd(.75, 1.15), rnd(.24, .46)); } }
export function smoke(x, y) { for (let i = 0; i < 3; i++) cloudlet(x + rnd(-17, 17), y + rnd(-15, 15), rnd(-34, 34), -rnd(20, 90), rnd(8, 15), rnd(.24, .45), { col: '#e9dccb', sh: '#b9a48f' }); }
// one puff left behind by a jump, a dash or a step
export function trail(x, y, r = 10, vx = 0, vy = 0, life = .4) { cloudlet(x + rnd(-2, 2), y + rnd(-2, 2), vx, vy, r, life * rnd(.9, 1.12)); }
// take-off: a mushroom of cloud stays on the floor, two rolls run out to the sides
export function takeoff(f) { const { x, y } = f; for (let i = 0; i < 5; i++) cloudlet(x + (i - 2) * 13, y - 9 - (2 - Math.abs(i - 2)) * 7, (i - 2) * 60, -40, 15 - Math.abs(i - 2) * 2.4, .42); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) cloudlet(x + d * (28 + i * 15), y - 6, d * (150 + i * 95), -18, 10 - i * 2, .36); }
// heavy landing: a thick roll of cloud on both sides, chips of the floor
export function touchdown(f, k = 1) { const { x, y } = f; for (const d of [-1, 1]) for (let i = 0; i < 6; i++) cloudlet(x + d * (22 + i * 20), y - 8 - Math.sin(i / 5 * 3.1) * 13, d * (260 - i * 18) * k, -50 - 40 * Math.sin(i / 5 * 3.1), (17 - Math.abs(i - 2) * 2.6) * k, .46); }
// second jump: the body blurs into bands that wind around it
export function swirl(f) { if (FX.lite) return; const c = f.c.col; ringCloud(f.x, f.y + 4, 74, 9, .3, .9); FX.items.push({ k: 'fn', t: 0, life: .32, draw: (g, u) => { const q = step(u * .32) / .32, a0 = q * 12, k = Math.sin(Math.PI * Math.min(1, u * 1.05)); g.translate(f.x, f.y); g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const y = -36 - i * 42, w = (64 + 12 * Math.sin(i * 2.1 + a0)) * (.7 + .3 * k), a = a0 + i * 1.25, L = 1.9; for (const [col, e] of [[PEN, 4], [i % 2 ? c : CREAM, 0]]) { g.strokeStyle = col; for (let j = 0; j < 7; j++) { const b = a + j / 7 * L, d = a + (j + 1) / 7 * L, t = Math.sin((j + .5) / 7 * Math.PI) * 13 * k; if (t < .6) continue; g.lineWidth = t + e; g.beginPath(); g.ellipse(0, y, w, 13, -.08, b, d); g.stroke(); } } } } }); }
// flames at the feet while power gathers
export function aura(f, life = .2, s = 1) { if (FX.lite) return; FX.items.push({ k: 'fn', t: 0, life, draw: (g, u) => { const k = Math.min(1, u * 6, (1 - u) * 5), t = u * life; for (const [d, z, w] of [[-58, .62, 0], [58, .62, .4], [-22, .5, .8], [30, .44, 1.2]]) flame(g, f.x + d * s, f.y + 5, z * s * (.35 + .65 * k), t + w, f.c.col, .96); } }); }
// a flame painted flat: warm body, cream heart, curls that come off and rise
export function flame(g, x, y, s, t, col, a = 1) { const f = Math.floor(t * 14), R = i => { const v = Math.sin((i + f * 7.3) * 91.7) * 4375.5; return v - Math.floor(v); }; g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s); const body = (m, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(-46 * m, 0); const n = 5; for (let i = 0; i < n; i++) { const x0 = (-46 + 92 * i / n) * m, x1 = (-46 + 92 * (i + 1) / n) * m, h = (58 + 74 * R(i) - Math.abs(i - 2) * 20) * m, tip = (x0 + x1) / 2 + (R(i + 9) - .5) * 26 * m; g.bezierCurveTo(x0 - 8 * m, -h * .45, tip - 12 * m, -h * .6, tip, -h); g.bezierCurveTo(tip + 3 * m, -h * .6, x1 + 7 * m, -h * .45, x1 - 3 * m, -h * .22); } g.quadraticCurveTo(54 * m, 0, 40 * m, 6 * m); g.quadraticCurveTo(0, 16 * m, -46 * m, 0); g.fill(); }; body(1.07, PEN); body(1, col); body(.62, CREAM);
  for (let i = 0; i < 4; i++) { const q = ((t * 1.5 + i * .27) % 1), X = Math.sin(i * 9 + Math.floor(t * 1.5 + i * .27) * 3.1) * 40, Y = -70 - q * 120, r = 11 * (1 - q); for (const [c, e] of [[PEN, 2], [i % 2 ? col : CREAM, 0]]) { g.fillStyle = c; g.beginPath(); g.arc(X, Y, r + e, .2, 3.3); g.quadraticCurveTo(X - r * .2, Y - r * .1, X + (r + e) * .98, Y + r * .2); g.fill(); } } g.restore(); }
// swing mark along the real path of the striking limb
export function ribbon(f, pts, len) { FX.items.push({ k: 'rib', f, face: f.face, pts, w: Math.min(34, 14 + len * .05), col: f.c.col, t: 0, life: .2 }); }
export function elec(x, y, s = 1) { sheet('elec', x, y, { col: '#8d68b4', sx: s * .7, sy: s * .7, rot: Math.random() * 6.3, fps: 26 }); }
export function bolt(x1, y1, x2, y2, life = .14) { FX.items.push({ k: 'bolt', x1, y1, x2, y2, t: 0, life, seed: Math.random() * 99 }); }
export function text(x, y, txt, col = '#d5ba5b', s = 1) { FX.items.push({ k: 'text', x, y, txt, col, t: 0, life: .7, s: s * .8 }); }
export function streak() {}
export function ko(x, y, ang, col) { const c = Math.cos(ang), d = Math.sin(ang); for (let i = 0; i < 30; i++) { const q = i / 30, w = 20 + 120 * q, o = rnd(-1, 1); cloudlet(x + c * q * 900 - d * o * w * .5, y + d * q * 900 + c * o * w * .5, c * 260 + -d * o * 120, d * 260 + c * o * 120 - 40, 17 + 34 * q * rnd(.6, 1.1), .45 + .4 * q, { wait: q * .09, col: i % 5 ? CREAM : col, sh: i % 5 ? SHADE : PEN }); } drops(x, y, ang, 14, 1.7, col, .5); }
// Swing trail: a thin arc that follows the strike, gone in 0.1 s.
export function slash(x, y, dir, col, s = 1, up = 0, k = null) { if (k && sheet('sw_' + k, x, y, { col: null, sx: dir * s * 1.05, sy: s * 1.05, rot: up ? -dir * 1.1 : 0, fps: 46 })) return; return; FX.items.push({ k: 'slash', x, y, dir, col, s, up, t: 0, life: .1 }); }
export function flare() {}
export function shock(x, y, col = '#ffffff', r = 120) { ringCloud(x, y, r * .9, 10, .8, .8); }

export function update(dt) {
  for (const p of P) { p.t += dt; if (p.t < 0) continue; if (p.k === 'puff') p.vy -= 60 * dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-4 * dt); p.vy *= p.g ? 1 : Math.exp(-4 * dt); if (p.vr) p.rot += p.vr * dt; }
  for (let i = P.length - 1; i >= 0; i--) if (P[i].t > P[i].life) P.splice(i, 1);
  if (P.length > CAP) P.splice(0, P.length - CAP);
  for (const e of FX.items) e.t += dt; FX.items = FX.items.filter(e => e.t < e.life);
}
// one frame of a looping sheet, for projectiles and auras drawn by the game
export function loop(g, name, t, x, y, sx = 1, sy = sx, alpha = 1, fps = 24) {
  const S = SH[name]; if (!S) return; const f = Math.floor(t * fps) % S.n, z = S.s; g.save(); g.translate(x, y); g.scale(sx, sy); g.globalAlpha = alpha; g.drawImage(S.w, f * z, 0, z, z, -z / 2, -z / 2, z, z);
  if (S.glow) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = S.glow * alpha; g.drawImage(S.w, f * z, 0, z, z, -z / 2, -z / 2, z, z); } g.restore();
}
const ease = u => 1 - Math.pow(1 - u, 3);
export function draw(g) {
  g.lineCap = 'round';
  for (const p of P) {
    const k = 1 - p.t / p.life;
    if (p.k === 'spark') { g.strokeStyle = p.col; g.globalAlpha = Math.min(1, k * 2); g.lineWidth = p.w * k + 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); g.stroke(); }
    else if (p.k === 'pix') { g.fillStyle = p.col; g.globalAlpha = k; const r = p.r * k + 1; g.fillRect(p.x - r / 2, p.y - r / 2, r, r); }
    else if (p.k === 'shard') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = k; g.fillStyle = p.col; g.beginPath(); g.moveTo(0, -p.r); g.lineTo(p.r * .5, 0); g.lineTo(0, p.r * .7); g.lineTo(-p.r * .4, 0); g.fill(); g.restore(); }
  }
  g.globalAlpha = 1; for (const p of P) if (p.k === 'drop') { const u = p.t / p.life, r = p.r * (u < .75 ? 1 : (1 - u) * 4), v = Math.hypot(p.vx, p.vy) || 1, L = Math.min(3.2, 1.2 + v / 420); g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx)); for (const [c, e] of [[PEN, 2.2], [p.col, 0]]) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r * .62 + e, -1.45, 1.45); g.quadraticCurveTo(-r * L * .5, r * .5 + e, -r * L - e * 1.4, 0); g.quadraticCurveTo(-r * L * .5, -r * .5 - e, 0, -r * .62 - e); g.fill(); } g.restore(); }
  // clouds grow at once, hold, then are eaten away from below
  for (const lay of [0, 1, 2]) for (const p of P) if (p.k === 'puff' && p.t >= 0) { const u = step(p.t) / p.life, r = p.r * (u < .12 ? .7 : u < .4 ? 1 : Math.max(0, 1 - (u - .4) / .6) ** .8); if (r < 1) continue; g.fillStyle = lay === 0 ? PEN : lay === 1 ? p.sh : p.col; g.beginPath(); for (const [a, b, q] of p.L) { const z = r * q, X = p.x + a * r, Y = p.y + b * r, e = lay === 0 ? z + 2.2 : lay === 1 ? z : z * .8; g.moveTo(X + e, Y - (lay === 2 ? z * .2 : 0)); g.arc(X - (lay === 2 ? z * .14 : 0), Y - (lay === 2 ? z * .2 : 0), e, 0, 6.3); } g.fill(); }
  g.globalAlpha = 1;
  for (const e of FX.items) {
    const u = e.t / e.life, k = 1 - u;
    if (e.k === 'fn') { g.save(); e.draw(g, u, e); g.restore(); g.globalAlpha = 1; }
    else if (e.k === 'sheet') {
      const S = SH[e.name], f = Math.min(S.n - 1, Math.floor(u * S.n)), sz = S.s;
      g.save(); g.translate(e.x, e.y); g.rotate(e.rot); g.scale(e.sx, e.sy);
      if (e.col && S.c) g.drawImage(tint(e.name, e.col), f * sz, 0, sz, sz, -sz / 2, -sz / 2, sz, sz);
      g.drawImage(S.w, f * sz, 0, sz, sz, -sz / 2, -sz / 2, sz, sz);
      if (S.glow) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = S.glow; g.drawImage(S.w, f * sz, 0, sz, sz, -sz / 2, -sz / 2, sz, sz); } g.restore();
    } else if (e.k === 'rib') {
      const n = e.pts.length - 1, head = Math.min(1, u * 5), tail = Math.max(0, (u - .12) / .88), p = q => { const i = Math.min(n - 1, Math.floor(q * n)), r = q * n - i, A = e.pts[i], B = e.pts[i + 1]; return [e.f.x + A[0] + (B[0] - A[0]) * r, e.f.y + A[1] + (B[1] - A[1]) * r]; };
      for (const [col, wk, al] of [[e.col, 1, .75], ['#fff5e2', .42, .95]]) { const L = [], R = []; for (let i = 0; i <= 14; i++) { const v = i / 14, q = tail + (head - tail) * v, a = p(Math.max(0, q - .02)), b = p(Math.min(1, q + .02)), c = p(q), dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, w = e.w * wk * Math.pow(v, .7) * (.35 + .65 * k) * (v > .93 ? (1 - v) / .07 * .6 + .4 : 1); L.push([c[0] - dy / m * w, c[1] + dx / m * w]); R.unshift([c[0] + dy / m * w * .5, c[1] - dx / m * w * .5]); } g.globalAlpha = al * Math.min(1, k * 2.2); g.fillStyle = col; g.beginPath(); [...L, ...R].forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.fill(); } g.globalAlpha = 1;
    } else if (e.k === 'hit') {
      const R = 120 * e.s, grow = ease(Math.min(1, u * 3));
      g.save(); g.translate(e.x, e.y);
      for (const [col, wm, lm] of [[e.col, 1, 1], ['#fff5e2', .45, .7]]) {
        g.fillStyle = col; g.beginPath();
        for (const s of e.sp) { const L = R * s.l * lm * (.35 + grow * .65), w = 13 * e.s * wm * k, c = Math.cos(s.a), sn = Math.sin(s.a); g.moveTo(-sn * w, c * w); g.lineTo(c * L, sn * L); g.lineTo(sn * w, -c * w); }
        g.fill();
      }
      g.fillStyle = '#fff5e2'; g.beginPath(); g.arc(0, 0, 30 * e.s * (k * .8 + .2), 0, 7); g.fill();
      g.globalAlpha = k; g.strokeStyle = '#fff5e2'; g.lineWidth = 5 * k + 1; g.beginPath(); g.arc(0, 0, R * (.3 + ease(u) * .75), 0, 7); g.stroke();
      g.restore(); g.globalAlpha = 1;
    } else if (e.k === 'slash') {
      g.save(); g.translate(e.x, e.y); g.scale(e.dir * e.s, e.s); if (e.up) g.rotate(-1.2);
      const R = 130, a1 = -1.1 + ease(Math.min(1, u * 2.5)) * 2.1, a0 = a1 - 1.5 * k;
      g.globalAlpha = .55 * k; g.strokeStyle = e.col; g.lineWidth = 26 * k + 2; g.beginPath(); g.arc(0, 0, R, a0, a1); g.stroke();
      g.globalAlpha = .9 * k; g.strokeStyle = '#fff5e2'; g.lineWidth = 7 * k + 1; g.beginPath(); g.arc(0, 0, R + 6, a0 + .3 * k, a1); g.stroke();
      g.restore(); g.globalAlpha = 1;
    } else if (e.k === 'ring') { g.globalAlpha = k; g.strokeStyle = e.col; g.lineWidth = 6 * k + 1; g.beginPath(); g.arc(e.x, e.y, e.r * (.3 + ease(u) * 1.1), 0, 7); g.stroke(); g.globalAlpha = 1; }
    else if (e.k === 'bolt') {
      let s = e.seed + Math.floor(e.t * 30); const pts = []; const n = 9; for (let i = 0; i <= n; i++) { const u2 = i / n; s = (s * 9301 + 49297) % 233280; const j = (s / 233280 - .5) * 60 * Math.sin(u2 * Math.PI); pts.push([e.x1 + (e.x2 - e.x1) * u2, e.y1 + (e.y2 - e.y1) * u2 + j]); }
      for (const [w, c] of [[20, '#59342788'], [12, '#928dd5'], [5, '#fff5e2']]) { g.strokeStyle = c; g.lineWidth = w * (k * .6 + .4); g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    } else if (e.k === 'text') {
      const sc = e.s * (u < .12 ? .5 + u / .12 * .6 : 1.1 - (u - .12) * .15); g.save(); g.translate(e.x, e.y - u * 30); g.scale(sc, sc); g.globalAlpha = Math.min(1, k * 3);
      g.font = 'italic 900 64px Kanit'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#1e1815'; g.strokeText(e.txt, 0, 0); g.fillStyle = e.col; g.fillText(e.txt, 0, 0); g.restore(); g.globalAlpha = 1;
    } else if (e.k === 'ko') {
      g.save(); g.translate(e.x, e.y); g.rotate(e.ang); g.globalAlpha = k; const L = 1100, w = 90 * k;
      g.fillStyle = e.col; g.beginPath(); g.moveTo(30, 0); g.lineTo(-L, -w); g.lineTo(-L, w); g.closePath(); g.fill();
      g.fillStyle = '#fff5e2'; g.beginPath(); g.moveTo(30, 0); g.lineTo(-L * .8, -w * .35); g.lineTo(-L * .8, w * .35); g.closePath(); g.fill(); g.restore(); g.globalAlpha = 1;
    }
  }
}
