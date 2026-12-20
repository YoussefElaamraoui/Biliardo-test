// Animated arenas. bg() draws the parallax backdrop in screen space, fg() draws the stage in world space.
export const W = 1600, H = 900;
const rnd = (a, b) => a + Math.random() * (b - a);
let seed = 7; const srnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const off = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const line = (g, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.lineJoin = 'round'; g.lineCap = 'round'; };
function puff(g, x, y, s, col, shade) {
  g.fillStyle = shade; for (const [a, b, r] of [[-1.1, .25, .55], [-.4, .3, .7], [.45, .28, .62], [1.1, .3, .45]]) { g.beginPath(); g.arc(x + a * s, y + b * s + s * .08, r * s, 0, 7); g.fill(); }
  g.fillStyle = col; for (const [a, b, r] of [[-1.1, .25, .55], [-.5, -.05, .72], [.3, -.2, .8], [1.05, .2, .5], [0, .3, .6]]) { g.beginPath(); g.arc(x + a * s, y + b * s, r * s, 0, 7); g.fill(); }
}
function cloudSprite(col, shade, s) { const [c, g] = off(s * 3.4, s * 1.9); puff(g, c.width / 2, c.height * .55, s, col, shade); return c; }

export function drawPlat(g, a, b, y, th, top, topSh, band, pillar, pillarCol = '#4e4468') {
  if (pillar) {
    g.fillStyle = pillarCol; g.beginPath(); g.moveTo(a + 90, y + th); g.lineTo(a + 150, H + 400); g.lineTo(b - 150, H + 400); g.lineTo(b - 90, y + th); g.fill();
    g.fillStyle = '#0002'; for (let x = a + 150; x < b - 150; x += 80) g.fillRect(x, y + th + 30, 40, 600);
    line(g, 5, '#17121f'); g.beginPath(); g.moveTo(a + 90, y + th); g.lineTo(a + 150, H + 400); g.moveTo(b - 90, y + th); g.lineTo(b - 150, H + 400); g.stroke();
  }
  g.fillStyle = band; g.beginPath(); g.roundRect(a + 6, y + th * .55, b - a - 12, th * .6, 6); g.fill(); line(g, 5, '#17121f'); g.stroke();
  g.fillStyle = top; g.beginPath(); g.roundRect(a, y - 4, b - a, th * .62, 10); g.fill(); g.stroke();
  g.fillStyle = topSh; g.fillRect(a + 8, y + th * .3, b - a - 16, th * .22); g.fillStyle = '#fff6d8'; g.fillRect(a + 16, y + 2, (b - a) * .4, 5);
  line(g, 3, '#0003'); for (let x = a + 60; x < b - 20; x += 110) { g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x - 12, y + th * .5); g.stroke(); }
}

// ======== Colosseo della Stecca: sunset coliseum with a winged guardian ========
const A1 = { key: 'colosseo', name: 'Colosseo del Biliardo', sub: 'Tramonto · pubblico, stendardi, statua guardiana',
  main: { x0: 380, x1: 1220, y: 640 }, plats: [{ x0: 330, x1: 610, y: 470 }, { x0: 990, x1: 1270, y: 470 }],
  blast: { l: -420, r: 2020, t: -760, b: 1320 }, spawn: [560, 1040], respawnY: 220 };
A1.build = () => {
  const [c, g] = off(); let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f08cb0'); gr.addColorStop(.42, '#ffd0c0'); gr.addColorStop(.7, '#f0c0d8'); gr.addColorStop(1, '#a28ccc'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  gr = g.createRadialGradient(800, 330, 10, 800, 330, 560); gr.addColorStop(0, '#fff6e0'); gr.addColorStop(.35, '#ffe2c8aa'); gr.addColorStop(1, '#ffe2c800'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  seed = 11; g.fillStyle = '#d2a3c8'; for (let i = 0; i < 26; i++) { const x = srnd() * W, h = 60 + srnd() * 170, w = 20 + srnd() * 40; g.fillRect(x, 560 - h, w, h + 40); g.beginPath(); g.moveTo(x - 6, 560 - h); g.lineTo(x + w / 2, 560 - h - 40 - srnd() * 40); g.lineTo(x + w + 6, 560 - h); g.fill(); }
  g.fillStyle = '#bd8fbd'; for (let i = 0; i < 18; i++) { const x = srnd() * W, h = 40 + srnd() * 110, w = 26 + srnd() * 50; g.fillRect(x, 600 - h, w, h + 40); }
  A1.sky = c;
  const [c2, h] = off(); h.fillStyle = '#8f78ab'; h.beginPath(); h.moveTo(0, 520); h.quadraticCurveTo(800, 600, W, 520); h.lineTo(W, 760); h.lineTo(0, 760); h.fill();
  h.fillStyle = '#76609a'; for (let i = 0; i < 30; i++) { const x = i * 56 + 10, y = 560 + Math.sin(i / 30 * Math.PI) * 36; h.beginPath(); h.moveTo(x, y + 36); h.lineTo(x, y + 12); h.arc(x + 14, y + 12, 14, Math.PI, 0); h.lineTo(x + 28, y + 36); h.fill(); }
  const st = (fill, path) => { h.fillStyle = fill; h.beginPath(); path(); h.fill(); line(h, 4, '#5a4870'); h.stroke(); };
  st('#cdbfdc', () => { h.moveTo(730, 900); h.lineTo(740, 560); h.lineTo(860, 560); h.lineTo(870, 900); });
  h.fillStyle = '#ad9cc4'; h.fillRect(806, 560, 54, 340);
  for (let y = 600; y < 900; y += 60) { line(h, 3, '#8e7aa8'); h.beginPath(); h.moveTo(742, y); h.lineTo(866, y); h.stroke(); }
  st('#d8cbe6', () => { h.moveTo(712, 560); h.lineTo(888, 560); h.lineTo(872, 530); h.lineTo(728, 530); });
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) st(k % 2 ? '#c8b8da' : '#dfd2ee', () => { const bx = 800 + s * 40, by = 360 + k * 10; h.moveTo(bx, by); h.lineTo(800 + s * (150 + k * 58), 250 + k * 26); h.lineTo(800 + s * (170 + k * 58), 286 + k * 30); h.lineTo(bx + s * 10, by + 40); });
  st('#d9cce8', () => { h.moveTo(756, 530); h.lineTo(744, 400); h.quadraticCurveTo(800, 360, 856, 400); h.lineTo(844, 530); });
  h.fillStyle = '#b9a8cf'; h.beginPath(); h.moveTo(800, 372); h.quadraticCurveTo(856, 392, 856, 400); h.lineTo(844, 530); h.lineTo(808, 530); h.fill();
  st('#efe6f6', () => { h.moveTo(792, 250); h.lineTo(808, 250); h.lineTo(810, 560); h.lineTo(790, 560); });
  st('#d9cce8', () => { h.moveTo(762, 404); h.quadraticCurveTo(760, 330, 800, 326); h.quadraticCurveTo(840, 330, 838, 404); h.quadraticCurveTo(800, 420, 762, 404); });
  st('#4a3a5e', () => { h.moveTo(772, 352); h.lineTo(828, 352); h.lineTo(824, 370); h.lineTo(776, 370); });
  st('#d9cce8', () => { h.moveTo(770, 340); h.quadraticCurveTo(740, 300, 748, 268); h.quadraticCurveTo(760, 300, 784, 330); });
  st('#d9cce8', () => { h.moveTo(830, 340); h.quadraticCurveTo(860, 300, 852, 268); h.quadraticCurveTo(840, 300, 816, 330); });
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? 0 : W, x1 = s < 0 ? 560 : W - 560;
    h.fillStyle = '#5f5378'; h.beginPath(); h.moveTo(x0, 300); h.lineTo(x1, 520); h.lineTo(x1, 900); h.lineTo(x0, 900); h.fill();
    for (let r = 0; r < 8; r++) { const y0 = 320 + r * 48; h.fillStyle = r % 2 ? '#6c5f86' : '#76699a'; h.beginPath(); h.moveTo(x0, y0); h.lineTo(x1, 520 + r * 36); h.lineTo(x1, 544 + r * 36); h.lineTo(x0, y0 + 40); h.fill(); }
    line(h, 5, '#3a3050'); h.beginPath(); h.moveTo(x0, 300); h.lineTo(x1, 520); h.lineTo(x1, 900); h.stroke();
  }
  A1.mid = c2;
  seed = 5; A1.crowd = []; const cols = ['#ffb83a', '#ff5266', '#4aa8ff', '#fff4e8', '#6ade6a', '#c86aff', '#ffcf8a'];
  for (const s of [-1, 1]) for (let r = 0; r < 8; r++) for (let i = 0; i < 34; i++) { const u = i / 34; const x0 = s < 0 ? 0 : W, x1 = s < 0 ? 560 : W - 560; const x = x0 + (x1 - x0) * u - s * 6, y = (318 + r * 48) + ((520 + r * 36) - (318 + r * 48)) * u - 6; if (srnd() < .12) continue; A1.crowd.push([x, y, cols[(srnd() * cols.length) | 0], srnd() * 6.28, 6 + srnd() * 2]); }
  A1.clouds = [cloudSprite('#fff4f2', '#f3c9d3', 90), cloudSprite('#ffe9ee', '#eab8c8', 60), cloudSprite('#fffaf6', '#f0cdd8', 120)];
  A1.cl = Array.from({ length: 9 }, (_, i) => ({ x: rnd(0, W), y: rnd(40, 300), s: i % 3, v: rnd(6, 18) }));
  A1.petals = Array.from({ length: 40 }, () => ({ x: rnd(-200, W + 200), y: rnd(-300, H), v: rnd(20, 50), a: rnd(0, 6) }));
};
A1.bg = (g, t, dt, hype = 0) => {
  g.drawImage(A1.sky, 0, 0);
  for (const k of A1.cl) { const s = A1.clouds[k.s]; k.x += k.v * dt; if (k.x > W + 200) k.x = -s.width; g.drawImage(s, k.x, k.y); }
  g.save(); g.translate(800, 330); g.rotate(t * .03); for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.fillStyle = `rgba(255,246,224,${.1 + .06 * Math.sin(t * 1.3 + i)})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(-40, -900); g.lineTo(40, -900); g.fill(); } g.restore();
  for (let i = 0; i < 7; i++) { const x = ((t * 60 + i * 40) % (W + 400)) - 200, y = 160 + Math.sin(t * .7 + i) * 20 + i * 9, f = Math.sin(t * 10 + i) * 7; line(g, 3, '#6a4a6e'); g.beginPath(); g.moveTo(x - 10, y - f); g.quadraticCurveTo(x - 4, y - 2, x, y); g.quadraticCurveTo(x + 4, y - 2, x + 10, y - f); g.stroke(); }
  g.drawImage(A1.mid, 0, 0);
  const e = .5 + .5 * Math.sin(t * 2); g.fillStyle = `rgba(255,210,90,${.4 + .6 * e})`; g.shadowColor = '#ffcc55'; g.shadowBlur = 20 * e; g.fillRect(780, 357, 14, 6); g.fillRect(806, 357, 14, 6); g.shadowBlur = 0;
  const wave = (t * .35) % 1, jump = 2 + hype * 8;
  for (const [x, y, c, p, r] of A1.crowd) { const u = x < 800 ? x / 560 : (W - x) / 560; const wv = Math.max(0, 1 - Math.abs(u - wave) * 8); const dy = Math.sin(t * (7 + hype * 6) + p) * jump + wv * -12; g.fillStyle = c; g.beginPath(); g.arc(x, y + dy, r, 0, 7); g.fill(); g.fillStyle = '#f0c4a0'; g.beginPath(); g.arc(x, y + dy - r - 3, r * .7, 0, 7); g.fill(); if (wv > .4 || hype > .5) { line(g, 3, c); g.beginPath(); g.moveTo(x - r, y + dy - 2); g.lineTo(x - r - 4, y + dy - 16); g.moveTo(x + r, y + dy - 2); g.lineTo(x + r + 4, y + dy - 16); g.stroke(); } }
  for (const [bx, by, c] of [[90, 290, '#ff5266'], [330, 400, '#ffb83a'], [W - 90, 290, '#4aa8ff'], [W - 330, 400, '#ff5266']]) { const d = bx < 800 ? 1 : -1; line(g, 5, '#3a3050'); g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by - 150); g.stroke(); g.fillStyle = c; g.beginPath(); g.moveTo(bx, by - 150); for (let i = 0; i <= 10; i++) { const u = i / 10; g.lineTo(bx + u * 90 * d, by - 150 + Math.sin(t * 5 + u * 4) * 8 * u); } for (let i = 10; i >= 0; i--) { const u = i / 10; g.lineTo(bx + u * 90 * d, by - 100 + Math.sin(t * 5 + u * 4) * 8 * u + u * 10); } g.fill(); line(g, 3, '#3a3050'); g.stroke(); }
};
A1.fg = (g, t) => {
  drawPlat(g, A1.main.x0, A1.main.x1, A1.main.y, 46, '#f2c878', '#d29a48', '#2c3e8a', true);
  for (const p of A1.plats) drawPlat(g, p.x0, p.x1, p.y + Math.sin(t * 1.4 + p.x0) * 2, 22, '#f2c878', '#d29a48', '#2c3e8a', false);
};
A1.over = (g, t, dt) => {
  g.fillStyle = '#ffd0dc'; for (const p of A1.petals) { p.y += p.v * dt; p.x += Math.sin(t + p.a) * .8 - .3; if (p.y > H) { p.y = -10; p.x = rnd(0, W); } g.save(); g.translate(p.x, p.y); g.rotate(t * 2 + p.a); g.beginPath(); g.ellipse(0, 0, 6, 3, 0, 0, 7); g.fill(); g.restore(); }
};

// ======== Torri nel Cielo: blue sky castle, waterfalls, floating islands ========
const A2 = { key: 'torri', name: 'Torri nel Cielo', sub: 'Castello sospeso · cascate, isole, bandiere',
  main: { x0: 360, x1: 1240, y: 640 }, plats: [{ x0: 300, x1: 600, y: 460 }, { x0: 1000, x1: 1300, y: 460 }],
  blast: { l: -420, r: 2020, t: -760, b: 1320 }, spawn: [560, 1040], respawnY: 220 };
A2.build = () => {
  const [c, g] = off(); let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2f78f0'); gr.addColorStop(.55, '#94d0ff'); gr.addColorStop(1, '#dff2ff'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  gr = g.createRadialGradient(1220, 180, 10, 1220, 180, 320); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(1, '#fffbe800'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const mtn = (col, base, amp, sv) => { seed = sv; g.fillStyle = col; g.beginPath(); g.moveTo(0, H); let x = 0; g.lineTo(0, base); while (x < W) { const nx = x + 80 + srnd() * 140; g.lineTo((x + nx) / 2, base - amp * (.4 + srnd() * .6)); g.lineTo(nx, base - srnd() * 30); x = nx; } g.lineTo(W, H); g.fill(); };
  mtn('#a3b6f0', 520, 200, 3); mtn('#7d93e0', 600, 170, 9);
  const tower = (x, y, w, h, roof) => { g.fillStyle = '#c0c8ee'; g.fillRect(x, y, w, h); g.fillStyle = '#9ea8dc'; g.fillRect(x + w * .6, y, w * .4, h); line(g, 4, '#3a3a6a'); g.strokeRect(x, y, w, h); g.fillStyle = '#3a3a6a'; for (let k = 1; k < 4; k++) g.fillRect(x + w * .35, y + h * k / 4 - 10, w * .3, 16); g.fillStyle = roof; g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x + w / 2, y - w * 1.3); g.lineTo(x + w + 10, y); g.closePath(); g.fill(); g.stroke(); };
  g.fillStyle = '#6d5a8e'; g.beginPath(); g.moveTo(560, 700); g.lineTo(600, 470); g.lineTo(700, 430); g.lineTo(900, 440); g.lineTo(1010, 480); g.lineTo(1040, 700); g.fill();
  g.fillStyle = '#c0c8ee'; g.fillRect(640, 360, 330, 100); line(g, 4, '#3a3a6a'); g.strokeRect(640, 360, 330, 100);
  tower(620, 250, 60, 200, '#5b4ab0'); tower(760, 150, 80, 300, '#6a54d8'); tower(900, 230, 60, 220, '#5b4ab0'); tower(700, 300, 46, 150, '#7a62e8');
  A2.sky = c;
  A2.clouds = [cloudSprite('#ffffff', '#cfe2ff', 90), cloudSprite('#f4f9ff', '#bcd4f7', 60), cloudSprite('#ffffff', '#d6e6ff', 130)];
  A2.cl = Array.from({ length: 10 }, (_, i) => ({ x: rnd(0, W), y: rnd(30, 420), s: i % 3, v: rnd(8, 22) }));
  A2.leaves = Array.from({ length: 30 }, () => ({ x: rnd(0, W), y: rnd(0, H), v: rnd(25, 55), a: rnd(0, 6) }));
  A2.isl = [[160, 300, 90], [1420, 260, 110], [1260, 560, 70], [360, 200, 60]];
};
function island(g, x, y, r) { g.fillStyle = '#7a5a44'; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.lineTo(x + r * .3, y + r * 1.1); g.lineTo(x - r * .2, y + r * .9); g.closePath(); g.fill(); line(g, 4, '#2a2040'); g.stroke(); g.fillStyle = '#5c4232'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r, y); g.lineTo(x + r * .3, y + r * 1.1); g.fill(); g.fillStyle = '#56c83e'; g.beginPath(); g.ellipse(x, y, r * 1.05, r * .22, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#8bf06a'; g.beginPath(); g.ellipse(x - r * .3, y - r * .06, r * .4, r * .08, 0, 0, 7); g.fill(); }
A2.bg = (g, t, dt) => {
  g.drawImage(A2.sky, 0, 0);
  for (const k of A2.cl) { const s = A2.clouds[k.s]; k.x += k.v * dt; if (k.x > W + 200) k.x = -s.width; g.drawImage(s, k.x, k.y); }
  for (const wx of [610, 1000]) { g.fillStyle = '#d8f0ff'; g.fillRect(wx - 18, 470, 36, 260); g.fillStyle = '#ffffff'; for (let k = 0; k < 8; k++) { const yy = 470 + ((t * 160 + k * 40) % 260); g.fillRect(wx - 14 + (k % 3) * 8, yy, 6, 22); } g.fillStyle = '#ffffffaa'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(wx + Math.sin(t * 3 + k) * 20, 730 + Math.cos(t * 4 + k) * 6, 14, 0, 7); g.fill(); } }
  for (const [fx, fy, c] of [[800, 46, '#ff8a2a'], [650, 172, '#ffd23f'], [930, 152, '#ff5a7a']]) { line(g, 4, '#3a3a6a'); g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - 60); g.stroke(); g.fillStyle = c; g.beginPath(); g.moveTo(fx, fy - 60); for (let i = 0; i <= 8; i++) { const u = i / 8; g.lineTo(fx + u * 60, fy - 60 + Math.sin(t * 6 + u * 4) * 6 * u); } for (let i = 8; i >= 0; i--) { const u = i / 8; g.lineTo(fx + u * 60, fy - 36 + Math.sin(t * 6 + u * 4) * 6 * u); } g.fill(); line(g, 3, '#3a3a6a'); g.stroke(); }
  for (const [x, y, r] of A2.isl) island(g, x, y + Math.sin(t * 1.1 + x) * 10, r);
  for (let i = 0; i < 6; i++) { const x = ((t * 70 + i * 60) % (W + 400)) - 200, y = 120 + Math.sin(t * .6 + i) * 16 + i * 12, f = Math.sin(t * 9 + i) * 7; line(g, 3, '#2a3a6a'); g.beginPath(); g.moveTo(x - 10, y - f); g.quadraticCurveTo(x - 4, y - 2, x, y); g.quadraticCurveTo(x + 4, y - 2, x + 10, y - f); g.stroke(); }
};
A2.fg = (g, t) => {
  const a = A2.main.x0, b = A2.main.x1, y = A2.main.y;
  g.fillStyle = '#6a6478'; g.beginPath(); g.moveTo(a + 20, y + 30); g.lineTo(a + 200, H + 400); g.lineTo(b - 200, H + 400); g.lineTo(b - 20, y + 30); g.fill(); line(g, 5, '#17121f'); g.stroke();
  drawPlat(g, a, b, y, 46, '#b0acc0', '#9490a4', '#5a5480', false); g.fillStyle = '#56c83e'; g.beginPath(); g.roundRect(a - 6, y - 10, b - a + 12, 16, 8); g.fill(); line(g, 4, '#17121f'); g.stroke();
  g.fillStyle = '#46a83a'; for (let x = a + 20; x < b; x += 70) { const l = 20 + Math.sin(x) * 14 + Math.sin(t * 2 + x) * 3; g.fillRect(x, y + 4, 6, l); }
  for (const p of A2.plats) island(g, (p.x0 + p.x1) / 2, p.y + Math.sin(t * 1.3 + p.x0) * 2, (p.x1 - p.x0) / 2);
};
A2.over = (g, t, dt) => {
  g.fillStyle = '#7fe06a'; for (const p of A2.leaves) { p.y += p.v * dt; p.x += Math.sin(t + p.a) * 1.2 + .4; if (p.y > H) { p.y = -10; p.x = rnd(0, W); } g.save(); g.translate(p.x, p.y); g.rotate(t * 3 + p.a); g.beginPath(); g.ellipse(0, 0, 7, 3, 0, 0, 7); g.fill(); g.restore(); }
};
export const ARENAS = [A1, A2];
