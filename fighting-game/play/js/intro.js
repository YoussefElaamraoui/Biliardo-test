// Comic-book opening: one page per fighter with panels, captions, stamps and a final lineup splash.
import * as FX from './fx.js?v=6';
const W = 1600, H = 900, INK = '#17121f';
const ease = u => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
const back = u => { u = Math.min(1, Math.max(0, u)); const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };

function halftone(col, dot = '#0003', step = 14) { const c = document.createElement('canvas'); c.width = c.height = step * 2; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.fillStyle = dot; for (const [x, y] of [[step / 2, step / 2], [step * 1.5, step * 1.5]]) { g.beginPath(); g.arc(x, y, step * .28, 0, 7); g.fill(); } return c; }
function radial(g, cx, cy, col, n = 48, t = 0) { g.save(); g.translate(cx, cy); g.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.sin(i * 7.3) * .05 + t * .02; const w = .012 + (i % 3) * .008; g.beginPath(); g.moveTo(Math.cos(a) * 120, Math.sin(a) * 120); g.lineTo(Math.cos(a - w) * 2000, Math.sin(a - w) * 2000); g.lineTo(Math.cos(a + w) * 2000, Math.sin(a + w) * 2000); g.fill(); } g.restore(); }
function caption(g, x, y, w, lines, col = '#ffe14a', size = 34, chars = 1e9) {
  g.font = `italic 800 ${size}px "Barlow Condensed",sans-serif`; const lh = size * 1.25; let n = chars; const out = [];
  for (const l of lines) { const words = l.split(' '); let cur = ''; for (const wd of words) { if (g.measureText(cur + wd).width > w - 36 && cur) { out.push(cur); cur = ''; } cur += wd + ' '; } out.push(cur); }
  const h = out.length * lh + 28; g.save(); g.translate(x, y); g.rotate(-.015); g.fillStyle = col; g.fillRect(0, 0, w, h); g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(0, 0, w, h);
  g.fillStyle = INK; out.forEach((l, i) => { const s = l.slice(0, Math.max(0, n)); n -= l.length; g.fillText(s, 18, 14 + size + i * lh); }); g.restore(); return h;
}
function stamp(g, x, y, txt, col, sc, rot = -.12) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc); g.font = 'italic 900 120px "Barlow Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = INK; g.strokeText(txt, 0, 0); g.lineWidth = 10; g.strokeStyle = '#fff'; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); }
function panel(g, pts, fill) { g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.lineWidth = 16; g.strokeStyle = '#fff'; g.stroke(); g.clip(); fill(); g.restore(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); }

export function makeIntro(g, A, CH, sfx) {
  const pages = [{ k: 'open', dur: 5.2 }, ...CH.map(c => ({ k: 'char', c, dur: 4.4 })), { k: 'final', dur: 99 }];
  const tones = {}; for (const c of CH) tones[c.k] = halftone(c.col, '#0002');
  const dark = halftone('#241a3a', '#ffffff10', 10);
  let pi = 0, t = 0, done = false, shake = 0, stamped = false;
  const S = (k, s = 1) => A.spr[k];
  function drawSprite(k, x, y, h, flip = 1) { const s = A.spr[k.replace(/^([a-z]+)_/, '$1_2d_')] || A.spr[k]; if (!s) return; const sc = h / s.bh; g.save(); g.translate(x, y); g.scale(sc * flip, sc); g.drawImage(s.img, -s.ax, -s.ay); g.restore(); }
  function openPage(u) {
    g.fillStyle = INK; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff10'; for (let x = 0; x < W; x += 16) for (let y = 0; y < H; y += 16) g.fillRect(x, y, 3, 3);
    const im = A.art.key_azione, p = ease(u / .25);
    panel(g, [[760 + (1 - p) * 700, 60], [1560, 40], [1560, 860], [700 + (1 - p) * 700, 860]], () => { if (im) { const z = 1.08 + u * .08, s = Math.max(900 / im.width, 820 / im.height) * z; g.drawImage(im, 1130 - im.width * s / 2, 450 - im.height * s / 2, im.width * s, im.height * s); } });
    g.save(); g.translate(60, 120); g.transform(1, 0, -.12, 1, 0, 0); g.fillStyle = '#ff3b4e'; g.fillRect(0, 0, 150, 40); g.font = 'italic 900 26px "Barlow Condensed"'; g.fillStyle = '#fff'; g.fillText('PROLOGO', 18, 30); g.restore();
    const k = back(Math.max(0, u - .08) / .25); g.save(); g.translate(60 - (1 - k) * 500, 290); g.font = 'italic 900 118px "Barlow Condensed",Impact,sans-serif'; g.fillStyle = '#ffe14a'; g.fillText('UNA SQUADRA.', 0, 0); g.fillText('CINQUE ARENE.', 0, 118); g.restore();
    if (u > .3) caption(g, 60, 460, 600, ['Cinque amici litigavano su chi avesse il personaggio più forte, finché un server in overclock non ha risucchiato officine, laboratori e studi in un’unica arena a fumetti.', 'Solo uno può prendersi la Cintura d’Oro.'], '#ffffff', 27, (u - .3) * 3 * 200);
    if (u > .3 && !stamped) { stamped = true; shake = 18; sfx('boom'); }
  }
  function charPage(c, u) {
    const tone = g.createPattern(tones[c.k], 'repeat');
    g.fillStyle = INK; g.fillRect(0, 0, W, H);
    // big action panel
    panel(g, [[30, 30], [1000, 30], [880, 870], [30, 870]], () => {
      g.fillStyle = tone; g.fillRect(0, 0, W, H); radial(g, 500, 450, '#ffffff38', 54, t * 30);
      const p = ease(u / .25); const hit = u > .3;
      drawSprite(c.k + (hit ? (A.spr[c.k + '_sup2'] ? '_sup2' : '_h3') : (A.spr[c.k + '_sup0'] ? '_sup0' : '_h1')), 430 - (1 - p) * 500 + (hit ? Math.sin(t * 60) * 4 : 0), 860, 720);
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
      g.font = 'italic 900 92px "Barlow Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 20; g.strokeStyle = '#000'; g.strokeText(c.name, 0, 0); g.fillStyle = c.col; g.fillText(c.name, 0, 0);
      g.font = 'italic 800 32px "Barlow Condensed",sans-serif'; g.fillStyle = '#fff'; g.fillText(c.title.toUpperCase(), 0, 48); g.restore();
    });
    if (u > .32) caption(g, 970, 680, 560, c.story, '#ffe14a', 30, (u - .32) * 3.2 * 90);
    if (u > .3 && !stamped) { stamped = true; shake = 22; sfx(c.sfx || 'hit'); }
    if (u > .3) { const v = (u - .3) / .1; stamp(g, 640, 210, c.ono, c.col, v < 1 ? back(v) * 1.1 : 1.1 + Math.sin(t * 8) * .02); }
  }
  function finalPage(u) {
    g.fillStyle = '#ff7a1a'; g.fillRect(0, 0, W, H); radial(g, 800, 360, '#ffe14a', 40, t * 25); radial(g, 800, 360, '#ffffff40', 24, -t * 40);
    const n = CH.length; CH.forEach((c, i) => { const p = ease((u * 3 - i * .12)); const x = 160 + i * (1280 / (n - 1)); drawSprite(c.k + (A.spr[c.k + '_win0'] ? '_win0' : A.spr[c.k + '_idle0'] ? '_idle0' : '_idle'), x, 880 + (1 - p) * 500, 420 + (i % 2) * 30, x > 800 ? -1 : 1); });
    const s = A.sesia; if (s) { const p = ease(u * 3 - .7); g.drawImage(s, 760 - s.width * .3, 900 - s.height * .6 * p, s.width * .6, s.height * .6); }
    const sc = u > .25 ? back((u - .25) * 4) : 0; if (sc > 0) { g.save(); g.translate(800, 200); g.rotate(-.04); g.scale(sc, sc); g.font = 'italic 900 170px "Barlow Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = INK; g.strokeText('LA CUMPA', 0, 0); g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText('LA CUMPA', 0, 0); const gr = g.createLinearGradient(0, -140, 0, 10); gr.addColorStop(0, '#fff27a'); gr.addColorStop(1, '#ff3a5a'); g.fillStyle = gr; g.fillText('LA CUMPA', 0, 0); g.restore(); }
    if (u > .3 && !stamped) { stamped = true; shake = 26; sfx('boom'); }
    if (u > .5 && Math.sin(t * 5) > -.3) { g.font = 'italic 900 46px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.lineWidth = 10; g.strokeStyle = INK; g.strokeText('TOCCA PER INIZIARE', 800, 330); g.fillStyle = '#fff'; g.fillText('TOCCA PER INIZIARE', 800, 330); g.textAlign = 'left'; }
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
