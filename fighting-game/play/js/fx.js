// Hit effects: short, sharp and readable. Every effect lives 0.1–0.5 s and has a hard particle cap.
const rnd = (a, b) => a + Math.random() * (b - a);
export const FX = { items: [], parts: [] };
const P = FX.parts;
export const parts = P;
const CAP = 220;

// ---- pre-rendered effect sheets (vfx/*.webp, built by the offline baker): colour mask tinted per fighter + white/ink layer
const SH = {}; const TINT = {};
export async function loadVFX(base = 'vfx/') {
  const meta = await (await fetch(base + 'meta.json')).json();
  const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  await Promise.all(Object.entries(meta).map(async ([k, m]) => { if (m.one) { const w = await img(base + k + '.webp'); if (w) SH[k] = { ...m, c: null, w }; return; } const [c, w] = await Promise.all([img(base + k + '_c.webp'), img(base + k + '_w.webp')]); if (c && w) SH[k] = { ...m, c, w }; }));
}
function tint(name, col) { const id = name + col; if (TINT[id]) return TINT[id]; const s = SH[name].c, c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return TINT[id] = c; }
// toon volume effects (fire, energy, smoke, sparks, spirals): pre-coloured, no tint
export function toon(name, x, y, sc = 1, rot = 0, fps = 30) { return sheet(name, x, y, { col: null, sx: sc, sy: sc, rot, fps }); }
export function sheet(name, x, y, o = {}) { if (!SH[name]) return false; FX.items.push({ k: 'sheet', name, x, y, t: 0, life: SH[name].n / (o.fps || 30), col: o.col === null ? null : (o.col || '#ffffff'), rot: o.rot || 0, sx: o.sx || 1, sy: o.sy || 1 }); return true; }

// Main hit spark: white core, spikes that lean along the knockback direction, one thin ring.
export function burst(x, y, o = {}) {
  const s = Math.min(1.6, o.size || 1), col = o.c1 || '#ffe14a', ang = o.ang ?? null;
  const big = s > 1.15, sc = (big ? .62 : .72) * s;
  if (sheet(big ? 'hitbig' : 'hit', x, y, { col, rot: ang ?? Math.random() * 6.3, sx: sc * (ang == null ? 1 : 1.2), sy: sc * (ang == null ? 1 : .88), fps: big ? 28 : 34 })) {
    const m = big ? 6 : 3; for (let i = 0; i < m; i++) { const a = ang == null ? rnd(0, 6.283) : ang + rnd(-.6, .6), v = rnd(800, 1400) * s; P.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.1, .2), t: 0, col: i % 2 ? col : '#ffffff', w: 3 + s * 2, g: 0 }); }
    return; }
  const n = 9, sp = [];
  for (let i = 0; i < n; i++) { const a = ang == null ? i / n * 6.283 + rnd(-.2, .2) : ang + rnd(-1.1, 1.1); const along = ang == null ? 1 : 1 - Math.abs(a - ang) / 1.1 * .55; sp.push({ a, l: rnd(.6, 1) * along }); }
  FX.items.push({ k: 'hit', x, y, t: 0, life: .13 + s * .03, s, col, sp });
  const m = Math.round(3 + s * 3); for (let i = 0; i < m; i++) { const a = ang == null ? rnd(0, 6.283) : ang + rnd(-.7, .7), v = rnd(700, 1300) * s; P.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.1, .2), t: 0, col: i % 2 ? col : '#ffffff', w: 3 + s * 2, g: 0 }); }
}
// Element variants all reduce to the same clean spark, tinted.
export function ink(x, y, s = 1) { burst(x, y, { size: s * .9, c1: '#b98cff' }); }
export function sparks(x, y, n = 12, s = 1) { n = Math.min(10, Math.round(n / 4)); for (let i = 0; i < n; i++) { const a = rnd(-Math.PI * .95, -Math.PI * .05), v = rnd(500, 1000) * s; P.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.18, .35), t: 0, col: i % 2 ? '#ffd23f' : '#fff6b0', w: 3, g: 2200 }); } }
export function pixels(x, y, col = '#4ff6ff', n = 8, s = 1, dir = 0) { n = Math.min(8, Math.round(n / 2)); for (let i = 0; i < n; i++) { const a = dir ? (dir > 0 ? rnd(-.5, .5) : Math.PI + rnd(-.5, .5)) : rnd(0, 6.28), v = rnd(200, 600) * s; P.push({ k: 'pix', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.15, .3), t: 0, col: i % 2 ? col : '#ffffff', r: rnd(5, 9), g: 0 }); } }
export function shards(x, y, n = 6, s = 1) { n = Math.min(5, n); for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(300, 700) * s; P.push({ k: 'shard', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.2, .35), t: 0, col: '#bff8ff', r: rnd(9, 15), rot: rnd(0, 6), vr: rnd(-12, 12), g: 0 }); } }
export function dust(x, y, dir = 0, s = 1) { if (sheet('fx_smoke', x - dir * 30, y - 26 * s, { col: null, sx: .5 * s * (dir || 1), sy: .32 * s, fps: 30 })) return; if (sheet('puff', x - dir * 30, y - 22 * s, { sx: .7 * s * (dir || 1), sy: .45 * s, fps: 26 })) return; for (let i = 0; i < 3; i++) P.push({ k: 'puff', x: x + rnd(-18, 18), y: y - rnd(2, 10), vx: (dir ? -dir * rnd(80, 220) : rnd(-180, 180)) * s, vy: rnd(-60, -15), life: rnd(.22, .34), t: 0, col: '#ffffff', a: .45, r: rnd(9, 15) * s, g: 0 }); }
export function smoke(x, y) { if (toon('fx_smoke', x + rnd(-6, 6), y + rnd(-6, 6), .32, rnd(-.3, .3), 26)) return; if (sheet('puff', x + rnd(-6, 6), y + rnd(-6, 6), { sx: .45, sy: .45, rot: rnd(-.4, .4), fps: 22 })) return; P.push({ k: 'puff', x: x + rnd(-8, 8), y: y + rnd(-8, 8), vx: 0, vy: 0, life: .4, t: 0, col: '#e9e4f2', a: .55, r: rnd(12, 18), g: 0 }); }
export function elec(x, y, s = 1) { sheet('elec', x, y, { col: '#b44dff', sx: s * .7, sy: s * .7, rot: Math.random() * 6.3, fps: 26 }); }
export function bolt(x1, y1, x2, y2, life = .14) { FX.items.push({ k: 'bolt', x1, y1, x2, y2, t: 0, life, seed: Math.random() * 99 }); }
export function text(x, y, txt, col = '#ffd23f', s = 1) { FX.items.push({ k: 'text', x, y, txt, col, t: 0, life: .7, s: s * .8 }); }
export function streak() {}
export function ko(x, y, ang, col) { sheet('ko', x, y, { col, sx: 1.1, sy: 1.1, fps: 24 }); FX.items.push({ k: 'ko', x, y, ang, col, t: 0, life: .55 }); for (let i = 0; i < 12; i++) { const a = ang + rnd(-.35, .35), v = rnd(900, 2000); P.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.2, .45), t: 0, col: i % 2 ? col : '#fff', w: 6, g: 0 }); } }
// Swing trail: a thin arc that follows the strike, gone in 0.1 s.
export function slash(x, y, dir, col, s = 1, up = 0) { if (sheet('smear', x, y, { col, sx: dir * s * .62, sy: s * .62, rot: up ? -dir * 1.1 : 0, fps: 40 })) return; FX.items.push({ k: 'slash', x, y, dir, col, s, up, t: 0, life: .1 }); }
export function flare() {}
export function shock(x, y, col = '#ffffff', r = 120) { FX.items.push({ k: 'ring', x, y, t: 0, life: .22, r, col }); }

export function update(dt) {
  for (const p of P) { p.t += dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-4 * dt); p.vy *= p.g ? 1 : Math.exp(-4 * dt); if (p.vr) p.rot += p.vr * dt; }
  for (let i = P.length - 1; i >= 0; i--) if (P[i].t > P[i].life) P.splice(i, 1);
  if (P.length > CAP) P.splice(0, P.length - CAP);
  for (const e of FX.items) e.t += dt; FX.items = FX.items.filter(e => e.t < e.life);
}
const ease = u => 1 - Math.pow(1 - u, 3);
export function draw(g) {
  g.lineCap = 'round';
  for (const p of P) {
    const k = 1 - p.t / p.life;
    if (p.k === 'spark') { g.strokeStyle = p.col; g.globalAlpha = Math.min(1, k * 2); g.lineWidth = p.w * k + 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); g.stroke(); }
    else if (p.k === 'pix') { g.fillStyle = p.col; g.globalAlpha = k; const r = p.r * k + 1; g.fillRect(p.x - r / 2, p.y - r / 2, r, r); }
    else if (p.k === 'puff') { g.globalAlpha = p.a * k; g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.r * (1.5 - k * .5), 0, 7); g.fill(); }
    else if (p.k === 'shard') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = k; g.fillStyle = p.col; g.beginPath(); g.moveTo(0, -p.r); g.lineTo(p.r * .5, 0); g.lineTo(0, p.r * .7); g.lineTo(-p.r * .4, 0); g.fill(); g.restore(); }
  }
  g.globalAlpha = 1;
  for (const e of FX.items) {
    const u = e.t / e.life, k = 1 - u;
    if (e.k === 'sheet') {
      const S = SH[e.name], f = Math.min(S.n - 1, Math.floor(u * S.n)), sz = S.s;
      g.save(); g.translate(e.x, e.y); g.rotate(e.rot); g.scale(e.sx, e.sy);
      if (e.col && S.c) g.drawImage(tint(e.name, e.col), f * sz, 0, sz, sz, -sz / 2, -sz / 2, sz, sz);
      g.drawImage(S.w, f * sz, 0, sz, sz, -sz / 2, -sz / 2, sz, sz); g.restore();
    } else if (e.k === 'hit') {
      const R = 120 * e.s, grow = ease(Math.min(1, u * 3));
      g.save(); g.translate(e.x, e.y);
      for (const [col, wm, lm] of [[e.col, 1, 1], ['#ffffff', .45, .7]]) {
        g.fillStyle = col; g.beginPath();
        for (const s of e.sp) { const L = R * s.l * lm * (.35 + grow * .65), w = 13 * e.s * wm * k, c = Math.cos(s.a), sn = Math.sin(s.a); g.moveTo(-sn * w, c * w); g.lineTo(c * L, sn * L); g.lineTo(sn * w, -c * w); }
        g.fill();
      }
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 30 * e.s * (k * .8 + .2), 0, 7); g.fill();
      g.globalAlpha = k; g.strokeStyle = '#ffffff'; g.lineWidth = 5 * k + 1; g.beginPath(); g.arc(0, 0, R * (.3 + ease(u) * .75), 0, 7); g.stroke();
      g.restore(); g.globalAlpha = 1;
    } else if (e.k === 'slash') {
      g.save(); g.translate(e.x, e.y); g.scale(e.dir * e.s, e.s); if (e.up) g.rotate(-1.2);
      const R = 130, a1 = -1.1 + ease(Math.min(1, u * 2.5)) * 2.1, a0 = a1 - 1.5 * k;
      g.globalAlpha = .55 * k; g.strokeStyle = e.col; g.lineWidth = 26 * k + 2; g.beginPath(); g.arc(0, 0, R, a0, a1); g.stroke();
      g.globalAlpha = .9 * k; g.strokeStyle = '#ffffff'; g.lineWidth = 7 * k + 1; g.beginPath(); g.arc(0, 0, R + 6, a0 + .3 * k, a1); g.stroke();
      g.restore(); g.globalAlpha = 1;
    } else if (e.k === 'ring') { g.globalAlpha = k; g.strokeStyle = e.col; g.lineWidth = 6 * k + 1; g.beginPath(); g.arc(e.x, e.y, e.r * (.3 + ease(u) * 1.1), 0, 7); g.stroke(); g.globalAlpha = 1; }
    else if (e.k === 'bolt') {
      let s = e.seed + Math.floor(e.t * 30); const pts = []; const n = 9; for (let i = 0; i <= n; i++) { const u2 = i / n; s = (s * 9301 + 49297) % 233280; const j = (s / 233280 - .5) * 60 * Math.sin(u2 * Math.PI); pts.push([e.x1 + (e.x2 - e.x1) * u2, e.y1 + (e.y2 - e.y1) * u2 + j]); }
      for (const [w, c] of [[12, '#b06bff'], [4, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w * (k * .6 + .4); g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    } else if (e.k === 'text') {
      const sc = e.s * (u < .12 ? .5 + u / .12 * .6 : 1.1 - (u - .12) * .15); g.save(); g.translate(e.x, e.y - u * 30); g.scale(sc, sc); g.globalAlpha = Math.min(1, k * 3);
      g.font = 'italic 900 64px "Barlow Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#17121f'; g.strokeText(e.txt, 0, 0); g.fillStyle = e.col; g.fillText(e.txt, 0, 0); g.restore(); g.globalAlpha = 1;
    } else if (e.k === 'ko') {
      g.save(); g.translate(e.x, e.y); g.rotate(e.ang); g.globalAlpha = k; const L = 1100, w = 90 * k;
      g.fillStyle = e.col; g.beginPath(); g.moveTo(30, 0); g.lineTo(-L, -w); g.lineTo(-L, w); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(30, 0); g.lineTo(-L * .8, -w * .35); g.lineTo(-L * .8, w * .35); g.closePath(); g.fill(); g.restore(); g.globalAlpha = 1;
    }
  }
}
