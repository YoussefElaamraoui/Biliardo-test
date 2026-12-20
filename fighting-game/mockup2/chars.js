// Chibi fighters drawn as SVG (viewBox 0 0 300 420, feet on y≈402).
// Style: thick dark outline, 2-tone cel shading, big heads (~1/3 of height), big hands and boots.
export const INK = '#1c1424';
const o = (fill, d, w = 5) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const f = (fill, d, op = 1) => `<path d="${d}" fill="${fill}" opacity="${op}"/>`;
const ln = (d, w = 4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const circ = (cx, cy, r, fill, w = 5) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`;

// head + face. cx,cy = face centre. s = scale.
function head({ cx = 150, cy = 128, s = 1, skin, shade, eye = '#4a2e1a', mood = 'grin', glasses = null, jaw = 1, earR = true }) {
  const X = v => cx + v * s, Y = v => cy + v * s;
  const W = 56 * jaw;
  let g = '';
  if (earR) g += circ(X(-W - 2), Y(10), 12 * s, skin, 4) + circ(X(W + 2), Y(10), 12 * s, skin, 4);
  g += o(skin, `M${X(-W)} ${Y(-28)} Q${X(-W - 2)} ${Y(-80)} ${X(0)} ${Y(-82)} Q${X(W + 2)} ${Y(-80)} ${X(W)} ${Y(-28)} L${X(W - 4)} ${Y(26)} Q${X(W * 0.62)} ${Y(62)} ${X(0)} ${Y(64)} Q${X(-W * 0.62)} ${Y(62)} ${X(-W + 4)} ${Y(26)}Z`);
  g += f(shade, `M${X(W * 0.35)} ${Y(-80)} Q${X(W + 2)} ${Y(-78)} ${X(W)} ${Y(-28)} L${X(W - 4)} ${Y(26)} Q${X(W * 0.62)} ${Y(62)} ${X(0)} ${Y(64)} Q${X(W * 0.55)} ${Y(30)} ${X(W * 0.35)} ${Y(-80)}Z`, 0.55);
  // eyes
  const eyeAt = (ex, side) => {
    const sq = mood === 'angry' ? 6 : mood === 'focus' ? 2 : 0;
    let e = o('#fff', `M${X(ex - 15)} ${Y(4 + sq)} Q${X(ex)} ${Y(-10 + sq)} ${X(ex + 15)} ${Y(2 + sq + (side * sq))} Q${X(ex + 14)} ${Y(20)} ${X(ex)} ${Y(22)} Q${X(ex - 14)} ${Y(20)} ${X(ex - 15)} ${Y(4 + sq)}Z`, 3.5);
    e += `<ellipse cx="${X(ex + side * -2)}" cy="${Y(10)}" rx="${8 * s}" ry="${10 * s}" fill="${eye}"/><ellipse cx="${X(ex + side * -2)}" cy="${Y(11)}" rx="${4 * s}" ry="${5 * s}" fill="${INK}"/><circle cx="${X(ex - 4)}" cy="${Y(6)}" r="${3.2 * s}" fill="#fff"/>`;
    e += ln(`M${X(ex - 16)} ${Y(4 + sq)} Q${X(ex)} ${Y(-11 + sq)} ${X(ex + 16)} ${Y(1 + sq)}`, 5.5 * s);
    return e;
  };
  g += eyeAt(-22, -1) + eyeAt(22, 1);
  // brows
  const bA = mood === 'calm' ? 2 : 10;
  g += o('#2a1a12', `M${X(-38)} ${Y(-14)} Q${X(-24)} ${Y(-22)} ${X(-8)} ${Y(-16 + bA)} L${X(-9)} ${Y(-8 + bA)} Q${X(-24)} ${Y(-12)} ${X(-38)} ${Y(-6)}Z`, 3);
  g += o('#2a1a12', `M${X(38)} ${Y(-14)} Q${X(24)} ${Y(-22)} ${X(8)} ${Y(-16 + bA)} L${X(9)} ${Y(-8 + bA)} Q${X(24)} ${Y(-12)} ${X(38)} ${Y(-6)}Z`, 3);
  // nose
  g += ln(`M${X(2)} ${Y(22)} Q${X(8)} ${Y(30)} ${X(0)} ${Y(32)}`, 3.5 * s);
  // mouth
  if (mood === 'grin' || mood === 'focus') g += o('#7a2030', `M${X(-18)} ${Y(42)} Q${X(2)} ${Y(50)} ${X(22)} ${Y(38)} Q${X(18)} ${Y(54)} ${X(2)} ${Y(55)} Q${X(-12)} ${Y(53)} ${X(-18)} ${Y(42)}Z`, 3.5) + f('#fff', `M${X(-14)} ${Y(43)} Q${X(2)} ${Y(49)} ${X(19)} ${Y(40)} L${X(18)} ${Y(45)} Q${X(2)} ${Y(52)} ${X(-13)} ${Y(46)}Z`);
  else if (mood === 'angry') g += o('#7a2030', `M${X(-20)} ${Y(40)} Q${X(0)} ${Y(34)} ${X(20)} ${Y(40)} Q${X(16)} ${Y(56)} ${X(0)} ${Y(56)} Q${X(-16)} ${Y(56)} ${X(-20)} ${Y(40)}Z`, 3.5) + f('#fff', `M${X(-17)} ${Y(40)} Q${X(0)} ${Y(35)} ${X(17)} ${Y(40)} L${X(16)} ${Y(45)} L${X(-16)} ${Y(45)}Z`);
  else g += ln(`M${X(-14)} ${Y(44)} Q${X(2)} ${Y(50)} ${X(16)} ${Y(42)}`, 4.5 * s);
  if (glasses) {
    g += `<g fill="${glasses}" fill-opacity=".18" stroke="${INK}" stroke-width="${5 * s}"><rect x="${X(-42)}" y="${Y(-6)}" width="${36 * s}" height="${30 * s}" rx="${8 * s}"/><rect x="${X(6)}" y="${Y(-6)}" width="${36 * s}" height="${30 * s}" rx="${8 * s}"/></g>`;
    g += ln(`M${X(-6)} ${Y(4)} L${X(6)} ${Y(4)}`, 4 * s) + `<rect x="${X(-43)}" y="${Y(-7)}" width="${38 * s}" height="${32 * s}" rx="${9 * s}" fill="none" stroke="${glasses}" stroke-width="${2.5 * s}"/><rect x="${X(5)}" y="${Y(-7)}" width="${38 * s}" height="${32 * s}" rx="${9 * s}" fill="none" stroke="${glasses}" stroke-width="${2.5 * s}"/>`;
  }
  return g;
}
const boot = (x, y, w, c, sole = '#f3ece0', flip = 1) => o(c, `M${x - w * 0.45} ${y - 34} L${x + w * 0.35} ${y - 34} L${x + w * 0.4} ${y - 14} Q${x + w * 0.75 * flip} ${y - 12} ${x + w * 0.8 * flip} ${y} L${x - w * 0.55} ${y} Q${x - w * 0.6} ${y - 14} ${x - w * 0.45} ${y - 34}Z`) + o(sole, `M${x - w * 0.58} ${y - 2} L${x + w * 0.82 * flip} ${y - 2} L${x + w * 0.8 * flip} ${y + 6} L${x - w * 0.56} ${y + 6}Z`, 4);
const fist = (x, y, r, c, cuff) => (cuff ? o(cuff, `M${x - r * 0.8} ${y + r * 0.2} L${x + r * 0.8} ${y + r * 0.2} L${x + r * 0.7} ${y + r * 1.05} L${x - r * 0.7} ${y + r * 1.05}Z`, 4) : '') + o(c, `M${x - r} ${y - r * 0.5} Q${x - r} ${y - r * 1.05} ${x} ${y - r * 1.05} Q${x + r} ${y - r * 1.05} ${x + r} ${y - r * 0.4} L${x + r * 0.95} ${y + r * 0.45} Q${x} ${y + r * 0.8} ${x - r * 0.95} ${y + r * 0.45}Z`) + ln(`M${x - r * 0.6} ${y - r * 0.35} L${x + r * 0.6} ${y - r * 0.35}`, 3);

export const CHARS = [
// ---------------------------------------------------------------- YOUSSEF
{ key: 'youssef', name: 'YOUSSEF', title: 'Il Campione delle Due Ruote', col: '#e0323c', role: 'Tuttofare · combo veloci',
  traits: ['Sciarpa rossa lunghissima che sventola', 'Guanti da ciclista e bracciale HPC luminoso', 'Ruota di bici come scudo-boomerang'],
  special: 'Sprint HPC: carica in bici attraverso l’arena lasciando una scia di circuiti',
  svg: () => {
    const skin = '#d9a076', sh = '#b37a52';
    let g = '';
    g += o('#c22030', 'M98 196 Q40 210 18 262 Q44 250 60 262 Q50 236 104 222Z'); // scarf tail
    g += o('#e0323c', 'M104 214 Q70 236 40 300 Q70 286 84 300 Q88 260 120 232Z');
    g += circ(70, 300, 42, '#2a2a34', 6) + circ(70, 300, 30, 'none', 3) + ln('M70 270 V330 M40 300 H100 M49 279 L91 321 M91 279 L49 321', 2.5, '#9aa0b4') + circ(70, 300, 8, '#e0323c', 3); // wheel shield
    g += boot(122, 402, 44, '#e0323c') + boot(182, 402, 44, '#e0323c');
    g += ln('M108 380 h28 M168 380 h28', 4, '#fff');
    g += o('#2b2f3a', 'M112 318 L104 372 L140 372 L150 336 L160 372 L196 372 L190 318Z');
    g += o('#c9ccd6', 'M108 316 Q150 304 194 316 L198 346 L166 352 L150 330 L134 352 L102 346Z');
    g += f('#a6a9b6', 'M150 312 Q176 308 194 316 L198 346 L166 352 L150 330Z');
    g += o('#1f2230', 'M108 214 Q150 198 194 214 L198 320 Q150 330 104 320Z');
    g += f('#14161f', 'M150 204 Q180 204 194 214 L198 320 Q172 326 152 326Z');
    g += ln('M126 240 L150 262 L176 240 M150 262 V312', 3, '#e0323c');
    g += o('#7a4a26', 'M104 300 Q150 312 198 300 L198 314 Q150 326 104 314Z', 4) + o('#e8b84a', 'M140 300 h22 v16 h-22z', 3.5);
    g += o(skin, 'M106 222 Q84 238 82 266 L102 270 Q106 248 120 236Z');
    g += o(skin, 'M194 222 Q224 228 236 250 L218 262 Q206 246 186 240Z');
    g += fist(92, 280, 22, '#26283a', '#e0323c');
    g += fist(232, 254, 24, '#26283a', '#e0323c') + ln('M216 262 h10 v10 h10 M222 252 v-8 h12', 3, '#5ff2ff') + `<circle cx="244" cy="248" r="4" fill="#5ff2ff"/>`;
    g += o('#e0323c', 'M100 200 Q150 230 202 200 Q208 216 196 226 Q150 246 106 226 Q94 216 100 200Z'); // scarf
    g += f('#b81e2c', 'M150 222 Q178 220 202 204 Q208 216 196 226 Q170 238 150 238Z');
    g += head({ skin, shade: sh, eye: '#3a2412', mood: 'grin' });
    // curly dark hair
    g += o('#20160f', 'M92 104 Q86 60 112 48 Q118 30 142 36 Q156 22 176 34 Q200 30 206 54 Q224 66 212 96 Q208 112 200 118 Q200 92 186 84 Q174 98 154 88 Q138 100 118 90 Q106 100 104 122 Q94 118 92 104Z');
    g += ln('M120 56 q8 -8 16 0 M156 50 q8 -8 16 0 M184 64 q8 -4 12 4', 3, '#4a3426');
    return g;
  } },
// ---------------------------------------------------------------- MATTY
{ key: 'matty', name: 'MATTY', title: 'Il Mago del Codice', col: '#2f6fe0', role: 'Distanza · trappole',
  traits: ['Occhiali squadrati e cappotto blu con bordi oro', 'Libro-terminale che proietta codice', 'La Cinghia: cintura di cuoio che afferra e stringe'],
  special: 'Ciclo Infinito: il codice evocato forma una gabbia che immobilizza',
  svg: () => {
    const skin = '#f2c7a2', sh = '#d79f7c';
    let g = '';
    g += o('#1e4fb0', 'M110 226 L80 392 Q118 404 150 396 L150 240Z'); // coat back flaps
    g += o('#2f6fe0', 'M190 226 L224 392 Q186 404 150 396 L150 240Z');
    g += boot(128, 402, 38, '#6a4022') + boot(176, 402, 38, '#6a4022');
    g += o('#263048', 'M122 320 L118 372 L142 372 L150 336 L158 372 L182 372 L178 320Z');
    g += o('#2f6fe0', 'M116 214 Q150 202 186 214 L192 330 Q150 338 110 330Z');
    g += f('#1e4fb0', 'M150 206 Q176 206 186 214 L192 330 Q170 334 152 334Z');
    g += o('#3b3f52', 'M136 212 L150 300 L164 212Z', 4);
    g += ln('M136 212 L120 330 M164 212 L180 330', 6, '#e8b84a');
    g += o('#7a4a26', 'M114 300 Q150 310 188 300 L188 312 Q150 322 114 312Z', 4) + o('#e8b84a', 'M142 298 h18 v16 h-18z', 3.5);
    // belt weapon (la cinghia) coiled in right hand
    g += ln('M210 262 Q262 240 254 200 Q246 168 214 186 Q192 200 220 214 Q246 226 240 252', 11, INK) + ln('M210 262 Q262 240 254 200 Q246 168 214 186 Q192 200 220 214 Q246 226 240 252', 6, '#8a5328');
    g += o('#e8b84a', 'M236 248 h14 v14 h-14z', 3);
    g += o('#2f6fe0', 'M186 220 Q212 232 214 256 L196 262 Q192 244 180 238Z');
    g += fist(206, 268, 16, skin, '#e8b84a');
    // floating code book
    g += o('#2f6fe0', 'M112 222 Q88 240 78 262 L94 270 Q104 250 122 240Z');
    g += `<g><path d="M30 244 L74 232 L80 282 L36 294Z" fill="#163a80" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M74 232 L118 240 L112 290 L80 282Z" fill="#163a80" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M40 252 L70 244 M42 262 L72 254 M44 272 L66 266 M84 246 L108 250 M84 256 L104 260 M84 266 L108 270" stroke="#7ff6ff" stroke-width="3.5"/></g>`;
    g += `<g fill="#7ff6ff" font-family="monospace" font-weight="900" font-size="16"><text x="40" y="214">{ }</text><text x="92" y="200">01</text><text x="60" y="186">&lt;/&gt;</text></g>`;
    g += fist(90, 276, 14, skin);
    g += o('#e8b84a', 'M112 206 Q150 224 190 206 L194 220 Q150 238 108 220Z', 4);
    g += head({ skin, shade: sh, eye: '#2f6fe0', mood: 'focus', glasses: '#2f6fe0', jaw: 0.94 });
    // neat brown hair with tuft
    g += o('#6a3f22', 'M96 104 Q90 56 128 44 Q150 36 176 44 Q212 56 206 104 Q200 84 186 76 Q168 84 146 78 Q124 84 108 80 Q100 90 96 104Z');
    g += o('#6a3f22', 'M150 44 Q156 18 178 22 Q166 30 166 44Z', 4);
    g += ln('M120 58 Q136 50 152 54 M164 56 Q180 56 192 66', 3, '#93613a');
    return g;
  } },
// ---------------------------------------------------------------- NIGO
{ key: 'nigo', name: 'NIGO', title: 'Il Colosso dei Tricipiti', col: '#7b4bd6', role: 'Pesante · prese e pugni',
  traits: ['Braccia enormi, corpo a botte, gambe corte', 'Gilet viola con simbolo Ψ della psicologia', 'Fascia sulla fronte e guanti senza dita'],
  special: 'Seduta di Tricipiti: afferra, “analizza” l’avversario e lo lancia fuori',
  svg: () => {
    const skin = '#e2a983', sh = '#c08460';
    let g = '';
    g += boot(116, 402, 50, '#4a3022') + boot(186, 402, 50, '#4a3022');
    g += o('#3a3446', 'M100 326 L98 370 L140 370 L150 344 L160 370 L204 370 L202 326Z');
    g += o(skin, 'M86 232 Q46 240 40 300 L74 312 Q76 270 104 262Z'); // huge arms
    g += f(sh, 'M60 286 Q64 256 92 248 L100 262 Q80 270 74 312Z', 0.6);
    g += o(skin, 'M214 232 Q262 230 272 196 L298 214 Q292 262 226 272Z');
    g += f(sh, 'M232 262 Q280 250 290 222 L298 214 Q292 262 226 272Z', 0.6);
    g += o('#f3ece0', 'M84 214 Q150 196 218 214 Q232 280 214 334 L88 334 Q70 280 84 214Z');
    g += o('#7b4bd6', 'M84 214 Q110 206 128 206 L126 334 L88 334 Q70 280 84 214Z M218 214 Q192 206 174 206 L176 334 L214 334 Q232 280 218 214Z');
    g += f('#5a32aa', 'M190 210 Q206 210 218 214 Q232 280 214 334 L196 334 Q210 270 190 210Z');
    g += `<text x="150" y="292" font-family="Georgia" font-size="54" font-weight="900" text-anchor="middle" fill="#7b4bd6" stroke="${INK}" stroke-width="4" paint-order="stroke">Ψ</text>`;
    g += o('#2a2030', 'M86 312 Q150 326 216 312 L216 330 Q150 344 86 330Z', 4) + o('#e8b84a', 'M138 312 h26 v20 h-26z', 3.5);
    g += fist(58, 316, 30, '#2a2030', skin) + fist(286, 200, 30, '#2a2030', skin);
    g += ln('M266 206 l-6 -8 M282 192 l-2 -10 M298 200 l6 -8', 4); // impact ticks
    g += head({ cy: 122, skin, shade: sh, eye: '#3a2412', mood: 'grin', jaw: 1.12 });
    g += o('#7b4bd6', 'M90 82 Q150 64 212 82 L210 98 Q150 82 92 98Z', 4) + o('#7b4bd6', 'M92 90 Q70 84 56 98 Q72 100 76 110Z', 4);
    g += o('#1d1612', 'M92 80 Q92 40 130 34 Q150 22 176 34 Q210 42 210 80 Q194 66 176 70 Q160 58 148 68 Q128 58 112 70 Q100 70 92 80Z');
    g += o('#1d1612', 'M98 150 Q100 182 150 190 Q200 182 202 150 Q196 172 174 174 Q150 160 126 174 Q104 172 98 150Z', 4); // short beard
    return g;
  } },
// ---------------------------------------------------------------- EMMANUEL
{ key: 'emmanuel', name: 'EMMANUEL', title: 'Lo Scienziato Nano', col: '#1fb59a', role: 'Supporto · zone e evocazioni',
  traits: ['Camice bianco con bordi verde acqua e occhialoni', 'Fiala di nano-robot luminosi', 'Il cane Sesia combatte al suo fianco'],
  special: 'Nano-sciame: una nuvola di nanobot che ripara lui e punzecchia gli avversari',
  svg: () => {
    const skin = '#a8714c', sh = '#86553a';
    let g = '';
    // Sesia the dog
    g += `<g transform="translate(206 300)">${o('#e0a35a', 'M10 70 Q0 40 24 30 L64 30 Q86 34 84 70 L74 98 L62 98 L60 76 L30 76 L28 98 L16 98Z')}${o('#e0a35a', 'M58 34 Q60 4 84 6 Q100 10 96 34 Q92 48 74 46Z')}${o('#7a4a26', 'M84 8 Q96 -6 100 14 Q94 22 88 18Z', 4)}${o('#7a4a26', 'M64 12 Q56 -2 52 18 Q58 24 64 20Z', 4)}<circle cx="80" cy="24" r="3.5" fill="${INK}"/><ellipse cx="96" cy="32" rx="5" ry="4" fill="${INK}"/>${ln('M86 38 q5 5 10 0', 3)}${o('#1fb59a', 'M60 44 Q78 52 92 42 L92 50 Q78 60 60 52Z', 3)}${ln('M12 46 Q-6 34 2 18', 7, INK)}${ln('M12 46 Q-6 34 2 18', 3, '#e0a35a')}</g>`;
    g += o('#f3f6f6', 'M108 222 L86 392 Q116 400 146 394 L150 240Z');
    g += o('#e4ecec', 'M192 222 L208 380 Q186 392 154 394 L150 240Z');
    g += boot(130, 402, 38, '#2a3a40') + boot(176, 402, 38, '#2a3a40');
    g += o('#2e4a58', 'M124 322 L120 372 L144 372 L150 340 L156 372 L180 372 L176 322Z');
    g += o('#1fb59a', 'M118 214 Q150 204 184 214 L188 326 Q150 334 114 326Z');
    g += f('#178c78', 'M150 206 Q174 206 184 214 L188 326 Q168 332 152 332Z');
    g += o('#f3f6f6', 'M114 214 L136 212 L130 330 L108 326Z M186 214 L164 212 L170 330 L192 326Z', 4);
    g += ln('M108 300 L92 392 M192 300 L208 380', 6, '#1fb59a');
    g += o('#f3f6f6', 'M118 222 Q92 236 86 262 L104 268 Q110 248 126 240Z');
    g += fist(94, 270, 15, '#2a3a40');
    g += o('#f3f6f6', 'M184 222 Q212 220 222 196 L240 206 Q232 240 192 246Z');
    g += fist(232, 196, 16, '#2a3a40');
    g += o('#d7fff4', 'M218 132 L244 132 L242 150 Q262 168 252 186 Q232 196 212 186 Q204 168 222 150Z', 4) + f('#3dffb8', 'M216 166 Q232 160 250 166 Q252 184 232 188 Q214 184 216 166Z', 0.85);
    g += `<g fill="#3dffb8" stroke="${INK}" stroke-width="2"><circle cx="230" cy="118" r="4"/><circle cx="252" cy="104" r="3"/><circle cx="214" cy="100" r="3.5"/><circle cx="262" cy="128" r="2.5"/></g>`;
    g += head({ skin, shade: sh, eye: '#2a1608', mood: 'grin', jaw: 0.98 });
    g += o('#140f0c', 'M96 96 Q92 52 132 42 Q150 36 170 42 Q208 52 204 96 Q196 78 176 74 Q150 66 124 74 Q104 78 96 96Z');
    g += o('#2a3a40', 'M94 82 Q150 64 206 82 L206 94 Q150 76 94 94Z', 4);
    g += circ(124, 78, 15, '#7ff6e0', 5) + circ(176, 78, 15, '#7ff6e0', 5) + ln('M118 72 l8 -4 M170 72 l8 -4', 3, '#fff');
    return g;
  } },
// ---------------------------------------------------------------- MARIO
{ key: 'mario', name: 'MARIO', title: 'Il Samurai della Stecca', col: '#c8202a', role: 'Boss · portata lunga',
  traits: ['Kabuto nero con cresta d’oro, baffi severi', 'Stecca da biliardo usata come katana', 'Ombrello sulla schiena: si apre per parare'],
  special: 'Ombrello dell’Addio: apre l’ombrello, ruota e taglia con la stecca',
  svg: () => {
    const skin = '#f4cfb0', sh = '#d9a988';
    let g = '';
    g += ln('M80 384 L214 84', 14, INK) + ln('M80 384 L214 84', 8, '#2a2a36'); // umbrella on back
    g += o('#c8202a', 'M196 96 Q226 66 252 92 Q236 100 232 126 Z');
    g += boot(124, 402, 42, '#1c1c24') + boot(180, 402, 42, '#1c1c24');
    g += o('#2a2a36', 'M112 312 Q104 350 100 374 L146 374 L150 340 L154 374 L200 374 Q196 350 190 312Z'); // hakama
    g += f('#1c1c24', 'M150 312 L190 312 Q196 350 200 374 L154 374Z');
    g += o('#c8202a', 'M106 214 Q150 200 196 214 L200 318 Q150 330 102 318Z');
    g += f('#9c1620', 'M150 204 Q180 204 196 214 L200 318 Q176 326 154 326Z');
    g += ln('M114 236 H188 M112 260 H190 M110 284 H192', 4);
    g += o('#e8b84a', 'M104 300 Q150 312 198 300 L198 312 Q150 324 104 312Z', 4);
    g += o('#1c1c24', 'M78 206 Q96 186 124 204 L118 246 Q88 248 78 206Z M224 206 Q206 186 178 204 L184 246 Q214 248 224 206Z');
    g += ln('M84 214 L118 220 M86 228 L116 232 M218 214 L184 220 M216 228 L186 232', 3, '#c8202a');
    // cue katana
    g += o('#f4e6c8', 'M88 300 L270 116 L280 124 L100 310Z') + ln('M232 154 L242 164 M252 134 L262 144', 6, '#2f6fe0') + o('#2f6fe0', 'M268 118 L280 106 L290 116 L278 128Z', 3);
    g += o('#1c1c24', 'M82 296 Q110 280 116 312 Q100 324 82 296Z', 4);
    g += fist(112, 280, 17, skin) + fist(150, 250, 16, skin);
    g += head({ cy: 132, skin, shade: sh, eye: '#2f4a8a', mood: 'angry', jaw: 1.02 });
    g += o('#3a2a20', 'M118 168 Q134 160 148 168 Q150 172 152 168 Q166 160 182 168 Q190 184 176 182 Q160 172 150 178 Q140 172 124 182 Q110 184 118 168Z', 3.5);
    // kabuto
    g += o('#1c1c24', 'M84 110 Q86 52 150 46 Q214 52 216 110 L222 120 Q150 98 78 120Z');
    g += f('#3a3a48', 'M102 72 Q118 56 146 54 Q118 70 110 98Z');
    g += o('#1c1c24', 'M74 116 Q60 140 70 166 L90 152 Q88 130 96 116Z M226 116 Q240 140 230 166 L210 152 Q212 130 204 116Z', 4);
    g += o('#e8b84a', 'M150 56 Q120 20 96 6 Q122 46 140 62Z M150 56 Q180 20 204 6 Q178 46 160 62Z');
    g += circ(150, 66, 11, '#c8202a', 4);
    return g;
  } },
// ---------------------------------------------------------------- BUCA NERA (new rival)
{ key: 'buca', name: 'BUCA NERA', title: 'L’Ombra della Buca', col: '#8a3cf0', role: 'Assassino · teletrasporti',
  traits: ['Cappuccio e mantello sfrangiato, viso coperto', 'Occhi viola luminosi', 'Fiamma-palla 8 sospesa sulla mano'],
  special: 'Imbucata: sparisce in una buca d’ombra e riemerge sotto l’avversario',
  svg: () => {
    const skin = '#c49a86';
    let g = '';
    g += o('#2a1f3e', 'M104 210 Q72 300 60 392 L90 380 L104 396 L122 380 L140 398 L150 384 L160 398 L178 380 L196 396 L210 380 L240 392 Q228 300 196 210Z');
    g += f('#1a1228', 'M150 206 Q180 206 196 210 Q228 300 240 392 L210 380 L196 396 L178 380 L160 398 L150 384Z');
    g += ln('M92 360 L100 300 M208 360 L200 300', 3, '#8a3cf0');
    g += boot(130, 402, 34, '#2a1f3e') + boot(172, 402, 34, '#2a1f3e');
    g += o('#3a2c52', 'M118 216 Q150 206 182 216 L186 310 Q150 318 114 310Z');
    g += o('#8a3cf0', 'M112 290 Q150 300 188 290 L188 302 Q150 312 112 302Z', 4) + circ(150, 296, 9, '#1c1424', 3.5);
    g += `<text x="150" y="301" font-size="11" font-weight="900" text-anchor="middle" fill="#fff">8</text>`;
    g += o('#3a2c52', 'M184 224 Q216 228 226 204 L244 214 Q236 248 190 252Z');
    g += fist(234, 200, 16, '#2a1f3e', '#8a3cf0');
    // flame 8-ball
    g += `<path d="M234 176 Q212 150 226 118 Q230 136 240 138 Q236 112 254 96 Q252 122 266 132 Q276 150 262 176 Q250 186 234 176Z" fill="#b46bff" stroke="${INK}" stroke-width="4"/><path d="M240 170 Q232 154 240 140 Q246 152 252 150 Q262 160 254 172Z" fill="#f0d8ff"/>`;
    g += circ(248, 160, 11, '#1c1424', 3) + `<circle cx="248" cy="160" r="5" fill="#fff"/>`;
    g += o('#3a2c52', 'M116 224 Q88 240 84 266 L102 272 Q106 250 124 240Z');
    g += fist(94, 276, 15, '#2a1f3e', '#8a3cf0');
    // hooded head
    g += o('#2a1f3e', 'M84 150 Q80 58 150 48 Q220 58 216 150 Q210 196 150 206 Q90 196 84 150Z');
    g += f('#1a1228', 'M150 48 Q220 58 216 150 Q210 196 150 206 Q196 140 150 48Z');
    g += o(skin, 'M104 128 Q108 92 150 88 Q192 92 196 128 Q196 150 186 160 L114 160 Q104 150 104 128Z', 4);
    g += o('#3a2c52', 'M104 140 Q150 128 196 140 L194 176 Q150 194 106 176Z', 4); // mask
    g += `<g fill="#d9a8ff" stroke="${INK}" stroke-width="3"><path d="M116 122 Q130 112 144 124 Q130 132 116 122Z"/><path d="M184 122 Q170 112 156 124 Q170 132 184 122Z"/></g>`;
    g += ln('M114 112 L144 118 M186 112 L156 118', 7, '#1c1424');
    g += o('#2a1f3e', 'M98 96 Q150 74 202 96 Q192 84 150 80 Q108 84 98 96Z', 3);
    return g;
  } },
];

export function svgOf(c, w = 300, h = 420) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-30 -10 360 430" width="${w}" height="${h}">${c.svg()}</svg>`;
}
