// Opening: the table where it starts, then one full-screen page per fighter. A tap turns the page.
const W = 1600, H = 900, INK = '#140d1f';
const ease = u => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
const POSE = { nigo: 'h2', emmanuel: 'win1', riccio: 'win1', analista: 'idle', meccanico: 'h1' };
export function makeIntro(g, A, CH, sfx, G) {
  const pages = [{ dur: 6.5 }, ...CH.map(c => ({ c, dur: 3.8 }))]; let pi = 0, t = 0, done = false, hit = false, shake = 0;
  function para(txt, x, y, w, size, col) { g.font = `italic 700 ${size}px Kanit`; g.fillStyle = col; let cur = ''; for (const wd of txt.split(' ')) { if (g.measureText(cur + wd).width > w && cur) { g.fillText(cur, x, y); y += size * 1.28; cur = ''; } cur += wd + ' '; } g.fillText(cur, x, y); return y + size * 1.28; }
  function open(L, T, vw, vh) {
    const im = A.art.key_tavolo; if (im) { const s = Math.max(vw / im.width, vh / im.height) * (1.04 + t * .012); g.drawImage(im, L + vw * .5 - im.width * s * .5, T + vh * .45 - im.height * s * .45, im.width * s, im.height * s); }
    const gr = g.createLinearGradient(L, 0, L + vw * .8, 0); gr.addColorStop(0, '#140d1ff5'); gr.addColorStop(.5, '#140d1fc4'); gr.addColorStop(1, '#140d1f00'); g.fillStyle = gr; g.fillRect(L, T, vw, vh);
    const x = L + 90 + G.sl - (1 - ease(t / .4)) * 500; g.font = 'italic 900 150px Kanit'; g.fillStyle = '#fff'; g.fillText('Cinque amici.', x, 360); g.fillStyle = '#ffd91f'; g.fillText('Una lite.', x, 500);
    if (t > .5) { g.globalAlpha = ease((t - .5) / .4); para('Chi ha il personaggio più forte? Un server in overclock li ha presi in parola e li ha risucchiati tutti in un’arena.', x, 590, 760, 40, '#fff'); g.globalAlpha = 1; }
  }
  function fighter(c, L, T, vw, vh) {
    const B = T + vh, p = ease(t / .3), im = A.hero[c.k + '_' + POSE[c.k]]; g.fillStyle = c.col; g.fillRect(L, T, vw, vh);
    g.save(); g.translate(L + vw * .68, H * .46); g.rotate(t * .05); g.fillStyle = '#ffffff26'; for (let i = 0; i < 14; i++) { g.rotate(Math.PI / 7); g.beginPath(); g.moveTo(0, 0); g.lineTo(-150, -2200); g.lineTo(150, -2200); g.fill(); } g.restore();
    if (im) { const h = vh * 1.22, k = h / im.height; g.drawImage(im, L + vw * .69 - im.width * k / 2 + (1 - p) * vw * .6 - t * 10, T + vh * .06, im.width * k, h); }
    const w = vw * .5, sl = vh * .12; g.fillStyle = INK; g.beginPath(); g.moveTo(L - 9, T - 9); g.lineTo(L + w * p + sl, T - 9); g.lineTo(L + w * p - sl, B + 9); g.lineTo(L - 9, B + 9); g.fill();
    const x = L + 80 + G.sl - (1 - p) * 700; let s = 190; g.font = `italic 900 ${s}px Kanit`; const mw = w - sl - 90 - G.sl; s = Math.min(s, s * mw / g.measureText(c.name).width); g.font = `italic 900 ${s}px Kanit`; g.fillStyle = c.col; g.fillText(c.name, x, 380); g.font = 'italic 700 44px Kanit'; g.fillStyle = '#fff'; g.fillText(c.title, x, 446, mw);
    if (t > .35) { g.globalAlpha = ease((t - .35) / .3); let y = 530; for (const l of c.story) y = para(l, x, y, mw - 10, 38, '#ffffffd9') + 12; g.globalAlpha = 1; }
    if (t > .22 && !hit) { hit = true; shake = 16; sfx(c.sfx || 'hit'); }
  }
  return {
    get done() { return done; }, get final() { return pi === pages.length - 1; },
    next() { if (++pi >= pages.length) { pi = pages.length - 1; done = true; } else { t = 0; hit = false; } }, skip() { done = true; },
    draw(dt) {
      t += dt; const L = -G.ox, T = -G.oy, vw = W + 2 * G.ox, vh = H + 2 * G.oy, p = pages[pi]; g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; if (shake > .5) { g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= .86; }
      if (p.c) fighter(p.c, L, T, vw, vh); else open(L, T, vw, vh); g.restore(); if (t > p.dur) this.next();
    }
  };
}
