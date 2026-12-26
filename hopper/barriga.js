/* ==========================================================================
   Dentro da barriga — o gigante engole a Lara e ela sai atirando.
   - Ela aparece de costas, com a arma na mão ESQUERDA (lado esquerdo da
     tela). Tocar atira; segurar também. O botão de tiro, o espaço e o
     controle funcionam igual.
   - Quanto mais vida o gigante ainda tinha, mais tiros a barriga aguenta.
   - Ninguém fica preso: se ela não apertar, depois de um tempo a Lara
     atira sozinha.
   Também guarda as 8 cores dos gigantes (cada um que morre, vem outro cor).
   Quem chama é o game.js: criaBarriga(api).
   ========================================================================== */
window.criaBarriga = (A) => {
  "use strict";
  const { P, PL, E, LN, ST, pen, outlined, sfx, tone, noise, rumble, star, round, OUT, FONT } = A;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const h1 = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const hue = (o, l) => "hsl(" + ((Math.floor(A.now() * 90) + o + 360) % 360) + ",85%," + l + "%)";

  // a ordem começa pelas cores que cada fase já tinha: verde, vermelho, roxo e amarelo
  const CORES = [
    { n: "VERDE", txt: "#a6f07c", c: { f: "#5ec24a", s: "#3f9a36", d: "#2c7a2c", belly: "#e4f2a6" } },
    { n: "VERMELHO", txt: "#ff9a86", c: { f: "#e8553a", s: "#b83a2a", d: "#8a2420", belly: "#ffd08a" } },
    { n: "ROXO", txt: "#cfa6ff", c: { f: "#9a6bff", s: "#7446d6", d: "#5530a8", belly: "#e2d4ff" } },
    { n: "AMARELO", txt: "#ffe14d", c: { f: "#f2b632", s: "#d1901c", d: "#a86c10", belly: "#fff1b8" } },
    { n: "AZUL", txt: "#8fd0ff", c: { f: "#3d9bf0", s: "#2272c4", d: "#164f94", belly: "#d3ecff" } },
    { n: "ROSA", txt: "#ffb0d2", c: { f: "#f56ba8", s: "#cc4682", d: "#982f60", belly: "#ffe0ee" } },
    { n: "LARANJA", txt: "#ffb872", c: { f: "#f5862c", s: "#c96414", d: "#94470a", belly: "#ffe4c2" } },
    { n: "ARCO-ÍRIS", txt: "#ffffff", c: { get f() { return hue(0, 56); }, get s() { return hue(-22, 44); }, get d() { return hue(-45, 32); }, belly: "#fff7d8" } },
  ];
  let b = null, ctx = null, W = 1, H = 1;

  function start(o) { b = Object.assign({ t: 0, p: 0, ph: "luta", hp: o.max, cd: 0.25, idle: 0, tocou: false, hold: null, shots: [], goo: [], kick: 0, hit: 0, n: 0, shake: 10, ox: 0, oy: 0 }, o); }
  function geo() {
    const u = Math.min(W, H), wide = W > H, cx = W * (wide ? 0.7 : 0.57), fy = H * 0.86, k = { u, wide, cx, fy, s: u * 0.44 };
    k.gx = cx - u * 0.3; k.gy = fy - u * 0.2; k.tx = W * (wide ? 0.42 : 0.5) + b.ox * u; k.ty = H * 0.38 + b.oy * u;
    k.a = Math.atan2(k.ty - k.gy, k.tx - k.gx); k.mx = k.gx + Math.cos(k.a) * u * 0.27; k.my = k.gy + Math.sin(k.a) * u * 0.27; return k;
  }
  function shoot() {
    if (!b || b.ph !== "luta" || b.cd > 0 || b.hp <= 0) return;
    const mg = A.mg(); b.cd = mg ? 0.07 : 0.1; b.kick = 1; b.shots.push({ k: 0, mg, c: mg ? "#ffb03d" : ["#ffd23f", "#7fe7ff", "#ff8fd0"][b.n % 3] }); b.n++;
    if (mg) { tone(150, 0.07, "square", 0.1, 0, 60); noise(0.06, 0.22, 2600); } else { tone(680 + Math.random() * 120, 0.12, "square", 0.06, 0, 200); }
  }
  function update(dt) {
    if (!b) return;
    const k = geo(); b.t += dt; b.p += dt; b.cd -= dt; b.idle += dt; b.kick = Math.max(0, b.kick - dt * 8); b.hit = Math.max(0, b.hit - dt * 5.5); b.shake = Math.max(0, b.shake - dt * 28);
    b.ox = Math.sin(b.t * 1.45) * 0.2; b.oy = Math.sin(b.t * 2.2) * 0.07;
    if (b.ph === "luta") {
      if (b.hold != null || A.firing()) { b.idle = 0; b.tocou = true; if (b.cd <= (A.mg() ? 0 : -0.06)) shoot(); }
      else if (b.idle > 7 && b.cd <= -0.12) shoot();
      if (Math.floor(b.t / 0.8) !== Math.floor((b.t - dt) / 0.8)) { tone(110, 0.16, "sine", 0.22, 0, 60); tone(95, 0.16, "sine", 0.16, 0.16, 50); }   // coração
      for (const q of b.shots) {
        q.k += dt / 0.15; if (q.k < 1) continue;
        b.hp -= q.mg ? 0.65 : 1; b.hit = 1; b.shake = Math.max(b.shake, 5); rumble(18, 0.3); tone(230 + Math.random() * 60, 0.12, "sine", 0.18, 0, 90);
        for (let i = 0; i < 9; i++) { const a = Math.random() * TAU, v = k.u * (0.4 + Math.random()); b.goo.push({ x: k.tx, y: k.ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v - k.u * 0.35, r: k.u * (0.008 + Math.random() * 0.02), life: 0.75, c: i % 3 }); }
      }
      b.shots = b.shots.filter((q) => q.k < 1);
      if (b.hp <= 0) { b.ph = "boom"; b.p = 0; b.shots = []; sfx.bigBoom(); rumble(400, 1); }
    } else { b.shake = Math.max(b.shake, 15); if (b.p > 0.85) { const f = b.fim; b = null; f(); return; } }
    for (const q of b.goo) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += k.u * 3.2 * dt; q.life -= dt; }
    b.goo = b.goo.filter((q) => q.life > 0);
  }

  // carinha de gigante da coleção: olhos de X = já foi; cinza = falta
  function carinha(x, y, s, i, on, now) {
    const C = CORES[i].c, viva = on || now; ctx.save(); ctx.translate(x, y); if (now) { const z = 1 + Math.sin(A.now() * 10) * 0.08; ctx.scale(z, z); }
    ctx.scale(s, s); pen(ctx); ctx.lineWidth = 0.08; if (!viva) ctx.globalAlpha *= 0.4;
    for (const d of [-0.26, 0, 0.26]) PL([[d - 0.13, -0.36], [d, -0.66], [d + 0.13, -0.36]], viva ? C.d : "#8a84a0");
    P([[0, -0.52], [-0.44, -0.44], [-0.52, 0], [-0.4, 0.42], [0, 0.5], [0.4, 0.42], [0.52, 0], [0.44, -0.44]], viva ? C.f : "#a7a2ba");
    E(0, 0.22, 0.32, 0.17, viva ? C.belly : "#cfcbdc", 0, true);
    for (const d of [-1, 1]) { if (on) { ST([[d * 0.2 - 0.09, -0.2], [d * 0.2 + 0.09, -0.02]], OUT, 0.08); ST([[d * 0.2 + 0.09, -0.2], [d * 0.2 - 0.09, -0.02]], OUT, 0.08); } else { E(d * 0.2, -0.12, 0.12, 0.13, "#ffffff"); E(d * 0.2, -0.1, 0.05, 0.07, OUT, 0, true); } }
    ctx.restore();
  }
  function faixa(g, w, y, al, bits, agora) {
    ctx = g; const n = CORES.length, gap = Math.min(w * 0.108, 52), s = gap * 0.74, x0 = w / 2 - ((n - 1) * gap) / 2;
    ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = "rgba(43,29,74,0.75)"; round(x0 - gap * 0.68, y - gap * 0.6, gap * (n + 0.36), gap * 1.2, gap * 0.42); ctx.fill();
    for (let i = 0; i < n; i++) carinha(x0 + i * gap, y + s * 0.05, s, i, !!(bits & (1 << i)), i === agora); ctx.restore();
  }

  function arma(mg) {   // cano para +x, em unidades da Lara; empunhadura em (0,0)
    ctx.save(); ctx.translate(-b.kick * 0.08, 0); pen(ctx); ctx.lineWidth = 0.04;
    if (mg) {
      PL([[-0.08, 0], [0.06, 0], [0.04, 0.27], [-0.1, 0.27]], "#30333f"); PL([[0.16, 0.06], [0.28, 0.06], [0.33, 0.32], [0.2, 0.34]], "#474b5c");
      PL([[-0.42, -0.1], [-0.2, -0.14], [-0.2, 0.08], [-0.42, 0.14]], "#30333f"); PL([[-0.24, -0.18], [0.36, -0.18], [0.36, 0.08], [-0.24, 0.08]], "#7a7f98"); PL([[0.36, -0.11], [0.62, -0.11], [0.62, 0.0], [0.36, 0.0]], "#30333f");
      ST([[-0.14, -0.1], [0.26, -0.1]], "#b9bed2", 0.05); PL([[-0.02, -0.18], [0.12, -0.18], [0.1, -0.28], [0, -0.28]], "#30333f");
    } else {
      PL([[-0.08, 0], [0.06, 0], [0.04, 0.26], [-0.1, 0.26]], "#5a3aa8"); P([[-0.28, -0.14], [0.28, -0.18], [0.34, -0.03], [0.28, 0.1], [-0.28, 0.08]], "#9a5cf0");
      PL([[0.26, -0.12], [0.52, -0.1], [0.52, 0.03], [0.26, 0.05]], "#ffd23f"); E(0.56, -0.035, 0.07, 0.13, "#ff5d8f");
      for (let i = 0; i < 3; i++) E(-0.15 + i * 0.14, -0.04, 0.04, 0.04, Math.floor(A.now() * 11 + i) % 3 ? "#4be07a" : "#e6ffe9");
    }
    if (b.kick > 0.35) { star(0.78, -0.04, 0.26 * b.kick, 0.1 * b.kick); ctx.fillStyle = mg ? "#ffb03d" : "#fff6a8"; ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
  function lara(k) {
    const t = b.t, sk = "#f7c9a3", hair = "#6b4226", pk = "#ff5d8f", pkd = "#d63b6e", w = Math.sin(t * 3) * 0.02, hx = (k.gx - k.cx) / k.s, hy = (k.gy - k.fy) / k.s;
    ctx.save(); ctx.translate(k.cx, k.fy + Math.sin(t * 2.4) * k.u * 0.01); ctx.scale(k.s, k.s); pen(ctx); ctx.lineWidth = 0.045;
    // jangada: um ossão que ele já tinha engolido
    for (const d of [-1, 1]) for (const e of [-1, 1]) E(d * 0.62, 0.06 + e * 0.07, 0.12, 0.1, "#fffdf2");
    P([[-0.6, -0.02], [0.6, -0.02], [0.62, 0.06], [0.6, 0.14], [-0.6, 0.14], [-0.62, 0.06]], "#fffdf2"); E(0, 0.06, 0.55, 0.055, "#fffdf2", 0, true);
    for (const d of [-1, 1]) E(d * 0.38, -0.78 + w, 0.12, 0.2, hair, d * 0.4);
    for (const d of [-1, 1]) { LN(d * 0.09, -0.22, d * 0.1, -0.05, 0.08, "#7d44d6"); E(d * 0.11, -0.03, 0.1, 0.055, "#ffffff"); }
    LN(0.18, -0.5, 0.38, -0.58 + Math.sin(t * 7) * 0.03, 0.075, sk);           // braço direito no equilíbrio
    LN(-0.18, -0.5, hx * 0.62, hy * 0.85, 0.075, sk); LN(hx * 0.62, hy * 0.85, hx, hy, 0.075, sk);   // braço esquerdo até a arma
    P([[0, -0.62], [-0.2, -0.6], [-0.36, -0.2], [0, -0.12], [0.36, -0.2], [0.2, -0.6]], pk); ST([[-0.27, -0.24], [0, -0.19], [0.27, -0.24]], pkd, 0.05);
    E(0, -0.86, 0.31, 0.29, hair); ST([[0, -1.13], [0, -0.72]], "#4e2f1a", 0.03); E(-0.12, -1.0, 0.07, 0.04, "rgba(255,255,255,0.3)", -0.5, true);
    for (const d of [-1, 1]) { const x = d * 0.35, y = -1.0; PL([[x, y], [x - 0.13, y - 0.11], [x - 0.13, y + 0.09]], pk); PL([[x, y], [x + 0.13, y - 0.11], [x + 0.13, y + 0.09]], pk); E(x, y, 0.04, 0.04, pkd); }
    if (A.hat()) { ctx.save(); ctx.translate(0, -0.87); ctx.scale(0.31, 0.3); A.drawHat(ctx, 0.12, t); ctx.restore(); }
    if (A.helmet()) { E(0, -0.88, 0.47, 0.42, "rgba(190,235,255,0.2)", 0, true); ctx.beginPath(); ctx.ellipse(0, -0.88, 0.47, 0.42, 0, 0, TAU); ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 0.045; ctx.stroke(); pen(ctx); }
    ctx.translate(hx, hy); ctx.rotate(k.a); if (Math.cos(k.a) < 0) ctx.scale(1, -1); arma(A.mg()); pen(ctx); ctx.lineWidth = 0.04; E(-0.02, 0.12, 0.075, 0.07, sk);
    ctx.restore();
  }
  function disc(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function draw(g, w, h, bits) {
    ctx = g; W = w; H = h; if (!b) return;
    const k = geo(), u = k.u, t = b.t, C = CORES[b.cor], R = C.c, dmg = clamp(1 - b.hp / b.max, 0, 1), br = Math.sin(t * 3.9) * 0.02 + b.hit * 0.03, M = Math.max(W, H);
    ctx.save(); if (b.shake > 0.3) ctx.translate((Math.random() - 0.5) * b.shake, (Math.random() - 0.5) * b.shake);
    // paredes da cor do gigante, respirando
    ctx.fillStyle = R.d; ctx.fillRect(-30, -30, W + 60, H + 60);
    for (let i = 6; i >= 0; i--) {
      const q = 0.2 + i * 0.145, rx = Math.max(W * 0.5, u * 0.5) * q * 1.75 * (1 + br * (i % 2 ? 1 : -1)), ry = H * 0.8 * q * (1 + br);
      ctx.fillStyle = i === 0 ? R.belly : i % 2 ? R.s : R.f; ctx.beginPath();
      for (let a = 0; a <= 44; a++) { const an = (a / 44) * TAU, z = 1 + Math.sin(an * 5 + i * 1.7 + t * 1.8) * 0.045; ctx[a ? "lineTo" : "moveTo"](W / 2 + Math.cos(an) * rx * z, H * 0.4 + Math.sin(an) * ry * z); }
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = "rgba(43,29,74,0.28)"; ctx.lineWidth = u * 0.012; ctx.stroke();
    }
    const lz = ctx.createRadialGradient(W / 2, H * 0.38, 0, W / 2, H * 0.42, M * 0.62); lz.addColorStop(0, "rgba(255,255,240,0.45)"); lz.addColorStop(0.32, "rgba(255,255,220,0.1)"); lz.addColorStop(0.65, "rgba(20,0,40,0.1)"); lz.addColorStop(1, "rgba(20,0,40,0.55)"); ctx.fillStyle = lz; ctx.fillRect(-30, -30, W + 60, H + 60);
    // o ponto fraco incha e racha
    {
      const r = u * (0.115 + dmg * 0.05) * (1 + b.hit * 0.22 + Math.sin(t * 8) * 0.04); ctx.save(); ctx.translate(k.tx, k.ty); ctx.lineCap = ctx.lineJoin = "round";
      ctx.fillStyle = "rgba(255,240,150,0.3)"; disc(0, 0, r * 1.5); const q = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.1); q.addColorStop(0, "#ffe0d8"); q.addColorStop(0.45, b.hit > 0.5 ? "#ffffff" : "#ff6b7d"); q.addColorStop(1, "#b0142f"); ctx.fillStyle = q; disc(0, 0, r); ctx.strokeStyle = OUT; ctx.lineWidth = u * 0.012; ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.arc(0, 0, r * 0.66, 0, TAU); ctx.stroke(); star(0, 0, r * 0.38, r * 0.17); ctx.fillStyle = "#ffe14d"; ctx.fill();
      ctx.strokeStyle = "#fffbd0"; for (let i = 0; i < Math.floor(dmg * 9.9); i++) { const a = i * 2.4 + 0.5, l = r * (1.2 + h1(i) * 1.6 * (0.4 + dmg)); ctx.lineWidth = u * 0.013 * (0.6 + dmg); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a + 0.18) * (r + l * 0.45), Math.sin(a + 0.18) * (r + l * 0.45)); ctx.lineTo(Math.cos(a - 0.05) * (r + l), Math.sin(a - 0.05) * (r + l)); ctx.stroke(); }
      ctx.restore();
    }
    const ay = H * 0.83, wave = (x, o) => ay + Math.sin(x * 0.018 + t * 3 + o) * u * 0.012;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff";
    [["🐟", 0.1, 0.1], ["👟", 0.92, 0.1], ["🍌", 0.3, 0.075], ["🥚", 0.84, 0.075]].forEach(([e, x, z], i) => { ctx.save(); ctx.translate(W * x, wave(W * x, 0) + u * 0.015); ctx.rotate(Math.sin(t * 2.4 + i * 2) * 0.3); ctx.font = Math.round(u * z) + "px " + FONT; ctx.fillText(e, 0, 0); ctx.restore(); });
    lara(k);
    for (const q of b.shots) {
      const x = lerp(k.mx, k.tx, q.k), y = lerp(k.my, k.ty, q.k);
      for (let i = 3; i >= 1; i--) { const z = Math.max(0, q.k - i * 0.07); ctx.globalAlpha = 1 - i * 0.24; ctx.fillStyle = q.c; disc(lerp(k.mx, k.tx, z), lerp(k.my, k.ty, z), u * (0.028 - i * 0.005)); } ctx.globalAlpha = 1;
      if (q.mg) { ctx.fillStyle = "#fff3c4"; disc(x, y, u * 0.016); } else { star(x, y, u * 0.042, u * 0.019); ctx.fillStyle = q.c; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); }
    }
    for (const q of b.goo) { ctx.globalAlpha = clamp(q.life * 3, 0, 1); ctx.fillStyle = q.c === 0 ? R.f : q.c === 1 ? R.belly : A.blood(); disc(q.x, q.y, q.r); } ctx.globalAlpha = 1;
    for (const [o, c, dy] of [[0, "rgba(170,235,60,0.6)", 0.05], [2.4, "rgba(120,205,40,0.82)", 0.095]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-30, H + 40); for (let x = -30; x <= W + 30; x += 14) ctx.lineTo(x, wave(x, o) + u * dy); ctx.lineTo(W + 30, H + 40); ctx.fill(); }
    ctx.fillStyle = "rgba(240,255,180,0.75)"; for (let i = 0; i < 12; i++) { const z = (t * 0.48 + h1(i)) % 1; disc(h1(i * 3) * W, H - z * (H - ay - u * 0.05), u * (0.006 + h1(i * 7) * 0.013) * (1 - z * 0.4)); }
    ctx.restore();
    if (b.ph === "luta") {
      const bw = Math.min(W * 0.76, 360), bh = 20, bx = (W - bw) / 2, by = 16 + A.safeTop();
      ctx.fillStyle = "rgba(43,29,74,0.8)"; round(bx - 5, by - 5, bw + 10, bh + 10, 15); ctx.fill(); ctx.fillStyle = "#4a1020"; round(bx, by, bw, bh, 10); ctx.fill();
      ctx.fillStyle = b.hit > 0.6 ? "#ffffff" : "#ff5b4d"; round(bx, by, Math.max(bh, bw * clamp(b.hp / b.max, 0, 1)), bh, 10); ctx.fill(); outlined(b.nome, W / 2, by + bh / 2 + 1, 15, C.txt, OUT);
      faixa(g, W, by + bh + Math.min(W * 0.108, 52) * 0.92, 1, bits, b.cor);
      if (!b.tocou && b.hold == null) {
        const s = "APERTE A ARMA!"; let z = clamp(u * 0.1, 26, 60); ctx.font = "bold " + Math.round(z) + "px " + FONT; const mw = W * (k.wide ? 0.4 : 0.86), tw = ctx.measureText(s).width; if (tw > mw) z *= mw / tw;
        outlined(s, k.wide ? W * 0.24 : W / 2, H * (k.wide ? 0.68 : 0.575), z * (1 + Math.sin(t * 12) * 0.05), "#ffe14d", OUT);
        ctx.strokeStyle = "rgba(255,225,77,0.95)"; ctx.lineWidth = u * 0.014; ctx.beginPath(); ctx.arc(k.gx, k.gy, u * (0.155 + 0.03 * Math.sin(t * 12)), 0, TAU); ctx.stroke();
        ctx.font = Math.round(u * 0.13) + "px " + FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.fillText("👆", k.gx, k.gy + u * (0.2 + 0.025 * Math.sin(t * 18)));
      }
    } else {
      const q = clamp(b.p / 0.8, 0, 1), L = M * 1.4 * Math.min(1, q * 2); ctx.save(); ctx.translate(k.tx, k.ty); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(255,240,170," + (0.25 + 0.5 * q) + ")";
      for (let i = 0; i < 16; i++) { const a = i * 0.3927 + b.p * 0.7, w2 = 0.03 + q * 0.13; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - w2) * L, Math.sin(a - w2) * L); ctx.lineTo(Math.cos(a + w2) * L, Math.sin(a + w2) * L); ctx.fill(); }
      ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#fffdf0"; disc(0, 0, u * 0.1 + q * q * q * M * 1.25); ctx.restore();
    }
  }
  return {
    CORES, start, update, draw, faixa, get on() { return !!b; }, get b() { return b; }, stop() { b = null; },
    down(id) { if (b) { b.hold = id; b.idle = 0; b.tocou = true; if (b.cd <= 0) shoot(); } }, up(id) { if (b && b.hold === id) b.hold = null; },
  };
};
