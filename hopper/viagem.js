/* ==========================================================================
   Viagem ao Espaço — o voo de foguete entre as fases do Lara Hopper.
   - Arrastar o dedo pilota o foguete (ele anda junto com o dedo, sem ficar
     escondido embaixo dele). O foguete atira sozinho quando tem alvo.
   - Ida: decolagem → nuvens → Lua → asteroides → hipervelocidade →
     Rex Astronauta (o filhote vem defender) → chegada no planeta.
   - Volta: cometas → discos voadores → hipervelocidade → entrada na
     atmosfera → pouso na neve.
   - Ninguém perde: batida espalha umas moedas, e dá para pegar de volta.
   Quem chama é o game.js: criaViagem(api) devolve start/update/draw/toque.
   ========================================================================== */
window.criaViagem = (A) => {
  "use strict";
  const { E, P, PL, ST, LN, eye, outlined, sfx, tone, noise, rumble, withCtx, pen, OUT } = A;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const h1 = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  let W = 1, H = 1, u = 40, HW = 5, VH = 20, V = null, ctx = null;
  const X = (x) => W / 2 + x * u, Y = (y) => y * u;
  function size(w, h) { W = w; H = h; u = Math.min(w / 10, h / 17); HW = Math.min(w / u / 2, 8); VH = h / u; }

  /* ---------------- desenhos prontos (feitos uma vez) ---------------- */
  const cache = new Map();
  function spr(name, w, h, draw) {
    let c = cache.get(name);
    if (!c) { c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); cache.set(name, c); }
    return c;
  }
  // brilho redondo e macio, para somar luz
  function glow(x, y, r, col, a) {
    const c = spr("g" + col, 64, 64, (g) => {
      const k = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      k.addColorStop(0, "rgba(" + col + ",1)"); k.addColorStop(0.35, "rgba(" + col + ",0.45)"); k.addColorStop(1, "rgba(" + col + ",0)");
      g.fillStyle = k; g.fillRect(0, 0, 64, 64);
    });
    ctx.globalAlpha = a == null ? 1 : a;
    ctx.drawImage(c, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }
  function nebula(ida) {
    return spr("neb" + (ida ? 1 : 2), 192, 384, (g, w, h) => {
      g.fillStyle = "#0a0524"; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "lighter";
      const cols = ida ? ["90,30,170", "20,70,170", "190,40,130", "20,130,150"] : ["20,90,170", "110,40,180", "30,150,130", "200,90,50"];
      for (let i = 0; i < 34; i++) {
        const x = h1(i * 3.1) * w, y = h1(i * 7.7) * h, r = 26 + h1(i * 1.9) * 74, c = cols[i % 4], a = 0.1 + h1(i * 5.3) * 0.16;
        for (const oy of [-h, 0, h]) {
          const k = g.createRadialGradient(x, y + oy, 0, x, y + oy, r);
          k.addColorStop(0, "rgba(" + c + "," + a + ")"); k.addColorStop(1, "rgba(" + c + ",0)");
          g.fillStyle = k; g.fillRect(x - r, y + oy - r, r * 2, r * 2);
        }
      }
    });
  }
  function starTile(k) {
    return spr("st" + k, 256, 256, (g) => {
      const n = [70, 34, 12][k];
      for (let i = 0; i < n; i++) {
        const x = h1(i * 9.7 + k * 31) * 250 + 3, y = h1(i * 4.3 + k * 77) * 250 + 3, r = [0.6, 1.1, 1.7][k] * (0.6 + h1(i * 2.2) * 0.7);
        g.fillStyle = ["#ffffff", "#cfe4ff", "#ffe9c4", "#f0ccff"][i % 4]; g.globalAlpha = 0.5 + h1(i) * 0.5;
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
    });
  }
  function planet(kind) {
    return spr("pl" + kind, 520, 520, (g) => {
      const R = 190, C = 260, D = { moon: ["#f3f3fb", "#a9a9c2", "200,215,255"], earth: ["#6fd0ff", "#1c64c8", "120,200,255"], ringed: ["#ffe2a8", "#d98a4a", "255,200,130"],
        gas: ["#ffb3c9", "#c14f8f", "255,140,200"], purple: ["#c7a4ff", "#6a43c0", "170,130,255"], ice: ["#dffbff", "#5cb8e0", "150,230,255"] }[kind];
      const RR = kind === "ringed" ? R * 0.72 : R;
      const at = g.createRadialGradient(C, C, RR * 0.94, C, C, RR * 1.3);
      at.addColorStop(0, "rgba(" + D[2] + ",0.6)"); at.addColorStop(1, "rgba(" + D[2] + ",0)"); g.fillStyle = at; g.fillRect(0, 0, 520, 520);
      const ring = (a0, a1) => {
        for (const [r, w, c] of [[1.62, 26, "rgba(255,226,170,0.85)"], [1.42, 12, "rgba(214,160,110,0.8)"], [1.8, 7, "rgba(255,240,210,0.6)"]]) {
          g.beginPath(); g.ellipse(C, C, R * r * 0.73, R * r * 0.2, -0.32, a0, a1); g.strokeStyle = c; g.lineWidth = w * 0.7; g.stroke();
        }
      };
      if (kind === "ringed") ring(Math.PI, TAU);
      g.save(); g.beginPath(); g.arc(C, C, RR, 0, TAU); g.clip();
      const b = g.createLinearGradient(C - RR, C - RR, C + RR, C + RR); b.addColorStop(0, D[0]); b.addColorStop(1, D[1]); g.fillStyle = b; g.fillRect(0, 0, 520, 520);
      if (kind === "moon" || kind === "purple" || kind === "ice") {
        for (let i = 0; i < 20; i++) {
          const a = h1(i * 3.3) * TAU, q = Math.sqrt(h1(i * 8.1)) * RR * 0.93, r = 8 + h1(i * 5.7) * 32, x = C + Math.cos(a) * q, y = C + Math.sin(a) * q;
          g.fillStyle = kind === "moon" ? "rgba(120,120,150,0.42)" : kind === "ice" ? "rgba(255,255,255,0.5)" : "rgba(80,40,150,0.45)"; g.beginPath(); g.ellipse(x, y, r, r * 0.86, 0, 0, TAU); g.fill();
          g.strokeStyle = "rgba(255,255,255,0.4)"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0.3, 2.1); g.stroke();
        }
        if (kind === "purple") for (let i = 0; i < 12; i++) { const a = h1(i * 6.1) * TAU, q = Math.sqrt(h1(i * 2.7)) * RR * 0.85; g.fillStyle = ["#5cf0c0", "#58e0ff", "#ff8fd0"][i % 3]; g.beginPath(); g.moveTo(C + Math.cos(a) * q - 9, C + Math.sin(a) * q + 10); g.lineTo(C + Math.cos(a) * q, C + Math.sin(a) * q - 20); g.lineTo(C + Math.cos(a) * q + 9, C + Math.sin(a) * q + 10); g.fill(); }
      } else if (kind === "earth") {
        g.fillStyle = "#4cc465";
        for (const [x, y, rx, ry, r] of [[-70, -60, 72, 48, 0.4], [-30, 30, 34, 72, -0.2], [90, 10, 62, 76, 0.3], [60, -110, 80, 34, 0.1], [-120, 70, 34, 26, 0], [20, 150, 90, 26, 0]]) { g.beginPath(); g.ellipse(C + x, C + y, rx, ry, r, 0, TAU); g.fill(); }
        g.fillStyle = "#f2e2a0"; g.beginPath(); g.ellipse(C + 88, C - 6, 32, 24, 0.3, 0, TAU); g.fill();
        g.fillStyle = "rgba(255,255,255,0.85)";
        for (let i = 0; i < 13; i++) { const y = C - 150 + i * 25, x = C + (h1(i * 4.4) - 0.5) * 260; g.beginPath(); g.ellipse(x, y, 34 + h1(i) * 40, 7 + h1(i * 2) * 6, -0.15, 0, TAU); g.fill(); }
      } else {
        for (let i = 0; i < 11; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,0.2)" : "rgba(120,40,60,0.16)"; g.beginPath(); g.ellipse(C, C - RR + (i + 0.5) * RR * 0.18, RR * 1.1, RR * (0.05 + h1(i) * 0.06), 0, 0, TAU); g.fill(); }
        if (kind === "gas") { g.fillStyle = "#ff6f91"; g.beginPath(); g.ellipse(C + 62, C + 52, 46, 26, 0, 0, TAU); g.fill(); g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 5; g.stroke(); }
      }
      const sh = g.createRadialGradient(C - RR * 0.45, C - RR * 0.5, RR * 0.3, C - RR * 0.1, C - RR * 0.1, RR * 1.35);
      sh.addColorStop(0, "rgba(255,255,255,0.28)"); sh.addColorStop(0.4, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(8,0,40,0.82)"); g.fillStyle = sh; g.fillRect(0, 0, 520, 520);
      g.restore();
      if (kind === "ringed") ring(0, Math.PI);
    });
  }
  // nebulosa + estrelas pequenas numa imagem só, do tamanho da tela (barato de desenhar)
  let base = null, baseKey = "";
  function ceu(ida, off) {
    const nh = Math.ceil(Math.max(W * 2, H * 1.1) / 256) * 256, key = ida + "|" + W + "|" + H;
    if (key !== baseKey) {
      baseKey = key; base = document.createElement("canvas"); base.width = Math.ceil(W); base.height = nh; const g = base.getContext("2d", { alpha: false });
      g.drawImage(nebula(ida), 0, 0, W, nh); for (const k of [0, 1]) for (let y = 0; y < nh; y += 256) for (let x = -k * 90; x < W; x += 256) g.drawImage(starTile(k), x, y, 256, 256);
    }
    const o = Math.round(((off % nh) + nh) % nh); if (o > 0) ctx.drawImage(base, 0, o - nh); if (o < H) ctx.drawImage(base, 0, o); if (o + nh < H) ctx.drawImage(base, 0, o + nh);
  }
  const drawPlanet = (k, x, y, R) => { const s = R * 520 / 190; ctx.drawImage(planet(k), x - s / 2, y - s / 2, s, s); };
  function rock(i, gold) {
    return spr("rk" + i + gold, 160, 160, (g) => {
      g.translate(80, 80); g.scale(62, 62); g.lineJoin = "round";
      const n = 11, pts = []; for (let k = 0; k < n; k++) { const a = (k / n) * TAU, r = 0.82 + h1(i * 17 + k * 3.3) * 0.32; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      const path = () => { g.beginPath(); pts.forEach((p, k) => { const q = pts[(k + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; k ? g.quadraticCurveTo(p[0], p[1], m[0], m[1]) : g.moveTo((pts[n - 1][0] + p[0]) / 2, (pts[n - 1][1] + p[1]) / 2) || g.quadraticCurveTo(p[0], p[1], m[0], m[1]); }); g.closePath(); };
      path(); const c = g.createRadialGradient(-0.4, -0.45, 0.1, 0, 0, 1.25);
      for (const [o, col] of gold ? [[0, "#fff6b8"], [0.45, "#ffc62e"], [1, "#b86a00"]] : [[0, "#d3c6e8"], [0.45, "#8d7bab"], [1, "#3f3160"]]) c.addColorStop(o, col);
      g.fillStyle = c; g.fill(); g.save(); g.clip();
      for (let k = 0; k < 6; k++) { const x = (h1(i * 5 + k) - 0.5) * 1.4, y = (h1(i * 9 + k * 2) - 0.5) * 1.4, r = 0.1 + h1(k + i) * 0.16; g.fillStyle = gold ? "rgba(150,80,0,0.4)" : "rgba(40,25,70,0.45)"; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 0.045; g.beginPath(); g.arc(x, y, r, 0.4, 2.2); g.stroke(); }
      g.restore(); path(); g.strokeStyle = OUT; g.lineWidth = 0.1; g.stroke();
    });
  }
  function cloud(i, tint) {
    return spr("cl" + i + tint, 300, 170, (g) => {
      const b = []; for (let k = 0; k < 7; k++) b.push([50 + k * 33, 105 - Math.sin((k / 6) * Math.PI) * 42 + h1(i * 7 + k) * 16, 27 + Math.sin((k / 6) * Math.PI) * 24 + h1(i + k * 3) * 8]);
      const fill = (dy, c) => { g.fillStyle = c; for (const [x, y, r] of b) { g.beginPath(); g.arc(x, y + dy, r, 0, TAU); g.fill(); } };
      fill(10, tint || "#b9d8f2"); fill(0, "#ffffff"); g.globalAlpha = 0.5; g.fillStyle = "#ffffff"; g.fillRect(40, 118, 0, 0);
    });
  }

  /* ---------------- formações de moedas ---------------- */
  const SH = {
    heart: [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."],
    star: ["...#...", "..###..", "#######", ".#####.", ".##.##.", "##...##"],
    smile: [".#...#.", ".#...#.", ".......", "#.....#", ".#####."],
    L: ["#...", "#...", "#...", "#...", "####"], A: [".##.", "#..#", "####", "#..#", "#..#"], R: ["###.", "#..#", "###.", "#.#.", "#..#"],
    up: ["...#...", "..###..", ".#.#.#.", "...#...", "...#..."],
    egg: [".###.", "#####", "#####", "#####", ".###."],
  };
  let gid = 0;
  const edge = () => (V.sgn > 0 ? -1 : VH + 1);
  function coin(x, dy, g, big) { V.items.push({ k: big ? "big" : "coin", x: clamp(x, -HW + 0.5, HW - 0.5), y: edge() - V.sgn * dy, vx: 0, vy: 0, ph: dy * 0.12, g }); if (g) g.n++; }
  const group = () => ({ id: ++gid, n: 0, got: 0 });
  function shape(name, cx, sp) { const b = SH[name], g = group(), w = b[0].length; b.forEach((r, j) => { for (let i = 0; i < w; i++) if (r[i] === "#") coin(cx + (i - (w - 1) / 2) * sp, (b.length - 1 - j) * sp * (V.sgn > 0 ? 1 : -1) + (V.sgn > 0 ? 0 : b.length * sp), g); }); }
  function word() { const g = group(), sp = Math.min(0.56, (HW * 2 - 1) / 18); "LARA".split("").forEach((c, q) => SH[c].forEach((r, j) => { for (let i = 0; i < 4; i++) if (r[i] === "#") coin((q * 4.8 + i - 8.7) * sp, (4 - j) * sp * 1.1, g); })); }
  function snake(cx, amp, n, turns, sp) { const g = group(); for (let i = 0; i < n; i++) coin(cx + Math.sin((i / n) * TAU * turns) * amp, i * (sp || 0.72), g); }
  function wall(x) { const g = group(); for (let i = 0; i < 8; i++) { coin(x - 0.35, i * 0.7, g); coin(x + 0.35, i * 0.7, g); } }
  function power(k) { V.items.push({ k, x: rand(-HW + 1.5, HW - 1.5), y: edge(), vx: 0, vy: 0, ph: 0 }); }

  /* ---------------- bichos, pedras e obstáculos ---------------- */
  function foe(k, o) { V.foes.push(Object.assign({ k, x: rand(-HW + 0.8, HW - 0.8), y: edge() - V.sgn * 0.5, vx: 0, vy: 0, r: 0.8, hp: 1, rot: rand(0, 6), vr: 0, fl: 0, t: rand(0, 6), i: Math.floor(rand(0, 5)), sc: 1 }, o)); }
  function ast(big, gold) { const r = big ? rand(1.15, 1.5) : rand(0.55, 0.8); foe("ast", { r, hp: big ? 4 : 1, gold, vx: rand(-0.5, 0.5), vy: rand(0.4, 2.2), vr: rand(-1.6, 1.6) }); }
  function ufo() { foe("ufo", { x: rand(-HW + 1.5, HW - 1.5), r: 0.85, hp: 3, vy: -V.scroll + 1.3, x0: 0, cd: rand(1.2, 2.4) }); const f = V.foes[V.foes.length - 1]; f.x0 = f.x; }
  function comet() { const s = Math.random() < 0.5 ? -1 : 1; foe("comet", { x: s * (HW + 1), y: rand(-1, VH * 0.35), vx: -s * rand(3.5, 5), vy: -V.scroll + rand(3.5, 5), r: 0.55, hp: 2, vr: 5 }); }

  /* ---------------- roteiro ---------------- */
  // cada fase: duração, velocidade e o que aparece (at = segundo exato; ev = de tanto em tanto)
  const IDA = [
    { n: "conta", d: 1.9, s: 0 },
    { n: "sobe", d: 2.6, s: 5, txt: "DECOLAR! 🚀" },
    { n: "ceu", d: 10, s: 6.5, at: [[0.2, () => snake(0, HW * 0.55, 22, 1.5)], [3.4, () => wall(-HW * 0.5)], [4.4, () => wall(HW * 0.5)], [6.6, () => shape("up", 0, 0.7)]], ev: [[1.7, () => foe("balao", { r: 0.95, vy: -2.6, hp: 2 })], [2.3, () => foe("passaro", { r: 0.45, x: -HW - 0.5, y: rand(1, VH * 0.4), vx: rand(2.2, 3.4), vy: -4.5 })]] },
    { n: "lua", d: 14.5, s: 6, txt: "O ESPAÇO!", at: [[0, () => bg("moon", 0.72, -4.2, 3.6, 0.62)], [1.2, () => power("ima")], [3.0, () => word()], [6.6, () => shape("heart", -HW * 0.25, 0.66)], [8.6, () => shape("star", HW * 0.25, 0.66)], [10.8, () => shape("smile", 0, 0.75)]], ev: [[2.4, () => foe("sat", { r: 0.85, vr: 0.5, vx: rand(-0.6, 0.6), vy: -2, hp: 3 })], [1.9, () => ast(false)]] },
    { n: "pedras", d: 14, s: 7, txt: "ASTEROIDES! ☄️", at: [[0, () => bg("ringed", 0.18, -3, 2.4, 0.4)], [0.6, () => power("tri")], [7, () => power("bolha")], [4, () => snake(0, HW * 0.6, 16, 1)], [9.5, () => shape("star", 0, 0.7)]], ev: [[0.62, () => ast(Math.random() < 0.3)], [3.1, () => ast(true, true)]] },
    { n: "warp", d: 8, s: 15, txt: "HIPERVELOCIDADE!", at: [], ev: [[0.1, () => { const a = V.tp * 2.7; coin(Math.sin(a) * HW * 0.66, 0); if (V.tp > 3) coin(Math.sin(a + Math.PI) * HW * 0.66, 0); }]] },
    { n: "chefe", d: 999, s: 4, at: [[0, () => { bg("gas", 0.85, -3.4, 3, 0.28); V.boss = mkBoss(); }], [6, () => power("tri")], [16, () => power("ima")], [22, () => power("tri")]] },
    { n: "chega", d: 5.2, s: 5, txt: "PLANETA À VISTA!", at: [[0, () => { V.dest = "purple"; }]], ev: [[0.16, () => coin(Math.sin(V.tp * 2.4) * HW * 0.5, 0)]] },
  ];
  const VOLTA = [
    { n: "conta", d: 1.9, s: 0 },
    { n: "sobe", d: 2.4, s: 5, txt: "PRA CASA! 🌎" },
    { n: "cometas", d: 13, s: 6.5, txt: "CHUVA DE COMETAS!", at: [[0, () => bg("ringed", 0.2, -3, 2.8, 0.5)], [0.4, () => power("ima")], [1.4, () => shape("egg", 0, 0.75)], [4.4, () => snake(0, HW * 0.6, 20, 1.5)], [8.6, () => shape("heart", 0, 0.75)]], ev: [[1.05, comet], [1.5, () => ast(Math.random() < 0.4)], [4, () => ast(true, true)]] },
    { n: "discos", d: 14, s: 5.5, txt: "DISCOS VOADORES! 🛸", at: [[0, () => bg("ice", 0.8, -4, 3, 0.4)], [0.3, () => power("tri")], [2, () => wall(0)], [7, () => power("bolha")], [9, () => shape("star", 0, 0.7)]], ev: [[1.7, ufo], [2.4, () => ast(false, Math.random() < 0.4)]] },
    { n: "warp", d: 7, s: 15, txt: "HIPERVELOCIDADE!", ev: [[0.1, () => { const a = V.tp * 2.9; coin(Math.sin(a) * HW * 0.66, 0); if (V.tp > 2.5) coin(Math.sin(a + Math.PI) * HW * 0.66, 0); }]] },
    { n: "terra", d: 4.6, s: 5, txt: "A TERRA!", at: [[0, () => { V.dest = "earth"; }]], ev: [[0.16, () => coin(Math.sin(V.tp * 2.4) * HW * 0.5, 0)]] },
    { n: "fogo", d: 9, s: 8, txt: "SEGURA FIRME! 🔥", flip: true, at: [[0, () => { V.dest = null; }], [0.3, () => power("ima")]], ev: [[0.13, () => coin(Math.sin(V.tp * 1.9) * HW * 0.62, 0)], [1.5, () => foe("passaro", { r: 0.45, x: -HW - 0.5, y: rand(VH * 0.5, VH), vx: rand(2, 3), vy: 5 })]] },
    { n: "pousa", d: 3.6, s: 3, flip: true },
  ];
  const bg = (k, fx, y, R, sp) => V.bgs.push({ k, x: (fx - 0.5) * 2 * HW, y, R, sp });

  function start(dir, onEnd) {
    size(W, H);
    V = { dir, onEnd, t: 0, script: dir > 0 ? IDA : VOLTA, pi: -1, tp: 0, scroll: 0, sgn: 1, ev: [], items: [], foes: [], shots: [], bad: [], parts: [], texts: [], bgs: [], rings: [],
      coins: 0, lost: 0, chain: 0, chainT: 0, shake: 0, flash: 0, slow: 0, sky: dir > 0 ? 0 : 1, dist: 0, boss: null, dest: null, pw: { ima: 0, tri: 0, bolha: 0 }, fireT: 0, done: false, fuel: 0, pal: null, total: 0,
      r: { x: 0, y: VH * 0.78, tx: 0, ty: VH * 0.74, inv: 0, spin: 0, tilt: 0 } };
    V.total = V.script.reduce((s, p) => s + Math.min(p.d, 30), 0);
    next();
  }
  function next() {
    V.pi++; V.tp = 0;
    const p = V.script[V.pi];
    if (!p) { finish(); return; }
    V.p = p; V.ev = (p.ev || []).map((e) => e[0] * 0.5); V.ai = 0;
    V.sgn = p.flip ? -1 : 1;
    if (p.txt) say(p.txt, "#ffd23f", 1.15);
    if (p.n === "sobe") { noise(3, 0.5, 600); tone(80, 2.6, "sawtooth", 0.18, 0, 260); rumble(600, 1); V.shake = 14; }
    if (p.n === "warp") { V.flash = 0.5; V.foes = []; V.bad = []; for (let i = 0; i < 12; i++) tone(260 * Math.pow(1.13, i), 0.16, "triangle", 0.09, i * 0.06); rumble(250, 0.7); A.music(1.45); }
    else if (p.n === "chefe") { V.flash = 0.4; A.musicOff(); }
    else if (p.n === "chega" || p.n === "terra") A.music(1.15);
    if (p.n === "fogo") { V.flash = 1; V.items = []; V.foes = []; V.bgs = []; noise(4, 0.35, 500); V.r.ty = VH * 0.42; }
    if (p.n === "pousa") { V.foes = []; V.r.tx = 0; }
  }
  function finish() { if (V.done) return; V.done = true; const f = V.onEnd, c = V.coins; V.active = false; f(c); }
  function say(s, col, k, y) { V.texts = V.texts.filter((t) => t.y !== (y || 0.24)); V.texts.push({ s, col, k: k || 1, y: y || 0.24, life: 2.1, max: 2.1 }); }
  function pop(s, x, y, col, k) { V.texts.push({ s, col, k: k || 0.7, wx: x, wy: y, life: 0.9, max: 0.9 }); }

  /* ---------------- partículas ---------------- */
  function part(x, y, vx, vy, life, r, col, add) { if (V.parts.length < 420) V.parts.push({ x, y, vx, vy, life, max: life, r, col, add }); }
  function boom(x, y, k, cols) {
    const n = Math.round(12 + k * 12);
    for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(1, 5.5) * k; part(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(0.35, 0.8), rand(0.12, 0.42) * k, pick(cols || ["255,190,80", "255,110,60", "255,240,190"]), true); }
    V.rings.push({ x, y, r: 0.3, v: 7 * k, life: 0.45, max: 0.45 });
  }
  function scatter(x, y, n) { for (let i = 0; i < n; i++) { const a = rand(-Math.PI, 0); V.items.push({ k: "coin", x, y, vx: Math.cos(a) * rand(1.5, 4.5), vy: Math.sin(a) * rand(2, 6) - V.scroll * V.sgn, ph: Math.random(), free: 0.35 }); } }

  /* ---------------- o Rex Astronauta e o filhote ---------------- */
  function mkBoss() { return { x: 0, y: -4.5, hp: 44, max: 44, st: "entra", t: 0, open: 0.1, fl: 0, n: 0, roar: false, die: 0, kid: { st: "off", a: 0, x: 0, y: -3, hp: 4, t: 0, fl: 0 } }; }
  function updBoss(dt) {
    const b = V.boss, r = V.r, K = b.kid, yb = VH * 0.235;
    b.t += dt; b.fl = Math.max(0, b.fl - dt); K.fl = Math.max(0, K.fl - dt); K.t += dt;
    if (b.st === "entra") {
      b.y = lerp(b.y, yb, 1 - Math.exp(-dt * 1.7)); b.open = lerp(b.open, b.t > 1.7 && b.t < 3.2 ? 1 : 0.1, 1 - Math.exp(-dt * 9));
      if (!b.roar && b.t > 1.7) { b.roar = true; sfx.roar(); rumble(700, 1); V.shake = 24; say("O REX ASTRONAUTA!", "#ff5b4d", 1.1, 0.5); }
      if (b.t > 3.6 && K.st === "off") { K.st = "vem"; K.t = 0; K.y = -2; A.music(0); sfx.power(); say("O FILHOTE VEIO DEFENDER!", "#7dffb0", 0.95, 0.5); A.speak("Não mexe com a mamãe!", 1.9); }
      if (b.t > 5.4) { b.st = "anda"; b.t = 0; }
    } else if (b.st === "anda") {
      b.x = lerp(b.x, Math.sin(V.t * 0.8) * HW * 0.42, 1 - Math.exp(-dt * 1.5)); b.y = yb + Math.sin(V.t * 1.7) * 0.25; b.open = lerp(b.open, 0.12, dt * 6);
      if (b.t > (b.hp < b.max / 2 ? 1.6 : 2.4)) { b.t = 0; b.n++; b.st = b.n % 3 === 0 ? "suga" : "cospe"; b.k = 0; if (b.st === "suga") { say("CUIDADO, ELE VAI SUGAR!", "#9be7ff", 0.9, 0.5); noise(2.4, 0.3, 900); } }
    } else if (b.st === "cospe") {
      b.open = lerp(b.open, 1, 1 - Math.exp(-dt * 8));
      const n = b.hp < b.max / 2 ? 5 : 3;
      if (b.t > 0.55 + b.k * 0.22 && b.k < n) { const a = Math.PI / 2 + (b.k - (n - 1) / 2) * 0.34 + (Math.random() - 0.5) * 0.1; foe("ast", { x: b.x, y: b.y + 1.6, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4 - V.scroll, r: 0.55, hp: 1, vr: 4, gold: b.k === (n >> 1) }); b.k++; tone(240, 0.12, "square", 0.1, 0, 90); }
      if (b.t > 0.9 + n * 0.22) { b.st = "anda"; b.t = 0; }
    } else if (b.st === "suga") {
      b.open = lerp(b.open, 1.15, 1 - Math.exp(-dt * 8)); V.shake = Math.max(V.shake, 3);
      r.ty -= dt * 2.1; r.tx += (b.x - r.x) * dt * 0.5;
      if (Math.random() < 0.7) { const a = rand(0.1, Math.PI - 0.1), d = rand(4, 8); part(b.x + Math.cos(a) * d, b.y + 1.2 + Math.sin(a) * d, -Math.cos(a) * d * 1.6, -Math.sin(a) * d * 1.6, 0.55, 0.13, "170,225,255", true); }
      if (b.t > 2.4) { b.st = "anda"; b.t = 0; scatter(b.x, b.y + 1.5, 7); }
      if (Math.hypot(r.x - b.x, r.y - b.y - 1) < 1.5) bump(b.x, b.y);
    } else if (b.st === "morre") {
      b.die += dt; b.x += Math.sin(b.die * 40) * 0.06; b.open = 0.6;
      if (Math.random() < dt * 14) { boom(b.x + rand(-2.4, 2.4), b.y + rand(-2.4, 2), rand(0.6, 1.2)); V.shake = Math.max(V.shake, 10); }
      if (b.die > 1.7) {
        for (let i = 0; i < 6; i++) boom(b.x + rand(-1.6, 1.6), b.y + rand(-1.6, 1.6), 1.8, i % 2 ? ["255,220,90", "255,255,255"] : ["125,255,176", "154,107,255"]);
        for (let i = 0; i < 55; i++) { const a = rand(0, TAU), v = rand(2, 9); V.items.push({ k: i % 11 === 0 ? "big" : "coin", x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - V.scroll, ph: Math.random(), free: 0.9, home: 1.3 }); }
        sfx.bigBoom(); rumble(500, 1); V.shake = 34; V.flash = 0.9; b.st = "fim"; b.t = 0; K.st = "amigo"; K.t = 0;
        say("BUUUM! QUANTA MOEDA!", "#ffd23f", 1.1, 0.4);
      }
    } else if (b.st === "fim") {
      if (b.t > 2.2 && !b.fr) { b.fr = true; say("O FILHOTE VIROU SEU AMIGO!", "#7dffb0", 0.95, 0.4); sfx.power(); for (let i = 0; i < 14; i++) part(K.x, K.y, rand(-3, 3), rand(-3, 3), 0.8, 0.2, "255,140,200", true); }
      if (b.t > 4.4) { V.boss = null; V.pal = K; next(); return; }
    }
    // cansou? depois de um tempão ele fica mais fraco (ninguém trava aqui)
    if (V.tp > 38 && b.hp > 6 && b.st !== "morre" && b.st !== "fim") { b.hp = 6; say("ELE CANSOU! ATIRA!", "#ffd23f", 1, 0.5); }
    // o filhote, no disquinho dele, fica na frente tomando os tiros
    if (K.st === "vem") { K.x = lerp(K.x, b.x, dt * 3); K.y = lerp(K.y, b.y + 3.3, 1 - Math.exp(-dt * 3)); if (K.t > 1.5) K.st = "guarda"; }
    else if (K.st === "guarda") { const sp = (b.hp < b.max / 2 ? 4.2 : 3.2) * dt; K.x += clamp(r.x - K.x, -sp, sp); K.y = lerp(K.y, b.y + 3.4 + Math.sin(K.t * 5) * 0.15, dt * 5); }
    else if (K.st === "tonto") { K.x += Math.sin(K.t * 7) * dt * 1.5; K.y = lerp(K.y, b.y + 4.4, dt * 2); if (K.t > 4.5) { K.st = "guarda"; K.hp = 4; K.t = 0; } }
    else if (K.st === "amigo") { K.x = lerp(K.x, r.x + 1.7, dt * 2.5); K.y = lerp(K.y, r.y - 0.3, dt * 2.5); }
  }
  function hitBoss(x, y) {
    const b = V.boss, open = b.open > 0.7, d = open ? 2 : 1;
    b.hp -= d; b.fl = 0.09; part(x, y, rand(-2, 2), rand(1, 3), 0.3, 0.3, "255,240,180", true);
    if (Math.random() < 0.3) sfx.bossHit();
    if (open && Math.random() < 0.2) pop("NA BOCA! x2", b.x + (V.r.x > b.x ? -2 : 2), b.y + 3.4, "#ffd23f", 0.75);
    if (b.hp <= 0 && b.st !== "morre") { b.hp = 0; b.st = "morre"; b.die = 0; V.foes = []; A.musicOff(); if (b.kid.st !== "tonto") { b.kid.st = "tonto"; b.kid.t = -9; } }
  }

  /* ---------------- batida, coleta ---------------- */
  function bump(x) {
    const r = V.r; if (r.inv > 0) return;
    if (V.pw.bolha > 0) { V.pw.bolha = 0; r.inv = 1.2; sfx.pop(); pop("PLOC!", r.x, r.y - 1.6, "#9be7ff", 1); V.rings.push({ x: r.x, y: r.y, r: 1, v: 6, life: 0.4, max: 0.4 }); return; }
    r.inv = 1.7; r.spin = 1; V.shake = 14; V.chain = 0; r.tx = clamp(r.x + Math.sign(r.x - x || 1) * 1.4, -HW + 1, HW - 1);
    sfx.boing(); rumble(120, 0.7);
    const n = Math.min(6, V.coins); V.coins -= n; if (n) scatter(r.x, r.y - 0.8, n);
    pop("Ai!", r.x, r.y - 1.6, "#ffffff", 1);
  }
  function grab(c) {
    const n = c.k === "big" ? 5 : 1; V.coins += n;
    V.chain = V.chainT > 0 ? V.chain + 1 : 1; V.chainT = 0.9;
    // a escadinha de notas sobe enquanto ela não erra
    const s = [0, 2, 4, 7, 9][V.chain % 5] + 12 * Math.min(2, Math.floor(V.chain / 5) % 3);
    tone(660 * Math.pow(2, s / 12), 0.1, "triangle", 0.12); if (n > 1) sfx.star();
    part(c.x, c.y, 0, 0, 0.25, 0.55, "255,220,110", true);
    if (V.chain > 0 && V.chain % 20 === 0) { pop(V.chain + " SEGUIDAS!", V.r.x, V.r.y - 2, "#ff8fd0", 0.95); sfx.combo(4); }
    if (c.g && ++c.g.got === c.g.n && c.g.n > 4) { V.coins += 5; say("PERFEITO! +5", "#7dffb0", 1, 0.36); sfx.power(); }
  }

  /* ---------------- atualização ---------------- */
  function update(dt) {
    if (!V || V.done) return;
    V.t += dt; V.tp += dt;
    const p = V.p, r = V.r, flying = p.n !== "conta" && p.n !== "sobe" && p.n !== "pousa";
    if (p.n === "conta" && Math.floor(V.tp / 0.6) !== Math.floor((V.tp - dt) / 0.6) && V.tp < 1.8) tone(660, 0.15, "square", 0.12);
    V.scroll = lerp(V.scroll, p.s, 1 - Math.exp(-dt * 2.2)); V.dist += V.scroll * dt * V.sgn;
    const skyTo = p.n === "conta" || p.n === "sobe" ? (V.dir > 0 ? 0 : 1) : p.n === "ceu" ? clamp((V.tp - 4) / 6, 0, 0.92) : p.n === "fogo" ? 1 - clamp(V.tp / 2.6, 0, 1) : p.n === "pousa" ? 0 : 1;
    V.sky = p.n === "conta" || p.n === "fogo" ? skyTo : lerp(V.sky, skyTo, 1 - Math.exp(-dt * 2));
    for (const [i, a] of (p.at || []).entries()) if (i === V.ai && V.tp >= a[0]) { V.ai++; a[1](); }
    if (p.ev && V.tp < p.d - 1) p.ev.forEach((e, i) => { V.ev[i] -= dt; if (V.ev[i] <= 0) { V.ev[i] += e[0]; e[1](); } });

    // pilotar
    const ax = A.axis();
    if (flying) { r.tx += ax[0] * dt * 9; r.ty += ax[1] * dt * 8; }
    r.tx = clamp(r.tx, -HW + 0.7, HW - 0.7); r.ty = clamp(r.ty, VH * 0.3, VH * (V.sgn < 0 ? 0.7 : 0.88));
    if (p.n === "conta") { r.y = VH * 0.78; r.x = 0; }
    else if (p.n === "sobe") { r.y = lerp(r.y, VH * 0.68, 1 - Math.exp(-dt * 1.4)); r.ty = r.y; r.x = lerp(r.x, r.tx, dt * 4); V.shake = Math.max(V.shake, 5); }
    else if (p.n === "pousa") { r.x = lerp(r.x, 0, dt * 3); r.y = lerp(r.y, VH * 0.72, 1 - Math.exp(-dt * 2)); if (V.tp > 2.2 && !V.landed) { V.landed = true; sfx.thump(1); rumble(150, 0.8); V.shake = 10; for (let i = 0; i < 24; i++) part(rand(-2, 2), VH * 0.8, rand(-4, 4), rand(-2, 0), 0.9, rand(0.3, 0.7), "255,255,255", false); say("CHEGAMOS! ❄️", "#ffd23f", 1.2); } }
    else { const k = 1 - Math.exp(-dt * 13); r.x += (r.tx - r.x) * k; r.y += (r.ty - r.y) * k; }
    r.tilt = lerp(r.tilt, clamp((r.tx - r.x) * 0.55, -0.5, 0.5), 1 - Math.exp(-dt * 10));
    r.inv = Math.max(0, r.inv - dt); r.spin = Math.max(0, r.spin - dt * 1.6);
    for (const k in V.pw) V.pw[k] = Math.max(0, V.pw[k] - dt);
    V.chainT = Math.max(0, V.chainT - dt); V.shake = Math.max(0, V.shake - dt * 26); V.flash = Math.max(0, V.flash - dt * 1.6);

    // fogo do motor + rastro escolhido na lojinha
    if (p.n !== "conta" && !(V.landed)) {
      for (let i = 0; i < 2; i++) part(r.x + rand(-0.18, 0.18), r.y + 1.25, rand(-0.7, 0.7) - r.tilt * 3, rand(4, 8) + (p.n === "warp" ? 5 : 0), rand(0.2, 0.45), rand(0.22, 0.42), i ? "255,150,50" : p.n === "warp" ? "110,220,255" : "255,220,110", true);
      if (A.trail() && Math.random() < dt * 16) V.parts.push({ x: r.x + rand(-0.35, 0.35), y: r.y + 1.5, vx: rand(-0.6, 0.6), vy: rand(2.5, 4), life: 0.9, max: 0.9, r: 0.3, tr: Math.floor(V.t * 16) });
    }
    // atira sozinho quando tem alvo na tela
    V.fireT -= dt;
    const alvo = V.boss ? V.boss.st !== "entra" && V.boss.st !== "morre" && V.boss.st !== "fim" : V.sgn > 0 && V.foes.some((f) => f.y > -0.5 && f.y < r.y && f.k !== "balao" && Math.abs(f.x - r.x) < 3.5);
    if (flying && alvo && V.fireT <= 0) {
      V.fireT = 0.19; for (const a of V.pw.tri > 0 ? [-0.2, 0, 0.2] : [0]) V.shots.push({ x: r.x, y: r.y - 1.5, vx: Math.sin(a) * 17, vy: -17 * Math.cos(a), c: a < 0 ? "#ff5d8f" : a > 0 ? "#4db5ff" : "#ffd23f" });
      tone(1150, 0.07, "square", 0.022, 0, 420);
    }
    for (const s of V.shots) { s.x += s.vx * dt; s.y += s.vy * dt; }
    if (V.pal) { const K = V.pal; K.t += dt; K.x = lerp(K.x, r.x + (r.x > HW - 2.2 ? -1.8 : 1.8), dt * 3); K.y = lerp(K.y, r.y + Math.sin(K.t * 3) * 0.3, dt * 3); }
    if (V.boss) updBoss(dt);
    if (!V || V.done) return;

    // moedas e poderes
    const mag = V.pw.ima > 0 ? 4.6 : 1.5;
    V.items = V.items.filter((c) => {
      if (c.free > 0) c.free -= dt;
      c.ph += dt * 1.1; c.vx *= 1 - dt * 1.4; if (c.free != null) c.vy = lerp(c.vy, 0, dt * 1.6);
      c.x += c.vx * dt; c.y += (V.scroll * V.sgn + c.vy) * dt;
      if (Math.abs(c.x) > HW - 0.3) { c.x = Math.sign(c.x) * (HW - 0.3); c.vx *= -0.6; }
      const dx = r.x - c.x, dy = r.y - 0.2 - c.y, d = Math.hypot(dx, dy);
      if (c.home != null) { c.home -= dt; if (c.home <= 0) { const k = Math.min(1, dt * 5.5); c.x += dx * k; c.y += dy * k; } }
      else if (d < mag && !(c.free > 0)) { const k = Math.min(1, dt * (V.pw.ima > 0 ? 9 : 5) * (1 - d / mag + 0.35)); c.x += dx * k; c.y += dy * k; }
      if (d < 0.95 && !(c.free > 0) && flying) {
        if (c.k === "coin" || c.k === "big") grab(c);
        else { V.pw[c.k] = c.k === "bolha" ? 20 : c.k === "ima" ? 11 : 10; sfx.power(); say({ ima: "ÍMÃ DE MOEDAS! 🧲", tri: "SUPER TIRO! 🌈", bolha: "BOLHA MÁGICA! 🛡️" }[c.k], "#ffffff", 0.9, 0.36); }
        return false;
      }
      return V.sgn > 0 ? c.y < VH + 1.5 : c.y > -1.5;
    });

    // pedras e bichos
    for (const f of V.foes) {
      f.t += dt; f.rot += f.vr * dt; f.fl = Math.max(0, f.fl - dt); f.x += f.vx * dt; f.y += (V.scroll * V.sgn + f.vy) * dt;
      if (f.k === "ufo") {
        f.x = f.x0 + Math.sin(f.t * 1.6) * 1.3; f.cd -= dt;
        if (f.cd <= 0 && f.y > 0.5 && f.y < r.y - 3) { f.cd = rand(2.2, 3.4); const a = Math.atan2(r.y - f.y, r.x - f.x); V.bad.push({ x: f.x, y: f.y + 0.5, vx: Math.cos(a) * 4.2, vy: Math.sin(a) * 4.2 }); tone(500, 0.18, "sine", 0.1, 0, 900); }
      }
      if (f.k === "comet") part(f.x, f.y, -f.vx * 0.2 + rand(-0.4, 0.4), -1, 0.5, 0.34, "130,215,255", true);
      if (flying && Math.hypot(f.x - r.x, f.y - r.y) < f.r * 0.85 + 0.55) { bump(f.x); if (f.k === "ast" && f.r < 0.9) f.hp = 0; }
      for (const s of V.shots) if (!s.dead && f.hp > 0 && f.k !== "balao" && Math.hypot(s.x - f.x, s.y - f.y) < f.r + 0.25) { s.dead = true; f.hp--; f.fl = 0.1; if (f.hp <= 0) blow(f); else part(s.x, s.y, 0, -1, 0.2, 0.35, "255,255,255", true); }
    }
    V.foes = V.foes.filter((f) => f.hp > 0 && f.y < VH + 2.5 && f.y > -6 && Math.abs(f.x) < HW + 3);
    for (const b of V.bad) { b.x += b.vx * dt; b.y += b.vy * dt; if (Math.hypot(b.x - r.x, b.y - r.y) < 0.75) { b.dead = true; bump(b.x); } for (const s of V.shots) if (!s.dead && Math.hypot(s.x - b.x, s.y - b.y) < 0.6) { s.dead = b.dead = true; V.items.push({ k: "coin", x: b.x, y: b.y, vx: 0, vy: 0, ph: 0 }); } }
    V.bad = V.bad.filter((b) => !b.dead && b.y < VH + 1 && b.y > -1 && Math.abs(b.x) < HW + 1);
    // tiros no Rex / no filhote
    if (V.boss && V.boss.st !== "fim") {
      const b = V.boss, K = b.kid;
      for (const s of V.shots) {
        if (s.dead) continue;
        if (K.st === "guarda" && Math.hypot(s.x - K.x, s.y - K.y) < 0.95) {
          s.dead = true; K.fl = 0.1; K.hp--; part(s.x, s.y, rand(-3, 3), 3, 0.35, 0.3, "125,255,176", true); tone(720 + K.hp * 90, 0.09, "sine", 0.1, 0, 300);
          if (K.hp <= 0) { K.st = "tonto"; K.t = 0; sfx.boing(); pop("Ficou tonto!", K.x, K.y - 1.2, "#7dffb0", 0.85); scatter(K.x, K.y, 4); }
        } else if (b.st !== "morre" && b.st !== "entra" && Math.abs(s.x - b.x) < 2.2 && s.y < b.y + 1.6 && s.y > b.y - 2) { s.dead = true; hitBoss(s.x, s.y); }
      }
    }
    V.shots = V.shots.filter((s) => !s.dead && s.y > -1.5);
    for (const q of V.parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; }
    V.parts = V.parts.filter((q) => q.life > 0);
    for (const q of V.rings) { q.life -= dt; q.r += q.v * dt; }
    V.rings = V.rings.filter((q) => q.life > 0);
    for (const t of V.texts) t.life -= dt;
    V.texts = V.texts.filter((t) => t.life > 0);
    for (const b of V.bgs) b.y += V.scroll * b.sp * 0.32 * dt;
    if (V.tp >= p.d && p.n !== "chefe") next();
  }
  function blow(f) {
    sfx.shatter(); V.shake = Math.max(V.shake, f.r * 4);
    boom(f.x, f.y, f.r * 0.9, f.gold ? ["255,220,90", "255,255,220"] : f.k === "ufo" ? ["125,255,140", "255,255,255"] : f.k === "comet" ? ["130,215,255", "255,255,255"] : null);
    scatter(f.x, f.y, f.gold ? 12 : f.k === "ufo" ? 5 : f.r > 1 ? 4 : 1);
    if (f.k === "ast" && f.r > 1 && !f.gold) for (const s of [-1, 1]) foe("ast", { x: f.x + s * 0.5, y: f.y, vx: s * 1.6, vy: rand(0.5, 1.5), r: 0.6, hp: 1, vr: s * 3 });
  }

  /* ---------------- desenho ---------------- */
  function mix(a, b, k) { const p = (h, s) => (parseInt(h.slice(1), 16) >> s) & 255; return "rgb(" + [16, 8, 0].map((s) => Math.round(lerp(p(a, s), p(b, s), k))).join(",") + ")"; }
  function tile(img, S, off, a) { ctx.globalAlpha = a; const o = ((off % S) + S) % S; for (let y = o - S; y < H; y += S) for (let x = 0; x < W; x += S) ctx.drawImage(img, x, y, S, S); ctx.globalAlpha = 1; }
  function drawBack() {
    const k = V.sky, d = V.dist * u;
    if (k > 0.02) {
      ceu(V.dir > 0, d * 0.08); tile(starTile(2), 360, d * 0.3, 1);
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 9; i++) { // estrelonas que cintilam
        const x = h1(i * 3.9) * W, y = (((h1(i * 8.3) * H + d * 0.1) % H) + H) % H, a = 0.35 + 0.65 * Math.abs(Math.sin(V.t * (1 + h1(i)) + i)), s = u * (0.16 + 0.22 * h1(i * 2));
        glow(x, y, s * 2, "190,215,255", a * 0.7); ctx.fillStyle = "rgba(255,255,255," + a * 0.9 + ")"; ctx.fillRect(x - s * 1.5, y - 0.6, s * 3, 1.2); ctx.fillRect(x - 0.6, y - s * 1.5, 1.2, s * 3);
      }
      ctx.globalCompositeOperation = "source-over";
    }
    if (k < 0.98) {
      const g = ctx.createLinearGradient(0, 0, 0, H), fire = V.p.n === "fogo";
      ctx.globalAlpha = k < 0.02 ? 1 : 1 - k;
      const q = fire ? 1 - ease(clamp((V.tp - 3.5) / 4, 0, 1)) : 0; g.addColorStop(0, mix("#2f9df0", "#d8362a", q)); g.addColorStop(0.65, mix("#8fd8ff", "#ffa03c", q)); g.addColorStop(1, mix("#eafaff", "#ffe08a", q));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    }
    for (const b of V.bgs) if (b.y < VH + b.R * 1.5) drawPlanet(b.k, X(b.x), Y(b.y), b.R * u);
    // planeta de chegada crescendo lá na frente
    if (V.dest) { const q = clamp(V.tp / V.p.d, 0, 1), R = lerp(0.5, 7.5, q * q * q) * u; drawPlanet(V.dest, W / 2, lerp(VH * 0.2, VH * 0.34, q) * u, R); }
    if (k < 0.8) { // nuvens em três distâncias
      for (let i = 0; i < 9; i++) {
        const l = i % 3, sp = [0.35, 0.7, 1.15][l], s = [3.2, 4.8, 7][l] * u, span = H + s, y = (((h1(i * 5.1) * span + d * sp) % span) + span) % span - s * 0.6;
        ctx.globalAlpha = (1 - k / 0.8) * [0.55, 0.8, 0.9][l]; ctx.drawImage(cloud(i % 4, V.p.n === "fogo" && V.tp < 5.5 ? "#ff9a5a" : ""), h1(i * 9.3 + 2) * (W + s) - s, y, s, s * 0.567);
      }
      ctx.globalAlpha = 1;
    }
    if (V.p.n === "warp") drawWarp(Math.min(1, V.tp * 2, (V.p.d - V.tp) * 2));
  }
  function drawWarp(a) {
    const cx = X(V.r.x * 0.25), cy = H * 0.3, M = Math.hypot(W, H) * 0.75;
    ctx.save(); ctx.globalAlpha = 0.72 * a; ctx.fillStyle = "#0b0330"; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 11; i++) { // anéis de arco-íris
      const z = (i / 11 + V.t * 0.75) % 1, r = Math.pow(z, 2.6) * M; if (r < 4) continue;
      ctx.globalAlpha = a * z * 0.6; ctx.strokeStyle = "hsl(" + ((i * 33 + V.t * 90) % 360) + ",95%,60%)"; ctx.lineWidth = 2 + z * z * u * 1.1;
      ctx.beginPath(); ctx.ellipse(cx + Math.sin(V.t * 2 + z * 4) * u * 0.7 * z, cy, r, r * 1.12, 0, 0, TAU); ctx.stroke();
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 70; i++) {
      const an = h1(i * 3.3) * TAU, z = (h1(i * 7.1) + V.t * (0.9 + h1(i) * 0.9)) % 1, r0 = Math.pow(z, 2) * M, r1 = Math.pow(Math.min(1, z + 0.09), 2) * M;
      ctx.globalAlpha = a * z; ctx.strokeStyle = ["#ffffff", "#9be7ff", "#ffb3e6", "#fff0a0"][i % 4]; ctx.lineWidth = 1 + z * 3;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); ctx.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); ctx.stroke();
    }
    glow(cx, cy, u * 4.5, "200,220,255", a * 0.8);
    ctx.restore();
  }
  function groundY() { const p = V.p; return p.n === "conta" ? VH * 0.86 : p.n === "sobe" ? VH * 0.86 + V.tp * V.tp * 4.2 : p.n === "pousa" ? lerp(VH * 1.6, VH * 0.8, ease(clamp(V.tp / 2.2, 0, 1))) : 99; }
  function drawGround() {
    const gy = Y(groundY()); if (gy > H + 4 * u) return;
    const snow = V.p.n === "pousa", alien = V.dir < 0 && !snow;
    const [a, b, c] = snow ? ["#ffffff", "#d3e9f8", "#9cc4e2"] : alien ? ["#8a78c8", "#5b4a98", "#463878"] : ["#e0ac74", "#b97f48", "#8a5a34"];
    for (const [n, dy, col, amp] of [[5, -1.5, c, 1.6], [4, -0.6, b, 1.1]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H + 9); for (let i = 0; i <= n * 2; i++) { const x = (i / (n * 2)) * W; ctx.lineTo(x, gy + dy * u - (i % 2 ? amp * u * (0.6 + h1(i + n)) : 0)); } ctx.lineTo(W, H + 9); ctx.fill(); }
    if (!snow && !alien) { ctx.globalCompositeOperation = "lighter"; glow(W * 0.2, gy - 2 * u, u * 2, "255,120,40", 0.7); ctx.globalCompositeOperation = "source-over"; }
    ctx.fillStyle = b; ctx.fillRect(0, gy, W, H - gy + 9); ctx.fillStyle = a; ctx.fillRect(0, gy, W, u * 0.35);
    // plataforma
    ctx.fillStyle = "#575b76"; ctx.fillRect(X(-2), gy - u * 0.25, u * 4, u * 0.5); ctx.fillStyle = "#ffd23f"; for (let i = 0; i < 6; i++) ctx.fillRect(X(-2) + i * u * 0.68 + u * 0.1, gy - u * 0.25, u * 0.34, u * 0.14);
    if (!snow) { ctx.fillStyle = "#c23a4a"; ctx.fillRect(X(-2.6), gy - u * 5, u * 0.45, u * 5); ctx.fillStyle = "#e9566a"; for (let i = 0; i < 6; i++) ctx.fillRect(X(-2.6), gy - u * (0.6 + i * 0.8), u * 0.45, u * 0.16); if (V.p.n === "conta") { ctx.fillStyle = "#c23a4a"; ctx.fillRect(X(-2.3), gy - u * 3.4, u * 1.5, u * 0.22); } }
  }
  function drawRocket(x, y, s, o) {
    ctx.save(); ctx.translate(X(x), Y(y)); ctx.rotate((o.tilt || 0) + (o.spin > 0 ? o.spin * TAU : 0)); ctx.scale(u * s, u * s); pen(ctx); ctx.lineWidth = 0.075;
    if (o.inv > 0 && Math.floor(V.t * 14) % 2) ctx.globalAlpha = 0.5;
    if (o.fire) {
      const l = 0.9 + Math.sin(V.t * 47) * 0.18 + Math.random() * 0.25;
      ctx.globalCompositeOperation = "lighter"; ctx.lineWidth = 0;
      for (const [w, k, c] of [[0.42, 1.25, "rgba(255,90,30,0.75)"], [0.28, 0.95, "rgba(255,190,60,0.9)"], [0.14, 0.6, "rgba(255,255,230,1)"]]) { ctx.beginPath(); ctx.moveTo(-w, 1.05); ctx.quadraticCurveTo(-w * 0.9, 1.05 + l * k * 0.6, 0, 1.05 + l * k * 1.5); ctx.quadraticCurveTo(w * 0.9, 1.05 + l * k * 0.6, w, 1.05); ctx.fillStyle = c; ctx.fill(); }
      ctx.globalCompositeOperation = "source-over"; ctx.lineWidth = 0.075;
    }
    for (const d of [-1, 1]) { P([[d * 0.6, 0.0], [d * 1.12, 0.62], [d * 1.18, 1.32], [d * 0.6, 0.92]], "#ff5d8f"); ST([[d * 0.78, 0.5], [d * 1.0, 1.0]], "#ffa6c4", 0.07); }
    P([[-0.42, 0.8], [0.42, 0.8], [0.52, 1.18], [-0.52, 1.18]], "#8a8ca8");
    P([[0, -1.95], [-0.62, -1.15], [-0.86, -0.1], [-0.72, 0.95], [0.72, 0.95], [0.86, -0.1], [0.62, -1.15]], "#ffffff");
    ctx.save(); ctx.beginPath(); ctx.moveTo(0.2, -1.6); ctx.quadraticCurveTo(0.95, -0.3, 0.52, 0.94); ctx.lineTo(0.16, 0.94); ctx.quadraticCurveTo(0.62, -0.2, 0.2, -1.6); ctx.fillStyle = "rgba(120,120,190,0.22)"; ctx.fill(); ctx.restore();
    P([[0, -1.97], [-0.46, -1.36], [-0.26, -1.16], [0.26, -1.16], [0.46, -1.36]], "#ff5d8f");
    ST([[-0.68, 0.52], [0, 0.6], [0.68, 0.52]], "#4db5ff", 0.13); A.star(0, 0.62, 0.17, 0.08); ctx.fillStyle = "#ffd23f"; ctx.fill();
    // cabine de vidro com a Lara (e o chapéu da lojinha)
    E(0, -0.32, 0.64, 0.64, "#5fd0f5"); ctx.save(); ctx.beginPath(); ctx.arc(0, -0.32, 0.61, 0, TAU); ctx.clip();
    ctx.translate(0, -0.14); ctx.scale(0.36, 0.36); A.head(o.inv > 0 ? "uau" : ""); ctx.restore();
    if (A.hat()) { ctx.save(); ctx.translate(0, -0.14); ctx.scale(0.36, 0.36); A.drawHat(0.12, V.t); ctx.restore(); }
    E(-0.24, -0.62, 0.16, 0.08, "rgba(255,255,255,0.75)", -0.6, true);
    ctx.restore();
  }
  // filhote no disquinho
  function drawKid(K, sz) {
    ctx.save(); ctx.translate(X(K.x), Y(K.y)); ctx.scale(u * (sz || 1), u * (sz || 1)); pen(ctx); ctx.lineWidth = 0.07;
    if (K.st === "tonto") ctx.rotate(Math.sin(K.t * 8) * 0.25); else ctx.rotate(Math.sin(K.t * 3) * 0.06);
    const c = K.fl > 0 ? "#ffffff" : "#7de08a", mood = K.st === "tonto" ? "dizzy" : K.st === "amigo" ? "happy" : "angry";
    LN(-0.34, -0.1, -0.62, K.st === "guarda" ? -0.42 : 0.02, 0.12, c); LN(0.34, -0.1, 0.62, K.st === "guarda" ? -0.42 : 0.02, 0.12, c);
    E(0, -0.42, 0.56, 0.5, c); for (const s of [-0.24, 0, 0.24]) PL([[s - 0.1, -0.86 + Math.abs(s) * 0.3], [s, -1.1 + Math.abs(s) * 0.3], [s + 0.1, -0.86 + Math.abs(s) * 0.3]], "#ffd23f");
    E(0, -0.22, 0.36, 0.2, "#e6ffd8", 0, true); eye(-0.2, -0.5, 0.15, mood); ctx.save(); ctx.scale(mood === "angry" ? -1 : 1, 1); eye(mood === "angry" ? -0.2 : 0.2, -0.5, 0.15, mood); ctx.restore();
    if (mood === "angry") { P([[-0.18, -0.22], [0, -0.28], [0.18, -0.22], [0.12, -0.1], [-0.12, -0.1]], "#7a2030"); PL([[-0.1, -0.24], [-0.05, -0.15], [0, -0.24]], "#fff", true); PL([[0, -0.24], [0.05, -0.15], [0.1, -0.24]], "#fff", true); } else ST([[-0.1, -0.2], [0, -0.15], [0.1, -0.2]], OUT, 0.05);
    ctx.beginPath(); ctx.ellipse(0, -0.42, 0.78, 0.72, 0, 0, TAU); ctx.fillStyle = "rgba(190,240,255,0.22)"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 0.05; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.07;
    P([[-1.05, 0.1], [-0.6, -0.08], [0.6, -0.08], [1.05, 0.1], [0.6, 0.4], [-0.6, 0.4]], "#ff9f43"); for (const x of [-0.5, 0, 0.5]) E(x, 0.15, 0.09, 0.08, Math.floor(V.t * 6 + x * 2) & 1 ? "#ffffff" : "#ffe14d", 0, true);
    ctx.restore();
  }
  function drawBoss() {
    const b = V.boss; if (b.st === "fim") { drawKid(b.kid, 0.9); return; }
    const F = b.fl > 0, f = F ? "#f3ffe9" : "#5ec24a", s = F ? "#e6fadb" : "#3f9a36", dk = "#2c7a2c", j = clamp(b.open, 0, 1.2) * 0.75, T = V.t;
    ctx.globalCompositeOperation = "lighter"; for (const d of [-1, 1]) glow(X(b.x + d * 1.7), Y(b.y - 2.6), u * (0.8 + Math.random() * 0.4), "110,200,255", 0.9); ctx.globalCompositeOperation = "source-over";
    ctx.save(); ctx.translate(X(b.x), Y(b.y)); ctx.scale(u * 1.15, u * 1.15); pen(ctx); ctx.lineWidth = 0.09; ctx.rotate(Math.sin(T * 1.1) * 0.05);
    // corpo de astronauta lá atrás
    P([[1.2, -2.0], [2.6 + Math.sin(T * 2) * 0.2, -2.6], [3.4 + Math.sin(T * 2) * 0.4, -3.6], [2.9, -2.2], [1.6, -1.2]], s);
    for (const d of [-1, 1]) P([[d * 1.1, -2.9], [d * 1.9, -2.9], [d * 1.9, -1.4], [d * 1.1, -1.4]], "#c9ccdf");
    P([[0, -2.9], [-1.6, -2.6], [-2.0, -1.2], [-1.4, 0.1], [1.4, 0.1], [2.0, -1.2], [1.6, -2.6]], "#f3f4fb"); PL([[-0.55, -2.55], [0.55, -2.55], [0.55, -2.0], [-0.55, -2.0]], "#4db5ff"); E(-0.25, -2.27, 0.12, 0.12, "#ff5d8f", 0, true); E(0.2, -2.27, 0.12, 0.12, "#ffd23f", 0, true);
    for (const d of [-1, 1]) { const w = Math.sin(T * 4 + d) * 0.12; LN(d * 1.75, -1.0, d * 2.35, -0.3 + w, 0.36, "#f3f4fb"); for (const c of [-1, 0, 1]) PL([[d * 2.35 + c * 0.16 - 0.08, -0.12 + w], [d * 2.35 + c * 0.16, 0.18 + w], [d * 2.35 + c * 0.16 + 0.08, -0.12 + w]], "#fffdf0"); }
    // cabeçona
    P([[-1.05, 0.1 + j * 0.3], [-0.95, 0.95 + j], [0, 1.2 + j], [0.95, 0.95 + j], [1.05, 0.1 + j * 0.3]], s);
    if (j > 0.05) { P([[-0.88, 0.1], [-0.82, 0.8 + j], [0, 1.0 + j], [0.82, 0.8 + j], [0.88, 0.1]], "#8a1424"); E(0, 0.8 + j, 0.42, 0.2 + j * 0.12, "#ff7d95"); for (let i = 0; i < 6; i++) { const x = -0.7 + i * 0.28; PL([[x - 0.1, 0.9 + j], [x, 0.62 + j], [x + 0.1, 0.9 + j]], "#fffdf0"); } }
    P([[0, -1.9], [-0.95, -1.8], [-1.35, -1.15], [-1.3, -0.25], [-1.05, 0.3], [-0.6, 0.45], [0, 0.5], [0.6, 0.45], [1.05, 0.3], [1.3, -0.25], [1.35, -1.15], [0.95, -1.8]], f);
    E(0, 0.05, 0.95, 0.36, "#e4f2a6", 0, true); for (const d of [-1, 1]) E(d * 0.3, -0.02, 0.11, 0.07, dk, 0, true);
    for (let i = 0; i < 7; i++) { const big = i === 1 || i === 5, x = -0.78 + i * 0.26; PL([[x - 0.11, 0.4], [x, 0.4 + (big ? 0.36 : 0.22)], [x + 0.11, 0.4]], "#fffdf0"); }
    for (const d of [-1, 1]) { const ex = d * 0.66, ey = -0.95; E(ex, ey, 0.36, 0.34, "#ffe14d"); if (b.st === "morre") { ST([[ex - 0.2, ey - 0.2], [ex + 0.2, ey + 0.2]], OUT, 0.1); ST([[ex + 0.2, ey - 0.2], [ex - 0.2, ey + 0.2]], OUT, 0.1); continue; } const lk = clamp((V.r.x - b.x) * 0.06, -0.14, 0.14); E(ex + lk, ey + 0.06, 0.1, 0.24, "#1a1026", 0, true); PL([[ex - d * 0.5, ey - 0.12], [ex + d * 0.5, ey - 0.6], [ex + d * 0.56, ey - 0.38], [ex - d * 0.44, ey + 0.05]], dk); }
    // capacete de vidro
    ctx.beginPath(); ctx.ellipse(0, -0.35, 1.95, 1.95, 0, 0, TAU); ctx.fillStyle = "rgba(180,225,255,0.14)"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 0.12; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -0.35, 1.7, Math.PI * 1.1, Math.PI * 1.36); ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 0.16; ctx.stroke();
    ctx.restore();
    if (b.kid.st !== "off") { if (b.kid.st === "guarda") { ctx.globalCompositeOperation = "lighter"; glow(X(b.kid.x), Y(b.kid.y - 0.2), u * 1.6, "125,255,176", 0.4); ctx.globalCompositeOperation = "source-over"; } drawKid(b.kid, 1); }
  }
  function drawFoe(f) {
    const x = X(f.x), y = Y(f.y);
    if (f.k === "ast") {
      if (f.gold) { ctx.globalCompositeOperation = "lighter"; glow(x, y, f.r * u * 1.9, "255,200,70", 0.5 + 0.2 * Math.sin(f.t * 6)); ctx.globalCompositeOperation = "source-over"; }
      const s = f.r * u * 2.55; ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot); ctx.drawImage(rock(f.i, !!f.gold), -s / 2, -s / 2, s, s); if (f.fl > 0) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.7; ctx.drawImage(rock(f.i, !!f.gold), -s / 2, -s / 2, s, s); } ctx.restore(); return;
    }
    ctx.save(); ctx.translate(x, y); ctx.scale(u, u); pen(ctx); ctx.lineWidth = 0.065;
    if (f.k === "ufo") {
      ctx.rotate(Math.sin(f.t * 3) * 0.12); E(0, -0.3, 0.46, 0.42, "#bff0ff"); E(0, -0.22, 0.24, 0.24, f.fl > 0 ? "#fff" : "#7be36a"); eye(0, -0.28, 0.12, "normal");
      E(0, 0.06, 1.05, 0.32, f.fl > 0 ? "#fff" : "#b27bff"); E(0, -0.02, 0.7, 0.13, "#dcc6ff", 0, true); for (let i = -2; i <= 2; i++) E(i * 0.38, 0.17 - Math.abs(i) * 0.04, 0.075, 0.06, (Math.floor(f.t * 7) + i) & 1 ? "#ffd23f" : "#ff5d8f", 0, true);
    } else if (f.k === "sat") {
      ctx.rotate(f.rot); for (const d of [-1, 1]) { PL([[d * 0.42, -0.26], [d * 1.25, -0.26], [d * 1.25, 0.26], [d * 0.42, 0.26]], "#3d7be0"); ST([[d * 0.84, -0.26], [d * 0.84, 0.26]], "#bcd8ff", 0.05); ST([[d * 0.42, 0], [d * 1.25, 0]], "#bcd8ff", 0.05); }
      PL([[-0.34, -0.42], [0.34, -0.42], [0.34, 0.42], [-0.34, 0.42]], "#ffd98a"); E(0, 0, 0.2, 0.2, "#ff5d8f"); ST([[0, -0.42], [0, -0.75]]); E(0, -0.8, 0.1, 0.1, "#ff3b3b");
    } else if (f.k === "balao") {
      const c = ["#ff5d8f", "#ffd23f", "#5cd97a", "#a66cff", "#ff9f43"][f.i]; ctx.translate(Math.sin(f.t) * 0.15, 0);
      ST([[-0.4, 0.5], [-0.22, 1.1]]); ST([[0.4, 0.5], [0.22, 1.1]]); P([[0, -1.15], [-0.95, -0.95], [-0.95, 0.1], [-0.3, 0.75], [0.3, 0.75], [0.95, 0.1], [0.95, -0.95]], c); P([[0, -1.1], [-0.36, -0.9], [-0.36, 0.1], [-0.12, 0.7], [0.12, 0.7], [0.36, 0.1], [0.36, -0.9]], "#ffffff", true); PL([[-0.26, 1.08], [0.26, 1.08], [0.2, 1.42], [-0.2, 1.42]], "#b07a45");
    } else if (f.k === "passaro") {
      const w = Math.sin(f.t * 14) * 0.35; P([[-0.05, -0.05], [-0.3, -0.45 - w], [-0.6, -0.3 - w], [-0.3, 0.05]], "#4db5ff"); E(0, 0, 0.36, 0.26, "#6fc8ff"); E(0.05, 0.08, 0.2, 0.12, "#ffffff", 0, true); PL([[0.34, -0.06], [0.58, 0.02], [0.34, 0.1]], "#ffb52e"); eye(0.18, -0.08, 0.08, "normal"); P([[0.02, -0.05], [-0.1, -0.5 - w], [-0.4, -0.4 - w], [-0.2, 0.05]], "#2e8ad6");
    } else if (f.k === "comet") { ctx.globalCompositeOperation = "lighter"; ctx.restore(); ctx.save(); ctx.globalCompositeOperation = "lighter"; glow(x, y, u * 1.5, "120,210,255", 0.9); ctx.restore(); ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot); const s = u * 1.3; ctx.drawImage(rock(f.i, false), -s / 2, -s / 2, s, s); }
    ctx.restore();
  }
  function drawItem(c) {
    const x = X(c.x), y = Y(c.y);
    if (c.k === "coin") { A.coin(x, y, u * 0.33, c.ph); return; }
    if (c.k === "big") { ctx.globalCompositeOperation = "lighter"; glow(x, y, u * 1.2, "255,210,90", 0.7); ctx.globalCompositeOperation = "source-over"; A.coin(x, y, u * 0.62, c.ph); return; }
    const col = { ima: "255,90,110", tri: "255,160,230", bolha: "130,220,255" }[c.k], b = Math.sin(V.t * 5) * 0.06 + 1;
    ctx.globalCompositeOperation = "lighter"; glow(x, y, u * 1.5, col, 0.75); ctx.globalCompositeOperation = "source-over";
    ctx.beginPath(); ctx.arc(x, y, u * 0.72 * b, 0, TAU); ctx.fillStyle = "rgba(255,255,255,0.28)"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = u * 0.09; ctx.stroke();
    ctx.font = Math.round(u * 0.8) + "px " + A.FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.fillText({ ima: "🧲", tri: "🌈", bolha: "🛡️" }[c.k], x, y + u * 0.04);
  }
  function draw(g) {
    if (!V) return; ctx = g;
    const r = V.r, p = V.p;
    ctx.save(); if (V.shake > 0.3) ctx.translate(rand(-1, 1) * V.shake * 0.5, rand(-1, 1) * V.shake * 0.5);
    drawBack(); drawGround();
    for (const c of V.items) drawItem(c);
    for (const f of V.foes) if (f.k !== "ast") drawFoe(f);
    for (const f of V.foes) if (f.k === "ast") drawFoe(f);
    if (V.boss) drawBoss();
    if (V.pal) drawKid(V.pal, 0.8);
    // luz: motor, brasas, faíscas
    for (const q of V.parts) if (q.tr != null) A.drawTrail(X(q.x), Y(q.y), q.r * u, q.life / q.max, q.tr);
    ctx.globalCompositeOperation = "lighter";
    for (const q of V.parts) if (q.add) glow(X(q.x), Y(q.y), q.r * u * 1.5, q.col, clamp(q.life / q.max, 0, 1));
    for (const q of V.rings) { ctx.globalAlpha = q.life / q.max; ctx.strokeStyle = "#ffe9b0"; ctx.lineWidth = u * 0.22 * (q.life / q.max); ctx.beginPath(); ctx.arc(X(q.x), Y(q.y), q.r * u, 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1;
    for (const s of V.shots) glow(X(s.x), Y(s.y), u * 0.5, "255,220,120", 0.8);
    for (const b of V.bad) glow(X(b.x), Y(b.y), u * 0.95, "120,255,140", 0.8);
    if (p.n === "fogo") { const k = 1 - clamp((V.tp - 4) / 3, 0, 1); if (k > 0) { for (let i = 0; i < 12; i++) glow(X(r.x + rand(-1, 1)), Y(r.y + rand(0.8, 2.4)), u * rand(1.2, 2.4), i % 2 ? "255,120,40" : "255,200,90", 0.35 * k); V.shake = Math.max(V.shake, 5 * k); } }
    ctx.globalCompositeOperation = "source-over";
    for (const q of V.parts) if (!q.add && q.tr == null) { ctx.globalAlpha = clamp(q.life / q.max, 0, 1) * 0.9; ctx.fillStyle = "rgb(" + q.col + ")"; ctx.beginPath(); ctx.arc(X(q.x), Y(q.y), q.r * u, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    for (const s of V.shots) { ctx.save(); ctx.translate(X(s.x), Y(s.y)); ctx.rotate(V.t * 12); A.star(0, 0, u * 0.28, u * 0.13); ctx.fillStyle = s.c; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
    for (const b of V.bad) { ctx.fillStyle = "#c9ffd0"; ctx.beginPath(); ctx.arc(X(b.x), Y(b.y), u * 0.26, 0, TAU); ctx.fill(); }
    drawRocket(r.x, r.y, 1, { tilt: r.tilt, spin: r.spin, inv: r.inv, fire: p.n !== "conta" && !V.landed });
    if (V.pw.bolha > 0 && (V.pw.bolha > 3 || Math.floor(V.t * 8) % 2)) { ctx.beginPath(); ctx.ellipse(X(r.x), Y(r.y), u * 1.45, u * 1.85, r.tilt, 0, TAU); ctx.fillStyle = "rgba(140,225,255,0.22)"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = u * 0.07; ctx.stroke(); }
    if (V.pw.ima > 0) { ctx.strokeStyle = "rgba(255,120,150," + (0.35 + 0.25 * Math.sin(V.t * 10)) + ")"; ctx.lineWidth = u * 0.06; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(X(r.x), Y(r.y), u * (1.4 + ((V.t * 1.5 + i / 3) % 1) * 2.6), 0, TAU); ctx.stroke(); } }
    ctx.restore();
    if (p.n === "conta") outlined(String(Math.max(1, 3 - Math.floor(V.tp / 0.6))), W / 2, H * 0.3, u * 3 * (1.25 - 0.35 * ((V.tp / 0.6) % 1)), "#ffd23f", OUT);
    drawHud();
    if (V.dest && V.tp > p.d - 0.6) { ctx.fillStyle = "rgba(255,255,255," + clamp((V.tp - p.d + 0.6) / 0.6, 0, 1) + ")"; ctx.fillRect(0, 0, W, H); }
    if (V.flash > 0) { ctx.fillStyle = "rgba(255,255,255," + clamp(V.flash, 0, 0.9) + ")"; ctx.fillRect(0, 0, W, H); }
  }
  function drawHud() {
    const top = 14 + A.safeTop(), fs = 24;
    // moedas
    const s = String(V.coins); ctx.font = "bold " + fs + "px " + A.FONT; const w = ctx.measureText(s).width + 62;
    ctx.fillStyle = "rgba(20,8,50,0.62)"; A.round(12, top, w, 40, 20); ctx.fill(); A.coin(33, top + 20, 15, V.t * 0.6);
    ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = "#ffe14d"; ctx.fillText(s, 55, top + 21);
    // caminho até o planeta
    const x0 = 12 + w + 16, x1 = W - 78, done = V.script.slice(0, V.pi).reduce((a, q) => a + Math.min(q.d, 30), 0) + Math.min(V.tp, Math.min(V.p.d, 30)), k = clamp(done / V.total, 0, 1);
    if (x1 - x0 > 50) {
      ctx.fillStyle = "rgba(255,255,255,0.28)"; A.round(x0, top + 16, x1 - x0, 8, 4); ctx.fill(); ctx.fillStyle = "#ff5d8f"; A.round(x0, top + 16, Math.max(8, (x1 - x0) * k), 8, 4); ctx.fill();
      drawPlanet(V.dir > 0 ? "purple" : "earth", x1, top + 20, 10); ctx.font = "20px " + A.FONT; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.fillText("🚀", x0 + (x1 - x0) * k, top + 20);
    }
    // pular
    ctx.fillStyle = "rgba(20,8,50,0.5)"; ctx.beginPath(); ctx.arc(W - 36, top + 20, 22, 0, TAU); ctx.fill(); ctx.fillStyle = "#fff"; for (const o of [-9, 0]) { ctx.beginPath(); ctx.moveTo(W - 36 + o, top + 12); ctx.lineTo(W - 36 + o + 9, top + 20); ctx.lineTo(W - 36 + o, top + 28); ctx.fill(); } ctx.fillRect(W - 26, top + 12, 3, 16);
    // poderes
    let py = top + (V.boss ? 90 : 52); for (const [n, ic, max, c] of [["ima", "🧲", 11, "#ff7a90"], ["tri", "🌈", 10, "#ff8fd0"], ["bolha", "🛡️", 20, "#9be7ff"]]) if (V.pw[n] > 0) { ctx.fillStyle = "rgba(20,8,50,0.6)"; A.round(12, py, 96, 30, 15); ctx.fill(); ctx.font = "18px " + A.FONT; ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.fillText(ic, 18, py + 16); ctx.fillStyle = c; A.round(46, py + 10, Math.max(10, 54 * V.pw[n] / max), 10, 5); ctx.fill(); py += 35; }
    // vida do Rex
    const b = V.boss; if (b && b.st !== "fim") { const bw = Math.min(W * 0.62, 320), bx = (W - bw) / 2, by = top + 54, q = b.st === "entra" ? clamp(b.t / 2, 0, 1) : b.hp / b.max; ctx.fillStyle = "rgba(20,8,50,0.7)"; A.round(bx - 5, by - 5, bw + 10, 28, 14); ctx.fill(); ctx.fillStyle = "#5a1626"; A.round(bx, by, bw, 18, 9); ctx.fill(); if (q > 0) { ctx.fillStyle = "#ff6a4d"; A.round(bx, by, Math.max(18, bw * q), 18, 9); ctx.fill(); } outlined("REX ASTRONAUTA", W / 2, by + 10, 14, "#fff", OUT); }
    for (const t of V.texts) {
      const age = t.max - t.life, pp = age < 0.14 ? 0.5 + age * 3.6 : 1; let fs2 = u * 1.05 * t.k; ctx.font = "bold " + Math.round(fs2) + "px " + A.FONT; const tw = ctx.measureText(t.s).width, mx = W * (t.wx != null ? 0.6 : 0.92); if (tw > mx) fs2 *= mx / tw;
      const hw = Math.min(tw, mx) / 2 + 8; ctx.save(); ctx.globalAlpha = Math.min(1, t.life / 0.3); ctx.translate(t.wx != null ? clamp(X(t.wx), hw, W - hw) : W / 2, t.wx != null ? Y(t.wy) - age * 34 : H * t.y); ctx.scale(pp, pp); outlined(t.s, 0, 0, fs2, t.col, OUT); ctx.restore();
    }
    if (V.p.n === "ceu" && V.tp < 3.5) { const a = Math.min(1, 3.5 - V.tp); ctx.globalAlpha = a; outlined("Arraste o dedo para pilotar", W / 2, H * 0.93, Math.min(22, W * 0.05), "#ffffff", OUT); ctx.font = u * 1.1 + "px " + A.FONT; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.fillText("👆", W / 2 + Math.sin(V.t * 4) * u * 1.6, H * 0.87); ctx.globalAlpha = 1; }
  }

  // o céu da fase do Espaço (a ilha flutuante): nebulosa, estrelas e planetas em volta
  function fundo(g, w, h, off, t) {
    const o = [ctx, W, H]; ctx = g; W = w; H = h;
    ceu(true, off * 0.16); void t;
    const m = Math.min(w, h), span = h * 1.9;
    [["earth", 0.97, 0.12, 0.17], ["ringed", 0.02, 0.62, 0.1], ["ice", 0.99, 1.0, 0.08], ["gas", 0.01, 1.45, 0.13]].forEach(([k, x, y, r]) => { const py = ((((y * h + off * 0.3) % span) + span) % span) - h * 0.3; if (py < h + r * m * 1.4) drawPlanet(k, x * w, py, r * m); });
    [ctx, W, H] = o;
  }

  /* ---------------- toque ---------------- */
  let last = null;
  return {
    size, start, update, draw, fundo,
    get on() { return !!V && !V.done; }, get V() { return V; },
    down(x, y) { if (!V) return; if (x > W - 74 && y < 74 + A.safeTop()) { finish(); return; } last = [x, y]; },
    move(x, y) { if (!V || !last) return; V.r.tx += ((x - last[0]) / u) * 1.3; V.r.ty += ((y - last[1]) / u) * 1.3; last = [x, y]; },
    up() { last = null; },
    skip: finish, jump(n) { const i = V.script.findIndex((p) => p.n === n); if (i >= 0) { V.pi = i - 1; next(); } },
  };
};
