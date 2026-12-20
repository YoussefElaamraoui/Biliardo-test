// Comic-book opening: one page per fighter with panels, captions, stamps and a final lineup splash.
import * as FX from './fx.js';
const W = 1600, H = 900, INK = '#17121f';
const ease = u => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
const back = u => { u = Math.min(1, Math.max(0, u)); const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };

function halftone(col, dot = '#0003', step = 14) { const c = document.createElement('canvas'); c.width = c.height = step * 2; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.fillStyle = dot; for (const [x, y] of [[step / 2, step / 2], [step * 1.5, step * 1.5]]) { g.beginPath(); g.arc(x, y, step * .28, 0, 7); g.fill(); } return c; }
function radial(g, cx, cy, col, n = 48, t = 0) { g.save(); g.translate(cx, cy); g.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.sin(i * 7.3) * .05 + t * .02; const w = .012 + (i % 3) * .008; g.beginPath(); g.moveTo(Math.cos(a) * 120, Math.sin(a) * 120); g.lineTo(Math.cos(a - w) * 2000, Math.sin(a - w) * 2000); g.lineTo(Math.cos(a + w) * 2000, Math.sin(a + w) * 2000); g.fill(); } g.restore(); }
function caption(g, x, y, w, lines, col = '#ffe14a', size = 34, chars = 1e9) {
  g.font = `italic 800 ${size}px "Trebuchet MS",system-ui`; const lh = size * 1.25; let n = chars; const out = [];
  for (const l of lines) { const words = l.split(' '); let cur = ''; for (const wd of words) { if (g.measureText(cur + wd).width > w - 36 && cur) { out.push(cur); cur = ''; } cur += wd + ' '; } out.push(cur); }
  const h = out.length * lh + 28; g.save(); g.translate(x, y); g.rotate(-.015); g.fillStyle = col; g.fillRect(0, 0, w, h); g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(0, 0, w, h);
  g.fillStyle = INK; out.forEach((l, i) => { const s = l.slice(0, Math.max(0, n)); n -= l.length; g.fillText(s, 18, 14 + size + i * lh); }); g.restore(); return h;
}
function stamp(g, x, y, txt, col, sc, rot = -.12) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc); g.font = 'italic 900 120px Impact,"Trebuchet MS",system-ui'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = INK; g.strokeText(txt, 0, 0); g.lineWidth = 10; g.strokeStyle = '#fff'; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); }
function panel(g, pts, fill) { g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.lineWidth = 16; g.strokeStyle = '#fff'; g.stroke(); g.clip(); fill(); g.restore(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); }

export function makeIntro(g, A, CH, sfx) {
  const pages = [{ k: 'open', dur: 4.2 }, ...CH.map(c => ({ k: 'char', c, dur: 4.4 })), { k: 'final', dur: 99 }];
  const tones = {}; for (const c of CH) tones[c.k] = halftone(c.col, '#0002');
  const dark = halftone('#241a3a', '#ffffff10', 10);
  let pi = 0, t = 0, done = false, shake = 0, stamped = false;
  const S = (k, s = 1) => A.spr[k];
  function drawSprite(k, x, y, h, flip = 1) { const s = A.spr[k]; if (!s) return; const sc = h / s.bh; g.save(); g.translate(x, y); g.scale(sc * flip, sc); g.drawImage(s.img, -s.ax, -s.ay); g.restore(); }
  function openPage(u) {
    g.fillStyle = INK; g.fillRect(0, 0, W, H);
    panel(g, [[30, 30], [1000, 30], [900, 520], [30, 520]], () => { const gr = g.createLinearGradient(0, 30, 0, 520); gr.addColorStop(0, '#ff7a4a'); gr.addColorStop(1, '#ffcf6a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#3a2050'; for (let i = 0; i < 22; i++) { const x = 30 + i * 46, h = 120 + Math.sin(i * 2.1) * 80 + (i % 4) * 30; g.fillRect(x, 520 - h - u * 20, 40, h + 40); g.fillStyle = '#ffd25a'; for (let w = 0; w < 4; w++) g.fillRect(x + 8 + (w % 2) * 16, 520 - h + 20 + Math.floor(w / 2) * 30 - u * 20, 8, 12); g.fillStyle = '#3a2050'; }
      g.fillStyle = '#fff8'; g.beginPath(); g.arc(760 - u * 30, 170, 70, 0, 7); g.fill(); });
    panel(g, [[1030, 30], [1570, 30], [1570, 520], [930, 520]], () => { g.fillStyle = '#1f7a4a'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a9a5c'; g.fillRect(940, 300, 700, 240);
      const z = 1 + u * .25; g.save(); g.translate(1260, 300); g.scale(z, z); g.fillStyle = '#111'; g.beginPath(); g.arc(0, 0, 110, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-10, -10, 46, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = '900 64px system-ui'; g.textAlign = 'center'; g.fillText('8', -10, 12); g.fillStyle = '#fff6'; g.beginPath(); g.ellipse(-50, -60, 26, 14, -.6, 0, 7); g.fill(); g.restore(); });
    panel(g, [[30, 550], [1570, 550], [1570, 870], [30, 870]], () => { g.fillStyle = g.createPattern(dark, 'repeat'); g.fillRect(0, 0, W, H); radial(g, 800, 710, '#ffffff10', 40, t * 20);
      const sc = u > .55 ? back((u - .55) / .2) : 0; if (sc > 0) { g.save(); g.translate(800, 760); g.scale(sc, sc); g.font = 'italic 900 150px Impact,"Trebuchet MS",system-ui'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 30; g.strokeStyle = INK; g.strokeText('LA CUMPA', 0, 0); g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText('LA CUMPA', 0, 0); const gr = g.createLinearGradient(0, -120, 0, 10); gr.addColorStop(0, '#ffe14a'); gr.addColorStop(1, '#ff6a1a'); g.fillStyle = gr; g.fillText('LA CUMPA', 0, 0); g.restore(); } });
    caption(g, 60, 60, 520, ['In questa città ogni rivalità finisce allo stesso modo...'], '#ffe14a', 34, (u * 2.2) * 60);
    if (u > .35) caption(g, 1090, 400, 450, ['...sul tavolo da biliardo.'], '#ffffff', 34, (u - .35) * 2.5 * 40);
    if (u > .55 && !stamped) { stamped = true; shake = 18; sfx('boom'); }
  }
  function charPage(c, u) {
    const tone = g.createPattern(tones[c.k], 'repeat');
    g.fillStyle = INK; g.fillRect(0, 0, W, H);
    // big action panel
    panel(g, [[30, 30], [1000, 30], [880, 870], [30, 870]], () => {
      g.fillStyle = tone; g.fillRect(0, 0, W, H); radial(g, 500, 450, '#ffffff38', 54, t * 30);
      const p = ease(u / .25); const hit = u > .3;
      drawSprite(c.k + (hit ? '_h3' : '_h1'), 430 - (1 - p) * 500 + (hit ? Math.sin(t * 60) * 4 : 0), 860, 720);
      if (hit) { const v = Math.min(1, (u - .3) / .08); g.globalAlpha = (1 - v) * .9; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    });
    // portrait panel
    panel(g, [[1030, 30], [1570, 30], [1570, 470], [960, 470]], () => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); const f = A.face[c.k]; if (f) { const z = 1.05 + u * .12; const s = 470 * z; g.drawImage(f, 1270 - s / 2 + (1 - ease(u / .3)) * 200, 250 - s / 2, s, s); }
      g.fillStyle = c.col + '55'; g.fillRect(940, 30, 700, 30);
    });
    // name panel
    panel(g, [[955, 500], [1570, 500], [1570, 870], [905, 870]], () => {
      g.fillStyle = INK; g.fillRect(0, 0, W, H); g.fillStyle = c.col; g.globalAlpha = .25; for (let i = 0; i < 12; i++) g.fillRect(900, 500 + i * 34, 700, 14); g.globalAlpha = 1;
      const p = back(Math.max(0, u - .15) / .25); g.save(); g.translate(1240 + (1 - p) * 400, 590); g.rotate(-.04);
      g.font = 'italic 900 92px Impact,"Trebuchet MS",system-ui'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 20; g.strokeStyle = '#000'; g.strokeText(c.name, 0, 0); g.fillStyle = c.col; g.fillText(c.name, 0, 0);
      g.font = 'italic 800 32px "Trebuchet MS",system-ui'; g.fillStyle = '#fff'; g.fillText(c.title.toUpperCase(), 0, 48); g.restore();
    });
    if (u > .32) caption(g, 970, 680, 560, c.story, '#ffe14a', 30, (u - .32) * 3.2 * 90);
    if (u > .3 && !stamped) { stamped = true; shake = 22; sfx(c.sfx || 'hit'); }
    if (u > .3) { const v = (u - .3) / .1; stamp(g, 640, 210, c.ono, c.col, v < 1 ? back(v) * 1.1 : 1.1 + Math.sin(t * 8) * .02); }
  }
  function finalPage(u) {
    g.fillStyle = '#ff7a1a'; g.fillRect(0, 0, W, H); radial(g, 800, 360, '#ffe14a', 40, t * 25); radial(g, 800, 360, '#ffffff40', 24, -t * 40);
    const n = CH.length; CH.forEach((c, i) => { const p = ease((u * 3 - i * .12)); const x = 160 + i * (1280 / (n - 1)); drawSprite(c.k + '_idle', x, 880 + (1 - p) * 500, 420 + (i % 2) * 30, x > 800 ? -1 : 1); });
    const s = A.sesia; if (s) { const p = ease(u * 3 - .7); g.drawImage(s, 760 - s.width * .3, 900 - s.height * .6 * p, s.width * .6, s.height * .6); }
    const sc = u > .25 ? back((u - .25) * 4) : 0; if (sc > 0) { g.save(); g.translate(800, 200); g.rotate(-.04); g.scale(sc, sc); g.font = 'italic 900 170px Impact,"Trebuchet MS",system-ui'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = INK; g.strokeText('LA CUMPA', 0, 0); g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText('LA CUMPA', 0, 0); const gr = g.createLinearGradient(0, -140, 0, 10); gr.addColorStop(0, '#fff27a'); gr.addColorStop(1, '#ff3a5a'); g.fillStyle = gr; g.fillText('LA CUMPA', 0, 0); g.restore(); }
    if (u > .3 && !stamped) { stamped = true; shake = 26; sfx('boom'); }
    if (u > .5 && Math.sin(t * 5) > -.3) { g.font = 'italic 900 46px "Trebuchet MS",system-ui'; g.textAlign = 'center'; g.lineWidth = 10; g.strokeStyle = INK; g.strokeText('TOCCA PER INIZIARE', 800, 330); g.fillStyle = '#fff'; g.fillText('TOCCA PER INIZIARE', 800, 330); g.textAlign = 'left'; }
  }
  return {
    get done() { return done; },
    get final() { return pages[pi].k === 'final'; },
    next() { if (pages[pi].k === 'final') { done = true; return; } pi++; t = 0; stamped = false; },
    skip() { pi = pages.length - 1; t = 1; stamped = true; },
    draw(dt) {
      t += dt; const p = pages[pi]; const u = Math.min(1, t / (p.k === 'final' ? 3 : p.dur));
      g.save(); if (shake > 0) { g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= .86; if (shake < .5) shake = 0; }
      if (p.k === 'open') openPage(u); else if (p.k === 'char') charPage(p.c, u); else finalPage(u);
      g.restore();
      if (p.k !== 'final' && t > p.dur) { pi++; t = 0; stamped = false; }
      // page-turn wipe at the start of each page
      if (t < .25 && pi > 0) { const v = t / .25; g.fillStyle = INK; g.beginPath(); g.moveTo(W * v * 1.4 - 300, 0); g.lineTo(W + 400, 0); g.lineTo(W + 400, H); g.lineTo(W * v * 1.4 - 600, H); g.fill(); }
    }
  };
}
