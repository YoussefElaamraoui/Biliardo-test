import { SPIN } from './arenas2.js?v=16';
// 2D renderer. Every drawing is a mesh bound to the skeleton of its pose: between two drawings the limbs really move,
// so an action has as many frames as the screen can show, always sharp and never cross-faded.
const BASE = 'spr/', clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, PI = Math.PI;
const wrap = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; }, smooth = u => u * u * (3 - 2 * u), back = u => { const c = 1.35, v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; };
// ---------------------------------------------------------------- skeleton
const SEG = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [9, 10], [10, 11], [11, 12], [13, 14], [14, 15], [15, 16]], NP = 2 + 24 + 8;
function toParams(s) { // hips, 12 bones as angle + length, shoulders and hip joints relative to the spine
  const p = new Float32Array(NP), a = Math.atan2(s[1][1] - s[0][1], s[1][0] - s[0][0]), c = Math.cos(-a), n = Math.sin(-a); p[0] = s[0][0]; p[1] = s[0][1];
  SEG.forEach(([i, j], k) => { const x = s[j][0] - s[i][0], y = s[j][1] - s[i][1]; p[2 + k * 2] = Math.atan2(y, x); p[3 + k * 2] = Math.hypot(x, y); });
  [[3, 1], [6, 1], [9, 0], [13, 0]].forEach(([i, o], k) => { const x = s[i][0] - s[o][0], y = s[i][1] - s[o][1]; p[26 + k * 2] = x * c - y * n; p[27 + k * 2] = x * n + y * c; }); return p;
}
function mixParams(o, a, b, t) { o[0] = mix(a[0], b[0], t); o[1] = mix(a[1], b[1], t); for (let k = 0; k < 12; k++) { const i = 2 + k * 2; o[i] = a[i] + wrap(b[i] - a[i]) * t; o[i + 1] = mix(a[i + 1], b[i + 1], t); } for (let i = 26; i < NP; i++) o[i] = mix(a[i], b[i], t); return o; }
// legs change sides at every step of a run: the same drawing serves both halves of the stride
function swapLegs(p) { for (let i = 14; i < 20; i++) { const q = p[i]; p[i] = p[i + 6]; p[i + 6] = q; } for (let i = 30; i < 32; i++) { const q = p[i]; p[i] = p[i + 2]; p[i + 2] = q; } return p; }
const front = p => Math.cos(p[14]) > Math.cos(p[20]) ? 0 : 1;
// how far each bone may leave the drawing before it looks torn (head, arms, legs; measured against the torso)
const LIM = [.6, .34, .95, 1.2, .95, 1.2, .75, .95, .8, .75, .95, .8], WGT = [1, 3, 1, .7, 1, .7, 1, .8, .3, 1, .8, .3];
function strain(p, q) { const d0 = wrap(p[2] - q[2]); let s = Math.max(0, Math.abs(d0) - .3); for (let k = 1; k < 12; k++) s += Math.abs(wrap(p[2 + k * 2] - q[2 + k * 2] - d0)) / LIM[k] * WGT[k]; return s; }
function tame(p, q) { const d0 = wrap(p[2] - q[2]), dt = clamp(d0, -LIM[0], LIM[0]); p[2] = q[2] + dt; for (let k = 1; k < 12; k++) { const i = 2 + k * 2; p[i] = q[i] + dt + clamp(wrap(p[i] - q[i] - d0), -LIM[k], LIM[k]); } return p; }
const st0 = o => o.run || 0;
const PT = Array.from({ length: 17 }, () => [0, 0]);
function toPoints(p) {
  const S = PT, go = (i, o, k) => { S[i][0] = S[o][0] + Math.cos(p[2 + k * 2]) * p[3 + k * 2]; S[i][1] = S[o][1] + Math.sin(p[2 + k * 2]) * p[3 + k * 2]; }; S[0][0] = p[0]; S[0][1] = p[1]; go(1, 0, 0); go(2, 1, 1);
  const c = Math.cos(p[2]), n = Math.sin(p[2]); [[3, 1], [6, 1], [9, 0], [13, 0]].forEach(([i, o], k) => { const x = p[26 + k * 2], y = p[27 + k * 2]; S[i][0] = S[o][0] + x * c - y * n; S[i][1] = S[o][1] + x * n + y * c; });
  go(4, 3, 2); go(5, 4, 3); go(7, 6, 4); go(8, 7, 5); go(10, 9, 6); go(11, 10, 7); go(12, 11, 8); go(14, 13, 9); go(15, 14, 10); go(16, 15, 11); return S;
}
// matrices that carry each bone of drawing A onto the current skeleton
function bones(out, A, P, dog) {
  const S = A.s; SEG.forEach(([i, j], k) => {
    const a0 = Math.atan2(S[j][1] - S[i][1], S[j][0] - S[i][0]), l0 = Math.max(1, Math.hypot(S[j][0] - S[i][0], S[j][1] - S[i][1])), a1 = Math.atan2(P[j][1] - P[i][1], P[j][0] - P[i][0]), l1 = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]), q = clamp(l1 / l0, .7, 1.4), c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const a = c1 * q * c0 + s1 * s0, b = c1 * q * s0 - s1 * c0, c = s1 * q * c0 - c1 * s0, d = s1 * q * s0 + c1 * c0, o = k * 8, x = S[i][0], y = S[i][1];
    out[o] = a; out[o + 1] = b; out[o + 2] = P[i][0] - a * x - b * y; out[o + 4] = c; out[o + 5] = d; out[o + 6] = P[i][1] - c * x - d * y; });
  const o = 96; out[o] = 1; out[o + 1] = 0; out[o + 4] = 0; out[o + 5] = 1; out[o + 2] = dog && A.d ? dog[0] - A.d[0] : 0; out[o + 6] = dog && A.d ? dog[1] - A.d[1] : 0; return out;
}
// ---------------------------------------------------------------- what each state looks like
const has = (A, k) => !!A[k], pick = (A, ...ks) => ks.find(k => A[k]) || (A.idle0 ? 'idle0' : 'idle');
// attack timelines: [time, drawing, seconds to get there, tilt in degrees]
function attack(A, f, t) {
  const n = f.mvName, c = f.c.k, M = c === 'meccanico', X = (...a) => a; let L;
  if (n === 'light') { const i = (f.chain || 0) % 3; L = i === 0 ? [X(0, 'light', .03, 0), X(.15, 'h4', .08, 0)] : i === 1 ? [X(0, 'h2', .03, 2), X(.16, 'h4', .08, 0)] : [X(0, 'h1', .025, -6), X(.03, 'h3', .028, 5), X(.2, 'h4', .1, 0)]; }
  else if (n === 'dash') L = [X(0, 'h2', .035, 9), X(.13, 'h3', .04, 7), X(.25, 'h4', .1, 0)];
  else if (n === 'lift') L = [X(0, pick(A, 'jump0', 'roll0'), .02, 5), X(.025, pick(A, c === 'nigo' ? 'jump' : 'win1', 'jump1'), .035, -8), X(.2, pick(A, 'jump2', 'jump'), .1, 0)];
  else if (n === 'heavy') L = [X(0, 'h1', .06, -6), X(.075, 'h2', .028, 4), X(.13, 'h3', .035, 4), X(.32, 'h2', .07, 1), X(.42, 'h4', .12, 0)];
  else if (n === 'sweep') L = [X(0, M ? 'light' : c === 'analista' ? 'jump' : c === 'riccio' ? 'h4' : 'roll0', .045, c === 'analista' ? 14 : 8), X(.2, 'h4', .1, 0)];
  else if (n === 'uph') L = [X(0, pick(A, 'jump0', 'roll0'), .05, 4), X(.052, pick(A, c === 'nigo' ? 'jump' : 'win1', 'jump1'), .03, -6), X(.3, pick(A, 'jump2', 'jump'), .12, 0)];
  else if (n === 'spike') L = [X(0, c === 'nigo' ? 'h1' : pick(A, 'win1', 'jump2'), .06, -14), X(.07, M ? 'sup2' : c === 'analista' ? 'light' : 'h3', .03, 26), X(.28, pick(A, 'jump3', 'jump'), .12, 4)];
  else if (n === 'rise') L = { ink: [X(0, 'h1', .035, -8), X(.05, 'jump', .04, -7), X(.2, pick(A, 'win1', 'jump'), .08, 0), X(.3, pick(A, 'jump2', 'jump'), .1, 0)], nano: [X(0, 'jump0', .025, -6), X(.035, 'win1', .045, -8), X(.17, 'ledge', .08, -2), X(.29, 'jump2', .1, 0)], bolt: [X(0, 'jump0', .025, 6), X(.035, 'ledge', .04, -9), X(.15, 'jump', .07, -4), X(.28, 'jump2', .1, 0)], shard: [X(0, 'jump0', .025, 4), X(.035, 'jump', .045, -12), X(.18, 'jump1', .08, -4), X(.29, 'jump2', .1, 0)], spark: [X(0, 'h2', .025, -4), X(.045, 'win1', .04, -8), X(.16, 'jump', .07, 0), X(.28, 'jump2', .1, 0)] }[f.c.elem];
  else if (n === 'air') L = [X(0, 'jump', .035, c === 'nigo' ? 8 : 0), X(.2, pick(A, 'jump3', 'jump'), .1, 0)];
  else if (n === 'grab') L = [X(0, 'h2', .06, 0)];
  else if (n === 'throw') L = [X(0, 'h1', .04, -6), X(.05, 'h3', .04, 6), X(.2, 'h4', .1, 0)];
  // specials: gather, wind up, strike, press, follow through, recover
  else if (n === 'special') L = { ink: [X(0, 'sup0', .06, -3), X(.075, 'h1', .05, -10), X(.143, 'h2', .024, 5), X(.172, 'h3', .03, 8), X(.3, 'h2', .07, 3), X(.42, 'h4', .1, 0)],
    nano: [X(0, 'sup0', .055, -3), X(.065, 'h1', .045, -7), X(.123, 'h2', .024, 5), X(.165, 'h3', .035, -3), X(.29, 'h2', .06, 0), X(.38, 'h4', .1, 0)],
    bolt: [X(0, 'sup0', .055, -4), X(.065, 'h1', .045, -9), X(.123, 'h2', .024, 5), X(.15, 'h3', .03, 6), X(.27, 'sup2', .05, 2), X(.38, 'h4', .1, 0)],
    shard: [X(0, 'h1', .05, -4), X(.075, 'jump0', .04, -9), X(.123, 'light', .026, 6), X(.19, 'h3', .04, 7), X(.31, 'h2', .06, 1), X(.4, 'h4', .1, 0)],
    spark: [X(0, 'sup0', .06, 0), X(.075, 'h1', .07, -7), X(.16, 'h1', .05, -15), X(.226, 'h2', .024, 6), X(.255, 'sup2', .028, 9), X(.4, 'h3', .06, 3), X(.53, 'h4', .11, 0)] }[f.c.elem];
  else if (n === 'super') { const e = f.c.elem; // each super is a small choreography timed on its hits
    if (e === 'ink') { if (t < .7) { const q = Math.max(-1, Math.floor((t - .09) / .1)); L = [q < 0 ? X(0, 'sup0', .05, 0) : X(0, ['light', 'h2', 'h3'][q % 3], .03, q % 2 ? 4 : -2)]; return { a: L[0][1], key: 'super' + q, d: .03, hit: 1, rot: L[0][3] }; } L = [X(0, 'sup0', .04, -8), X(.715, 'sup2', .03, 7), X(.86, 'h2', .06, 3), X(.98, 'sup3', .13, 0)]; }
    else if (e === 'nano') L = [X(0, 'sup0', .07, -3), X(.08, 'h1', .05, -9), X(.13, 'sup2', .028, 6), X(.3, 'h2', .07, 2), X(.46, 'sup3', .14, 0)];
    else if (e === 'bolt') L = [X(0, 'sup0', .06, -3), X(.13, 'sup2', .03, 3), X(.32, 'sup0', .05, -2), X(.4, 'h3', .03, 4), X(.52, 'sup2', .03, 5), X(.78, 'sup3', .14, 0)];
    else if (e === 'shard') L = [X(0, 'h1', .07, -5), X(.07, 'jump0', .045, -10), X(.125, 'light', .028, 7), X(.25, 'h3', .06, 5), X(.4, 'h2', .07, 1), X(.52, 'h4', .12, 0)];
    else L = f.fired ? [X(0, 'sup2', .025, 8), X(.62, 'h3', .07, 3), X(.74, 'sup3', .13, 0)] : [X(0, 'sup0', .04, 0), X(.05, 'h1', .09, -8), X(.3, 'h1', .05, 12)]; }
  else { const F = f.mv.frames; let a = 0; L = F.map(([k, u], i) => { const r = X(a, A[k] ? k : pick(A, 'h3'), i ? .045 : .05, 0); a = u; return r; }); }
  let i = 0; while (i < L.length - 1 && t >= L[i + 1][0]) i++; return { a: L[i][1], key: n + (f.chain || 0) + '.' + i + (n === 'super' && f.fired ? 'f' : ''), d: L[i][2], hit: 1, rot: L[i][3] };
}
function choose(f, G, A, st, dt) {
  const t = f.at, I = pick(A, 'idle0'), one = (a, d, rot = 0) => ({ a, key: a + (rot | 0), d, rot });
  if (G.state === 'super' && G.sup?.f === f) return one(pick(A, 'sup0', 'h1'), .1);
  if (G.ending && G.ending.winner === f && f.ground != null) { const w = Math.floor(G.t * 1.5) % 2; return one(pick(A, w ? 'win1' : 'win0', w ? 'jump1' : 'idle0'), .22); }
  if (G.state === 'entrance') { const E = G.ent, mine = G.F[E.i] === f; if (mine && E.t > .3 && E.t < 1.7) return one(pick(A, E.t < 1.1 ? 'intro' : 'win0', 'h1'), .2); }
  switch (f.act) {
    case 'run': { if (Math.sign(f.vx) === -f.face && Math.abs(f.vx) > 90) return one(pick(A, 'jump0', 'roll0'), .03, 7);   // turning: feet skid the old way
      st.run = (st.run || 0) + Math.abs(f.vx) * dt / 215; const q = st.run % 1, K = q < .38 ? ['run0', 'run3', q / .38, 1] : q < .66 ? ['run3', 'run1', (q - .38) / .28, 0] : ['run1', 'run0', (q - .66) / .34, 0]; return { a: K[0], b: K[1], u: K[2], sw: (front(A[K[0]].P) === front(A[K[1]].P)) === !!K[3], key: 'run', d: .05, rot: 0, bob: q, step: Math.floor(st.run * 2) }; }
    case 'atk': return f.mv ? attack(A, f, t) : one(I, .1);
    case 'idle': case 'land': if (f.ground != null && Math.abs(f.vx) > 260) return one(pick(A, 'jump0', 'roll0'), .05, -9); if (f.act === 'land') return one(pick(A, 'jump0', 'roll0'), .04); break;   // braking
    case 'roll': return t < .05 || t > .25 ? one(pick(A, 'roll0', 'getup'), .05) : A.roll1 ? { ...one('roll1', .03), spin: 1 } : one('run1', .05, 12);
    case 'hold': return one('h2', .06); case 'grabbed': return one(pick(A, 'hurt0', 'h1'), .06, A.hurt0 ? 0 : -14);
    case 'stun': if (f.ground == null && f.tumble) return { ...one(pick(A, 'hurt1', 'win1'), .045), hit: 1, fly: 1, rot: 0 }; return { ...one(pick(A, 'hurt0', 'h1'), .03, A.hurt0 ? 0 : -16), key: 'hurt' + (f.combo || 0), hit: 1 };
    case 'down': return one(pick(A, 'down', 'lose'), .08); case 'getup': return one(pick(A, 'getup', 'lose'), .12);
    case 'ledge': return A.ledge ? { ...one('ledge', .08), hang: 1 } : { ...one(pick(A, 'hurt1', 'jump1'), .08), hang: 1, reach: 1 }; case 'shield': return one(pick(A, 'block', 'h4'), .06);
    case 'respawn': return one(pick(A, 'win0', 'idle0'), .1);
    case 'air': { if (!A.jump1) return { ...one('jump', .08), rot: clamp(f.vy / 90, -8, 10) }; if (t < .05 && f.vy < 0) return one('jump0', .03); const v = clamp((f.vy + 700) / 1200, 0, 1.999), i = Math.floor(v); return { a: ['jump1', 'jump2', 'jump3'][i], b: ['jump1', 'jump2', 'jump3'][i + 1], u: smooth(v - i), key: 'air', d: .06, rot: 0 }; }
  }
  if (G.state === 'fight' && f.pct > 110 && false) return one(I, .2);
  if (!A.idle3) return { ...one(I, .11), breathe: 1 }; const q = (G.t * 3.1 + f.side * 1.7) % 6, i = Math.floor(q), S = [0, 1, 2, 3, 2, 1]; return { a: 'idle' + S[i], b: 'idle' + S[(i + 1) % 6], u: smooth(q - i), key: 'idle', d: .11, rot: 0, breathe: 1 };
}
// ---------------------------------------------------------------- GL
const VS = `#version 300 es
layout(location=0) in vec2 p; layout(location=1) in vec4 bi; layout(location=2) in vec4 bw; layout(location=3) in float so;
uniform vec4 uB[26]; uniform vec4 uM; uniform vec2 uT, uV; uniform vec4 uC; uniform vec2 uSz, uAx, uLag; uniform float uTm, uSh; out vec2 uv; out float vy;
void main(){ vec2 q=p-uAx, o=vec2(0.); for(int i=0;i<4;i++){ int b=int(bi[i]+.5)*2; o+=bw[i]*vec2(dot(uB[b].xyz,vec3(q,1.)),dot(uB[b+1].xyz,vec3(q,1.))); }
 o+=uLag*so+vec2(sin(uTm*3.1+q.y*.012),cos(uTm*2.3+q.x*.012))*so*3.4; vy=o.y; vec2 w=vec2(uM.x*o.x+uM.y*o.y,uM.z*o.x+uM.w*o.y); if(uSh>0.) w=vec2(w.x-w.y*.42,w.y*-.13); w+=uT; uv=p/uSz; gl_Position=vec4((w.x-uC.x)*uC.z+uV.x,-(w.y-uC.y)*uC.w+uV.y,0.,1.); }`;
const FS = `#version 300 es
precision highp float; uniform sampler2D tx; uniform vec4 uTint; uniform vec3 uAmb,uRim,uLow; uniform float uA,uSh,uGlow; uniform vec2 uPx; in vec2 uv; in float vy; out vec4 o;
void main(){ vec4 c=texture(tx,uv,-.4); if(c.a<.004) discard; if(uSh>0.){ o=vec4(vec3(.12,.06,.05)*c.a*uSh*.0,c.a*uSh); return; }
 vec3 k=c.rgb/max(c.a,.001); float l=dot(k,vec3(.3,.59,.11)); float fx=smoothstep(.12,.4,min(k.g,k.b)-k.r)+smoothstep(.8,.95,k.r)*smoothstep(.35,.1,k.b);  // glows keep their own light
 vec3 g=k*mix(uAmb,uAmb*uLow,clamp(vy/-420.+.0,0.,1.)<.0?1.:smoothstep(-330.,0.,vy)*.55); float r=clamp(c.a-texture(tx,uv+uPx).a,0.,1.)*smoothstep(.03,.2,l+.12); g+=uRim*r*(l<.28?1.15:.8); k=mix(g,k*(1.+uGlow),clamp(fx,0.,1.)); k=mix(k,uTint.rgb,uTint.a); o=vec4(k*c.a,c.a)*uA; }`;
const VQ = `#version 300 es
layout(location=0) in vec2 p; uniform vec4 uR,uUV; out vec2 uv,sc; void main(){ uv=uUV.xy+p*uUV.zw; sc=p; gl_Position=vec4(uR.xy+p*uR.zw,0.,1.); }`;
const FB = `#version 300 es
precision highp float; uniform sampler2D tx; uniform float t,dim,bg; uniform vec3 haze, sun; uniform vec4 gear[4]; in vec2 uv,sc; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
void main(){ vec2 u=uv; for(int i=0;i<4;i++){ vec2 d=(u-gear[i].xy)*vec2(1.7778,1.); float r=length(d); if(gear[i].z>0.&&r<gear[i].z){ float a=gear[i].w*t; u=gear[i].xy+vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a))/vec2(1.7778,1.); break; } }
 vec3 c=texture(tx,u,-.2).rgb; float gr=smoothstep(.02,.14,c.g-max(c.r,c.b)); if(gr>0.) c=mix(c,texture(tx,u+vec2(sin(t*1.1+u.y*26.)*.0022,cos(t*.9+u.x*22.)*.0012),-.2).rgb,gr);
 float cy=smoothstep(.05,.22,min(c.g,c.b)-c.r); c*=1.+cy*(.10*sin(t*1.7+u.x*7.)*sin(t*2.3+u.y*5.));
 float wa=smoothstep(.72,.95,c.r)*smoothstep(.70,.45,c.b); c*=1.+wa*(.08*sin(t*11.+u.x*30.)+.06*sin(t*17.));
 vec2 q=(sc-sun.xy)*vec2(1.78,1.); float an=atan(q.x,q.y); float ray=smoothstep(.35,.9,.5+.5*sin(an*17.+t*.10))*.6+smoothstep(.5,1.,.5+.5*sin(an*31.-t*.07))*.4; c+=(1.-c)*vec3(1.,.90,.72)*ray*sun.z*smoothstep(1.25,.15,length(q))*.55;
 float m=sin(u.x*9.+t*.13+sin(u.y*7.+t*.09)*1.3)*.5+.5; c=mix(c,haze*1.08,m*.16*smoothstep(.22,.0,abs(sc.y-.62)));
 c*=bg; c*=1.-dim*.62; o=vec4(c,1.); }`;
const FL = `#version 300 es
precision highp float; uniform sampler2D tx; uniform vec4 uT; uniform float uRot; in vec2 uv; out vec4 o; void main(){ vec2 q=uv-.5; float cs=cos(uRot), sn=sin(uRot); vec4 c=texture(tx,uRot==0.?uv:.5+vec2(q.x*cs-q.y*sn,q.x*sn+q.y*cs),-.3); o=vec4(c.rgb*uT.rgb,c.a)*uT.a; }`;
// light of each place: ambient on the fighters, rim colour, haze in the distance, tone near the floor
export const LOOK = { garage: { bg: 1, amb: [1.06, 1.0, .92], rim: [1, .80, .50], haze: [.54, .41, .33], low: [.90, .82, .80], sun: [.72, -.10, .34] }, mente: { bg: 1, amb: [1.06, 1.0, .92], rim: [1, .86, .56], haze: [.56, .42, .32], low: [.90, .82, .78], sun: [.52, -.12, .30] }, lab: { bg: 1, amb: [1.03, 1.02, .96], rim: [1, .95, .74], haze: [.58, .63, .54], low: [.84, .88, .84], sun: [.30, -.12, .30] }, server: { bg: 1, amb: [1.03, .99, 1.0], rim: [1, .84, .70], haze: [.43, .40, .46], low: [.84, .80, .92], sun: [.42, -.12, .20] }, strategia: { bg: 1, amb: [1.05, .99, .97], rim: [1, .80, .56], haze: [.58, .45, .48], low: [.86, .80, .88], sun: [.62, -.05, .30] } };
const SM = /^(light|sweep|grab|throw|air)$/, LIT = /^(h2|h3|light|sup0|sup1|sup2|jump)$/;   // quick blows keep only their swing mark; drawings with light inside are never smeared
export class View {
  constructor(canvas, low) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2 assente'); this.cv = canvas; this.low = low; this.q = 1; this.F = []; this.CH = {}; this.tex = {};
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    this.pm = prog(VS, FS); this.pb = prog(VQ, FB); this.pl = prog(VQ, FL); this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
  }
  async image(url) { const b = await fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.blob(); }), gl = this.gl, im = await createImageBitmap(b, { premultiplyAlpha: 'premultiply' }).catch(() => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; })), t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !(im instanceof ImageBitmap)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); const r = { t, w: im.width, h: im.height }; im.close?.(); return r; }
  async load(ks) { await Promise.all([...new Set(ks)].map(k => this.CH[k] ??= this.loadChar(k).catch(e => { delete this.CH[k]; throw e; }))); for (const k of ks) this.CH[k] = await this.CH[k]; }
  async loadChar(k) {
    const gl = this.gl, [m, b] = await Promise.all([fetch(BASE + k + '.json?v=16').then(r => r.json()), fetch(BASE + k + '.bin?v=16').then(r => r.arrayBuffer())]), A = {}, V = new DataView(b);
    await Promise.all(Object.entries(m).filter(([, d]) => !d.v).map(async ([n, d]) => { const t = await this.image(BASE + n + '.webp?v=16'), nv = V.getUint16(d.o, true), ni = V.getUint16(d.o + 2, true); let o = d.o + 4; const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, o, nv * 17), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, false, 0, nv * 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 0, nv * 12); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.UNSIGNED_BYTE, true, 0, nv * 16);
      o += nv * 17; o += (4 - (o - d.o) % 4) % 4; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(b, o, ni * 2), gl.STATIC_DRAW); gl.bindVertexArray(null); A[n.slice(k.length + 1)] = { ...d, t, vao, ni, P: toParams(d.s) }; })); for (const [n, d] of Object.entries(m)) if (d.v) A[n.slice(k.length + 1)] = { ...A[d.v.slice(k.length + 1)], P: toParams(d.s), r: 0 }; return A;
  }
  resize(w, h) { const d = Math.min(window.devicePixelRatio || 1, (this.low ? 1920 : 2560) / w) * this.q; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); }
  setStage(A) { this.A = A; const L = this.look = LOOK[A.key] || LOOK.lab; for (const n of ['bg_' + A.key, 'stage_' + A.key, ...(SPIN[A.key] ? ['spin_' + A.key] : [])]) if (!(n in this.tex)) { this.tex[n] = null; this.image('art/' + n + '.webp?v=16').then(t => this.tex[n] = t).catch(() => {}); } }
  setFighters(F, on) { this.F = on ? F.map(f => ({ f, cur: new Float32Array(NP), vis: new Float32Array(NP), tmp: new Float32Array(NP), snap: new Float32Array(NP), tgt: new Float32Array(NP), key: '', t: 1, d: .1, rot: 0, rot0: 0, B: new Float32Array(104), lx: 0, ly: 0, ox: 0, oy: 0, px: f.x, py: f.y, dog: null, gh: [] })) : []; }
  update(o, G, dt) {
    const f = o.f, A = this.CH[f.c.k]; if (!A || f.act === 'dead') { o.key = ''; o.show = null; return; } const stop = G.hitstop > 0 || G.state === 'paused', step = stop ? 0 : dt * (G.slow || 1); if (o.last === 'ledge' && f.ground === 'main') { o.cl = 0; o.cx = o.x; o.cy = o.y; } if (o.cl != null && ((o.cl += step) > .24 || !(f.act === 'idle' || f.act === 'run'))) o.cl = null; const w = o.cl != null ? { a: o.cl < .1 ? pick(A, 'jump1', 'jump') : pick(A, 'jump0', 'roll0'), key: 'climb' + (o.cl < .1 ? 0 : 1), d: .08, rot: o.cl < .1 ? 8 : 0 } : choose(f, G, A, o, step), S = f.c.scale, D = A[w.a] || A[pick(A, 'idle0')], E = w.b && A[w.b];
    if (E) { o.tmp.set(E.P); if (w.sw) swapLegs(o.tmp); mixParams(o.tgt, D.P, o.tmp, w.u); } else o.tgt.set(D.P);
    if (w.breathe) { const b = Math.sin(G.t * 3.4 + f.side * 2); o.tgt[3] *= 1 + .026 * b; o.tgt[2] += .014 * Math.sin(G.t * 1.7 + f.side); o.tgt[4] += .045 * Math.sin(G.t * 3.4 + f.side * 2 - .9); o.tgt[1] += 2.2 * b * -.5; for (const i of [6, 10]) o.tgt[i] += .055 * Math.sin(G.t * 3.4 + f.side * 2 - .7); for (const i of [8, 12]) o.tgt[i] += .1 * Math.sin(G.t * 3.4 + f.side * 2 - 1.1); }
    if (w.key !== o.key) { if (w.hit && f.act === 'atk' && w.d <= .046) o.swing = 1; if (o.key === '') { o.cur.set(o.tgt); o.rot = w.rot || 0; } else if (w.hit && f.act === 'atk' && w.d <= .032 && !SM.test(f.mvName)) o.smear = o.show; o.snap.set(o.cur); o.rot0 = o.rot; o.old = o.show; o.key = w.key; o.t = 0; o.d = Math.max(.001, w.d); if (Math.hypot(f.x - o.px, f.y - o.py) > 90 && f.act !== 'respawn' && o.last !== 'respawn' && o.last !== 'dead') { o.ox = o.px - f.x + o.ox; o.oy = o.py - f.y + o.oy; } }
    o.last = f.act; o.px = f.x; o.py = f.y; o.t += (stop ? dt * .6 : dt * (G.slow || 1)) / o.d; const u = Math.min(1, o.t), e = w.hit ? back(u) : smooth(u); mixParams(o.cur, o.snap, o.tgt, e); o.rot = o.rot0 + ((w.rot || 0) - o.rot0) * smooth(u);
    if (w.hit && o.t > 1) { const m = 1 - Math.exp(-(o.t - 1) * o.d * 5); o.cur[2] += .035 * m; for (const i of [6, 8, 10, 12]) o.cur[i] += .03 * m; } // moving hold: a pose never freezes completely
    const nw = E && w.u > .5 ? w.b : D === A[w.a] ? w.a : pick(A, 'idle0'), V = o.vis; V.set(o.cur); if (E && w.sw && nw === w.b) swapLegs(V);
    // while one action turns into the next, show the drawing that already looks like the current skeleton
    const lit = /^(h2|h3|light|sup0|sup1|sup2|jump)$/.test(o.old); if (u >= 1 || !A[o.old] || o.old === nw || A[nw].r || (lit && u > .1) || (o.sw2 && o.key === o.sw2) || strain(V, A[nw].P) < strain(V, A[o.old].P) * 1.15) { o.show = nw; o.sw2 = o.key; } else o.show = o.old; const Q = A[o.show]; if (!Q.r) tame(V, Q.P);
    const dg = (E && w.u > .5 ? E : D).d; if (dg) { if (!o.dog) o.dog = [...dg]; const k = 1 - Math.exp(-22 * dt); o.dog[0] += (dg[0] - o.dog[0]) * k; o.dog[1] += (dg[1] - o.dog[1]) * k; }
    { const air = f.ground == null, h = Math.min(dt, 1 / 30) * (stop ? .25 : 1); o.rs ??= 0; o.rv ??= 0; o.ss ??= 0; o.sv ??= 0;
      if (o.wasAir && !air && f.act !== 'ledge') { const k = clamp((o.wasV || 0) / 1500, .25, 1.15); o.ss = .20 * k; o.sv = 0; o.rv += 5.5 * k; if (k > .8) this.onLand?.(f, k); } else if (!o.wasAir && air && f.vy < -300) { o.ss = -.17; o.rv -= 4; }
      if (f.jT !== o.jT0) { o.jT0 = f.jT; if (f.jg === 0 && f.vy < 0) { o.pir = 0; o.ss = -.12; this.onSwirl?.(f); } else if (f.jg === 1) this.onJump?.(f); }
      if (f.act === 'stun' && o.wasAct !== 'stun' || f.act === 'stun' && f.at < o.wasAt) { o.rv += (f.hitG === false ? 5 : -9); o.ss = .1; }
      if (f.act === 'atk' && w.hit && o.key !== o.sk) { o.sk = o.key; if (/^(h2|h3|light|sup2)$/.test(w.a) && w.d <= .046) { o.rv += 7; o.arm = .09; } else if (/^(h1|sup0)$/.test(w.a)) o.rv -= 5; }
      if ((o.wasAct === 'run') && f.act === 'idle') o.rv -= 7;
      o.wasAir = air; o.wasV = f.vy; o.wasAct = f.act; o.wasAt = f.at; o.rv += (-o.rs * 420 - o.rv * 17) * h; o.rs = clamp(o.rs + o.rv * h, -.34, .34); o.arm = Math.max(0, (o.arm || 0) - (stop ? dt * .3 : dt));
      const q = o.rs, up = f.act === 'down' || f.act === 'ledge' || w.spin ? 0 : 1; V[2] += q * .55 * up; V[4] += q * .9 * up; for (const i of [6, 10]) V[i] += q * 1.25 * up; for (const i of [8, 12]) V[i] += q * 1.7 * up;
      if (o.arm > 0 && !Q.r) { const s = Q.s, a = s[5][0] > s[8][0] ? 2 : 4, m = 1 + .34 * smooth(o.arm / .09); V[3 + a * 2] *= m; V[5 + a * 2] *= m; } }   // the striking arm is drawn longer for two drawings
    const P = toPoints(V); bones(o.B, Q, Q.r ? Q.s : P, o.dog); if (G.proj.some(p => p.k === 'dog' && p.f === f)) o.B.fill(0, 96, 104); if (Q.r) { const s = Q.s; for (let i = 0; i < 17; i++) { PT[i][0] = s[i][0]; PT[i][1] = s[i][1]; } }
    // position: world, tremble when hit, hand on the ledge, soft landing after a jump cut
    const dec = Math.exp(-16 * dt); o.ox *= dec; o.oy *= dec; let x = f.x + o.ox, y = f.y + o.oy; const cz = Math.min(1, G.cam.z || 1); if (G.hitstop > 0 && f.act === 'stun') { o.jit = -(o.jit || 1); const m = o.jit * (3 + 9 * Math.min(1, G.hitstop / (G.hs0 || .1))) / cz; if (f.hitG === false) y += m; else x += m; }
    let mir = 1; if (w.hang) { // the hand holds the corner of the deck and the body hangs outside
      const m = G.arena.main, h = P[5][1] < P[8][1] ? P[5] : P[8]; mir = h[0] < P[0][0] ? -1 : 1; const d = S * f.face * mir, tx = (f.ledge < 0 ? m.x0 - 58 : m.x1 + 58) - h[0] * d, ty = m.y + 2 - h[1] * S, k = smooth(Math.min(1, f.at / .1)); x = mix(x, tx, k); y = mix(y, ty + Math.sin(G.t * 2.2) * 2.5 * k, k); }
    if (o.cl != null) { const q = o.cl / .24; x = mix(o.cx, x, smooth(clamp((q - .3) / .7, 0, 1))); y = mix(o.cy, f.y, 1 - (1 - Math.min(1, q / .62)) ** 2) - 16 * Math.sin(PI * clamp((q - .35) / .65, 0, 1)); o.ox = o.oy = 0; }
    if (w.bob != null) y -= 17 * Math.exp(-(((w.bob - .85) / .15) ** 2)) + 6 * Math.exp(-(((w.bob - .32) / .12) ** 2)); o.x = x; o.y = y;
    let rot = (o.rot * PI / 180) * f.face; if (w.fly) { const a = clamp(f.vx * f.face / 1400, -1, 1); rot += f.face * -.16 * a; } if (w.spin) rot += f.rollDir * smooth(clamp((f.at - .05) / .2, 0, 1)) * 2 * PI; if (f.act === 'run') rot += f.face * (.04 + .07 * clamp(Math.abs(f.vx) / f.c.run, 0, 1) * (1 + .8 * Math.max(0, 1 - f.at / .18)));
    { if (o.pf == null) o.pf = f.face; if (o.pf !== f.face) { o.tu = f.act === 'run' || f.act === 'idle' || f.act === 'air' ? 0 : 1; o.pf = f.face; } o.tu = Math.min(1, (o.tu ?? 1) + dt / .085); let c = Math.cos((1 - o.tu) * PI); if (Math.abs(c) < .45) c = c < 0 ? -.45 : .45; o.tw = c;
      if (o.pir != null) { o.pir += (stop ? 0 : dt) / .34; if (o.pir >= 1 || f.act !== 'air') o.pir = null; else { c = Math.cos(smooth(o.pir) * 4 * PI); if (Math.abs(c) < .5) c = c < 0 ? -.5 : .5; o.tw = c; } } }
    const sx = S * f.face * mir * (.55 + .45 * (f.sx || 1) + (o.sq || 0)) * o.tw, sy = S * (.55 + .45 * (f.sy || 1) - (o.sq || 0) * .9), c = Math.cos(rot), s = Math.sin(rot), hy = -f.c.h * .5; o.M = [c * sx, -s * sy, s * sx, c * sy]; o.T = [x - (-s * hy), y + hy - c * hy]; if (!rot) o.T = [x, y];
    { let q = 0; const v = Math.abs(f.vy); if (f.act === 'atk' && w.hit && !stop) { const h = /^(h1|sup0|jump0|roll0)$/.test(w.a); q = h ? .055 * Math.min(1, o.t) : .075 * Math.max(0, 1 - o.t * .35); } else if (f.act === 'stun') q = (f.hitG === false ? -.06 : .07) * Math.max(0, 1 - f.at / .16); else if (f.ground == null && f.act === 'air') q = -.055 * clamp((v - 500) / 900, 0, 1); else if (f.act === 'run') q = .05 * Math.sin((st0(o) % 1) * 4 * PI); const h = Math.min(dt, 1 / 30) * (stop ? .3 : 1) / 2; for (let i = 0; i < 2; i++) { o.sv += ((q - o.ss) * 900 - o.sv * 26) * h; o.ss += o.sv * h; } o.sq = clamp(o.ss, -.2, .24); }
    // clouds left by the feet: a rising column after a jump, small ones while running
    if (this.onPuff && !stop) { const e = f.ground == null && f.vy < -260 && (f.act === 'air' || /^(rise|lift|uph)$/.test(f.mvName) && f.act === 'atk'); if (e) { const X = f.x, Y = f.y - 10; if (o.tx == null) { o.tx = X; o.ty = Y; o.th = 0; o.tn = 0; } let d = Math.hypot(X - o.tx, Y - o.ty); while (d > 15) { const k = 15 / d; o.tx += (X - o.tx) * k; o.ty += (Y - o.ty) * k; o.th += .62; o.tn++; this.onPuff(o.tx + Math.sin(o.th) * 15, o.ty, Math.max(4.5, 11 - o.tn * .28), 0, 10, .34 + .012 * Math.min(20, o.tn)); d = Math.hypot(X - o.tx, Y - o.ty); } } else o.tx = null;
      if (f.act === 'run' && w.step !== o.st1 && Math.abs(f.vx) > 260) { o.st1 = w.step; this.onPuff(f.x - f.face * 40, f.y - 9, 12, -f.face * 130, -45, .4); this.onPuff(f.x - f.face * 58, f.y - 7, 7, -f.face * 210, -25, .32); }
      if (f.act === 'idle' && f.ground != null && Math.abs(f.vx) > 200 && (o.pt = (o.pt || 0) - dt) <= 0) { o.pt = .03; const s = Math.sign(f.vx); this.onPuff(f.x + s * 46, f.y - 6, 9, s * 170, -60, .34); } }
    // 24 drawings a second: the body changes like a film while its place on screen stays perfectly smooth
    o.hc = (o.hc || 0) + dt; if (!o.hold || o.key !== o.hk || o.hc >= 1 / 24 || w.spin || w.hang || o.cl != null) { o.hc = o.hc > 1 / 12 || o.key !== o.hk ? 0 : o.hc % (1 / 24); o.hk = o.key; o.hold = { B: o.B.slice(), M: o.M, D: [o.T[0] - x, o.T[1] - y], show: o.show }; } else { o.B.set(o.hold.B); o.M = o.hold.M; o.T = [x + o.hold.D[0], y + o.hold.D[1]]; o.show = o.hold.show; }
    // the swing mark follows the hand or foot that really strikes
    if (o.swing && w.hit) { o.swing = 0; const n = f.mvName, c = f.c.k; if ((n === 'uph' && c !== 'meccanico' && c !== 'emmanuel') || n === 'rise' || n === 'lift' || n === 'spike' || (n === 'air' && c !== 'analista') || (n === 'sweep' && (c === 'nigo' || c === 'emmanuel' || c === 'riccio'))) { const N = 12, T = [5, 8, 12, 16], tr = T.map(() => []); for (let i = 0; i <= N; i++) { mixParams(o.tmp, o.snap, o.tgt, i / N); const q = toPoints(o.tmp); T.forEach((j, k) => tr[k].push([q[j][0] * S * f.face, q[j][1] * S])); } const L = tr.map(p => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0)), b = L.indexOf(Math.max(...L)); if (L[b] > 120) this.onSwing?.(f, tr[b], L[b]); } }
    // smear: the frame in which a big blow starts also shows the poses in between, as on a drawn in-between
    if (o.smear) { const k0 = LIT.test(o.smear) ? pick(A, 'h1') : o.smear, D0 = A[k0]; if (!D0.r) for (let i = 0; i < 3; i++) { mixParams(o.tmp, o.snap, o.tgt, .15 + i * .24); tame(o.tmp, D0.P); const B = new Float32Array(104); bones(B, D0, toPoints(o.tmp), o.dog); if (G.proj.some(p => p.k === 'dog' && p.f === f)) B.fill(0, 96, 104); o.gh.push({ a: .3 + i * .16, show: k0, B, M: o.M, T: o.T, lag: [0, 0] }); } o.smear = null; }
    // hair, coat, pendants: everything far from the bones follows late
    const wx = x, wy = y + P[1][1] * S; if (Math.abs(wx - o.lx) > 400 || Math.abs(wy - o.ly) > 400) { o.lx = wx; o.ly = wy; o.lvx = o.lvy = 0; } { const h = Math.min(dt, 1 / 30) / 2; o.lvx ??= 0; o.lvy ??= 0; for (let i = 0; i < 2; i++) { o.lvx += ((wx - o.lx) * 340 - o.lvx * 20) * h; o.lvy += ((wy - o.ly) * 340 - o.lvy * 20) * h; o.lx += o.lvx * h; o.ly += o.lvy * h; } } o.lag = [clamp((o.lx - wx) / S * f.face * .95, -46, 46), clamp((o.ly - wy) / S * .95, -36, 36)];
    // after-images on dashes, rolls and hard launches
    const fast = f.act === 'roll' || (f.act === 'stun' && f.launch > 900 && f.tumble) || (f.act === 'atk' && (f.mvName === 'super' || f.mvName === 'rise' || f.mvName === 'spike') && Math.hypot(f.vx, f.vy) > 500); for (const g of o.gh) g.a -= dt * 4.2; o.gh = o.gh.filter(g => g.a > 0); if (fast && !stop && (o.gt = (o.gt || 0) - dt) <= 0) { o.gt = .035; o.gh.push({ a: .62, show: o.show, B: o.B.slice(), M: o.M, T: o.T, lag: o.lag }); }
  }
  mesh(o, k, col, a, sh, amb) { const gl = this.gl, u = this.pm.u, A = this.CH[o.k][k.show]; if (!A) return; gl.bindVertexArray(A.vao); gl.bindTexture(gl.TEXTURE_2D, A.t.t); gl.uniform4fv(u.uB, k.B); gl.uniform4fv(u.uM, k.M); gl.uniform2fv(u.uT, k.T); gl.uniform2f(u.uSz, A.w, A.h); gl.uniform2f(u.uAx, A.ax, A.ay); gl.uniform2fv(u.uLag, k.lag); gl.uniform4fv(u.uTint, col); gl.uniform1f(u.uA, a); gl.uniform1f(u.uSh, sh); const s = o.f.face * -1; gl.uniform2f(u.uPx, s * -3.2 / A.w, -3.2 / A.h); gl.drawElements(gl.TRIANGLES, A.ni, gl.UNSIGNED_SHORT, 0); }
  render(G, dt, W, H) {
    if (this.lost) return; const gl = this.gl, c = G.cam, vw = (W + 2 * G.ox) / 2, vh = (H + 2 * G.oy) / 2, L = this.look, dim = G.state === 'super' ? .8 : G.dim || 0; for (const o of this.F) { o.k = o.f.c.k; this.update(o, G, dt); }
    gl.viewport(0, 0, this.cv.width, this.cv.height); gl.bindVertexArray(this.quad); const bd = this.tex['bg_' + this.A.key];
    if (bd) { // far layer: moves less than the stage
      gl.useProgram(this.pb.p); const u = this.pb.u, z = 1.1 + (c.z - 1) * .22, ar = vw / vh, ia = bd.w / bd.h; let uw = 1 / z, uh = uw * ia / ar; if (uh > 1 / 1.04) { uh = 1 / 1.04; uw = uh * ar / ia; } const x = clamp(.5 + (c.x - 800) / 1600 * .16 - uw / 2, 0, 1 - uw), y = clamp(.47 + (c.y - 450) / 900 * .12 - uh / 2, 0, 1 - uh);
      gl.uniform4f(u.uR, -1, 1, 2, -2); gl.uniform4f(u.uUV, x, y, uw, uh); gl.uniform1f(u.t, G.t % 1000); gl.uniform1f(u.dim, dim); gl.uniform1f(u.bg, L.bg); gl.uniform3fv(u.haze, L.haze); gl.uniform3fv(u.sun, L.sun); gl.uniform4fv(u.gear, L.gear || new Float32Array(16)); gl.bindTexture(gl.TEXTURE_2D, bd.t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else { gl.clearColor(.16, .11, .10, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    const shx = G.shx || 0, shy = G.shy || 0, sx = c.z / vw, sy = c.z / vh, st = this.tex['stage_' + this.A.key]; if (st) { gl.useProgram(this.pl.p); const R = this.A.art || [-100, 100, 1800, 1100], u = this.pl.u; gl.uniform4f(u.uR, (R[0] - c.x) * sx - shx / vw, -(R[1] - c.y) * sy + shy / vh, R[2] * sx, -R[3] * sy); gl.uniform4f(u.uUV, 0, 0, 1, 1); const d = 1 - dim * .42; gl.uniform4f(u.uT, d, d, d, 1); gl.bindTexture(gl.TEXTURE_2D, st.t); gl.uniform1f(u.uRot, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const sp = this.tex['spin_' + this.A.key]; if (sp) { gl.bindTexture(gl.TEXTURE_2D, sp.t); for (const [x, y, r, v] of SPIN[this.A.key]) { gl.uniform4f(u.uR, (x - r - c.x) * sx - shx / vw, -(y - r - c.y) * sy + shy / vh, 2 * r * sx, -2 * r * sy); gl.uniform1f(u.uRot, (G.t * v) % 6.2832 || .001); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } } }
    gl.useProgram(this.pm.p); const u = this.pm.u; gl.uniform4f(u.uC, c.x, c.y, sx, sy); gl.uniform2f(u.uV, -shx / vw, shy / vh); gl.uniform3fv(u.uAmb, L.amb); gl.uniform3fv(u.uRim, L.rim); gl.uniform3fv(u.uLow, L.low); gl.uniform1f(u.uTm, G.t % 1000); gl.uniform1f(u.uGlow, .12);
    const Z = this.F.filter(o => o.show).sort((a, b) => (a.f.act === 'atk') - (b.f.act === 'atk'));
    for (const o of Z) { const f = o.f, a = G.arena; let y = null; if (f.act !== 'ledge') for (const q of [a.main, ...a.plats]) if (o.x > q.x0 - 10 && o.x < q.x1 + 10 && q.y >= f.y - 3 && (y == null || q.y < y)) y = q.y; if (y == null) continue; const h = Math.max(0, y - o.y), k = 1 / (1 + h / 260); this.mesh(o, { show: o.show, B: o.B, M: o.M.map(v => v * (.75 + .25 * k)), T: [o.x + h * .22, y], lag: o.lag }, [0, 0, 0, 0], 1, .42 * k); }
    for (const o of Z) { const f = o.f, tc = f.teamRgb ??= [1, 3, 5].map(i => parseInt(f.c.col.slice(i, i + 2), 16) / 255); for (const g of o.gh) this.mesh(o, g, [...tc, .85], g.a * .6, 0); const blink = f.inv > 0 && f.act !== 'roll' && f.act !== 'ledge' && Math.floor(G.t * 20) % 2; o.fl = f.flash > .03 ? (o.fl || 0) + dt : 0; const hot = f.meter >= 100 ? .9 + .5 * Math.sin(G.t * 8) : 0; if (hot) gl.uniform3fv(u.uRim, tc.map((v, i) => L.rim[i] * .3 + v * hot * 1.5)); this.mesh(o, o, o.fl && o.fl < .035 ? [1, .97, .9, .4] : [0, 0, 0, 0], blink ? .72 : 1, 0); if (hot) gl.uniform3fv(u.uRim, L.rim); }
    gl.bindVertexArray(null);
  }
}
