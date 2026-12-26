/* ====================================================================
   Motorzinho 3D da asa-delta (WebGL puro, sem bibliotecas).
   - Malhas: posição, normal, cor e brilho próprio; luz calculada por ponto.
   - O mundo é levemente curvo (como um planetinha) e some numa neblina
     da cor do céu.
   - Figurinhas (sprites) num atlas só: brilhos, fumaça, rastros, chapéu.
   Mundo: x = direita, y = cima, -z = para a frente.
   ==================================================================== */
window.Motor3D = (cv) => {
  "use strict";
  const gl = cv.getContext("webgl", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const S = Math.sin, C = Math.cos;
  /* ---------- matrizes (coluna por coluna) ---------- */
  const mul = (a, b, o) => { o = o || new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  // posição, giros (y, x, z) e tamanho
  function trs(x, y, z, ry, rx, rz, sx, sy, sz) {
    sx = sx == null ? 1 : sx; sy = sy == null ? sx : sy; sz = sz == null ? sx : sz; ry = ry || 0; rx = rx || 0; rz = rz || 0;
    const a = C(ry), b = S(ry), c = C(rx), d = S(rx), e = C(rz), f = S(rz);
    return new Float32Array([(a * e + b * d * f) * sx, c * f * sx, (-b * e + a * d * f) * sx, 0, (-a * f + b * d * e) * sy, c * e * sy, (b * f + a * d * e) * sy, 0, b * c * sz, -d * sz, a * c * sz, 0, x, y, z, 1]);
  }
  function persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = (2 * f * n) / (n - f); return o; }
  function look(e, a, roll) {
    let fx = a[0] - e[0], fy = a[1] - e[1], fz = a[2] - e[2], l = Math.hypot(fx, fy, fz); fx /= l; fy /= l; fz /= l;
    let rx = -fz, rz = fx; l = Math.hypot(rx, rz) || 1; rx /= l; rz /= l; let ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
    if (roll) { const c = C(roll), s = S(roll), r2 = [rx * c + ux * s, uy * s, rz * c + uz * s], u2 = [ux * c - rx * s, uy * c, uz * c - rz * s];
      return new Float32Array([r2[0], u2[0], -fx, 0, r2[1], u2[1], -fy, 0, r2[2], u2[2], -fz, 0, -(r2[0] * e[0] + r2[1] * e[1] + r2[2] * e[2]), -(u2[0] * e[0] + u2[1] * e[1] + u2[2] * e[2]), fx * e[0] + fy * e[1] + fz * e[2], 1]); }
    return new Float32Array([rx, ux, -fx, 0, 0, uy, -fy, 0, rz, uz, -fz, 0, -(rx * e[0] + rz * e[2]), -(ux * e[0] + uy * e[1] + uz * e[2]), fx * e[0] + fy * e[1] + fz * e[2], 1]);
  }
  /* ---------- programas ---------- */
  function prog(vs, fs) {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n" + fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    ["p", "n", "c"].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < k; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u };
  }
  const NEB = "uniform vec2 nb; float neb(float z){ float f=clamp((z-nb.x)/(nb.y-nb.x),0.,1.); return f*f*(3.-2.*f); }";
  const pMesh = prog(`attribute vec3 p,n; attribute vec4 c; uniform mat4 M,V,P; uniform vec3 olho,sol,corSol,ceu,chao; uniform vec4 tinta; uniform float cur; ${NEB} varying vec3 vC; varying float vF;
    void main(){ vec4 w=M*vec4(p,1.); vec3 N=normalize((M*vec4(n,0.)).xyz), E=normalize(olho-w.xyz); if(dot(N,E)<0.)N=-N;
      float l=smoothstep(-.3,1.,dot(N,sol)); vec3 b=mix(c.rgb,tinta.rgb,tinta.a); vec3 k=b*(mix(chao,ceu,N.y*.5+.5)+corSol*l); k+=ceu*pow(1.-max(dot(N,E),0.),3.)*.2*(b+.3);
      vC=mix(k,b,c.a); vec4 v=V*w; float z=-v.z; v.y-=z*z*cur; vF=neb(z)*(1.-c.a*.45); gl_Position=P*v; }`,
    "uniform vec3 nev; uniform float alfa; varying vec3 vC; varying float vF; void main(){ gl_FragColor=vec4(mix(vC,nev,vF)*alfa,alfa); }");
  const pMar = prog(`attribute vec3 p; uniform mat4 V,P; uniform vec3 base,sol; uniform float t,cur,tipo; ${NEB} varying vec2 q; varying float vF,lz;
    void main(){ vec3 w=p+base; float h=0.; lz=1.; if(tipo>.5){ h=sin(w.x*.061+t*.12)*2.6+sin(w.z*.083-t*.1)*2.4+sin((w.x+w.z)*.19)*1.1+sin((w.x-w.z)*.27+2.)*.7;
        float dx=cos(w.x*.061+t*.12)*.16+cos((w.x+w.z)*.19)*.21+cos((w.x-w.z)*.27+2.)*.19, dz=cos(w.z*.083-t*.1)*.2+cos((w.x+w.z)*.19)*.21-cos((w.x-w.z)*.27+2.)*.19; lz=dot(normalize(vec3(-dx,1.,-dz)),sol)*.5+.5; }
      w.y+=h; q=w.xz; vec4 v=V*vec4(w,1.); float z=-v.z; v.y-=z*z*cur; vF=neb(z); gl_Position=P*v; }`,
    `uniform vec3 nev,a,b,e; uniform float t,tipo; varying vec2 q; varying float vF,lz; void main(){ vec3 c; if(tipo>.5) c=mix(a,b,smoothstep(.35,.95,lz)); else {
      float k=sin(q.x*.21+t*.9)+sin(q.y*.17-t*.7+q.x*.09)+sin((q.x+q.y)*.33+t*1.3)*.6; c=mix(a,b,smoothstep(-1.6,2.,k)); float s=k+sin(q.x*1.7-t*2.1)*.35+sin(q.y*1.9+t*1.7)*.35; c=mix(c,e,smoothstep(2.05,2.3,s)*(1.-vF)); }
      gl_FragColor=vec4(mix(c,nev,vF),1.); }`);
  const pCeu = prog("attribute vec3 p; varying vec2 q; void main(){ q=p.xy; gl_Position=vec4(p.xy,.9999,1.); }",
    `uniform vec3 alto,meio,nev; uniform vec4 astro; uniform vec3 corA; uniform float hz,asp,giro,est,aur,t; varying vec2 q; float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
     void main(){ float y=(q.y-hz)/(1.15-hz*.4); vec3 c=mix(nev,meio,smoothstep(0.,.42,y)); c=mix(c,alto,smoothstep(.3,1.,y));
      if(est>0.){ vec2 g=vec2((q.x+giro)*asp,q.y)*26.; vec2 i=floor(g),f=fract(g)-.5; float r=h(i); if(r>.86){ vec2 o=(vec2(h(i+3.),h(i+7.))-.5)*.6; float d=length(f-o); c+=vec3(1.,1.,.85)*smoothstep(.16*(r-.8)*4.,0.,d)*(.55+.45*sin(t*3.*r+r*90.))*est*smoothstep(.05,.3,y);} }
      if(aur>0.){ float x=q.x+giro; float b=.52+.16*sin(x*2.1+t*.25)+.07*sin(x*5.3-t*.4); float k=smoothstep(b-.02,b+.05,y)*smoothstep(b+.6,b,y); c+=mix(vec3(.15,.95,.55),vec3(.6,.3,1.),clamp((y-b)*2.2,0.,1.))*k*aur*(.55+.45*sin(x*17.+t*.8)); }
      vec2 d=(q-astro.xy)*vec2(asp,1.); float l=length(d); if(astro.w>0.){ c+=corA*exp(-l*astro.w)*.55; c=mix(c,vec3(1.,.98,.9),smoothstep(astro.z,astro.z*.88,l)); }
      gl_FragColor=vec4(c,1.); }`);
  const pSpr = prog(`attribute vec3 p; attribute vec4 n,c; uniform mat4 V,P; uniform float cur; varying vec2 q; varying vec4 k; void main(){ vec4 v=V*vec4(p,1.); v.y-=v.z*v.z*cur; v.xy+=n.xy; q=n.zw; k=c; gl_Position=P*v; }`,
    "uniform sampler2D tx; varying vec2 q; varying vec4 k; void main(){ vec4 o=texture2D(tx,q); float a=abs(k.a); gl_FragColor=vec4(o.rgb*k.rgb*a, k.a<0. ? 0. : o.a*a); }");
  /* ---------- construtor de malhas ---------- */
  const hexC = new Map();
  const cor = (c) => { if (typeof c !== "string") return c; let v = hexC.get(c); if (!v) { v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); hexC.set(c, v); } return v; };
  const mix = (a, b, k) => { a = cor(a); b = cor(b); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  class Forma {
    constructor(cap) { this.a = new Float32Array((cap || 600) * 30); this.k = 0; this.m = I; this.g = 0; }
    room(n) { if (this.k + n > this.a.length) { const b = new Float32Array(Math.max(this.a.length * 2, this.k + n)); b.set(this.a.subarray(0, this.k)); this.a = b; } }
    pt(p) { const m = this.m; return m === I ? p : [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; }
    nr(n) { const m = this.m, x = m[0] * n[0] + m[4] * n[1] + m[8] * n[2], y = m[1] * n[0] + m[5] * n[1] + m[9] * n[2], z = m[2] * n[0] + m[6] * n[1] + m[10] * n[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
    v(p, n, c) { const a = this.a; let k = this.k; a[k++] = p[0]; a[k++] = p[1]; a[k++] = p[2]; a[k++] = n[0]; a[k++] = n[1]; a[k++] = n[2]; a[k++] = c[0]; a[k++] = c[1]; a[k++] = c[2]; a[k++] = this.g; this.k = k; }
    tri(a, b, c, col) {
      a = this.pt(a); b = this.pt(b); c = this.pt(c); col = cor(col); const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1, n = [x / l, y / l, z / l]; this.room(30); this.v(a, n, col); this.v(b, n, col); this.v(c, n, col); return this;
    }
    quad(a, b, c, d, col) { this.tri(a, b, c, col); return this.tri(a, c, d, col); }
    caixa(x, y, z, w, h, d, col, topo) {   // base em y
      const a = x - w / 2, b = x + w / 2, e = y + h, f = z - d / 2, g = z + d / 2, t = topo || col;
      this.quad([a, y, g], [b, y, g], [b, e, g], [a, e, g], col); this.quad([b, y, f], [a, y, f], [a, e, f], [b, e, f], col); this.quad([b, y, g], [b, y, f], [b, e, f], [b, e, g], col); this.quad([a, y, f], [a, y, g], [a, e, g], [a, e, f], col); return this.quad([a, e, g], [b, e, g], [b, e, f], [a, e, f], t);
    }
    bola(x, y, z, rx, ry, rz, col, n) {   // redonda (normais lisas)
      n = n || 10; const m = Math.max(4, n >> 1); col = cor(col); ry = ry == null ? rx : ry; rz = rz == null ? rx : rz; const V = [];
      for (let i = 0; i <= m; i++) { const a = (i / m) * Math.PI, R = S(a), Y = C(a); V.push([]); for (let j = 0; j <= n; j++) { const b = (j / n) * Math.PI * 2, u = [R * C(b), Y, R * S(b)]; V[i].push([this.pt([x + u[0] * rx, y + u[1] * ry, z + u[2] * rz]), this.nr([u[0] / rx, u[1] / ry, u[2] / rz])]); } }
      this.room(m * n * 60); const q = (s) => this.v(s[0], s[1], col);
      for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = V[i][j], b = V[i + 1][j], c = V[i + 1][j + 1], d = V[i][j + 1]; if (i) { q(a); q(b); q(d); } if (i < m - 1) { q(d); q(b); q(c); } } return this;
    }
    cone(x, y, z, r, h, col, n, r2, liso) {   // r embaixo, r2 em cima
      n = n || 8; r2 = r2 || 0; const c2 = cor(col), pt = (a, R, Y) => [x + C(a) * R, Y, z + S(a) * R];
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.28319, b = ((i + 1) / n) * 6.28319;
        if (liso) { const k = (r - r2) / h, A = [pt(a, r, y), pt(b, r, y), pt(b, r2, y + h), pt(a, r2, y + h)].map((p) => this.pt(p)), na = this.nr([C(a), k, S(a)]), nb = this.nr([C(b), k, S(b)]); this.room(60); this.v(A[0], na, c2); this.v(A[1], nb, c2); this.v(A[2], nb, c2); this.v(A[0], na, c2); this.v(A[2], nb, c2); this.v(A[3], na, c2); }
        else { this.tri(pt(b, r, y), pt(a, r, y), pt(a, r2, y + h), c2); if (r2) this.tri(pt(b, r, y), pt(a, r2, y + h), pt(b, r2, y + h), c2); }
        if (r2) this.tri(pt(a, r2, y + h), [x, y + h, z], pt(b, r2, y + h), c2); } return this;
    }
    aro(R, r, col, n, m) {   // em pé, no plano xy; cor pode ser função do ângulo
      n = n || 20; m = m || 6; const P = [];
      for (let i = 0; i <= n; i++) { const a = (i / n) * 6.28319; P.push([]); for (let j = 0; j <= m; j++) { const b = (j / m) * 6.28319, k = R + r * C(b); P[i].push([this.pt([C(a) * k, S(a) * k, r * S(b)]), this.nr([C(a) * C(b), S(a) * C(b), S(b)])]); } }
      for (let i = 0; i < n; i++) { const c = cor(typeof col === "function" ? col(i / n) : col); for (let j = 0; j < m; j++) { const a = P[i][j], b = P[i + 1][j], d = P[i][j + 1], e = P[i + 1][j + 1]; this.room(60); for (const q of [a, b, d, d, b, e]) this.v(q[0], q[1], c); } } return this;
    }
    pau(a, b, r, col, n) {   // cilindro entre dois pontos
      n = n || 5; const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, w = d.map((q) => q / l), h = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [w[1] * h[2] - w[2] * h[1], w[2] * h[0] - w[0] * h[2], w[0] * h[1] - w[1] * h[0]]; const lu = Math.hypot(...u); u = u.map((q) => q / lu); const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]]; const c = cor(col), R2 = Array.isArray(r) ? r : [r, r];
      for (let i = 0; i < n; i++) { const A = (i / n) * 6.28319, B = ((i + 1) / n) * 6.28319, N = (t) => [u[0] * C(t) + v[0] * S(t), u[1] * C(t) + v[1] * S(t), u[2] * C(t) + v[2] * S(t)], na = N(A), nb = N(B), P = (o, nn, rr) => this.pt([o[0] + nn[0] * rr, o[1] + nn[1] * rr, o[2] + nn[2] * rr]), a1 = P(a, na, R2[0]), b1 = P(a, nb, R2[0]), a2 = P(b, na, R2[1]), b2 = P(b, nb, R2[1]), n1 = this.nr(na), n2 = this.nr(nb); this.room(60); this.v(a1, n1, c); this.v(b1, n2, c); this.v(b2, n2, c); this.v(a1, n1, c); this.v(b2, n2, c); this.v(a2, n1, c); } return this;
    }
    em(m, fn) { const o = this.m; this.m = o === I ? m : mul(o, m); fn(this); this.m = o; return this; }
    luz(g, fn) { const o = this.g; this.g = g; fn(this); this.g = o; return this; }
    carimbo(src, x, y, z, ry, s, sy) {   // copia uma forma pronta para dentro desta
      sy = sy || s; const n = src.k, c = C(ry || 0), d = S(ry || 0), A = src.a, B = (this.room(n), this.a); let k = this.k;
      for (let i = 0; i < n; i += 10) { const px = A[i] * s, pz = A[i + 2] * s; B[k] = x + px * c + pz * d; B[k + 1] = y + A[i + 1] * sy; B[k + 2] = z - px * d + pz * c; B[k + 3] = A[i + 3] * c + A[i + 5] * d; B[k + 4] = A[i + 4]; B[k + 5] = -A[i + 3] * d + A[i + 5] * c; B[k + 6] = A[i + 6]; B[k + 7] = A[i + 7]; B[k + 8] = A[i + 8]; B[k + 9] = A[i + 9]; k += 10; } this.k = k; return this;
    }
    malha() { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, this.a.subarray(0, this.k), gl.STATIC_DRAW); return { b, n: this.k / 10 }; }
  }
  const solta = (m) => { if (m) gl.deleteBuffer(m.b); };
  // grade do mar / das nuvens
  const mar = (() => { const v = [], X = 230, Z0 = 40, Z1 = -430, s = 10; for (let x = -X; x < X; x += s) for (let z = Z0; z > Z1; z -= s) v.push(x, 0, z, x + s, 0, z, x + s, 0, z - s, x, 0, z, x + s, 0, z - s, x, 0, z - s); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); return { b, n: v.length / 3 }; })();
  const tela = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tela); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), gl.STATIC_DRAW);
  /* ---------- atlas das figurinhas: 8x8 casas ---------- */
  const AT = document.createElement("canvas"); AT.width = AT.height = 1024; const ag = AT.getContext("2d"), tex = gl.createTexture(); let sujo = true;
  function pinta(casa, fn, tam) { tam = tam || 1; const x = (casa % 8) * 128, y = Math.floor(casa / 8) * 128, s = 128 * tam; ag.save(); ag.clearRect(x, y, s, s); ag.beginPath(); ag.rect(x, y, s, s); ag.clip(); ag.translate(x + s / 2, y + s / 2); fn(ag, s / 2); ag.restore(); sujo = true; }
  const sb = gl.createBuffer(), SM = 900, sa = new Float32Array(SM * 6 * 11); let sn = 0;
  // a < 0 = brilho (soma na tela); giro em radianos
  function spr(casa, x, y, z, w, h, col, a, giro, tam) {
    if (sn >= SM) return; const t = tam || 1, u = (casa % 8) / 8 + 0.002, v = Math.floor(casa / 8) / 8 + 0.002, d = t / 8 - 0.004, c = giro ? C(giro) : 1, s = giro ? S(giro) : 0; let k = sn++ * 66; col = cor(col);
    for (const q of [0, 1, 2, 0, 2, 3]) { const i = q === 0 || q === 3 ? -1 : 1, j = q < 2 ? -1 : 1, X = i * w * 0.5, Y = j * h * 0.5; sa[k++] = x; sa[k++] = y; sa[k++] = z; sa[k++] = X * c - Y * s; sa[k++] = X * s + Y * c; sa[k++] = u + (i + 1) * 0.5 * d; sa[k++] = v + (1 - j) * 0.5 * d; sa[k++] = col[0]; sa[k++] = col[1]; sa[k++] = col[2]; sa[k++] = a; }
  }
  /* ---------- desenho ---------- */
  let V = I, P = I, A = null, W = 1, H = 1, olho = [0, 0, 0]; const CUR = 0.00062;
  gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 1); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
  const u3 = (l, c) => gl.uniform3fv(l, cor(c));
  function camera(e, a, fov, roll) { olho = e; V = look(e, a, roll); P = persp(fov, W / H, 0.4, 700); }
  function comum(p) { gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.V, false, V); gl.uniformMatrix4fv(p.u.P, false, P); gl.uniform1f(p.u.cur, CUR); if (p.u.nb) gl.uniform2f(p.u.nb, A.neb[0], A.neb[1]); if (p.u.nev) u3(p.u.nev, A.nev); }
  function projeta(x, y, z) { const vx = V[0] * x + V[4] * y + V[8] * z + V[12]; let vy = V[1] * x + V[5] * y + V[9] * z + V[13]; const vz = V[2] * x + V[6] * y + V[10] * z + V[14]; if (vz > -0.5) return null; vy -= vz * vz * CUR; return [(P[0] * vx / -vz * 0.5 + 0.5) * W, (0.5 - P[5] * vy / -vz * 0.5) * H, -vz, P[5] * H * 0.5 / -vz]; }
  function comeca(amb, t) {   // céu e luz do dia
    A = amb; gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    const c = pCeu, s = A.astro, fx = -V[2], fy = -V[6], fz = -V[10], far = 380, hy = V[5] ? 0 : 0; gl.useProgram(c.p); gl.depthMask(false);
    // altura do horizonte na tela (já com a curvinha do mundo)
    const pit = Math.asin(Math.max(-1, Math.min(1, fy))), hz = P[5] * (Math.tan(-pit) - far * CUR) + hy; u3(c.u.alto, A.ceu[0]); u3(c.u.meio, A.ceu[1]); u3(c.u.nev, A.nev); gl.uniform1f(c.u.hz, hz); gl.uniform1f(c.u.asp, W / H); gl.uniform1f(c.u.t, t); gl.uniform1f(c.u.est, A.est || 0); gl.uniform1f(c.u.aur, A.aur || 0); gl.uniform1f(c.u.giro, Math.atan2(fx, -fz) * P[0] * 0.9);
    let ax = 9, ay = 9, on = 0; if (s) { const d = s.dir, vx = V[0] * d[0] + V[4] * d[1] + V[8] * d[2], vy = V[1] * d[0] + V[5] * d[1] + V[9] * d[2], vz = V[2] * d[0] + V[6] * d[1] + V[10] * d[2]; if (vz < -0.05) { ax = P[0] * vx / -vz; ay = P[5] * vy / -vz; on = s.halo; } u3(c.u.corA, s.cor); }
    gl.uniform4f(c.u.astro, ax, ay, s ? s.r * P[5] : 0, on); gl.bindBuffer(gl.ARRAY_BUFFER, tela); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2); gl.depthMask(true);
    const m = pMesh; comum(m); gl.uniform3fv(m.u.olho, olho); gl.uniform3fv(m.u.sol, A.sol); u3(m.u.corSol, A.corSol); u3(m.u.ceu, A.amb[0]); u3(m.u.chao, A.amb[1]); gl.uniform4f(m.u.tinta, 0, 0, 0, 0); gl.uniform1f(m.u.alfa, 1); ult = null; tin = false;
  }
  let ult = null, tin = false;
  function malha(o, M, tinta, alfa) {
    if (!o || !o.n) return; if (ult !== o) { gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24); ult = o; }
    const u = pMesh.u; gl.uniformMatrix4fv(u.M, false, M || I); if (tinta || tin) { const c = tinta ? cor(tinta) : [0, 0, 0]; gl.uniform4f(u.tinta, c[0], c[1], c[2], tinta ? (tinta[3] == null || typeof tinta === "string" ? 0.7 : tinta[3]) : 0); tin = !!tinta; }
    if (alfa != null && alfa < 1) { gl.enable(gl.BLEND); gl.depthMask(false); gl.uniform1f(u.alfa, alfa); gl.drawArrays(gl.TRIANGLES, 0, o.n); gl.uniform1f(u.alfa, 1); gl.depthMask(true); gl.disable(gl.BLEND); } else gl.drawArrays(gl.TRIANGLES, 0, o.n);
  }
  function agua(m, x, z, t) {
    const p = pMar; comum(p); gl.uniform3f(p.u.base, Math.round(x / 10) * 10, m.y || 0, Math.round(z / 10) * 10); gl.uniform1f(p.u.t, t); gl.uniform1f(p.u.tipo, m.nuvem ? 1 : 0); gl.uniform3fv(p.u.sol, A.sol); u3(p.u.a, m.a); u3(p.u.b, m.b); u3(p.u.e, m.e || "#ffffff");
    gl.bindBuffer(gl.ARRAY_BUFFER, mar.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.drawArrays(gl.TRIANGLES, 0, mar.n); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2); gl.useProgram(pMesh.p); ult = null;
  }
  function termina() {   // figurinhas por cima
    if (sn) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      if (sujo) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, AT); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); sujo = false; }
      comum(pSpr); gl.uniform1i(pSpr.u.tx, 0); gl.enable(gl.BLEND); gl.depthMask(false); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, sa.subarray(0, sn * 66), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 44, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 44, 12); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 44, 28);
      gl.drawArrays(gl.TRIANGLES, 0, sn * 6); gl.depthMask(true); gl.disable(gl.BLEND); sn = 0; ult = null;
    }
  }
  return { gl, Forma, trs, mul, cor, mix, solta, pinta, spr, camera, projeta, comeca, malha, agua, termina, tamanho(w, h) { W = w; H = h; }, get olho() { return olho; } };
};
