/* Andrea Robbiani · sito personale
   v14 (2026-10-27): fondi animati in WebGL, senza librerie, per ogni <canvas data-dune> (data-seed cambia il disegno).
   - "dune" (2026-10-27: non più usato nelle pagine, resta disponibile): tessuto blu a onde visto di sbieco, al posto
     della foto rossa "a pelliccia" di karta.framer.website: rumore deformato, luce radente, fibre sottili.
   - data-look="sphere" (prima schermata, scheda grande delle Competenze e 404, 2026-10-27 su richiesta di Alessio): gradiente morbido a grandi sfere di
     colore come lo shot Dribbble "SPHERE Abstract Gradient Backgrounds" (Lukas Rudrof), rifatto da zero con i colori
     del sito in versione scura: cobalto profondo in alto a sinistra (dietro al claim), bagliore azzurro a destra,
     velo grigio acciaio in basso a destra. Le sfere si spostano piano e il bagliore segue appena il puntatore.
   - data-look="wheel" (prima schermata, 2026-12-03): la stessa sfera con una palette per ogni scena (TONES) e la ruota del
     cambio di scena: il perno sta fuori dallo schermo, ogni volta da una parte diversa, e la linea fra i due colori gira
     con i due mondi. Il mondo di ogni scena è specchiato in modo che la sfera stia nell'angolo opposto al testo. Angoli e
     posti li dà main.js con window.duneWheel(canvas, stato). La scena blu notte ('0') ha gli stessi colori e lo stesso velo di prima.
   Si disegna solo quando si vede, a 30 fotogrammi al secondo; con "riduci movimento" resta fermo. */
(() => {
  const canvases = [...document.querySelectorAll('canvas[data-dune]')];
  if (!canvases.length) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPtr;
uniform float uSeed;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
// onde allungate in orizzontale e deformate da un secondo rumore che scorre piano
float field(vec2 p, float t){
  vec2 q = vec2(fbm(p * 0.7 + vec2(0.0, t * 0.05)), fbm(p * 0.7 + vec2(3.1, 1.7) - t * 0.04));
  return fbm(vec2(p.x * 0.5, p.y * 1.7) + 1.9 * q + vec2(t * 0.025, 0.0));
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  // prospettiva: verso l'alto le onde si stringono, come un tessuto steso visto di sbieco
  float z = 1.0 / (0.3 + uv.y * 0.9);
  vec2 p = vec2((uv.x - 0.5) * asp * z * 1.2, z * 2.4) + uSeed;
  float t = uTime;
  float h = field(p, t);
  float e = 0.01 * z;
  float hx = field(p + vec2(e, 0.0), t) - h;
  float hy = field(p + vec2(0.0, e), t) - h;
  vec3 n = normalize(vec3(-hx / e, -hy / e, 1.35));
  vec3 L = normalize(vec3(0.6 + uPtr.x * 0.4, 0.75 + uPtr.y * 0.3, 0.42));
  float dif = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 22.0);
  vec3 deep = vec3(0.012, 0.028, 0.075);
  vec3 mid = vec3(0.05, 0.16, 0.48);
  vec3 hi = vec3(0.26, 0.5, 1.0);
  vec3 ice = vec3(0.76, 0.85, 1.0);
  vec3 col = mix(deep, mid, smoothstep(0.12, 0.72, dif));
  col = mix(col, hi, smoothstep(0.66, 0.98, dif) * 0.8);
  col += ice * spec * 0.32;
  // fibre sottili lungo le onde
  float fib = noise(vec2(p.x * 70.0, p.y * 16.0 + h * 34.0));
  col *= 0.82 + 0.32 * fib;
  // più scuro in basso (titolo), in alto (testo) e a sinistra; foschia verso l'orizzonte
  col *= mix(0.38, 1.0, smoothstep(0.0, 0.5, uv.y));
  col *= mix(1.0, 0.62, smoothstep(0.7, 1.0, uv.y));
  col *= 0.72 + 0.38 * smoothstep(0.0, 1.0, uv.x);
  col = mix(col, deep * 1.6, smoothstep(0.8, 1.0, uv.y) * 0.35);
  gl_FragColor = vec4(col, 1.0);
}`;

  // gaussiane di colore che si muovono lente su percorsi chiusi; il campo si piega appena, così i bordi ondeggiano
  const FRAG_SPHERE = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPtr;
uniform float uSeed;
uniform float uAmp;
float g(vec2 p, vec2 c, float r){ vec2 d = p - c; return exp(-dot(d, d) / (r * r)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
vec3 ramp(float d){
  // v16 (2026-12-16): palette blu notte #08132B, ardesia #3A506B, ambra #D97706 (l'arco), azzurro #5BC0DE (il bagliore)
  vec3 c0 = vec3(0.031, 0.075, 0.169);   // #08132B, in alto a sinistra (dietro al testo)
  vec3 c1 = vec3(0.106, 0.176, 0.298);   // #1B2D4C, tra il blu notte e l'ardesia
  vec3 c2 = vec3(0.851, 0.467, 0.024);   // #D97706: il bordo luminoso della sfera
  vec3 c3 = vec3(0.227, 0.314, 0.420);   // #3A506B: il corpo della sfera, scuro abbastanza per il testo chiaro
  vec3 c4 = vec3(0.078, 0.141, 0.255);   // #142441, il cuore della sfera in basso a destra
  vec3 c = mix(c0, c1, smoothstep(0.00, 0.30, d));
  c = mix(c, c2, smoothstep(0.30, 0.50, d));
  c = mix(c, c3, smoothstep(0.52, 0.72, d));
  return mix(c, c4, smoothstep(0.70, 1.00, d));
}
void main(){
  // coordinate con il lato corto = 1; e = metà larghezza e metà altezza, così le sfere stanno agli stessi angoli
  // sia sullo schermo orizzontale sia sul telefono in verticale
  float m = min(uRes.x, uRes.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / m;
  vec2 e = 0.5 * uRes / m;
  float t = uTime * 0.05 + uSeed;
  // una grande sfera grigia con il centro fuori schermo, in basso a destra: d va da 0 (lontano, in alto a
  // sinistra) a 1 (dentro la sfera); il suo bordo è l'arco chiaro. La sfera respira e si sposta appena
  vec2 q = p + 0.07 * vec2(sin(p.y * 2.4 + t * 1.9), sin(p.x * 1.7 - t * 1.5));
  // uAmp (data-flow sul canvas): quanto si sposta l'arco; 1 = appena, la prima schermata usa 2,4 perché l'onda si veda andare
  vec2 O = vec2(e.x + 0.43 + 0.08 * uAmp * sin(t * 0.7), -e.y - 0.60 + 0.08 * uAmp * cos(t * 0.6));
  float d = 1.0 - (length(q - O) - 0.62 - 0.05 * uAmp * sin(t * 0.9)) / 2.0;
  d += 0.035 * sin(q.x * 3.1 - q.y * 2.3 + t * 1.2);
  vec3 col = ramp(d);
  // sfere: bagliore azzurro nella zona libera (segue appena il puntatore), blu morbido in basso a sinistra
  vec2 cIce = vec2(0.52 * e.x + 0.05 * sin(t * 0.6) + uPtr.x * 0.05, 0.20 * e.y + 0.05 * cos(t * 0.8) + uPtr.y * 0.03);
  vec2 cLow = vec2(-0.68 * e.x + 0.06 * cos(t * 0.7), -0.92 * e.y + 0.04 * sin(t * 1.1));
  vec2 cTop = vec2(-0.05 * e.x + 0.06 * sin(t * 0.5), 1.24 * e.y + 0.03 * cos(t * 0.9));
  col = mix(col, vec3(0.357, 0.753, 0.871), 0.22 * g(q, cIce, 0.32));   // #5BC0DE
  col = mix(col, vec3(0.150, 0.220, 0.320), 0.55 * g(q, cLow, 0.42));
  col = mix(col, vec3(0.031, 0.075, 0.169), 0.65 * g(q, cTop, 0.40));   // #08132B
  // un filo di rumore contro le bande del gradiente
  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

  // scena = colori di ramp() + bagliore + sfera bassa; il velo dietro ai testi è del colore di fondo della scena
  const FRAG_WHEEL = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPtr;
uniform float uSeed;
uniform float uAmp;
uniform vec2 uPiv;       // perno, in pixel del canvas, y verso l'alto
uniform vec3 uWay;       // asse del giro (dal perno verso lo schermo, y verso l'alto) e verso: 1 la linea gira antioraria, -1 oraria
uniform vec3 uTurn;      // rotazione della scena che esce, di quella che entra, angolo della linea (radianti)
uniform vec3 uA[8];
uniform vec3 uB[8];
uniform vec3 uTxA;       // testo della scena: specchio orizzontale e verticale (-1 = a destra, in basso), quanto scende dal suo bordo
uniform vec3 uTxB;
uniform float uOpen;
uniform float uLine;     // dove comincia la riga piccola, in frazione dell'altezza
float g(vec2 p, vec2 c, float r){ vec2 d = p - c; return exp(-dot(d, d) / (r * r)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float seg(float x, float a, float b, float va, float vb){ return mix(va, vb, clamp((x - a) / (b - a), 0.0, 1.0)); }
vec3 scene(vec2 frag, float rot, vec3 c[8], vec3 tx){
  float s = sin(rot), k = cos(rot);
  vec2 r = frag - uPiv;
  vec2 f = uPiv + vec2(k * r.x - s * r.y, s * r.x + k * r.y);
  float m = min(uRes.x, uRes.y);
  vec2 p = tx.xy * (f - 0.5 * uRes) / m;
  vec2 ptr = tx.xy * uPtr;
  vec2 e = 0.5 * uRes / m;
  float t = uTime * 0.05 + uSeed;
  vec2 q = p + 0.07 * vec2(sin(p.y * 2.4 + t * 1.9), sin(p.x * 1.7 - t * 1.5));
  vec2 O = vec2(e.x + 0.43 + 0.08 * uAmp * sin(t * 0.7), -e.y - 0.60 + 0.08 * uAmp * cos(t * 0.6));
  float d = 1.0 - (length(q - O) - 0.62 - 0.05 * uAmp * sin(t * 0.9)) / 2.0;
  d += 0.035 * sin(q.x * 3.1 - q.y * 2.3 + t * 1.2);
  vec3 col = mix(c[0], c[1], smoothstep(0.00, 0.30, d));
  col = mix(col, c[2], smoothstep(0.30, 0.50, d));
  col = mix(col, c[3], smoothstep(0.52, 0.72, d));
  col = mix(col, c[4], smoothstep(0.70, 1.00, d));
  vec2 cIce = vec2(0.52 * e.x + 0.05 * sin(t * 0.6) + uPtr.x * 0.05, 0.20 * e.y + 0.05 * cos(t * 0.8) + uPtr.y * 0.03);
  vec2 cLow = vec2(-0.68 * e.x + 0.06 * cos(t * 0.7), -0.92 * e.y + 0.04 * sin(t * 1.1));
  vec2 cTop = vec2(-0.05 * e.x + 0.06 * sin(t * 0.5), 1.24 * e.y + 0.03 * cos(t * 0.9));
  col = mix(col, c[5], 0.30 * g(q, cIce, 0.32));
  col = mix(col, c[6], 0.55 * g(q, cLow, 0.42));
  col = mix(col, c[0], 0.65 * g(q, cTop, 0.40));
  // il velo di .intro::before (works.css), che qui prende il colore della scena: bordi, fascia sinistra, dietro al claim
  // u = schermo, com'è (la riga e i pulsanti stanno sempre in basso a sinistra); v = specchiato sull'angolo del testo
  vec2 u = vec2(frag.x / uRes.x, 1.0 - frag.y / uRes.y);
  vec2 v = 0.5 + tx.xy * (u - 0.5);
  col = mix(col, c[0], max(seg(u.y, 0.0, 0.22, 0.38, 0.0), seg(u.y, 0.70, 1.0, 0.0, 0.42)));
  col = mix(col, c[0], seg(length((v - vec2(0.62, 0.42)) / vec2(1.30, 0.95)), 0.52, 1.0, 0.0, 0.5));
  col = mix(col, c[0], v.x < 0.32 ? seg(v.x, 0.0, 0.32, 0.5, 0.36) : v.x < 0.60 ? seg(v.x, 0.32, 0.60, 0.36, 0.1) : seg(v.x, 0.60, 0.76, 0.1, 0.0));
  float w = length((v - vec2(0.22, 0.28)) / vec2(0.70, 0.56));
  col = mix(col, c[0], w < 0.48 ? seg(w, 0.0, 0.48, 0.66, 0.56) : seg(w, 0.48, 1.0, 0.56, 0.0));
  // c[7] = velo in più: dietro al claim sullo schermo largo; sopra e sotto in verticale, dove i testi arrivano fino a destra
  // e il fascio ci passa dietro (misurato in più momenti: titoli almeno 3:1, testi piccoli almeno 4,5:1)
  if (uRes.x > uRes.y) {
    col = mix(col, c[0], c[7].x * seg(length((v - vec2(0.20, 0.24)) / vec2(0.62, 0.40)), 0.5, 1.0, 1.0, 0.0));
    // uOpen: solo se il titolo di apertura arriva fino al fascio (in inglese)
    col = mix(col, c[0], uOpen * step(c[0].g, 0.1) * (1.0 - smoothstep(0.84, 1.0, v.x)) * (1.0 - smoothstep(tx.z, tx.z + 0.16, v.y)));
    // scena scura con il testo a destra: il fascio passa a sinistra, dietro al logo chiaro
    col = mix(col, c[0], 0.9 * step(c[0].g, 0.2) * step(tx.x, 0.0) * smoothstep(1.0, 0.35, length(u / vec2(0.26, 0.34))));
    return mix(col, c[0], c[7].z * seg(length((u - vec2(0.12, 0.86)) / vec2(0.46, 0.28)), 0.5, 1.0, 1.0, 0.0));
  }
  col = mix(col, c[0], c[7].y * (1.0 - smoothstep(tx.z, tx.z + 0.16, v.y)));
  return mix(col, c[0], c[7].z * smoothstep(uLine - 0.12, uLine, u.y));
}
void main(){
  vec2 r = gl_FragCoord.xy - uPiv;
  float ang = uWay.z * atan(r.x * uWay.y - r.y * uWay.x, dot(r, uWay.xy));
  float side = (ang - uTurn.z) * length(r);   // distanza dalla linea in pixel: oltre la linea c'è la scena che entra
  vec3 col;
  if (side < -1.0) col = scene(gl_FragCoord.xy, uTurn.x, uA, uTxA);
  else if (side > 1.0) col = scene(gl_FragCoord.xy, uTurn.y, uB, uTxB);
  else col = mix(scene(gl_FragCoord.xy, uTurn.x, uA, uTxA), scene(gl_FragCoord.xy, uTurn.y, uB, uTxB), smoothstep(-1.0, 1.0, side));
  col += (hash(gl_FragCoord.xy + fract(uTime * 0.05)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;
  // fondo, passaggio, bordo luminoso (il fascio), corpo, cuore della sfera, bagliore, sfera bassa, velo dietro ai testi
  const TONES = {
    0: [.008, .063, .141, .020, .149, .349, .490, .627, .792, .200, .340, .540, .030, .120, .280, .757, .910, 1, .040, .200, .440, .32, .86, .62],
    1: [.020, .149, .349, .045, .220, .470, .600, .760, .920, .270, .460, .680, .040, .190, .420, .757, .910, 1, .050, .240, .500, .5, .9, .8],
    2: [.329, .514, .702, .390, .580, .770, .800, .930, 1, .460, .650, .840, .250, .420, .620, .757, .910, 1, .360, .550, .740, 0, .35, .85],
    3: [.490, .627, .792, .560, .700, .860, .900, .970, 1, .580, .730, .890, .400, .550, .740, 1, 1, 1, .540, .680, .840, 0, .3, .25],
    4: [.757, .910, 1, .820, .940, 1, 1, 1, 1, .620, .790, .930, .490, .660, .840, 1, 1, 1, .700, .870, .980, 0, .25, .2],
  };

  const items = [];
  canvases.forEach((cv) => {
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
    if (!gl) return;   // resta lo sfondo CSS del canvas
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const look = ['sphere', 'wheel'].includes(cv.dataset.look) ? cv.dataset.look : 'dune';
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, { sphere: FRAG_SPHERE, wheel: FRAG_WHEEL, dune: FRAG }[look]);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const it = {
      cv, gl, visible: false, dirty: true, scale: look === 'sphere' ? 0.4 : 0.6,   // la ruota ha una linea netta: 0,6
      uRes: gl.getUniformLocation(prog, 'uRes'), uTime: gl.getUniformLocation(prog, 'uTime'),
      uPtr: gl.getUniformLocation(prog, 'uPtr'), uSeed: gl.getUniformLocation(prog, 'uSeed'),
      // data-flow="velocità ampiezza": la prima schermata fa scorrere l'onda più svelta e più ampia (default 1 1)
      speed: parseFloat((cv.dataset.flow || '1 1').split(' ')[0]) || 1,
    };
    gl.uniform1f(gl.getUniformLocation(prog, 'uAmp'), parseFloat((cv.dataset.flow || '1 1').split(' ')[1]) || 1);
    gl.uniform1f(it.uSeed, parseFloat(cv.dataset.seed || '0'));
    if (look === 'wheel') {
      const u = ((c) => (n) => c[n])(Object.fromEntries(['uPiv', 'uWay', 'uTurn', 'uA', 'uB', 'uTxA', 'uTxB', 'uLine', 'uOpen'].map((n) => [n, gl.getUniformLocation(prog, n)])));
      it.wheel = { a: '0', b: '0', ta: [1, 1, 0.4], tb: [1, 1, 0.4], ra: 0, rb: 0, edge: 9, x: 0, y: 0, ax: 0, ay: -1, dir: 1, line: 0.74, open: 0 };
      it.turn = () => {
        const w = it.wheel, k = cv.width / (cv.clientWidth || 1);
        gl.uniform2f(u('uPiv'), w.x * k, cv.height - w.y * k);
        gl.uniform3f(u('uTurn'), w.ra, w.rb, w.edge); gl.uniform3f(u('uWay'), w.ax, -w.ay, w.dir);
        gl.uniform3fv(u('uTxA'), w.ta); gl.uniform3fv(u('uTxB'), w.tb); gl.uniform1f(u('uLine'), w.line); gl.uniform1f(u('uOpen'), w.open);
        gl.uniform3fv(u('uA'), TONES[w.a]); gl.uniform3fv(u('uB'), TONES[w.b]);
      };
      cv.parentElement.classList.add('has-wheel');   // spegne il velo CSS, che qui è nel disegno
    }
    items.push(it);
  });
  if (!items.length) return;

  // risoluzione ridotta (0,6 per il tessuto, 0,4 per le sfere): il disegno è morbido e così costa poco
  function size(it) {
    const r = Math.min(window.devicePixelRatio || 1, 2) * it.scale;
    const w = Math.max(1, Math.round(it.cv.clientWidth * r)), h = Math.max(1, Math.round(it.cv.clientHeight * r));
    if (it.cv.width !== w || it.cv.height !== h) { it.cv.width = w; it.cv.height = h; it.gl.viewport(0, 0, w, h); it.dirty = true; }
  }
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => { items.forEach(size); kick(); }); items.forEach((it) => ro.observe(it.cv)); }
  else window.addEventListener('resize', () => { items.forEach(size); kick(); });
  items.forEach(size);

  // il puntatore sposta un poco la luce (inseguito con calma)
  let ptx = 0, pty = 0, px = 0, py = 0;
  window.addEventListener('pointermove', (e) => { ptx = e.clientX / window.innerWidth * 2 - 1; pty = 1 - e.clientY / window.innerHeight * 2; }, { passive: true });

  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => { const it = items.find((x) => x.cv === en.target); if (it) { it.visible = en.isIntersecting; it.dirty = true; } });
    kick();
  }) : null;
  items.forEach((it) => { if (io) io.observe(it.cv); else it.visible = true; });

  const t0 = performance.now();
  let raf = 0, last = 0;
  function draw(it, t) {
    const g = it.gl;
    g.uniform2f(it.uRes, it.cv.width, it.cv.height);
    g.uniform1f(it.uTime, 14 + (t - 14) * it.speed);
    g.uniform2f(it.uPtr, px, py);
    it.turn?.();
    g.drawArrays(g.TRIANGLES, 0, 3);
    it.dirty = false;
  }
  function frame(now) {
    raf = 0;
    const live = items.filter((it) => it.visible);
    if (!live.length || document.hidden) return;
    if (reduce) { live.forEach((it) => { if (it.dirty) draw(it, 14); }); return; }
    raf = requestAnimationFrame(frame);
    if (now - last < 1000 / 30) return;
    last = now;
    px += (ptx - px) * 0.05; py += (pty - py) * 0.05;
    const t = 14 + (now - t0) / 1000;
    live.forEach((it) => { if (!it.wheel?.live) draw(it, t); });
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  // la ruota della prima schermata (main.js): x e y del perno in px CSS, angoli in radianti. Mentre gira (live) si disegna
  // a ogni chiamata e non a 30 fotogrammi al secondo
  window.duneWheel = (cv, state) => {
    const it = items.find((x) => x.cv === cv);
    if (!it?.wheel) return;
    Object.assign(it.wheel, state);
    if (it.visible) draw(it, reduce ? 14 : 14 + (performance.now() - t0) / 1000);
  };
  // copia ferma del fondo, disegnata adesso: la usa main.js nella "pagina" che entra al cambio di sezione
  window.duneSnapshot = (cv) => {
    const it = items.find((x) => x.cv === cv);
    if (!it) return '';
    size(it);
    draw(it, reduce ? 14 : 14 + (performance.now() - t0) / 1000);
    try { return cv.toDataURL('image/jpeg', 0.9); } catch { return ''; }
  };
  document.addEventListener('visibilitychange', kick);
  kick();
})();
