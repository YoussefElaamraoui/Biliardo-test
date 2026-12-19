// Mask drawing on a 2D canvas from MediaPipe Face Landmarker points (478, normalized 0..1).
const LIPS_OUT = [61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146];
const LIPS_IN = [78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95];
const LID_L = [33,246,161,160,159,158,157,173,133];
const LID_R = [263,466,388,387,386,385,384,398,362];

function geom(f, w, h) {
  const P = i => [f[i].x * w, f[i].y * h];
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const fw = Math.hypot(P(454)[0] - P(234)[0], P(454)[1] - P(234)[1]);
  const ang = Math.atan2(P(263)[1] - P(33)[1], P(263)[0] - P(33)[0]);
  const ax = [Math.cos(ang), Math.sin(ang)], up = [Math.sin(ang), -Math.cos(ang)];
  const at = (o, a, b) => [o[0] + ax[0] * a * fw + up[0] * b * fw, o[1] + ax[1] * a * fw + up[1] * b * fw];
  return { P, mid, fw, ang, ax, up, at, eyeA: mid(P(33), P(133)), eyeB: mid(P(362), P(263)) };
}
const path = (ctx, pts) => pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
const ellipse = (ctx, c, rx, ry, ang) => { ctx.moveTo(c[0] + Math.cos(ang) * rx, c[1] + Math.sin(ang) * rx); ctx.ellipse(c[0], c[1], rx, ry, ang, 0, Math.PI * 2); };

function glasses(ctx, g) {
  const { fw, ang, eyeA, eyeB, at, P } = g, rx = fw * 0.16, ry = fw * 0.12;
  ctx.lineWidth = fw * 0.025; ctx.strokeStyle = '#d9a520';
  ctx.beginPath(); path(ctx, [at(eyeA, -0.15, 0.02), P(234)]); path(ctx, [at(eyeB, 0.15, 0.02), P(454)]); ctx.stroke();
  for (const c of [eyeA, eyeB]) {
    const gr = ctx.createLinearGradient(c[0], c[1] - ry, c[0], c[1] + ry);
    gr.addColorStop(0, 'rgba(10,10,20,0.92)'); gr.addColorStop(1, 'rgba(60,40,90,0.8)');
    ctx.fillStyle = gr; ctx.beginPath(); ellipse(ctx, c, rx, ry, ang); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ellipse(ctx, at(c, -0.06, 0.05), rx * 0.25, ry * 0.15, ang - 0.5); ctx.fill();
  }
  ctx.beginPath(); path(ctx, [at(eyeA, 0.16, 0.02), at(g.mid(eyeA, eyeB), 0, 0.05), at(eyeB, -0.16, 0.02)]); ctx.stroke();
}

function cat(ctx, g) {
  const { P, at, fw } = g, top = P(10);
  for (const s of [-1, 1]) {
    const outer = [at(top, s * 0.5, -0.06), at(top, s * 0.4, 0.42), at(top, s * 0.08, 0.1)];
    const inner = [at(top, s * 0.43, -0.01), at(top, s * 0.37, 0.32), at(top, s * 0.16, 0.1)];
    ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); path(ctx, outer); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff9ec4'; ctx.beginPath(); path(ctx, inner); ctx.closePath(); ctx.fill();
  }
  const n = P(4);
  ctx.fillStyle = '#ff6fa8'; ctx.beginPath(); path(ctx, [at(n, -0.07, 0.03), at(n, 0.07, 0.03), at(n, 0, -0.05)]); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,20,20,0.85)'; ctx.lineWidth = fw * 0.012; ctx.lineCap = 'round'; ctx.beginPath();
  for (const [s, c] of [[-1, P(205)], [1, P(425)]]) for (const dy of [0.05, 0, -0.05]) path(ctx, [c, at(c, s * 0.38, dy * 1.6)]);
  ctx.stroke();
}

function makeup(ctx, g) {
  const { P, fw, at } = g;
  for (const [lid, s] of [[LID_L, -1], [LID_R, 1]]) {
    const lo = lid.map(P), hi = lid.map((i, k) => at(P(i), 0, 0.03 + 0.045 * Math.sin(Math.PI * k / (lid.length - 1))));
    ctx.fillStyle = 'rgba(120,40,170,0.42)'; ctx.beginPath(); path(ctx, [...lo, ...hi.reverse()]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(15,10,20,0.9)'; ctx.lineWidth = fw * 0.012; ctx.beginPath(); path(ctx, [at(lo[0], s * 0.06, 0.03), ...lo]); ctx.stroke();
  }
  for (const i of [50, 280]) {
    const c = P(i), r = fw * 0.14, gr = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
    gr.addColorStop(0, 'rgba(255,90,120,0.38)'); gr.addColorStop(1, 'rgba(255,90,120,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(190,10,50,0.6)'; ctx.beginPath(); path(ctx, LIPS_OUT.map(P)); ctx.closePath(); path(ctx, LIPS_IN.map(P)); ctx.closePath(); ctx.fill('evenodd');
}

function hero(ctx, g) {
  const { fw, ang, eyeA, eyeB, mid, at } = g, c = mid(eyeA, eyeB);
  ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(ang);
  const w = fw * 1.02, h = fw * 0.34;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2 - fw * 0.02, w, h, h / 2); ctx.restore();
  for (const e of [eyeA, eyeB]) ellipse(ctx, at(e, 0, 0.005), fw * 0.11, fw * 0.065, ang);
  ctx.fillStyle = '#c4161c'; ctx.fill('evenodd');
  ctx.strokeStyle = '#5a0508'; ctx.lineWidth = fw * 0.015; ctx.stroke();
}

export const MASKS = { glasses: ['Occhiali', glasses], cat: ['Gatto', cat], makeup: ['Trucco', makeup], hero: ['Supereroe', hero] };
export function drawMask(ctx, name, faces, w, h) {
  const m = MASKS[name]; if (!m) return;
  for (const f of faces) { ctx.save(); m[1](ctx, geom(f, w, h)); ctx.restore(); }
}
