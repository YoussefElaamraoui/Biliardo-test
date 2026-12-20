// Procedural comic effects, drawn in world space. Inspired by the reference sheet, built as layered, animated shapes.
const rnd = (a, b) => a + Math.random() * (b - a);
const INK = '#17121f';
export const FX = { items: [], parts: [] };
const P = FX.parts;
export const parts = P;

function star(g, n, r1, r2, jit, seed) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 + seed; const r = (i % 2 ? r2 : r1) * (1 + Math.sin(seed * 7 + i * 3.1) * jit); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }

export function burst(x, y, o = {}) {
  const s = o.size || 1, c1 = o.c1 || '#ffb020', c2 = o.c2 || '#fff27a';
  FX.items.push({ k: 'burst', x, y, t: 0, life: .32, s, c1, c2, seed: Math.random() * 6 });
  for (let i = 0; i < 14 * s; i++) { const a = rnd(0, 6.28), v = rnd(500, 1300) * s; P.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.18, .38), t: 0, col: i % 2 ? c2 : '#ffffff', w: rnd(3, 6), g: 600 }); }
  FX.items.push({ k: 'ring', x, y, t: 0, life: .28, r: 40 * s, col: '#ffffff' });
}
export function ink(x, y, s = 1) {
  FX.items.push({ k: 'ink', x, y, t: 0, life: .42, s, seed: Math.random() * 99, blobs: Array.from({ length: 9 }, () => ({ a: rnd(-1.3, 1.3), d: rnd(30, 120) * s, r: rnd(10, 34) * s })) });
  for (let i = 0; i < 18 * s; i++) { const a = rnd(0, 6.28), v = rnd(300, 900) * s; P.push({ k: 'blob', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, life: rnd(.4, .8), t: 0, col: i % 4 ? INK : '#6b2fb3', r: rnd(4, 11) * s, g: 1600 }); }
}
export function sparks(x, y, n = 30, s = 1) {
  for (let i = 0; i < n; i++) { const a = rnd(-Math.PI, 0), v = rnd(400, 1400) * s; P.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.3, .7), t: 0, col: ['#fff6b0', '#ffd23f', '#ff8a1e'][i % 3], w: rnd(3, 6), g: 1800 }); }
  for (let i = 0; i < 6; i++) P.push({ k: 'puff', x: x + rnd(-40, 40), y: y - rnd(0, 30), vx: rnd(-60, 60), vy: rnd(-120, -40), life: rnd(.6, 1), t: 0, col: '#8a8290', r: rnd(18, 34) * s, g: 0 });
  FX.items.push({ k: 'burst', x, y, t: 0, life: .26, s: .9 * s, c1: '#ff7a1a', c2: '#fff3a0', seed: Math.random() * 6 });
}
export function pixels(x, y, col = '#4ff6ff', n = 14, s = 1, dir = 0) {
  for (let i = 0; i < n; i++) { const a = dir ? (dir > 0 ? rnd(-.6, .6) : Math.PI + rnd(-.6, .6)) : rnd(0, 6.28), v = rnd(150, 700) * s; P.push({ k: 'pix', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.25, .6), t: 0, col: i % 3 ? col : '#ffffff', r: rnd(4, 10) * s, g: 0 }); }
}
export function dust(x, y, dir = 0, s = 1) {
  for (let i = 0; i < 5; i++) P.push({ k: 'puff', x: x + rnd(-20, 20), y: y - rnd(0, 10), vx: (dir ? -dir * rnd(80, 260) : rnd(-220, 220)) * s, vy: rnd(-90, -20), life: rnd(.35, .6), t: 0, col: '#e8d8bc', r: rnd(12, 22) * s, g: 0, outline: 1 });
}
export function shards(x, y, n = 8, s = 1) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(200, 800) * s; P.push({ k: 'shard', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.4, .8), t: 0, col: '#8ffcff', r: rnd(10, 22) * s, rot: rnd(0, 6), vr: rnd(-12, 12), g: 300 }); } }
export function bolt(x1, y1, x2, y2, life = .18) { FX.items.push({ k: 'bolt', x1, y1, x2, y2, t: 0, life, seed: Math.random() * 99 }); }
export function text(x, y, txt, col = '#ffd23f', s = 1) { FX.items.push({ k: 'text', x, y, txt, col, t: 0, life: .75, s, rot: rnd(-.25, .25) }); }
export function streak(x, y, dir, len = 160) { FX.items.push({ k: 'streak', x, y, dir, t: 0, life: .22, len }); }
export function ko(x, y, ang, col) { FX.items.push({ k: 'ko', x, y, ang, col, t: 0, life: 1.1 }); for (let i = 0; i < 40; i++) { const a = ang + rnd(-.5, .5), v = rnd(600, 2200); P.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.3, .8), t: 0, col: i % 2 ? col : '#fff', w: rnd(5, 10), g: 0 }); } }
export function slash(x, y, dir, col, s = 1, up = 0) { FX.items.push({ k: 'slash', x, y, dir, col, s, up, t: 0, life: .16 }); }
export function flare(x, y, col = '#ffffff', s = 1) { FX.items.push({ k: 'flare', x, y, col, s, t: 0, life: .16 }); }
export function shock(x, y, col = '#ffffff', r = 120) { FX.items.push({ k: 'ring', x, y, t: 0, life: .35, r, col }); }

export function update(dt) {
  for (const p of P) { p.t += dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-2 * dt); if (p.vr) p.rot += p.vr * dt; }
  for (let i = P.length - 1; i >= 0; i--) if (P[i].t > P[i].life) P.splice(i, 1);
  for (const e of FX.items) e.t += dt; FX.items = FX.items.filter(e => e.t < e.life);
  if (P.length > 900) P.splice(0, P.length - 900);
}
export function draw(g) {
  for (const p of P) {
    const k = 1 - p.t / p.life;
    if (p.k === 'spark') { g.strokeStyle = p.col; g.lineWidth = p.w * k + 1; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); g.stroke(); }
    else if (p.k === 'pix') { g.fillStyle = p.col; g.globalAlpha = Math.min(1, k * 1.5); g.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r * k + 2, p.r * k + 2); g.globalAlpha = 1; }
    else if (p.k === 'puff') { g.globalAlpha = k * .9; g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.r * (1.6 - k * .6), 0, 7); g.fill(); if (p.outline) { g.lineWidth = 3; g.strokeStyle = '#7a6a54'; g.stroke(); } g.globalAlpha = 1; }
    else if (p.k === 'blob') { g.fillStyle = p.col; g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * (1 + Math.abs(p.vy) / 1600), Math.atan2(p.vy, p.vx), 0, 7); g.fill(); }
    else if (p.k === 'shard') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = k; g.fillStyle = '#8ffcff88'; g.strokeStyle = '#e8ffff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -p.r); g.lineTo(p.r * .6, 0); g.lineTo(0, p.r * .8); g.lineTo(-p.r * .5, 0); g.closePath(); g.fill(); g.stroke(); g.restore(); g.globalAlpha = 1; }
  }
  for (const e of FX.items) {
    const u = e.t / e.life, k = 1 - u;
    if (e.k === 'burst') {
      g.save(); g.translate(e.x, e.y); g.rotate(e.seed + u * .6); const sc = e.s * (0.5 + Math.pow(u, .4) * 1.1); g.scale(sc, sc); g.globalAlpha = Math.min(1, k * 2.2);
      g.fillStyle = e.c1; star(g, 9, 130, 52, .25, e.seed); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
      g.fillStyle = e.c2; star(g, 9, 84, 36, .3, e.seed + 1); g.fill();
      g.fillStyle = '#ffffff'; star(g, 7, 44, 22, .2, e.seed + 2); g.fill(); g.restore(); g.globalAlpha = 1;
    } else if (e.k === 'ring') { g.globalAlpha = k; g.strokeStyle = e.col; g.lineWidth = 14 * k + 2; g.beginPath(); g.arc(e.x, e.y, e.r * (0.4 + u * 1.6), 0, 7); g.stroke(); g.globalAlpha = 1; }
    else if (e.k === 'ink') {
      g.save(); g.translate(e.x, e.y); const gr = Math.min(1, u * 5); g.globalAlpha = Math.min(.85, k * 2);
      for (const side of [-1, 1]) for (const b of e.blobs) { g.fillStyle = INK; g.beginPath(); g.ellipse(side * Math.sin(b.a) * b.d * gr, -Math.cos(b.a) * b.d * gr * .6, b.r * gr, b.r * gr * 1.2, 0, 0, 7); g.fill(); }
      g.fillStyle = '#6b2fb3'; g.beginPath(); g.arc(0, 0, 26 * e.s * gr, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 18 * e.s * gr, 0, 7); g.fill();
      g.strokeStyle = '#d9c4ff'; g.lineWidth = 6 * k; g.beginPath(); g.arc(0, 0, (60 + u * 160) * e.s, 0, 7); g.stroke(); g.restore(); g.globalAlpha = 1;
    } else if (e.k === 'bolt') {
      let s = e.seed + Math.floor(e.t * 40); const pts = []; const n = 12; for (let i = 0; i <= n; i++) { const u2 = i / n; s = (s * 9301 + 49297) % 233280; const j = (s / 233280 - .5) * 70 * Math.sin(u2 * Math.PI); pts.push([e.x1 + (e.x2 - e.x1) * u2, e.y1 + (e.y2 - e.y1) * u2 + j]); }
      for (const [w, c] of [[22, '#7a3cff66'], [12, '#b06bff'], [6, '#7ff6ff'], [2.5, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w * (k * .6 + .4); g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    } else if (e.k === 'text') {
      const sc = e.s * (u < .15 ? .4 + u / .15 * .9 : 1.3 - (u - .15) * .3); g.save(); g.translate(e.x, e.y - u * 50); g.rotate(e.rot); g.scale(sc, sc); g.globalAlpha = Math.min(1, k * 3);
      g.font = 'italic 900 64px "Barlow Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = INK; g.strokeText(e.txt, 0, 0); g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeText(e.txt, 0, 0); g.fillStyle = e.col; g.fillText(e.txt, 0, 0); g.restore(); g.globalAlpha = 1;
    } else if (e.k === 'streak') { g.strokeStyle = `rgba(255,255,255,${k})`; g.lineWidth = 4; for (let i = 0; i < 5; i++) { const yy = e.y - 60 + i * 30; g.beginPath(); g.moveTo(e.x - e.dir * 30, yy); g.lineTo(e.x - e.dir * (30 + e.len * (1 - i % 2 * .4)), yy); g.stroke(); } }
    else if (e.k === 'slash') {
      g.save(); g.translate(e.x, e.y); g.scale(e.dir * e.s, e.s); if (e.up) g.rotate(-1.1); g.globalAlpha = Math.min(1, k * 1.8);
      const a0 = -1.25 + u * .25, a1 = .9 + u * .3, R = 150; // crescent: outer arc minus offset inner arc
      g.beginPath(); g.arc(0, 0, R, a0, a1); g.arc(-26, 6, R - 18, a1, a0, true); g.closePath();
      const gr = g.createLinearGradient(-R, 0, R, 0); gr.addColorStop(0, e.col + '00'); gr.addColorStop(.55, e.col); gr.addColorStop(1, '#ffffff'); g.fillStyle = gr; g.fill();
      g.lineWidth = 3; g.strokeStyle = '#ffffffcc'; g.beginPath(); g.arc(0, 0, R, a0 + .3, a1); g.stroke(); g.restore(); g.globalAlpha = 1;
    } else if (e.k === 'flare') {
      g.save(); g.translate(e.x, e.y); g.globalAlpha = k; const L = 260 * e.s * (0.6 + u), w = 14 * e.s * k + 2;
      for (const [c, m] of [[e.col, 1.6], ['#ffffff', 1]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-L, 0); g.lineTo(0, -w * m); g.lineTo(L, 0); g.lineTo(0, w * m); g.fill(); g.beginPath(); g.moveTo(0, -L * .55); g.lineTo(w * m * .7, 0); g.lineTo(0, L * .55); g.lineTo(-w * m * .7, 0); g.fill(); }
      g.restore(); g.globalAlpha = 1;
    } else if (e.k === 'ko') {
      g.save(); g.translate(e.x, e.y); g.rotate(e.ang); g.globalAlpha = Math.min(1, k * 2);
      const L = 1400, wdt = 260 * (1 - u * .6); const gr = g.createLinearGradient(0, 0, -L, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.25, e.col); gr.addColorStop(1, e.col + '00');
      g.fillStyle = gr; g.beginPath(); g.moveTo(40, 0); g.lineTo(-L, -wdt); g.lineTo(-L, wdt); g.closePath(); g.fill();
      g.fillStyle = '#fff'; star(g, 12, 220 * (0.6 + u), 90, .3, 1); g.fill(); g.restore(); g.globalAlpha = 1;
    }
  }
}
