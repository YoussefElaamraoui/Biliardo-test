// Special moves and shield, drawn in phases: gather, release, travel, fade. World coordinates, no outside images except Sesia.
import * as FX from './fx.js?v=19';
const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, out3 = u => 1 - (1 - u) ** 3, out5 = u => 1 - (1 - u) ** 5, over = u => { const v = u - 1; return 1 + 2.4 * v * v * v + 1.4 * v * v; };
const rng = s => { s = Math.abs(Math.floor(s)) % 2147483647 || 1; return () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; }, seg = (t, a, b) => clamp((t - a) / (b - a));
const INK = '#120d1a';
function poly(g, x, y, r, n = 6, a = 0) { g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); for (let i = 1; i < n; i++) g.lineTo(x + Math.cos(a + i * TAU / n) * r, y + Math.sin(a + i * TAU / n) * r); g.closePath(); }
const add = (life, draw) => FX.FX.items.push({ k: 'fn', t: 0, life, draw });

// ---------------------------------------------------------------- gather: matter is pulled into the hand before the blow
export function gather(f, kind, life = .16) {
  const R = rng(1 + (f.x | 0) + 7), P = Array.from({ length: 12 }, (_, i) => ({ a: i * 2.4 + R(), d: 90 + R() * 120, r: .6 + R() * .8, q: R() * .35 })), col = f.c.col;
  add(life, (g, u) => {
    const hx = f.x + f.face * 62, hy = f.y - 148;
    for (const p of P) { const v = clamp((u - p.q) / (1 - p.q)); if (!v || v === 1) continue; const e = v * v, d = p.d * (1 - e), a = p.a + e * 1.6 * f.face, x = hx + Math.cos(a) * d, y = hy + Math.sin(a) * d * .8, r = 9 * p.r * (1 - e * .5);
      g.globalAlpha = Math.min(1, v * 3); g.fillStyle = kind === 'ink' ? INK : v > .6 ? '#ffffff' : col; g.strokeStyle = kind === 'ink' ? '#fff1cf' : col; g.lineWidth = 2;
      if (kind === 'nano') { g.beginPath(); poly(g, x, y, r * 1.1, 6, a); g.fill(); }
      else if (kind === 'shard') { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-r * 1.4, -r * .8, r * 2.8, r * 1.6); g.restore(); }
      else if (kind === 'bolt' || kind === 'spark') { g.strokeStyle = g.fillStyle; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); const b = d + 34 * (1 - e); g.lineTo(hx + Math.cos(a - .12) * b, hy + Math.sin(a - .12) * b * .8); g.stroke(); }
      else { g.beginPath(); g.ellipse(x, y, r * 1.3, r * .8, a, 0, 7); g.fill(); g.stroke(); } }
  });
}
// ---------------------------------------------------------------- Nigo: a Rorschach blot opens, mirrored, then runs down
export function blot(x, y, s = 1, seed = 5, life = .34) {
  const R = rng(seed * 977 + 3), arms = Array.from({ length: 7 }, (_, i) => { const a = -PI / 2 + .3 + i / 6 * (PI - .55) + (R() - .5) * .25, L = 48 + R() * 84; return { a, L, w: 13 + R() * 17, bend: (R() - .5) * 1.3, tip: 1 + R() * 3.2, sub: R() < .7 ? { q: .45 + R() * .3, a: a + (R() < .5 ? -1 : 1) * (.7 + R() * .5), L: 16 + R() * 24, r: 1.5 + R() * 2.5 } : null }; }), dots = Array.from({ length: 12 }, () => ({ a: (R() - .5) * PI, d: 90 + R() * 95, r: 1.5 + R() * 4.5 }));
  add(life, (g, u) => {   // thin branches of ink, the same on both sides, open and drain away
    const o = out5(seg(u, 0, .4)), k = 1 - seg(u, .45, 1) ** 1.4, fall = seg(u, .45, 1) ** 2 * 46; g.translate(x, y); g.scale(s, s); g.lineCap = 'round';
    for (const [c, e] of [['#fff1cf', 5], [INK, 0]]) { g.strokeStyle = g.fillStyle = c; g.globalAlpha = e ? .7 * k : .92; g.beginPath(); g.ellipse(0, fall * .4, (11 + e * .6) * o * k, (44 + e) * o * k, 0, 0, 7); g.fill();
      for (const m of [-1, 1]) { for (const p of arms) { const L = p.L * o, cx = Math.cos(p.a), cy = Math.sin(p.a), n = 5; for (let i = 0; i < n; i++) { const q0 = i / n, q1 = (i + 1) / n, b = q => [m * (cx * L * q - cy * Math.sin(q * PI) * p.bend * 22), cy * L * q + cx * Math.sin(q * PI) * p.bend * 22 + fall * q], A = b(q0), B = b(q1); g.lineWidth = Math.max(.1, (p.w * (1 - q1 * .9) + e) * k); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); }
          const T = [m * cx * L, cy * L + fall]; g.beginPath(); g.ellipse(T[0], T[1], (p.tip + e * .5) * k, (p.tip * 1.25 + e * .5) * k, 0, 0, 7); g.fill(); if (p.sub && o > .5) { const z = p.sub, X = m * cx * L * z.q, Y = cy * L * z.q + fall * z.q, l = z.L * (o - .5) * 2; g.lineWidth = (4 + e) * k + .1; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + m * Math.cos(z.a) * l, Y + Math.sin(z.a) * l); g.stroke(); g.beginPath(); g.arc(X + m * Math.cos(z.a) * l, Y + Math.sin(z.a) * l, (z.r + e * .5) * k, 0, 7); g.fill(); } }
        if (!e) for (const d of dots) { g.beginPath(); g.arc(m * Math.cos(d.a) * d.d * o, Math.sin(d.a) * d.d * o + fall, d.r * k, 0, 7); g.fill(); } } }
  });
}
// ---------------------------------------------------------------- Emmanuel: hexagonal cells
export function hexburst(x, y, s = 1, col = '#22e6d4', life = .24) {
  const R = rng(9 + (x | 0) % 13), C = Array.from({ length: 13 }, (_, i) => ({ a: i * 2.4, v: .45 + R() * .75, r: 5 + R() * 8, f: i % 3 }));
  add(life, (g, u) => { const e = out5(u), k = 1 - u; g.lineWidth = 3; for (const c of C) { const d = s * (26 + e * 116 * c.v), X = x + Math.cos(c.a) * d, Y = y + Math.sin(c.a) * d; g.globalAlpha = k; g.beginPath(); poly(g, X, Y, s * c.r * (1.25 - u * .8), 6, c.a + u * 3); if (c.f) { g.fillStyle = c.f === 1 ? col : '#eaffff'; g.fill(); } else { g.strokeStyle = col; g.stroke(); } } g.strokeStyle = '#eaffff'; g.lineWidth = 7 * k * s + .5; g.beginPath(); poly(g, x, y, s * (20 + 62 * e), 6, u); g.stroke(); });
}
function lance(g, p, d, t) {   // a swarm of cells flying as one spear
  const age = .9 - p.life, n = 12, L = Math.min(1, age / .1); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(p.x - d * 250 * L, 0, p.x + d * 30, 0); gr.addColorStop(0, '#22e6d400'); gr.addColorStop(1, '#22e6d4aa'); g.fillStyle = gr; g.beginPath(); g.moveTo(p.x + d * 40, p.y); g.lineTo(p.x - d * 10, p.y - 30); g.lineTo(p.x - d * 250 * L, p.y); g.lineTo(p.x - d * 10, p.y + 30); g.fill(); g.globalCompositeOperation = 'source-over';
  for (let i = n - 1; i >= 0; i--) { const q = i / n, x = p.x - d * q * 200 * L, w = Math.sin(t * 26 - i * 1.15) * 25 * (1 - q * .5) * (i ? 1 : 0), r = i ? 17 * (1 - q * .72) : 30; g.globalAlpha = 1 - q * .7; g.fillStyle = '#0b4f55'; g.beginPath(); poly(g, x, p.y + w, r + 4, 6, t * 9 + i); g.fill(); g.fillStyle = i % 3 === 0 ? '#eaffff' : '#22e6d4'; g.beginPath(); poly(g, x, p.y + w, r, 6, t * 9 + i); g.fill(); }
  g.globalAlpha = 1;
}
let DOG = null; export const dogImg = () => DOG ??= Object.assign(new Image(), { src: 'sprites/sesia_run.webp?v=19' });
function dog(g, p, d, t) {   // Sesia really gallops: eight drawings, dust under her paws
  const im = dogImg(), age = 1.1 - p.life, n = 8, w = im.naturalWidth / n || 1, h = im.naturalHeight, f = Math.floor(age * 21) % n; if (!im.complete || !h) return;
  g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(p.x - d * 330, 0, p.x, 0); gr.addColorStop(0, '#22e6d400'); gr.addColorStop(1, '#22e6d466'); g.fillStyle = gr; g.beginPath(); g.moveTo(p.x + d * 60, p.gy - 90); g.lineTo(p.x - d * 330 * Math.min(1, age * 7), p.gy - 62); g.lineTo(p.x + d * 60, p.gy - 22); g.fill(); g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#0005'; g.beginPath(); g.ellipse(p.x, p.gy, 70, 9, 0, 0, 7); g.fill();
  for (const [b, a] of [[2, .22], [1, .4], [0, 1]]) { g.save(); g.globalAlpha = a; g.translate(p.x - d * b * 52, p.gy + 5); g.scale(d * .72, .72); g.drawImage(im, ((f - b * 2 + n * 4) % n) * w, 0, w, h, -w / 2, -h, w, h); g.restore(); }
}
// ---------------------------------------------------------------- Youssef: current that follows a printed circuit
export function circuit(x, y, d, len = 470, life = .36, seed = 1) {
  const R = rng(seed * 131 + 9), T = [0, -1, 1, -1, 1].map((sg, i) => { const p = [[0, 0]]; let cx = 26 + R() * 40, cy = 0; p.push([cx, 0]); while (cx < len) { const h = sg * (18 + R() * 34) * (i > 2 ? 1.7 : 1), k = 40 + R() * 90; cx += Math.abs(h); cy = i ? clamp(cy + h, -96, 96) : (R() - .5) * 26; p.push([cx, cy]); cx += k; p.push([Math.min(cx, len + 10), cy]); } return p; });
  add(life, (g, u) => {
    g.translate(x, y); g.scale(d, 1); g.lineJoin = 'round'; const head = out3(seg(u, 0, .28)) * len, tail = seg(u, .45, 1) ** 2 * len, f = 1 - seg(u, .55, 1);
    const run = (p, c, w) => { g.strokeStyle = c; g.lineWidth = w * .8; g.beginPath(); let on = false; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], s = Math.max(a[0], tail), e = Math.min(b[0], head); if (e <= s) continue; const Y = v => mix(a[1], b[1], (v - a[0]) / Math.max(1, b[0] - a[0])); on ? g.lineTo(s, Y(s)) : g.moveTo(s, Y(s)); g.lineTo(e, Y(e)); on = true; } g.stroke(); };
    T.forEach((p, i) => { run(p, '#2a0f52', i ? 11 : 22); run(p, i ? '#a24dff' : '#7be9ff', (i ? 5 : 12) * f + 1); if (!i) run(p, '#ffffff', 5 * f + 1); });
    for (let i = 0; i < T.length; i++) { const e = T[i][T[i].length - 1], v = seg(u, .22 + i * .03, .5 + i * .03); if (!v) continue; const r = 7 + 26 * out3(v); g.globalAlpha = 1 - v; g.strokeStyle = i % 2 ? '#7be9ff' : '#d49bff'; g.lineWidth = 5 * (1 - v) + 1; g.strokeRect(e[0] - r, e[1] - r, r * 2, r * 2); g.fillStyle = '#ffffff'; g.fillRect(e[0] - 7, e[1] - 7, 14, 14); }
    g.globalAlpha = 1; if (u < .5) { const s = Math.floor(u * 22); const q = rng(s * 71 + 5); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); let X = tail, Y = 0; g.moveTo(X, Y); while (X < head) { X += 26 + q() * 22; Y = (q() - .5) * 58; g.lineTo(Math.min(X, head), Y); } g.stroke(); }
  });
}
export function pillar(x, y, life = .32, seed = 3) {   // strike from the sky: thin core, soft sheath, circuit on the floor
  add(life, (g, u) => {
    const w = (1 - u) ** 1.6, open = out5(seg(u, 0, .14)); g.translate(x, y); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(-58, 0, 58, 0); for (const [o, c] of [[0, '#7a2dff00'], [.35, '#8a3dff99'], [.5, '#d9b0ff'], [.65, '#8a3dff99'], [1, '#7a2dff00']]) gr.addColorStop(o, c); g.save(); g.scale(Math.max(.01, w * open), 1); g.fillStyle = gr; g.fillRect(-58, -1100, 116, 1100); g.restore();
    g.globalCompositeOperation = 'source-over'; if (w > .06) { const q = rng(seed + Math.floor(u * 9) * 37); g.lineJoin = 'miter'; g.strokeStyle = '#ffffff'; g.lineWidth = 11 * w; g.beginPath(); let Y = -1100; g.moveTo(0, Y); while (Y < 0) { Y += 60 + q() * 70; g.lineTo(Y >= 0 ? 0 : (q() - .5) * 52, Math.min(0, Y)); } g.stroke(); }
    const e = out3(u); g.strokeStyle = '#d49bff'; g.lineWidth = 5 * w + .5; g.globalAlpha = 1 - u; for (let i = -3; i <= 3; i++) if (i) { const m = Math.sign(i), L = e * (90 + Math.abs(i) * 22), Y = (Math.abs(i) - 2) * 10; g.beginPath(); g.moveTo(0, 0); g.lineTo(m * L * .4, 0); g.lineTo(m * (L * .4 + 10), Y); g.lineTo(m * L, Y); g.stroke(); }
  });
}
function mark(g, p, t) { const u = 1 - p.delay / .12, r = mix(150, 84, out3(clamp(u))), y = p.y + 116; g.save(); g.translate(p.x, y); g.scale(1, .2); g.strokeStyle = '#d49bff'; g.lineWidth = 9; for (let i = 0; i < 4; i++) { const a = i * PI / 2 + t * 5; g.beginPath(); g.arc(0, 0, r, a, a + 1.05); g.stroke(); } g.restore(); g.fillStyle = '#d49bff'; g.globalAlpha = .35 * u; g.fillRect(p.x - 3, y - 900, 6, 900); g.globalAlpha = 1; }
// ---------------------------------------------------------------- Matty: panels of data
const BARS = [.45, .8, .35, 1, .6];
function panel(g, w, h, t, seed, hot = 0) { g.fillStyle = '#0c3b5a'; g.fillRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8); g.fillStyle = hot ? '#9fe6ff' : '#2f9fda'; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = '#eafaff'; const n = 4, b = w / (n * 1.7); for (let i = 0; i < n; i++) { const v = BARS[(i + seed) % 5] * (.75 + .25 * Math.sin(t * 14 + i * 2 + seed)), H = h * .7 * v; g.fillRect(-w / 2 + w * .1 + i * b * 1.55, h * .38 - H, b, H); } g.fillRect(-w / 2 + w * .1, -h * .42, w * .5, h * .07); }
export function shatter(x, y, d = 1, s = 1, life = .3) {   // thin slivers of a broken screen, flying the way of the blow
  const R = rng(77 + (x | 0) % 11), C = Array.from({ length: 17 }, () => ({ x: (R() - .5) * 60, y: (R() - .5) * 120, a: (R() - .5) * 1.7, v: .4 + R(), l: 12 + R() * 26, w: 5 + R() * 10, r: R() * TAU, q: (R() - .5) * 11 }));
  add(life, (g, u) => { const go = out3(u), k = 1 - u * u; g.translate(x, y); g.scale(d * s, s); C.forEach((c, i) => { g.save(); g.translate(c.x + go * 190 * c.v * Math.cos(c.a), c.y + go * 190 * c.v * Math.sin(c.a) + 60 * u * u); g.rotate(c.r + c.q * u); g.scale(k, k); g.globalAlpha = .9 * k; g.fillStyle = i % 3 ? i % 2 ? '#8fe0ff' : '#3ab8ff' : '#f2fcff'; g.beginPath(); g.moveTo(-c.l, -c.w * .3); g.lineTo(c.l * .5, -c.w); g.lineTo(c.l, c.w * .6); g.closePath(); g.fill(); g.restore(); });
    if (u < .5) { g.globalAlpha = 1 - u * 2; g.strokeStyle = '#eafaff'; g.lineWidth = 3; g.strokeRect(-34 - 30 * go, -58 - 40 * go, 68 + 60 * go, 116 + 80 * go); } });
}
function dart(g, p, d, t) { const a = Math.atan2(p.vy, p.vx), sp = p.rot * .5; for (let i = 3; i >= 0; i--) { g.save(); g.translate(p.x - Math.cos(a) * i * 34, p.y - Math.sin(a) * i * 34); g.rotate(d < 0 ? a + PI : a); g.globalAlpha = i ? .34 - i * .08 : 1; g.scale(d * (i ? 1 : .72 + .28 * Math.abs(Math.cos(sp * 1.4))), 1); if (i) { g.fillStyle = '#3ab8ff'; g.fillRect(-26, -15 + i * 3, 52, 30 - i * 6); } else panel(g, 58, 40, t, 1 + (p.vy > 10 ? 2 : p.vy < -10 ? 3 : 0), 1); g.restore(); } g.globalAlpha = 1; }
function wall(g, p, d, t) {   // the wall builds itself tile by tile while it advances
  const age = .9 - p.life, end = seg(p.life, 0, .12); g.translate(p.x, p.y); g.transform(1, 0, -d * .1, 1, 0, 0);
  g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(-d * 260, 0, d * 40, 0); gr.addColorStop(0, '#3ab8ff00'); gr.addColorStop(1, '#3ab8ff77'); g.fillStyle = gr; g.fillRect(d > 0 ? -260 : -40, -172, 300, 344); g.globalCompositeOperation = 'source-over';
  for (let c = 2; c >= 0; c--) for (let r = 0; r < 4; r++) { const v = over(seg(age, c * .03 + Math.abs(r - 1.5) * .035, c * .03 + Math.abs(r - 1.5) * .035 + .12)); if (v <= 0) continue; g.save(); g.translate(-d * c * 74 - d * (1 - v) * 130, (r - 1.5) * 84); g.globalAlpha = (c ? .5 - c * .16 : 1) * (.3 + .7 * end); g.scale(d * v, v); panel(g, 66, 74, t + c, r + c, c ? 0 : 1); g.restore(); }
  g.fillStyle = '#ffffff'; g.globalAlpha = .9 * end; g.fillRect(d * 38 - 3, -168, 7, 336);
}
// ---------------------------------------------------------------- Mario: the floor gives way
export function quake(x, y, s = 1, life = .56) {
  const R = rng(41 + (x | 0) % 17), side = [-1, 1].map(m => { const main = [[0, 0]], br = []; let X = 0, Y = 0; for (let i = 0; i < 9; i++) { X += 14 + R() * 26; Y = clamp(Y + (R() - .5) * 17, -9, 11); main.push([m * X, Y]); if (R() < .4) br.push([[m * X, Y], [m * (X + 14 + R() * 20), Y + (R() < .5 ? -1 : 1) * (9 + R() * 7)]]); } return { main, br, len: X }; }), rock = Array.from({ length: 11 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (14 + i * 15 + R() * 14), v: 190 + R() * 260, r: 6 + R() * 11, w: (R() - .5) * 14, q: i * .012, p: Array.from({ length: 5 }, (_, j) => [j * TAU / 5 + (R() - .5) * .6, .65 + R() * .5]) }));
  add(life, (g, u) => { const t = u * life, op = out3(seg(u, 0, .2)), cool = seg(u, .2, .9), fade = 1 - seg(u, .7, 1); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round'; g.globalAlpha = fade;
    for (const { main, br, len } of side) for (const [c, w] of [['#1a0e12', 9], ['#ff8a1e', 5 * (1 - cool)], ['#fff3b0', 2.4 * (1 - cool)]]) { if (w <= .2) continue; g.strokeStyle = c; for (let i = 1; i < main.length; i++) { if (Math.abs(main[i - 1][0]) > op * len) break; g.lineWidth = w * (1 - i / main.length * .8); g.beginPath(); g.moveTo(...main[i - 1]); g.lineTo(...main[i]); g.stroke(); } g.lineWidth = w * .5; for (const b of br) if (Math.abs(b[0][0]) < op * len) { g.beginPath(); g.moveTo(...b[0]); g.lineTo(...b[1]); g.stroke(); } }
    for (const q of rock) { const v = t - q.q; if (v < 0) continue; const Y = -q.v * v * 2 + 1500 * v * v; if (Y > 8) continue; g.save(); g.globalAlpha = 1; g.translate(q.x * (1 + v * 1.6), Y); g.rotate(q.w * v); for (const [c, e] of [['#1a0e12', 3], ['#6c6675', 0]]) { g.fillStyle = c; g.beginPath(); q.p.forEach(([a, k], i) => { const r = q.r * k + e; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); }); g.closePath(); g.fill(); } g.fillStyle = '#a7a1b3'; g.beginPath(); g.arc(-q.r * .2, -q.r * .25, q.r * .32, 0, 7); g.fill(); g.restore(); }
  });
}
export function plate(x, y, d) { const q = .6 + ((x | 0) % 7) / 10; add(.3, (g, u) => { const h = Math.sin(PI * Math.min(1, u * 1.15)) * 62 * q; if (h <= 0) return; g.translate(x, y); for (const [c, e] of [['#1a0e12', 4], ['#6c6675', 0]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-20 * q - e, 2); g.lineTo(-7 + d * 10, -h - e); g.lineTo(5 + d * 13, -h * .72 - e * .4); g.lineTo(20 * q + e, 2); g.fill(); } g.fillStyle = '#ffa52e'; g.globalAlpha = 1 - u; g.fillRect(-22 * q, -3, 44 * q, 5); }); }
// ---------------------------------------------------------------- recovery: two ribbons wind around the rising body
export function riser(f, kind) {
  const x0 = f.x, y0 = f.y, c = f.c.col, H = []; let last = -1, top = null;
  add(.46, (g, u) => {
    if (u < .75 && f.act === 'atk' && f.mvName === 'rise') top = [f.x, f.y - 40]; if (!top) return; const h = y0 - top[1]; if (h < 20) return;
    const cut = seg(u, .3, 1), n = 46, P = i => { const q = i / n, a = q * h * .021 - u * 9, r = 46 * (1 - q * .45); return [mix(x0, top[0], q) + Math.sin(a) * r, y0 - q * h + Math.cos(a) * 9, Math.cos(a), q]; }; g.lineCap = 'round';   // one ribbon: bright in front of the body, faint behind it
    for (let i = Math.floor(cut * n); i < n; i++) { const A = P(i), B = P(i + 1), z = (A[2] + 1) / 2, w = (3 + 9 * z) * (.35 + .65 * A[3]) * (1 - cut * .6); g.globalAlpha = (.2 + .75 * z) * (1 - seg(u, .7, 1)); if (kind === 'ink') { g.strokeStyle = '#fff1cf'; g.lineWidth = w + 5; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); } g.strokeStyle = kind === 'ink' ? INK : c; g.lineWidth = w; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); if (z > .55 && kind !== 'ink') { g.strokeStyle = '#ffffff'; g.lineWidth = w * .35; g.stroke(); } }
    const i = Math.floor(u * 8); if (i !== last && u < .5) { last = i; const [X, Y] = top; if (kind === 'nano') hexburst(X, Y + 60, .42, c, .2); else if (kind === 'shard') shatter(X, Y + 70, i % 2 ? 1 : -1, .42, .22); else if (kind === 'spark') FX.sparks(X, Y + 60, 16); else if (kind === 'bolt') FX.pixels(X, Y + 60, c, 8); }
  });
  add(.26, (g, u) => { const e = out3(u); g.translate(x0, y0); g.scale(1, .22); g.globalAlpha = 1 - u; g.strokeStyle = kind === 'ink' ? INK : c; g.lineWidth = 16 * (1 - u) + .5; g.beginPath(); if (kind === 'nano') poly(g, 0, 0, 120 * e, 6, 0); else g.arc(0, 0, 120 * e, 0, 7); g.stroke(); });
}
// one punch of Nigo's flurry
export function jab(x, y, d, n) { add(.12, (g, u) => { const e = out3(u), k = 1 - u; g.translate(x, y); g.scale(d, 1); for (const [c, w] of [['#fff1cf', 1], [INK, .55]]) { g.fillStyle = c; g.globalAlpha = .9 * k + .1; g.beginPath(); g.moveTo(52 * e + 16, 0); g.quadraticCurveTo(-10, -22 * w * k, -120 * w, (n % 3 - 1) * 7); g.quadraticCurveTo(-10, 22 * w * k, 52 * e + 16, 0); g.fill(); } }); }
export function drawProj(g, p, d, t) {
  const F = { nano: lance, shard: dart, dog, wall }[p.k]; if (F) { g.save(); F(g, p, d, t); g.restore(); return true; }
  if (p.k === 'strike') { if (p.delay > 0) mark(g, p, t); return true; } return false;
}

// ---------------------------------------------------------------- shield: a dome of hexagonal cells turned towards the foe
// cells close from the middle outwards, ripple where they are hit and drop off one by one as the shield wears out
const RAD = 156, CELLS = (() => {
  const C = [], s = .205, rnd = rng(12), V = (lat, lon) => { const c = Math.cos(lat); return [Math.cos(lon - .52) * c * RAD, Math.sin(lat) * RAD * 1.06, Math.sin(lon - .52) * c]; };
  for (let q = -5; q <= 5; q++) for (let r = -6; r <= 6; r++) { const lon = s * 1.5 * q, lat = s * Math.sqrt(3) * (r + (q & 1 ? .5 : 0)), D = Math.hypot(lon * .86, lat); if (D > 1.16) continue;
    const at = k => Array.from({ length: 6 }, (_, i) => V(lat + Math.sin(i * PI / 3) * s * k, lon + Math.cos(i * PI / 3) * s * k)); C.push({ D, lat, lon, m: V(lat, lon), p: at(.9), n: at(.62), keep: 1 - clamp(D / 1.16) * .62 - rnd() * .3, tw: rnd() * TAU }); }
  return C.sort((a, b) => a.m[2] - b.m[2]);
})();
const ST = new WeakMap();
// Nanocupola (Emmanuel)
function dome(g, f, s, q) {
  const { on, t, hit, par } = q, col = par ? '#ffffff' : f.c.col, wear = s.v, glow = g.createLinearGradient(0, 0, RAD, 0); glow.addColorStop(0, f.c.col + '00'); glow.addColorStop(1, f.c.col + '3a'); g.globalAlpha = s.k * (.5 + .5 * wear); g.fillStyle = glow; g.beginPath(); g.ellipse(0, 0, RAD, RAD * 1.06, 0, -1.2, 1.2); g.fill();
  for (const c of CELLS) {
    const born = on ? over(clamp((s.k * 1.9 - c.D * .78) / .5)) : 1 - (1 - s.k) * (.4 + c.D * .5); if (born <= .02) continue; const gone = (1 - wear) * .72, lost = c.keep < gone, weak = !lost && c.keep < gone + .13; if (lost) continue; if (weak && Math.sin(t * 34 + c.tw) > .35) continue;
    const wave = hit < .34 ? Math.max(0, 1 - Math.abs(c.D - hit * 4.6) / .32) * (1 - hit / .34) : 0, scan = Math.max(0, 1 - Math.abs(((t * .9 + .5) % 1.7) * 2 - 1.5 - c.lat) / .22) * .5, rim = clamp(c.D / 1.16) ** 2, bump = wave * 13, mx = c.m[0], my = c.m[1];
    g.beginPath(); for (let i = 0; i < 6; i++) { const x = mx + (c.p[i][0] - mx) * born + mx / RAD * bump, y = my + (c.p[i][1] - my) * born + my / RAD * bump; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath();
    g.globalAlpha = Math.min(1, s.k * (.07 + .24 * rim + .55 * wave + .3 * scan + (par ? .4 * (1 - hit / .3) : 0))); g.fillStyle = wave > .5 ? '#ffffff' : col; g.fill();
    g.globalAlpha = Math.min(1, s.k * (.42 + .5 * rim + wave)); g.strokeStyle = weak || wave > .3 || scan > .3 ? '#ffffff' : col; g.lineWidth = 2.6 + 2.4 * rim + 3 * wave; g.stroke();
  }
}
// Bende (Nigo): strips of bandage pulled tight in front of the crossed arms; they come undone one by one
const STRIP = Array.from({ length: 5 }, (_, i) => ({ y: -34 + i * 30, t: (i % 2 ? 1 : -1) * (.13 + (i * 37 % 5) * .02), w: 27 - Math.abs(i - 2) * 2, keep: [.45, .8, 1, .65, .3][i], r: 108 - Math.abs(i - 2) * 8, a: 6 + i * 37 % 11, q: i * 2.1 }));
function wraps(g, f, s, q) {
  const { on, t, hit, par } = q; g.lineJoin = 'round';
  STRIP.forEach((b, i) => { const gone = b.keep < 1 - s.v, v = on ? out3(clamp((s.k * 1.8 - i * .1) / .9)) : s.k; if (v <= 0) return; const kick = hit < .2 ? (1 - hit / .2) * 11 * Math.exp(-(((b.y + 10) / 60) ** 2)) : 0, a0 = -1.05, a1 = gone ? -.35 : mix(a0, 1.4, v), N = 12, P = (a, e) => { const sag = gone ? (a - a0) ** 2 * 44 : 0; return [Math.cos(a) * (b.r - kick) + Math.sin(t * 7 + i) * (gone ? 5 : 0), b.y + Math.sin(a) * 15 + Math.cos(a) * b.r * Math.sin(b.t) + e * b.w * .5 * (.55 + .45 * Math.max(0, Math.cos(a))) + sag]; };
    const path = e => { g.beginPath(); for (let k = 0; k <= N; k++) { const p = P(mix(a0, a1, k / N), -1); k ? g.lineTo(p[0], p[1] - e) : g.moveTo(p[0], p[1] - e); } for (let k = N; k >= 0; k--) { const p = P(mix(a0, a1, k / N), 1); g.lineTo(p[0], p[1] + e); } g.closePath(); };
    g.globalAlpha = s.k * .92; path(3); g.fillStyle = INK; g.fill(); path(0); const gr = g.createLinearGradient(-b.r * .3, 0, b.r, 0); gr.addColorStop(0, '#8d7450'); gr.addColorStop(.7, '#e6cf9e'); gr.addColorStop(1, '#fff3d2'); g.fillStyle = par || hit < .05 ? '#ffffff' : gr; g.fill();
    g.strokeStyle = '#7a5f3c'; g.lineWidth = 1.6; g.globalAlpha = s.k * .6; g.beginPath(); for (let k = 2; k < N; k += 2) { const a = mix(a0, a1, k / N), A = P(a, -.7), B = P(a + .05, .7); g.moveTo(...A); g.lineTo(...B); } g.stroke(); });
}
// Gabbia elettrica (Youssef): arcs between two poles; whoever touches it gets the shock
function cage(g, f, s, q) {
  const { t, hit, par } = q, R0 = rng(5 + Math.floor(t * 22) * 13), H = 142, n = Math.max(2, Math.round(2 + 4 * s.v)), hot = hit < .22 ? 1 - hit / .22 : 0, col = f.c.col; g.lineJoin = 'round'; g.scale(1, .3 + .7 * out3(s.k));
  const gr = g.createRadialGradient(20, 0, 30, 20, 0, 150); gr.addColorStop(0, col + '00'); gr.addColorStop(.85, col + '30'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.globalAlpha = s.k; g.beginPath(); g.ellipse(18, 0, 122, H, 0, 0, 7); g.fill();
  for (let i = 0; i < n; i++) { const a = i / n * PI + t * 1.6, X = Math.cos(a) * 118 + 18, front = Math.sin(a), pts = [[18, -H]]; for (let k = 1; k < 9; k++) { const v = k / 9; pts.push([18 + (X - 18) * Math.sin(v * PI) + (R0() - .5) * (20 + 34 * hot), -H + 2 * H * v]); } pts.push([18, H]); for (const [c, w] of [[col, 9], [par || hot > .5 ? '#ffffff' : '#c9f4ff', 3]]) { g.globalAlpha = s.k * (.45 + .4 * front) * (s.v < .3 && R0() < .4 ? .3 : 1); g.strokeStyle = c; g.lineWidth = w * (.7 + .5 * hot); g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); } }
  g.globalAlpha = s.k; for (const y of [-H, H]) { g.save(); g.translate(18, y); g.rotate(t * 3); g.fillStyle = INK; g.fillRect(-13, -13, 26, 26); g.fillStyle = '#7be9ff'; g.fillRect(-9, -9, 18, 18); g.fillStyle = '#ffffff'; g.fillRect(-4, -4, 8, 8); g.restore(); }
}
// Specchio dati (Matty): a leaning pane of data that sends shots back; it only covers the front
function mirror(g, f, s, q) {
  const { on, t, hit, par } = q, o = on ? over(s.k) : s.k, hot = hit < .24 ? 1 - hit / .24 : 0; g.translate(104 - 40 * (1 - o), 4); g.transform(1, 0, -.09, 1, 0, 0); g.scale(Math.max(.02, o), .55 + .45 * o); const w = 40, h = 128, sh = [[-w, -h + 16], [-w + 14, -h], [w, -h], [w, h - 16], [w - 14, h], [-w, h]], P = e => { g.beginPath(); sh.forEach(([x, y], i) => i ? g.lineTo(x + Math.sign(x) * e, y + Math.sign(y) * e) : g.moveTo(x + Math.sign(x) * e, y + Math.sign(y) * e)); g.closePath(); };
  g.globalAlpha = s.k * .95; P(4); g.lineWidth = 7; g.strokeStyle = '#0c3b5a'; g.stroke(); g.lineWidth = 3.5; g.strokeStyle = '#d9f5ff'; g.stroke(); P(0); g.globalAlpha = s.k * (.34 + .4 * hot + (par ? .3 : 0)); g.fillStyle = hot > .4 || par ? '#ffffff' : f.c.col; g.fill(); g.save(); g.clip();
  g.globalAlpha = s.k * .85; g.fillStyle = '#eafaff'; for (let i = 0; i < 5; i++) { const b = BARS[(i + Math.floor(t * 2)) % 5], H = 66 * (b * .7 + .3 * Math.abs(Math.sin(t * 5 + i * 1.7))); g.fillRect(-w + 9 + i * 13, h - 34 - H, 8, H); } for (let i = 0; i < 5; i++) g.fillRect(-w + 9, -h + 26 + i * 13, 26 + BARS[(i * 2 + Math.floor(t * 3)) % 5] * 34, 4);
  const y = ((t * 1.2) % 1.5 - .25) * 2 * h - h * .5; g.globalAlpha = s.k * .5; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-w, y + 40); g.lineTo(w, y - 10); g.lineTo(w, y + 8); g.lineTo(-w, y + 58); g.fill();
  const r = rng(23), nC = Math.floor((1 - s.v) * 7); g.globalAlpha = s.k; g.strokeStyle = '#ffffff'; g.lineWidth = 2.4; for (let i = 0; i < nC; i++) { let x = (r() - .5) * 50, z = (r() - .5) * 190; g.beginPath(); g.moveTo(x, z); for (let k = 0; k < 4; k++) { x += (r() - .5) * 46; z += (r() - .5) * 54; g.lineTo(x, z); } g.stroke(); } g.restore();
}
// Lastra d'acciaio (Mario): a riveted sheet dropped in front, planted on the floor
function slab(g, f, s, q) {
  const { on, hit, par, t } = q, u = on ? s.k * s.k : s.k, hot = hit < .16 ? 1 - hit / .16 : 0, H = f.c.h * .5; g.translate(100 + (hot ? Math.sin(hit * 160) * 3 * hot : 0), H - 4 - (1 - u) * 120); g.rotate(.05 + .05 * hot); g.globalAlpha = Math.min(1, s.k * 1.6); const w = 30, h = 226;
  const face = () => { g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w, -h + 14); g.lineTo(-w + 12, -h); g.lineTo(w - 6, -h - 6); g.lineTo(w, -h + 8); g.lineTo(w, 6); g.closePath(); }; g.fillStyle = '#2d2a38'; g.beginPath(); g.moveTo(w, 6); g.lineTo(w + 15, 0); g.lineTo(w + 15, -h + 2); g.lineTo(w, -h + 8); g.fill(); face(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); const gr = g.createLinearGradient(-w, -h, w, 0); gr.addColorStop(0, '#c4cad6'); gr.addColorStop(.45, '#8c93a3'); gr.addColorStop(1, '#5a5f70'); g.fillStyle = par || hot > .75 ? '#ffffff' : gr; g.fill(); g.save(); g.clip();
  g.fillStyle = '#ffc21f'; g.fillRect(-w, -42, w * 2, 26); g.fillStyle = INK; for (let i = -3; i < 5; i++) { g.beginPath(); g.moveTo(i * 20, -42); g.lineTo(i * 20 + 10, -42); g.lineTo(i * 20 - 6, -16); g.lineTo(i * 20 - 16, -16); g.fill(); } g.fillStyle = '#ffffff55'; g.beginPath(); g.moveTo(-w, -h * .62); g.lineTo(w, -h * .86); g.lineTo(w, -h * .78); g.lineTo(-w, -h * .54); g.fill();
  const r = rng(31), n = Math.floor((1 - s.v) * 8); for (let i = 0; i < n; i++) { const x = (r() - .5) * 40, y = -40 - r() * 165, a = 7 + r() * 9; g.fillStyle = '#3f4252'; g.beginPath(); g.ellipse(x, y, a, a * .8, .4, 0, 7); g.fill(); g.strokeStyle = '#e3e7ef'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, a, a * .8, .4, .2, 2.4); g.stroke(); } g.restore();
  g.fillStyle = '#3f4252'; for (const y of [-h + 24, -h * .68, -h * .42, -56]) for (const x of [-w + 9, w - 9]) { g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); }
  if (f.c && s.v < .4) { g.globalAlpha *= .5 + .3 * Math.sin(t * 12); g.strokeStyle = '#ff8a1e'; g.lineWidth = 4; face(); g.stroke(); }
}
const GUARD = { ink: wraps, nano: dome, bolt: cage, shard: mirror, spark: slab };
export function drawShield(g, f, o, dt, t) {
  let s = ST.get(f); if (!s) ST.set(f, s = { k: 0, d: 1, v: 1 }); const on = f.act === 'shield', kind = f.c.elem, front = kind === 'shard' || kind === 'spark' || kind === 'ink'; s.k = clamp(s.k + (on ? dt / .1 : -dt / .12)); if (on) s.v = f.shield; if (s.k <= 0) return;
  const hit = f.shT != null && t >= f.shT ? t - f.shT : 9; if (on) s.d = front ? f.face : hit < .3 ? Math.sign(f.shX - f.x) || s.d : Math.sign(o.x - f.x) || s.d;
  g.save(); g.translate(f.x + (kind === 'nano' ? -s.d * 34 : 0) - (hit < .16 ? s.d * 10 * (1 - hit / .16) : 0), f.y - f.c.h * .5); g.scale(s.d, 1); g.lineJoin = 'round'; GUARD[kind](g, f, s, { on, t, hit, par: f.shP && hit < .2 }); g.restore();
}
export function shieldBreak(f, d) {
  const x = f.x, y = f.y - f.c.h * .5, col = f.c.col, e = f.c.elem;
  if (e === 'shard') return shatter(x + d * 104, y, d, 1.5, .5);
  if (e === 'bolt') { circuit(x, y, 1, 230, .4, 3); circuit(x, y, -1, 230, .4, 5); return FX.pixels(x, y, col, 16, 1.4); }
  if (e === 'spark') { FX.sparks(x + d * 100, y, 40, 1.3); return add(.7, (g, u) => { g.translate(x + d * 100, f.y); g.scale(d, 1); for (const m of [0, 1]) { g.save(); g.translate(m ? 40 * u + 130 * u * u : -20 * u, (m ? -165 : -58) - 210 * u * (m ? 1 : .2) + 620 * u * u * (m ? 1 : .25)); g.rotate((m ? 2.6 : .9) * u); g.globalAlpha = 1 - seg(u, .7, 1); g.fillStyle = INK; g.fillRect(-34, -58, 68, 116); g.fillStyle = '#8c93a3'; g.beginPath(); g.moveTo(-29, -53); g.lineTo(29, -53); g.lineTo(29, m ? 40 : 53); g.lineTo(8, m ? 53 : 44); g.lineTo(-29, m ? 34 : 53); g.fill(); if (!m) { g.fillStyle = '#ffc21f'; g.fillRect(-29, 20, 58, 18); g.fillStyle = INK; for (const X of [-22, 0, 22]) g.fillRect(X - 5, 20, 9, 18); } g.fillStyle = '#5a5f70'; g.beginPath(); g.ellipse(m ? 6 : -8, -14, 13, 10, .5, 0, 7); g.fill(); g.restore(); } }); }
  if (e === 'ink') return add(.6, (g, u) => { g.translate(x, y); g.scale(d, 1); g.lineCap = 'round'; const w = 1 - seg(u, .5, 1); STRIP.forEach((b, i) => { const X = 60 + 150 * out3(u) * (.6 + b.keep * .6), Y = b.y * (1 + u * .8) + 240 * u * u; for (const [c, lw] of [[INK, b.w * .62 + 5], [i % 2 ? '#e6cf9e' : '#c9ad78', b.w * .62]]) { g.strokeStyle = c; g.lineWidth = Math.max(.1, lw * w); g.beginPath(); const cs = Math.cos(b.q + u * 3), sn = Math.sin(b.q + u * 3); for (let k = 0; k < 9; k++) { const a = k * 11 - 44, z = Math.sin(k * .8 + u * 9 + b.q) * b.a, px = X + a * cs - z * sn, py = Y + a * sn + z * cs; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); } }); });
  const C = CELLS.filter((_, i) => i % 2 === 0); add(.62, (g, u) => { const e = out3(u), k = 1 - seg(u, .45, 1); g.translate(x - d * 34, y); g.scale(d, 1); for (const c of C) { g.save(); g.translate(c.m[0] * (1 + e * (.5 + c.keep)), c.m[1] * (1 + e * .7) + 260 * u * u); g.rotate(e * (c.tw - 3)); g.scale(k, k); g.fillStyle = INK; g.beginPath(); poly(g, 0, 0, 22); g.fill(); g.fillStyle = u < .1 ? '#ffffff' : col; g.beginPath(); poly(g, 0, 0, 17); g.fill(); g.restore(); } });
}
export function parry(x, y, d, col) { add(.36, (g, u) => { const e = out5(u), k = 1 - u; g.translate(x, y); g.strokeStyle = '#ffffff'; for (const [r, w] of [[190, 12], [126, 6]]) { g.lineWidth = w * k + .5; g.globalAlpha = k; g.beginPath(); poly(g, 0, 0, r * e, 6, .26 + u * .5); g.stroke(); } g.strokeStyle = col; g.lineWidth = 5 * k + .5; g.beginPath(); poly(g, 0, 0, 70 * e, 6, .26 - u); g.stroke(); }); }
