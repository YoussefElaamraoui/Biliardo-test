// Image arenas (Stitch backgrounds) with animated overlays and platforms drawn in each room's style.
import { W, H } from './arenas.js?v=20';
const INK = '#17121f', rnd = (a, b) => a + Math.random() * (b - a);
const line = (g, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.lineJoin = 'round'; g.lineCap = 'round'; };
const LAYOUT = { main: { x0: 140, x1: 1460, y: 650 }, plats: [], blast: { l: -760, r: 2360, t: -840, b: 1380 }, spawn: [480, 1120], respawnY: 170 };
const pl = (x0, x1, y) => ({ x0, x1, y });
const PLATS = { garage: [pl(210, 610, 350), pl(990, 1390, 350), pl(610, 990, 100)], mente: [pl(230, 650, 350), pl(950, 1370, 350)], lab: [pl(520, 1080, 350)], server: [pl(600, 1000, 350), pl(230, 540, 125), pl(1060, 1370, 125)], strategia: [] }; // each arena plays differently; the last one is flat

// parts of the decks that turn: x, y, radius, speed
export const SPIN = { garage: [[800, 931, 58, 3], [678, 884, 39, 4.5], [922, 884, 39, 4.5]], server: [[585, 819, 69, -9], [1015, 819, 69, -9], [800, 843, 96, 7]] };
function img(src) { const i = new Image(); i.src = src; return i; }
function cover(g, im) { if (!im.complete || !im.naturalWidth) { g.fillStyle = '#211a2d'; g.fillRect(0, 0, W, H); return; } const s = Math.max(W / im.naturalWidth, H / im.naturalHeight); const w = im.naturalWidth * s, h = im.naturalHeight * s; g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); }

// ---- animated overlays
function parts(n, mk) { return Array.from({ length: n }, mk); }
function sparkFountain(g, P, x, y, t, dt) {
  if (Math.random() < .5) P.push({ x, y, vx: rnd(-160, 220), vy: rnd(-260, 60), l: rnd(.4, .9), t: 0 });
  g.save(); g.globalCompositeOperation = 'lighter'; for (const p of P) { p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.l; g.strokeStyle = `rgba(255,${190 + 60 * k | 0},90,${k})`; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); g.stroke(); } g.restore();
  for (let i = P.length - 1; i >= 0; i--) if (P[i].t > P[i].l) P.splice(i, 1);
  g.save(); g.globalCompositeOperation = 'lighter'; const r = 30 + Math.random() * 14; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, '#fff8d0'); gr.addColorStop(1, '#ff9a2a00'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore();
}
function motes(g, M, t, dt, col, up = -12) { g.save(); g.globalCompositeOperation = 'lighter'; for (const m of M) { m.y += up * dt * m.s; m.x += Math.sin(t * .6 + m.p) * 8 * dt; if (m.y < -10) m.y = H + 10; if (m.y > H + 10) m.y = -10; g.globalAlpha = .35 + .35 * Math.sin(t * 2 + m.p); g.fillStyle = col; g.beginPath(); g.arc(m.x, m.y, m.r, 0, 7); g.fill(); } g.restore(); g.globalAlpha = 1; }
function glow(g, x, y, r, col, a) { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, '#00000000'); g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore(); g.globalAlpha = 1; }
function speedVignette(g) { const gr = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * .95); gr.addColorStop(0, '#00000000'); gr.addColorStop(1, '#0b081499'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }

function make(key, name, sub, owner, file, overlay) {
  const A = { key, name, sub, owner, thumb: `art/th_${key}.jpg?v=20`, ...structuredClone(LAYOUT), plats: PLATS[key] };
  // static layers are painted once into offscreen canvases: the per-frame cost is two drawImage calls
  A.build = () => { A.st = {}; A.bgc = null; A.im = img(`art/bg_${key}.webp?v=20`); };
  const bake = () => { if (A.bgc || !A.im.complete || !A.im.naturalWidth) return; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); cover(x, A.im); speedVignette(x); A.bgc = c; };
  A.bg = (g, t, dt) => { bake(); if (A.bgc) g.drawImage(A.bgc, 0, 0); else cover(g, A.im); overlay(g, t, dt, A.st); };
  A.fg = g => { const i = A.sim ??= img(`art/stage_${key}.webp?v=20`); if (i.complete && i.naturalWidth) g.drawImage(i, -100, 100, 1800, 1100);
    if (SPIN[key]) { const w = A.wim ??= img(`art/spin_${key}.webp?v=20`), t = performance.now() / 1000; if (w.complete && w.naturalWidth) for (const [x, y, r, v] of SPIN[key]) { g.save(); g.translate(x, y); g.rotate(-t * v); g.drawImage(w, -r, -r, 2 * r, 2 * r); g.restore(); } } };   // canvas fallback: the same drawn deck the WebGL view uses
  A.over = () => {};
  return A;
}
export const ARENAS2 = [
  make('garage', 'Officina di Mario', 'Palco sospeso, reattore, ingranaggi giganti', 'meccanico', 'bg_garage',
    (g, t, dt, S) => { S.m = S.m || parts(24, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(1, 2.6), s: rnd(.5, 1.5), p: rnd(0, 6) }));
      const fl = .8 + .2 * Math.sin(t * 23) * Math.sin(t * 2.1); glow(g, 800, 40, 380, '#ff7a2a', .18 * fl); motes(g, S.m, t, dt, '#ffcf8a', 10); }),
  make('mente', 'Studio dello Psicologo', 'Biblioteca, macchie di Rorschach, pendolo', 'nigo', 'bg_mente',
    (g, t, dt, S) => { S.m = S.m || parts(26, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(1, 3.5), s: rnd(.3, 1.2), p: rnd(0, 6) }));
      const f = .8 + .2 * Math.sin(t * 9) * Math.sin(t * 2.3); glow(g, 800, 230, 300, '#ffd27a', .25 * f); glow(g, 190, 470, 120, '#ffb04a', .4 * f); glow(g, 1400, 450, 120, '#ffb04a', .4 * f); motes(g, S.m, t, dt, '#ffe3a8', -8);
      g.save(); g.translate(800, 0); g.rotate(Math.sin(t * 1.4) * .35); line(g, 4, '#3a2416'); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 330); g.stroke(); g.fillStyle = '#e7b64a'; g.beginPath(); g.arc(0, 350, 30, 0, 7); g.fill(); line(g, 5, INK); g.stroke(); g.fillStyle = '#fff6'; g.beginPath(); g.arc(-9, 340, 9, 0, 7); g.fill(); g.restore(); }),
  make('lab', 'Laboratorio di Emmanuel', 'Serre di vetro, ologrammi di molecole, nanotecnologia', 'emmanuel', 'bg_lab',
    (g, t, dt, S) => { S.b = S.b || parts(18, () => ({ x: rnd(380, 560), y: rnd(300, 600), r: rnd(2, 6), s: rnd(.5, 1.6), p: rnd(0, 6), base: 0 })); S.b2 = S.b2 || parts(18, () => ({ x: rnd(880, 1260), y: rnd(150, 560), r: rnd(2, 7), s: rnd(.5, 1.4), p: rnd(0, 6) }));
      motes(g, S.b, t, dt, '#bff8ff', -60); motes(g, S.b2, t, dt, '#d8fff0', -45);
      for (const [x, y] of [[180, 410], [920, 380], [1190, 360]]) { const p = .5 + .5 * Math.sin(t * 2.4 + x); glow(g, x, y, 90, '#22e6d4', .45 * p); } }),
  make('server', 'Sala Server HPC', 'Rack infiniti, LED, nebbia di raffreddamento', 'riccio', 'bg_server',
    (g, t, dt, S) => { S.leds = S.leds || parts(70, () => ({ x: rnd(0, W), y: rnd(80, 760), c: Math.random() < .5 ? '#7ff6ff' : '#d080ff', p: rnd(0, 6), f: rnd(2, 9) }));
      S.d = S.d || parts(22, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(1.5, 3), s: rnd(.5, 1.5), p: rnd(0, 6) }));
      g.save(); g.globalCompositeOperation = 'lighter'; for (const l of S.leds) { if (Math.sin(t * l.f + l.p) > .3) { g.fillStyle = l.c; g.fillRect(l.x, l.y, 5, 3); } } g.restore();
      motes(g, S.d, t, dt, '#b8a0ff', -40);
      const p = .5 + .5 * Math.sin(t * 1.7); glow(g, 640, 200, 160, '#22e6d4', .3 * p); glow(g, 1120, 190, 140, '#b44dff', .3 * (1 - p)); }),
  make('strategia', 'Sala Strategica', 'Grattacieli al tramonto, grafici olografici', 'analista', 'bg_strategia',
    (g, t, dt, S) => { S.c = S.c || parts(40, () => ({ x: rnd(320, 1300), y: rnd(300, 560), p: rnd(0, 6), f: rnd(.5, 3) }));
      g.save(); g.globalCompositeOperation = 'lighter'; for (const c of S.c) { g.globalAlpha = .3 + .7 * Math.max(0, Math.sin(t * c.f + c.p)); g.fillStyle = '#ffe0a0'; g.fillRect(c.x, c.y, 3, 3); } g.restore(); g.globalAlpha = 1;
      for (const [x, y] of [[330, 190], [940, 200], [1240, 230], [1100, 390]]) { const p = .5 + .5 * Math.sin(t * 2 + x); glow(g, x, y, 110, '#3ab8ff', .35 * p); }
      const sx = (t * 140) % (W + 600) - 300; g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(sx - 120, 0, sx + 120, 0); gr.addColorStop(0, '#ffffff00'); gr.addColorStop(.5, '#bff4ff33'); gr.addColorStop(1, '#ffffff00'); g.fillStyle = gr; g.fillRect(sx - 120, 640, 240, H - 640); g.restore(); }),
];
