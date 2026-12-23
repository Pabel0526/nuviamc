/* El personaje de quien compra, en 3D y sin librerías: lee una skin de Minecraft (64×64, o la antigua de 64×32) y la dibuja con la misma
   vista que las islas de la tienda. Un píxel de la skin mide lo mismo que un bloque de la isla. */
'use strict';
const Personaje = (() => {
  /* Pieza, dónde empieza en la skin, ancho, alto, fondo, dónde empieza su segunda capa y cuánto sobresale esa capa. */
  const PIEZAS = [['cabeza', 0, 0, 8, 8, 8, 32, 0, .5], ['cuerpo', 16, 16, 8, 12, 4, 16, 32, .25], ['brazoD', 40, 16, 4, 12, 4, 40, 32, .25], ['brazoI', 32, 48, 4, 12, 4, 48, 48, .25], ['piernaD', 0, 16, 4, 12, 4, 0, 32, .25], ['piernaI', 16, 48, 4, 12, 4, 0, 48, .25]];
  const caras = (u, v, w, h, d) => [['arriba', u + d, v, w, d], ['abajo', u + d + w, v, w, d], ['derecha', u, v + d, d, h], ['frente', u + d, v + d, w, h], ['izquierda', u + d + w, v + d, d, h], ['detras', u + 2 * d + w, v + d, w, h]];
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const pincel = c => c.getContext('2d', {willReadFrequently: true});

  /* ── Preparar una skin ── */
  const vacio = (x, a, b, w, h, k) => { const d = x.getImageData(a * k, b * k, w * k, h * k).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) return false; return true; };
  const tapado = (x, a, b, w, h, k) => { const d = x.getImageData(a * k, b * k, w * k, h * k).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return false; return true; };
  /** De la imagen de una skin saca {lienzo, fino}, o null si no lo es. */
  const lee = im => {
    const w = im.width, h = im.height; if (!w || w % 64 || h !== w && h !== w / 2) return null;
    const k = w / 64, c = lienzo(w, w), x = pincel(c); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0);
    if (h !== w) for (const [de, a] of [[4, 5], [2, 3]]) { // La antigua solo trae un lado: el otro es su reflejo
      const A = PIEZAS[de], B = PIEZAS[a], F = caras(A[1], A[2], 4, 12, 4), G = caras(B[1], B[2], 4, 12, 4), otra = [0, 1, 4, 3, 2, 5];
      F.forEach((f, i) => { const g = G[otra[i]]; x.save(); x.translate((g[1] + f[3]) * k, g[2] * k); x.scale(-1, 1); x.drawImage(im, f[1] * k, f[2] * k, f[3] * k, f[4] * k, 0, 0, f[3] * k, f[4] * k); x.restore(); });
    }
    // Hay skins con el gorro pintado entero de un color porque antes no se veía
    if (tapado(x, 40, 8, 8, 8, k) && tapado(x, 40, 0, 8, 8, k)) x.clearRect(32 * k, 0, 32 * k, 16 * k);
    return {lienzo: c, fino: h === w && vacio(x, 54, 20, 2, 12, k) && vacio(x, 50, 16, 2, 4, k)};
  };
  /** La cara de frente con su gorro, para los iconos. */
  const cara = skin => { const k = skin.lienzo.width / 64, c = lienzo(64, 64), x = pincel(c); x.imageSmoothingEnabled = false; x.drawImage(skin.lienzo, 8 * k, 8 * k, 8 * k, 8 * k, 4, 4, 56, 56); x.drawImage(skin.lienzo, 40 * k, 8 * k, 8 * k, 8 * k, 0, 0, 64, 64); return c.toDataURL(); };

  /* ── Skins propias, para cuando no hay otra ── */
  const pinta = f => { const c = lienzo(64, 64), x = pincel(c); for (const [n, u, v, w, h, d] of PIEZAS) for (const [q, a, b, an, al] of caras(u, v, w, h, d)) for (let j = 0; j < al; j++) for (let i = 0; i < an; i++) { const t = f(n, q, i, j, a + i, b + j); if (t) { x.fillStyle = t; x.fillRect(a + i, b + j, 1, 1); } } return {lienzo: c, fino: false}; };
  const tono = (hexa, m) => { const n = parseInt(hexa.slice(1), 16), q = s => Math.max(0, Math.min(255, Math.round((n >> s & 255) * m))); return `rgb(${q(16)},${q(8)},${q(0)})`; };
  const azar = (a, b, s) => { let h = Math.imul(a * 374761393 ^ b * 668265263 ^ s * 2246822519, 1274126177); h ^= h >>> 13; h = Math.imul(h, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  /** Una figura de nube: todavía no se sabe quién es. */
  const nube = () => pinta((n, q, i, j, a, b) => n === 'cabeza' && q === 'frente' && (i === 2 || i === 5) && (j === 3 || j === 4) ? '#38bdf8' : tono('#f6faff', .93 + azar(a >> 1, b >> 1, 7) * .07));
  const NUBE_PECHO = ['..##....', '.#####..', '.#######', '########'];
  /** Alguien de NuviaMC con la sudadera de la nube. Con el mismo nombre sale siempre la misma persona. */
  const muestra = nombre => {
    let s = 7; for (const l of nombre.toLowerCase()) s = Math.imul(s, 31) + l.codePointAt(0) | 0;
    const de = (l, k) => l[Math.floor(azar(s & 65535, k, 11) * l.length)], piel = de(['#f3c9a6', '#e0ac7e', '#b87a4b', '#84512f', '#ffdcc4'], 1), pelo = de(['#33241c', '#6a4426', '#c58a3d', '#efcf78', '#b4522b', '#4a5ad4', '#7a4fe0', '#1f2c49', '#e6e9f2'], 2), ropa = de(['#38bdf8', '#5a41d3', '#ffb71f', '#26b07c', '#ff7a6b', '#1f8fe0'], 3), falda = de(['#24345f', '#3b4468', '#4a3d57', '#2b3f45'], 4), flequillo = de([2, 3], 5), largo = de([4, 6, 8], 6), ojo = de(['#2b6fd6', '#2f8f5b', '#6b4423', '#5a41d3'], 7);
    return pinta((n, q, i, j, a, b) => {
      const v = .94 + azar(a, b, 3) * .1;
      if (n === 'cabeza') {
        if (q === 'arriba' || q === 'detras' || (q === 'derecha' || q === 'izquierda') && (j < flequillo || j < largo && (q === 'derecha' ? i < 5 : i > 2)) || q === 'frente' && (j < flequillo - 1 || j === flequillo - 1 && i !== 3 && i !== 4 || largo > 4 && (i === 0 || i === 7) && j < largo)) return q === 'detras' && j >= largo ? tono(piel, v) : tono(pelo, v);
        if (q === 'frente' && j === 4) { if (i === 1 || i === 6) return '#fff'; if (i === 2 || i === 5) return ojo; }
        return q === 'frente' && j === 6 && (i === 3 || i === 4) ? tono(piel, .72) : tono(piel, v);
      }
      if (n === 'cuerpo') { if (q === 'frente' && NUBE_PECHO[j - 2]?.[i] === '#') return tono('#ffffff', .95 + azar(a, b, 5) * .05); return q === 'abajo' || j === 11 && q !== 'arriba' ? tono(ropa, .8) : tono(ropa, v); }
      if (n[0] === 'b') return q === 'abajo' || q !== 'arriba' && j > 9 ? tono(piel, v) : tono(ropa, j === 9 && q !== 'arriba' ? .8 : v);
      return q === 'abajo' || q !== 'arriba' && j > 9 ? tono('#f4f6fb', j === 11 ? .8 : v) : tono(falda, v);
    });
  };

  /* ── Dibujar ── */
  const ANCHO = 46, ALTO = 58, SUELO = 5;
  const VERTICE = 'attribute vec3 p;attribute vec2 t;attribute vec3 n;attribute float q;attribute vec4 r;uniform mat4 m[6];uniform vec4 v;varying vec2 u;varying float l;varying vec4 k;void main(){k=r;mat4 h=m[int(q+.5)];vec3 w=(h*vec4(p,1.)).xyz,g=normalize((h*vec4(n,0.)).xyz);u=t;l=.69+.12*g.y+.44*max(dot(g,normalize(vec3(-.46,.62,.66))),0.);float s=v.z,c=v.w;gl_Position=vec4(w.x*v.x,(w.y*c-w.z*s)*v.y-1.+2.*' + (SUELO / ALTO).toFixed(4) + ',-(w.y*s+w.z*c)/90.,1.);}';
  const FRAGMENTO = 'precision highp float;uniform sampler2D s;varying vec2 u;varying float l;varying vec4 k;void main(){vec4 c=texture2D(s,clamp(u,k.xy,k.zw));if(c.a<.08)discard;gl_FragColor=vec4(min(c.rgb*l,1.)*c.a,c.a);}';
  const mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return r; };
  const mueve = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const gira = (eje, a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array(eje === 'x' ? [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1] : eje === 'y' ? [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1] : [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
  const estira = (x, y) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, x, 0, 0, 0, 0, 1]);
  const serie = (...l) => l.reduce(mul);
  /** Las cajas de una capa: [posición, dibujo, hacia dónde mira, pieza] por vértice. */
  const cajas = (fino, capa) => {
    const out = [], G = {arriba: [0, 1, 0], abajo: [0, -1, 0], derecha: [-1, 0, 0], frente: [0, 0, 1], izquierda: [1, 0, 0], detras: [0, 0, -1]};
    PIEZAS.forEach(([n, u, v, w0, h, d, u2, v2, sale], k) => {
      const w = fino && n[0] === 'b' ? 3 : w0, e = capa ? sale : 0, x = n === 'brazoD' ? -4 - w / 2 : n === 'brazoI' ? 4 + w / 2 : n === 'piernaD' ? -2 : n === 'piernaI' ? 2 : 0, y = n === 'cabeza' ? 28 : n[0] === 'p' ? 6 : 18;
      const X = [x - w / 2 - e, x + w / 2 + e], Y = [y - h / 2 - e, y + h / 2 + e], Z = [-d / 2 - e, d / 2 + e];
      for (const [q, a, b, an, al] of caras(capa ? u2 : u, capa ? v2 : v, w, h, d)) {
        const g = G[q], P = q === 'frente' ? [[0, 1, 1], [1, 1, 1], [1, 0, 1], [0, 0, 1]] : q === 'detras' ? [[1, 1, 0], [0, 1, 0], [0, 0, 0], [1, 0, 0]] : q === 'derecha' ? [[0, 1, 0], [0, 1, 1], [0, 0, 1], [0, 0, 0]] : q === 'izquierda' ? [[1, 1, 1], [1, 1, 0], [1, 0, 0], [1, 0, 1]] : q === 'arriba' ? [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]] : [[0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0]];
        const f = .02, T = [[a, b], [a + an, b], [a + an, b + al], [a, b + al]], borde = [(a + f) / 64, (b + f) / 64, (a + an - f) / 64, (b + al - f) / 64];
        for (const i of [0, 1, 2, 0, 2, 3]) out.push(X[P[i][0]], Y[P[i][1]], Z[P[i][2]], T[i][0] / 64, T[i][1] / 64, ...g, k, ...borde);
      }
    });
    return new Float32Array(out);
  };

  /** Sin WebGL: de frente y plano, que también se reconoce. */
  const plano = (c, skin) => {
    const x = c.getContext('2d'); if (!x) return; const e = c.height / ALTO, k = skin.lienzo.width / 64, w = skin.fino ? 3 : 4, X = c.width / 2, Y = c.height - SUELO * e; x.clearRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false;
    const p = (u, v, an, al, a, b, s = 0) => x.drawImage(skin.lienzo, u * k, v * k, an * k, al * k, X + (a - s) * e, Y - (b + s) * e, (an + 2 * s) * e, (al + 2 * s) * e);
    for (const [u, v, an, al, a, b, u2, v2] of [[4, 20, 4, 12, -4, 12, 4, 36], [20, 52, 4, 12, 0, 12, 4, 52], [20, 20, 8, 12, -4, 24, 20, 36], [44, 20, w, 12, -4 - w, 24, 44, 36], [36, 52, w, 12, 4, 24, 52, 52], [8, 8, 8, 8, -4, 32, 40, 8]]) { p(u, v, an, al, a, b); p(u2, v2, an, al, a, b, .35); }
  };

  const crea = (c, {quieto = false, salto = () => {}} = {}) => {
    const gl = c.getContext('webgl', {alpha: true, antialias: true}); let skin = nube(), vivo = false, pedido = 0, caida = 12 * Math.PI / 180;
    const E = {giro: 0, gx: 0, gy: 0, qx: 0, qy: 0, alto: 0, vel: 0, chafa: 0, vuelta: 0, saludo: -9}; let antes = 0, reloj = 0;
    const talla = () => { const r = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r); if (w && h && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; } };
    if (!gl) { const dibuja = () => { talla(); plano(c, skin); }; return {pon: s => { skin = s; dibuja(); }, mira() {}, entra() {}, saluda() {}, anda: dibuja, para() {}, vista() {}}; }
    const hace = (t, f) => { const s = gl.createShader(t); gl.shaderSource(s, f); gl.compileShader(s); return s; };
    const P = gl.createProgram(); gl.attachShader(P, hace(gl.VERTEX_SHADER, VERTICE)); gl.attachShader(P, hace(gl.FRAGMENT_SHADER, FRAGMENTO)); gl.linkProgram(P); gl.useProgram(P);
    const U = n => gl.getUniformLocation(P, n), uM = U('m'), uV = U('v'); let cuantos = 0;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [n, q, o] of [['p', 3, 0], ['t', 2, 12], ['n', 3, 20], ['q', 1, 32], ['r', 4, 36]]) { const a = gl.getAttribLocation(P, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, q, gl.FLOAT, false, 52, o); }
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const sube = () => { const a = cajas(skin.fino, 0), b = cajas(skin.fino, 1), t = new Float32Array(a.length + b.length); t.set(a); t.set(b, a.length); cuantos = t.length / 13; gl.bufferData(gl.ARRAY_BUFFER, t, gl.STATIC_DRAW); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, skin.lienzo); };
    const dibuja = t => {
      talla(); gl.viewport(0, 0, c.width, c.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const r = Math.sin(t * 1.7), s = t - E.saludo, hola = s > 0 && s < 1.7 ? Math.sin(Math.min(1, s / .3, (1.7 - s) / .3) * Math.PI / 2) : 0, aire = Math.min(1, E.alto / 6);
      const base = serie(mueve(0, E.alto, 0), gira('y', -.30 + E.giro * .35 + E.vuelta), estira(1 + E.chafa * .10, 1 - E.chafa * .14)), pivota = (x, y, ...g) => serie(base, mueve(x, y, 0), ...g, mueve(-x, -y, 0)), brazo = skin.fino ? 5 : 5.5;
      const M = [pivota(0, 24, gira('y', E.giro * .75), gira('x', E.gy + r * .012)), base,
        pivota(-brazo, 22, gira('z', -.05 - (r + 1) * .018 - aire * .5 - hola * (2.55 + Math.sin(s * 11) * .22)), gira('x', r * .05)),
        pivota(brazo, 22, gira('z', .05 + (r + 1) * .018 + aire * .5), gira('x', -r * .05)), pivota(-2, 12, gira('x', aire * .35)), pivota(2, 12, gira('x', -aire * .25))];
      const J = new Float32Array(96); M.forEach((m, i) => J.set(m, i * 16)); gl.uniformMatrix4fv(uM, false, J); gl.uniform4f(uV, 2 / ANCHO, 2 / ALTO, Math.sin(caida), Math.cos(caida));
      gl.drawArrays(gl.TRIANGLES, 0, cuantos); salto(E.alto);
    };
    const paso = ms => {
      pedido = 0; if (!vivo) return; const dt = Math.min(.05, (ms - antes) / 1000 || .016); antes = ms; reloj += dt;
      const f = 1 - Math.exp(-dt * 7); E.giro += (E.qx - E.giro) * f; E.gy += (E.qy - E.gy) * f; E.vuelta *= Math.exp(-dt * 5.5); E.chafa *= Math.exp(-dt * 9);
      if (E.alto > 0 || E.vel) { E.vel -= 150 * dt; E.alto += E.vel * dt; if (E.alto <= 0) { E.alto = 0; if (E.vel < -20) { E.chafa = 1; E.saludo = reloj + .12; } E.vel = 0; } }
      dibuja(reloj); pedido = requestAnimationFrame(paso);
    };
    sube();
    return {
      /** Cambia de skin. */
      pon(s) { skin = s; sube(); if (!vivo || quieto) dibuja(reloj); },
      /** Mira hacia un punto: x e y de -1 a 1. */
      mira(x, y) { E.qx = Math.max(-1, Math.min(1, x)) * .8; E.qy = Math.max(-1, Math.min(1, y)) * .32; },
      /** Llega de un salto, da una vuelta y saluda. */
      entra() { if (quieto) return; E.alto = Math.max(E.alto, .1); E.vel = 34; E.vuelta = -Math.PI * 2; E.saludo = -9; },
      saluda() { E.saludo = reloj; },
      anda() { if (quieto) { dibuja(0); return; } if (!vivo) { vivo = true; antes = 0; pedido = requestAnimationFrame(paso); } },
      para() { vivo = false; cancelAnimationFrame(pedido); },
      /** Desde qué altura se ve, en grados: la de la isla en la que esté. */
      vista(g) { caida = g * Math.PI / 180; if (!vivo) dibuja(reloj); }
    };
  };
  return {lee, cara, nube, muestra, crea};
})();
