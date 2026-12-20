// Image arenas (Stitch backgrounds) with animated overlays and platforms drawn in each room's style.
import { drawPlat, W, H } from './arenas.js';
const INK = '#17121f', rnd = (a, b) => a + Math.random() * (b - a);
const line = (g, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.lineJoin = 'round'; g.lineCap = 'round'; };
const LAYOUT = { main: { x0: 230, x1: 1370, y: 660 }, plats: [{ x0: 230, x1: 560, y: 470 }, { x0: 1040, x1: 1370, y: 470 }, { x0: 640, x1: 960, y: 300 }],
  blast: { l: -700, r: 2300, t: -820, b: 1360 }, spawn: [500, 1100], respawnY: 180 };

function img(src) { const i = new Image(); i.src = src; return i; }
function cover(g, im) { if (!im.complete || !im.naturalWidth) { g.fillStyle = '#211a2d'; g.fillRect(0, 0, W, H); return; } const s = Math.max(W / im.naturalWidth, H / im.naturalHeight); const w = im.naturalWidth * s, h = im.naturalHeight * s; g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); }

// ---- platform styles
function steelLift(g, a, b, y, t) { // hydraulic car lift with hazard band and scissor legs
  g.save(); line(g, 6, INK); const mid = (a + b) / 2;
  for (const s of [-1, 1]) { g.strokeStyle = INK; g.lineWidth = 24; g.beginPath(); g.moveTo(mid - 230 * s, y + 40); g.lineTo(mid + 230 * s, 980); g.stroke(); g.strokeStyle = '#5a606b'; g.lineWidth = 14; g.stroke(); }
  g.fillStyle = '#3b3f48'; g.fillRect(mid - 30, y + 40, 60, 600); line(g, 5, INK); g.strokeRect(mid - 30, y + 40, 60, 600);
  g.fillStyle = '#7d848f'; g.beginPath(); g.roundRect(a, y - 6, b - a, 30, 6); g.fill(); line(g, 6, INK); g.stroke();
  g.fillStyle = '#aab1bb'; g.fillRect(a + 10, y - 2, b - a - 20, 7);
  g.save(); g.beginPath(); g.rect(a + 4, y + 24, b - a - 8, 22); g.clip(); g.fillStyle = '#ffd23f'; g.fillRect(a, y + 24, b - a, 22); g.fillStyle = INK; for (let x = a - 40; x < b; x += 44) { g.beginPath(); g.moveTo(x, y + 46); g.lineTo(x + 22, y + 46); g.lineTo(x + 44, y + 24); g.lineTo(x + 22, y + 24); g.fill(); } g.restore();
  line(g, 6, INK); g.strokeRect(a + 4, y + 24, b - a - 8, 22);
  g.fillStyle = '#5d636d'; for (let x = a + 40; x < b - 20; x += 120) { g.beginPath(); g.arc(x, y + 8, 5, 0, 7); g.fill(); }
  g.restore();
}
function bench(g, a, b, y) { // workbench plank on brackets with hanging chains
  line(g, 4, '#3a3a40'); for (const x of [a + 30, b - 30]) { g.beginPath(); for (let k = 0; k < 14; k++) { g.moveTo(x, y - 400 + k * 28); g.lineTo(x, y - 386 + k * 28); } g.stroke(); }
  g.fillStyle = '#8a5a34'; g.beginPath(); g.roundRect(a, y - 6, b - a, 24, 5); g.fill(); line(g, 5, INK); g.stroke(); g.fillStyle = '#b07a4a'; g.fillRect(a + 8, y - 2, b - a - 16, 6);
  line(g, 2, '#5a3a20'); for (let x = a + 50; x < b; x += 70) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); }
  g.fillStyle = '#5d636d'; for (const x of [a + 20, b - 36]) { g.fillRect(x, y + 18, 16, 20); }
}
function lectern(g, a, b, y) { // mahogany stage with gold trim and ink drips
  g.fillStyle = '#4a2416'; g.beginPath(); g.moveTo(a + 60, y + 40); g.lineTo(a + 120, 1000); g.lineTo(b - 120, 1000); g.lineTo(b - 60, y + 40); g.fill(); line(g, 5, INK); g.stroke();
  g.fillStyle = '#8b4a2b'; g.beginPath(); g.roundRect(a, y - 6, b - a, 50, 8); g.fill(); line(g, 6, INK); g.stroke();
  g.fillStyle = '#e7b64a'; g.fillRect(a + 6, y + 26, b - a - 12, 7); g.fillStyle = '#b8743f'; g.fillRect(a + 12, y - 1, (b - a) * .5, 6);
  g.fillStyle = INK; for (let x = a + 70; x < b - 40; x += 130) { g.beginPath(); g.moveTo(x - 14, y + 44); g.quadraticCurveTo(x, y + 90 + (x % 3) * 12, x + 14, y + 44); g.fill(); g.beginPath(); g.arc(x, y + 98 + (x % 3) * 12, 7, 0, 7); g.fill(); }
}
function books(g, a, b, y) { // floating stack of books
  const cols = ['#b0302a', '#2f6fb0', '#3f8a4a', '#d8a23a', '#7b3fc8']; const n = 3;
  for (let i = 0; i < n; i++) { const yy = y - 4 + i * 16, inset = i * 14; g.fillStyle = cols[(i + Math.floor(a / 100)) % 5]; g.beginPath(); g.roundRect(a + inset, yy, b - a - inset * 2, 16, 4); g.fill(); line(g, 4, INK); g.stroke(); g.fillStyle = '#f3e6c8'; g.fillRect(a + inset + 8, yy + 5, b - a - inset * 2 - 16, 4); }
}
function glassSlab(g, a, b, y, t, col) { // glass slab with glowing rim
  g.save(); g.shadowColor = col; g.shadowBlur = 24; g.fillStyle = col + '55'; g.beginPath(); g.roundRect(a, y - 6, b - a, 34, 8); g.fill(); g.restore();
  g.fillStyle = '#d8f6ff55'; g.beginPath(); g.roundRect(a, y - 6, b - a, 34, 8); g.fill(); line(g, 6, INK); g.stroke();
  g.fillStyle = '#ffffffaa'; g.fillRect(a + 14, y - 1, (b - a) * .35, 5);
  const p = (t * .4) % 1; g.fillStyle = col; g.fillRect(a + 8 + (b - a - 60) * p, y + 20, 50, 5);
  g.fillStyle = '#596673'; g.beginPath(); g.roundRect(a + 10, y + 28, b - a - 20, 16, 4); g.fill(); line(g, 4, INK); g.stroke();
}
function holo(g, a, b, y, t, c1, c2) { // flickering hologram panel
  const fl = .75 + .25 * Math.sin(t * 13 + a) * Math.sin(t * 3.1 + b);
  g.save(); g.globalAlpha = fl; g.shadowColor = c1; g.shadowBlur = 26; g.fillStyle = c1 + '66'; g.beginPath(); g.moveTo(a + 16, y - 6); g.lineTo(b, y - 6); g.lineTo(b - 16, y + 18); g.lineTo(a, y + 18); g.closePath(); g.fill(); g.shadowBlur = 0;
  g.strokeStyle = c2; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#ffffffaa'; g.lineWidth = 2; for (let x = a + 30; x < b - 20; x += 36) { g.beginPath(); g.moveTo(x, y - 2); g.lineTo(x - 8, y + 14); g.stroke(); }
  g.fillStyle = c1 + '22'; g.beginPath(); g.moveTo(a + 20, y + 18); g.lineTo(b - 20, y + 18); g.lineTo(b - 60, y + 120); g.lineTo(a + 60, y + 120); g.fill(); g.restore();
}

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

function make(key, name, sub, owner, file, style, overlay, opt = {}) {
  const A = { key, name, sub, owner, thumb: `art/th_${key}.jpg`, ...structuredClone(opt.layout || LAYOUT) };
  // static layers are painted once into offscreen canvases: the per-frame cost is two drawImage calls
  A.build = () => { A.st = {}; A.bgc = null; A.fgc = null; A.im = img(opt.bg || `art/bg_${key}.jpg`); if (opt.fg) A.fim = img(opt.fg); };
  const bake = () => { if (A.bgc || !A.im.complete || !A.im.naturalWidth) return; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); cover(x, A.im); speedVignette(x); A.bgc = c; };
  A.bg = (g, t, dt) => { bake(); if (A.bgc) g.drawImage(A.bgc, 0, 0); else cover(g, A.im); overlay(g, t, dt, A.st); };
  const FX0 = -200, FY0 = 200, FW = 2000, FH = 900, FS = 1.25;
  if (opt.fg) A.fg = (g, t) => { if (A.fim && A.fim.complete && A.fim.naturalWidth) g.drawImage(A.fim, FX0, FY0, FW, FH); if (opt.fgfx) opt.fgfx(g, t); };   // stage rendered in 3D (Blender), aligned to the collision layout
  else A.fg = g => { if (!A.fgc) { const c = document.createElement('canvas'); c.width = FW * FS; c.height = FH * FS; const x = c.getContext('2d'); x.scale(FS, FS); x.translate(-FX0, -FY0); const m = A.main; style.main(x, m.x0, m.x1, m.y, 0); A.plats.forEach((p, i) => style.plat(x, p.x0, p.x1, p.y, 0, i)); A.fgc = c; } g.drawImage(A.fgc, FX0, FY0, FW, FH); };
  A.over = () => {};
  return A;
}
export const ARENAS2 = [
  make('garage', 'Officina di Mario', 'Palco sospeso, reattore, ingranaggi giganti', 'meccanico', 'bg_garage', { main: steelLift, plat: (g, a, b, y) => bench(g, a, b, y) },
    (g, t, dt, S) => { S.m = S.m || parts(24, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(1, 2.6), s: rnd(.5, 1.5), p: rnd(0, 6) }));
      const fl = .8 + .2 * Math.sin(t * 23) * Math.sin(t * 2.1); glow(g, 800, 40, 380, '#ff7a2a', .18 * fl); motes(g, S.m, t, dt, '#ffcf8a', 10); },
    { bg: 'art/st_garage_bg.webp', fg: 'art/st_garage_fg.webp',
      layout: { main: { x0: 140, x1: 1460, y: 650 }, plats: [{ x0: 230, x1: 610, y: 455 }, { x0: 990, x1: 1370, y: 455 }, { x0: 610, x1: 990, y: 272 }],
        blast: { l: -760, r: 2360, t: -840, b: 1380 }, spawn: [480, 1120], respawnY: 170 },
      fgfx: (g, t) => { const p = .6 + .4 * Math.sin(t * 2.6); glow(g, 800, 898, 150, '#ff8a2a', .55 * p); } }),
  make('mente', 'Studio dello Psicologo', 'Biblioteca, macchie di Rorschach, pendolo', 'nigo', 'bg_mente', { main: lectern, plat: (g, a, b, y) => books(g, a, b, y) },
    (g, t, dt, S) => { S.m = S.m || parts(26, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(1, 3.5), s: rnd(.3, 1.2), p: rnd(0, 6) }));
      const f = .8 + .2 * Math.sin(t * 9) * Math.sin(t * 2.3); glow(g, 800, 230, 300, '#ffd27a', .25 * f); glow(g, 190, 470, 120, '#ffb04a', .4 * f); glow(g, 1400, 450, 120, '#ffb04a', .4 * f); motes(g, S.m, t, dt, '#ffe3a8', -8);
      g.save(); g.translate(800, 0); g.rotate(Math.sin(t * 1.4) * .35); line(g, 4, '#3a2416'); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 330); g.stroke(); g.fillStyle = '#e7b64a'; g.beginPath(); g.arc(0, 350, 30, 0, 7); g.fill(); line(g, 5, INK); g.stroke(); g.fillStyle = '#fff6'; g.beginPath(); g.arc(-9, 340, 9, 0, 7); g.fill(); g.restore(); }),
  make('lab', 'Laboratorio di Emmanuel', 'Serre di vetro, ologrammi di molecole, nanotecnologia', 'emmanuel', 'bg_lab', { main: (g, a, b, y, t) => glassSlab(g, a, b, y, t, '#22e6d4'), plat: (g, a, b, y, t) => glassSlab(g, a, b, y, t, '#7ff6ff') },
    (g, t, dt, S) => { S.b = S.b || parts(18, () => ({ x: rnd(380, 560), y: rnd(300, 600), r: rnd(2, 6), s: rnd(.5, 1.6), p: rnd(0, 6), base: 0 })); S.b2 = S.b2 || parts(18, () => ({ x: rnd(880, 1260), y: rnd(150, 560), r: rnd(2, 7), s: rnd(.5, 1.4), p: rnd(0, 6) }));
      motes(g, S.b, t, dt, '#bff8ff', -60); motes(g, S.b2, t, dt, '#d8fff0', -45);
      for (const [x, y] of [[180, 410], [920, 380], [1190, 360]]) { const p = .5 + .5 * Math.sin(t * 2.4 + x); glow(g, x, y, 90, '#22e6d4', .45 * p); } }),
  make('server', 'Sala Server HPC', 'Rack infiniti, LED, nebbia di raffreddamento', 'riccio', 'bg_server', { main: (g, a, b, y, t) => { glassSlab(g, a, b, y, t, '#b44dff'); }, plat: (g, a, b, y, t, i) => holo(g, a, b, y, t, i % 2 ? '#22e6d4' : '#b44dff', '#e8d0ff') },
    (g, t, dt, S) => { S.leds = S.leds || parts(70, () => ({ x: rnd(0, W), y: rnd(80, 760), c: Math.random() < .5 ? '#7ff6ff' : '#d080ff', p: rnd(0, 6), f: rnd(2, 9) }));
      S.d = S.d || parts(22, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(1.5, 3), s: rnd(.5, 1.5), p: rnd(0, 6) }));
      g.save(); g.globalCompositeOperation = 'lighter'; for (const l of S.leds) { if (Math.sin(t * l.f + l.p) > .3) { g.fillStyle = l.c; g.fillRect(l.x, l.y, 5, 3); } } g.restore();
      motes(g, S.d, t, dt, '#b8a0ff', -40);
      const p = .5 + .5 * Math.sin(t * 1.7); glow(g, 640, 200, 160, '#22e6d4', .3 * p); glow(g, 1120, 190, 140, '#b44dff', .3 * (1 - p)); }),
  make('strategia', 'Sala Strategica', 'Grattacieli al tramonto, grafici olografici', 'analista', 'bg_strategia', { main: (g, a, b, y, t) => glassSlab(g, a, b, y, t, '#3ab8ff'), plat: (g, a, b, y, t, i) => holo(g, a, b, y, t, '#3ab8ff', '#cff2ff') },
    (g, t, dt, S) => { S.c = S.c || parts(40, () => ({ x: rnd(320, 1300), y: rnd(300, 560), p: rnd(0, 6), f: rnd(.5, 3) }));
      g.save(); g.globalCompositeOperation = 'lighter'; for (const c of S.c) { g.globalAlpha = .3 + .7 * Math.max(0, Math.sin(t * c.f + c.p)); g.fillStyle = '#ffe0a0'; g.fillRect(c.x, c.y, 3, 3); } g.restore(); g.globalAlpha = 1;
      for (const [x, y] of [[330, 190], [940, 200], [1240, 230], [1100, 390]]) { const p = .5 + .5 * Math.sin(t * 2 + x); glow(g, x, y, 110, '#3ab8ff', .35 * p); }
      const sx = (t * 140) % (W + 600) - 300; g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(sx - 120, 0, sx + 120, 0); gr.addColorStop(0, '#ffffff00'); gr.addColorStop(.5, '#bff4ff33'); gr.addColorStop(1, '#ffffff00'); g.fillStyle = gr; g.fillRect(sx - 120, 640, 240, H - 640); g.restore(); }),
];
