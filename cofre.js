/* ====================================================================
   Cofrinho da Lara — dividido entre a Corrida da Lara e o Lara Hopper.
   - Toda moeda pega em qualquer um dos jogos cai no mesmo cofrinho
     (fica guardado só neste aparelho, em localStorage).
   - A lojinha troca moedas por chapéus e rastros. Nada custa dinheiro
     de verdade e nada muda a dificuldade: é só enfeite.
   - Também guarda os desenhos que os dois jogos usam: a moeda girando,
     o rostinho da Lara, os chapéus e as partículas dos rastros.
   ==================================================================== */
(() => {
  "use strict";
  const KEY = "lara.cofrinho.v1";
  const TAU = Math.PI * 2, OUT = "#2b1d4a";
  const d = { coins: 0, total: 0, own: {}, hat: "", trail: "", wing: "" };
  function load() {
    try { Object.assign(d, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { /* sem cofre salvo */ }
    if (!d.own || typeof d.own !== "object") d.own = {};
    d.coins = Math.max(0, d.coins | 0); d.total = Math.max(d.coins, d.total | 0);
  }
  load();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* tudo bem */ } }

  const HATS = [
    { id: "laco", name: "Laço gigante", price: 200 },
    { id: "gatinha", name: "Gatinha", price: 400 },
    { id: "festa", name: "Festa", price: 600 },
    { id: "flores", name: "Flores", price: 800 },
    { id: "antena", name: "Alienígena", price: 1000 },
    { id: "dino", name: "Dinossauro", price: 1400 },
    { id: "unicornio", name: "Unicórnio", price: 1800 },
    { id: "coroa", name: "Rainha", price: 2500 },
    { id: "estrelas", name: "Mágica", price: 4000 },
  ];
  const TRAILS = [
    { id: "coracao", name: "Corações", price: 300 },
    { id: "bolha", name: "Bolhas", price: 500 },
    { id: "estrela", name: "Estrelas", price: 800 },
    { id: "arco", name: "Arco-íris", price: 1400 },
    { id: "moeda", name: "Ouro", price: 2200 },
  ];

  // asas da asa-delta (a de ouro não se compra: é o prêmio de quem vence as cinco corridas do céu)
  const WINGS = [
    { id: "borboleta", name: "Borboleta", price: 500 },
    { id: "coracao", name: "Coração", price: 700 },
    { id: "ptero", name: "Pterodáctilo", price: 1000 },
    { id: "dragao", name: "Dragão", price: 1600 },
    { id: "galaxia", name: "Galáxia", price: 2400 },
    { id: "ouro", name: "Ouro", price: 0, premio: "Vença as 5 corridas de asa-delta!" },
  ];

  /* ---------------- pincel ---------------- */
  function fs(g, col, bare) { g.fillStyle = col; g.fill(); if (!bare) g.stroke(); }
  function ell(g, x, y, rx, ry, col, rot, bare) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); fs(g, col, bare); }
  function poly(g, pts, col, bare) {
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); fs(g, col, bare);
  }
  function star(g, x, y, R, r, n) {
    n = n || 5; g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n, k = i % 2 ? r : R;
      g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * k, y + Math.sin(a) * k);
    }
    g.closePath();
  }
  function heart(g, x, y, r) {
    g.beginPath(); g.moveTo(x, y + r);
    g.bezierCurveTo(x - r * 1.9, y - r * 0.3, x - r * 0.8, y - r * 1.5, x, y - r * 0.45);
    g.bezierCurveTo(x + r * 0.8, y - r * 1.5, x + r * 1.9, y - r * 0.3, x, y + r); g.closePath();
  }

  /* ---------------- a moeda: 16 quadros girando, feitos uma vez só ---------------- */
  const FR = 16, CS = 112;
  let coinFrames = null;
  function buildCoins() {
    coinFrames = [];
    for (let f = 0; f < FR; f++) {
      const c = document.createElement("canvas"); c.width = c.height = CS;
      const g = c.getContext("2d"), a = (f / FR) * Math.PI, w = Math.cos(a), sx = Math.max(0.06, Math.abs(w)), R = CS * 0.42;
      g.translate(CS / 2, CS / 2);
      const th = R * 0.2 * Math.sqrt(1 - Math.min(1, w * w)), dir = w > 0 ? 1 : -1;
      // borda (espessura)
      g.fillStyle = "#a86400"; g.strokeStyle = "#6b3d00"; g.lineWidth = CS * 0.035;
      g.beginPath(); g.ellipse(-dir * th * 0.5, 0, R * sx, R, 0, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = "#c98200"; g.fillRect(-th * 0.5, -R * 0.94, th, R * 1.88);
      // face
      const fg = g.createLinearGradient(-R * sx, -R, R * sx, R);
      fg.addColorStop(0, "#fff3a6"); fg.addColorStop(0.45, "#ffc928"); fg.addColorStop(1, "#ee9a00");
      g.translate(dir * th * 0.5, 0);
      g.fillStyle = fg; g.beginPath(); g.ellipse(0, 0, R * sx, R, 0, 0, TAU); g.fill();
      g.strokeStyle = "#6b3d00"; g.lineWidth = CS * 0.03; g.stroke();
      g.save(); g.scale(sx, 1);
      g.strokeStyle = "#d98a00"; g.lineWidth = CS * 0.04; g.beginPath(); g.arc(0, 0, R * 0.76, 0, TAU); g.stroke();
      star(g, 0, R * 0.03, R * 0.52, R * 0.23); g.fillStyle = "#fff6c0"; g.fill(); g.strokeStyle = "#d98a00"; g.lineWidth = CS * 0.025; g.stroke();
      g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = CS * 0.04; g.lineCap = "round";
      g.beginPath(); g.arc(0, 0, R * 0.88, Math.PI * 1.08, Math.PI * 1.42); g.stroke();
      g.restore();
      coinFrames.push(c);
    }
  }
  // centro em x,y; r = raio; ph = fase do giro (qualquer número)
  function drawCoin(g, x, y, r, ph) {
    if (r < 0.8) return;
    if (!coinFrames) buildCoins();
    const f = ((Math.floor(ph * FR) % FR) + FR) % FR, s = r / 0.42;
    g.drawImage(coinFrames[f], x - s / 2, y - s / 2, s, s);
  }

  /* ---------------- rostinho da Lara (centro 0,0; raio 1) ---------------- */
  function laraHead(g, mood) {
    const hair = "#6b4226", sk = "#f7c9a3", pk = "#ff5d8f";
    g.lineWidth = 0.13; g.strokeStyle = OUT; g.lineJoin = g.lineCap = "round";
    for (const s of [-1, 1]) ell(g, s * 1.2, 0.2, 0.36, 0.58, hair, -s * 0.35);
    ell(g, 0, 0, 1, 0.92, sk);
    g.beginPath(); g.moveTo(-1.04, 0.05);
    g.bezierCurveTo(-1.1, -1.35, 1.1, -1.35, 1.04, 0.05);
    g.bezierCurveTo(0.75, -0.55, 0.3, -0.35, 0.05, -0.5); g.bezierCurveTo(-0.3, -0.3, -0.8, -0.5, -1.04, 0.05); g.closePath();
    fs(g, hair);
    for (const s of [-1, 1]) {
      ell(g, s * 0.37, 0.12, 0.15, 0.21, "#2a1a12", 0, true); ell(g, s * 0.37 + 0.05, 0.05, 0.055, 0.07, "#fff", 0, true);
      ell(g, s * 0.66, 0.38, 0.16, 0.09, "#ff9db5", 0, true);
      poly(g, [[s * 1.02, -0.32], [s * 1.02 - 0.34, -0.58], [s * 1.02 - 0.34, -0.06]], pk);
      poly(g, [[s * 1.02, -0.32], [s * 1.02 + 0.34, -0.58], [s * 1.02 + 0.34, -0.06]], pk);
      ell(g, s * 1.02, -0.32, 0.1, 0.1, "#d63b6e");
    }
    if (mood === "uau") ell(g, 0, 0.55, 0.17, 0.2, "#7a2030");
    else { g.beginPath(); g.arc(0, 0.36, 0.26, 0.12 * Math.PI, 0.88 * Math.PI); g.strokeStyle = "#a02c3c"; g.lineWidth = 0.12; g.stroke(); }
    g.strokeStyle = OUT; g.lineWidth = 0.13;
  }

  /* ---------------- chapéus (cabeça: centro 0,0; raio 1; y negativo = para cima) ---------------- */
  const HAT = {
    laco(g) {
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(0, -1.05); g.bezierCurveTo(s * 0.5, -2.1, s * 1.55, -1.9, s * 1.35, -1.05); g.bezierCurveTo(s * 1.45, -0.5, s * 0.5, -0.45, 0, -1.05); g.closePath(); fs(g, "#ff4f8b");
        g.beginPath(); g.moveTo(s * 0.25, -1.08); g.quadraticCurveTo(s * 0.75, -1.35, s * 1.1, -1.12); g.stroke();
        for (const [x, y] of [[0.75, -1.55], [1.05, -0.85], [0.55, -0.85]]) ell(g, s * x, y, 0.09, 0.09, "#fff", 0, true);
      }
      ell(g, 0, -1.07, 0.24, 0.27, "#d63b6e");
    },
    gatinha(g) {
      for (const s of [-1, 1]) {
        poly(g, [[s * 0.2, -0.86], [s * 0.72, -1.85], [s * 1.0, -0.52]], "#3a2f45");
        poly(g, [[s * 0.42, -0.95], [s * 0.7, -1.5], [s * 0.84, -0.76]], "#ff9fc4", true);
      }
      g.beginPath(); g.arc(0, 0, 1.03, Math.PI * 1.13, Math.PI * 1.87); g.lineWidth *= 1.6; g.stroke(); g.lineWidth /= 1.6;
    },
    festa(g) {
      poly(g, [[-0.62, -0.72], [0.05, -2.25], [0.66, -0.72]], "#4db5ff");
      poly(g, [[-0.41, -1.2], [-0.27, -1.52], [0.47, -1.2], [0.6, -0.88]], "#ffd23f", true);
      for (const [x, y, c] of [[-0.25, -0.95, "#ff5d8f"], [0.2, -1.55, "#fff"], [0.05, -1.9, "#ff5d8f"]]) ell(g, x, y, 0.09, 0.09, c, 0, true);
      g.beginPath(); g.moveTo(-0.62, -0.72); g.lineTo(0.05, -2.25); g.lineTo(0.66, -0.72); g.closePath(); g.stroke();
      ell(g, 0.05, -2.28, 0.25, 0.25, "#ff5d8f");
    },
    flores(g) {
      g.beginPath(); g.arc(0, 0.05, 1.02, Math.PI * 1.1, Math.PI * 1.9); const lw = g.lineWidth; g.lineWidth = lw * 2.6; g.stroke(); g.lineWidth = lw * 1.2; g.strokeStyle = "#4bbf5e"; g.stroke(); g.lineWidth = lw; g.strokeStyle = OUT;
      [["#ff8fd0", -0.9, -0.55, 0.26], ["#ffd23f", -0.5, -0.95, 0.27], ["#ffffff", 0, -1.12, 0.32], ["#a66cff", 0.5, -0.95, 0.27], ["#ff8fd0", 0.9, -0.55, 0.26]].forEach(([c, x, y, r]) => {
        g.beginPath(); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - 0.3; g.moveTo(x + Math.cos(a) * r * 0.6 + r * 0.55, y + Math.sin(a) * r * 0.6); g.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.55, 0, TAU); }
        g.stroke(); g.fillStyle = c; g.fill(); ell(g, x, y, r * 0.36, r * 0.36, c === "#ffd23f" ? "#ff7a2e" : "#ffd23f", 0, true);
      });
    },
    antena(g, t) {
      for (const s of [-1, 1]) {
        const w = Math.sin(t * 5 + s) * 0.12;
        g.beginPath(); g.moveTo(s * 0.4, -0.85); g.quadraticCurveTo(s * 0.45, -1.5, s * 0.75 + w, -1.85); g.stroke();
        ell(g, s * 0.75 + w, -1.92, 0.25, 0.25, "#7dff6b"); ell(g, s * 0.75 + w - 0.07, -2.0, 0.07, 0.07, "#fff", 0, true);
      }
      g.beginPath(); g.arc(0, 0, 1.03, Math.PI * 1.13, Math.PI * 1.87); g.lineWidth *= 1.6; g.stroke(); g.lineWidth /= 1.6;
    },
    dino(g) {
      for (const [x, y, r] of [[-0.75, -1.0, -0.6], [0, -1.32, 0], [0.75, -1.0, 0.6]]) { g.save(); g.translate(x, y); g.rotate(r); poly(g, [[-0.26, 0.2], [0, -0.42], [0.26, 0.2]], "#ffd23f"); g.restore(); }
      g.beginPath(); g.arc(0, -0.05, 1.14, Math.PI * 0.98, Math.PI * 2.02); g.quadraticCurveTo(0, -0.72, -1.14, 0.02); g.closePath(); fs(g, "#4fc55e");
      for (const s of [-1, 1]) { ell(g, s * 0.45, -0.95, 0.2, 0.22, "#fff"); ell(g, s * 0.45, -0.92, 0.09, 0.12, "#221533", 0, true); }
      for (let i = -2; i <= 2; i++) poly(g, [[i * 0.3 - 0.11, -0.4 + Math.abs(i) * 0.06], [i * 0.3, -0.16 + Math.abs(i) * 0.06], [i * 0.3 + 0.11, -0.4 + Math.abs(i) * 0.06]], "#fff");
    },
    unicornio(g) {
      for (const s of [-1, 1]) poly(g, [[s * 0.55, -0.85], [s * 0.95, -1.45], [s * 1.0, -0.5]], "#fff");
      [["#ff8fd0", -0.5], ["#a66cff", -0.25], ["#4db5ff", 0.35], ["#ff8fd0", 0.58]].forEach(([c, x]) => ell(g, x, -0.92, 0.26, 0.24, c));
      poly(g, [[-0.22, -0.95], [0.04, -2.35], [0.28, -0.95]], "#ffd23f");
      g.beginPath(); g.moveTo(-0.15, -1.3); g.lineTo(0.2, -1.45); g.moveTo(-0.08, -1.7); g.lineTo(0.13, -1.82); g.stroke();
    },
    coroa(g) {
      poly(g, [[-0.82, -0.62], [-1.0, -1.7], [-0.48, -1.22], [0, -2.0], [0.48, -1.22], [1.0, -1.7], [0.82, -0.62]], "#ffd23f");
      poly(g, [[-0.82, -0.62], [-0.86, -0.88], [0.86, -0.88], [0.82, -0.62]], "#ffb000", true);
      [[-1.0, -1.72, "#ff5d8f"], [0, -2.02, "#4db5ff"], [1.0, -1.72, "#ff5d8f"]].forEach(([x, y, c]) => ell(g, x, y, 0.16, 0.16, c));
      for (const [x, c] of [[-0.42, "#5cd97a"], [0, "#ff5d8f"], [0.42, "#5cd97a"]]) ell(g, x, -1.05, 0.12, 0.13, c);
    },
    estrelas(g, t) {
      for (let i = 0; i < 6; i++) {
        const a = t * 1.8 + (i / 6) * TAU, z = Math.sin(a);
        const k = 0.75 + z * 0.25; star(g, Math.cos(a) * 1.25, -1.15 + z * 0.3, 0.36 * k, 0.16 * k);
        fs(g, ["#ffd23f", "#ff8fd0", "#7fe7ff"][i % 3]);
      }
    },
  };
  function drawHat(g, id, lw, t) {
    if (!HAT[id]) return;
    g.save(); g.lineWidth = lw || 0.13; g.strokeStyle = OUT; g.lineJoin = g.lineCap = "round";
    HAT[id](g, t || 0); g.restore();
  }

  /* ---------------- asa vista de cima (centro 0,0; vai de -1 a 1) ---------------- */
  const AW = {
    "": ["#ff4f6d", "#ff9a3d", "#ffe14d", "#5cd97a", "#4db5ff", "#a66cff"], borboleta: ["#a66cff", "#ff8fd0", "#ffd23f"], coracao: ["#ff3d77", "#ff7ba6"], ptero: ["#ff8a3d", "#ffc48a"], dragao: ["#1f8f5a", "#7dffb0"], galaxia: ["#2a1a8a", "#7a3fe0", "#ff5dc8"], ouro: ["#ffb000", "#ffe14d", "#fff0a0"],
  };
  function drawWing(g, id, lw, t) {
    const C = AW[id] || AW[""], f = 1 - Math.abs(Math.sin((t || 0) * 3)) * (id === "borboleta" ? 0.3 : 0.06); g.lineWidth = lw || 0.05; g.strokeStyle = OUT; g.lineJoin = "round";
    for (const s of [-1, 1]) {
      g.save(); g.scale(s * f, 1); g.beginPath(); g.moveTo(0, -0.42);
      if (id === "borboleta") { g.bezierCurveTo(0.2, -1, 1.05, -0.95, 0.95, -0.3); g.bezierCurveTo(0.95, 0, 0.6, 0.02, 0.55, 0.05); g.bezierCurveTo(0.95, 0.25, 0.7, 0.75, 0.4, 0.62); g.bezierCurveTo(0.2, 0.55, 0.1, 0.35, 0, 0.3); }
      else if (id === "coracao") { g.bezierCurveTo(0.25, -0.95, 1.1, -0.75, 0.9, -0.15); g.bezierCurveTo(0.8, 0.2, 0.3, 0.4, 0, 0.72); }
      else if (id === "ptero" || id === "dragao") { g.quadraticCurveTo(0.45, -0.75, 1, -0.05); g.quadraticCurveTo(0.8, 0, 0.72, 0.28); g.quadraticCurveTo(0.55, 0.1, 0.38, 0.4); g.quadraticCurveTo(0.2, 0.2, 0, 0.5); }
      else { g.lineTo(1, 0.12); g.lineTo(0.92, 0.36); g.quadraticCurveTo(0.45, 0.2, 0, 0.38); }
      g.closePath(); const q = g.createLinearGradient(0, 0, 1, 0); C.forEach((c, i) => { if (id) q.addColorStop(i / (C.length - 1), c); else { q.addColorStop(i / C.length, c); q.addColorStop((i + 1) / C.length - 0.001, c); } }); g.fillStyle = q; g.fill(); g.stroke();
      if (id === "borboleta") for (const [x, y, r] of [[0.55, -0.42, 0.13], [0.45, 0.32, 0.1]]) ell(g, x, y, r, r, "#fff6a8", 0, true);
      if (id === "galaxia") for (const [x, y, r] of [[0.25, -0.1, 0.05], [0.5, 0, 0.07], [0.72, 0.12, 0.05]]) { star(g, x, y, r * 1.7, r * 0.7); g.fillStyle = "#fff"; g.fill(); }
      if (id === "ouro") { star(g, 0.45, 0.02, 0.17, 0.07); g.fillStyle = "#fff"; g.fill(); }
      g.restore();
    }
  }

  /* ---------------- partícula do rastro (k: 1 = nova, 0 = sumindo) ---------------- */
  function drawTrail(g, id, x, y, r, k, n) {
    g.globalAlpha = Math.max(0, Math.min(1, k * 1.4));
    const s = r * (0.55 + 0.45 * k);
    if (id === "coracao") { heart(g, x, y, s); g.fillStyle = n % 2 ? "#ff5d8f" : "#ff9bc6"; g.fill(); }
    else if (id === "bolha") { g.beginPath(); g.arc(x, y, s * 0.9, 0, TAU); g.fillStyle = "rgba(170,235,255,0.4)"; g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = Math.max(1, s * 0.16); g.stroke(); }
    else if (id === "estrela") { star(g, x, y, s * 1.15, s * 0.5); g.fillStyle = n % 2 ? "#ffd23f" : "#fff3a0"; g.fill(); }
    else if (id === "arco") { g.beginPath(); g.arc(x, y, s, 0, TAU); g.fillStyle = "hsl(" + ((n * 38) % 360) + ",95%,65%)"; g.fill(); }
    else if (id === "moeda") drawCoin(g, x, y, s, n * 0.13 + k);
    g.globalAlpha = 1;
  }

  /* ---------------- lojinha ---------------- */
  let shop = null, raf = 0, opts = {};
  const CSS = `
  #lojinha{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;overflow-y:auto;touch-action:pan-y;text-align:center;
    padding:max(14px,env(safe-area-inset-top)) 12px max(22px,env(safe-area-inset-bottom));background:linear-gradient(170deg,#7a3fd0,#ff5d8f 70%,#ffb347);font-family:"Comic Sans MS","Chalkboard SE","Trebuchet MS",system-ui,sans-serif;color:#2b1d4a}
  #lojinha .topo{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;width:100%;max-width:560px;gap:8px}
  #lojinha h2{color:#fff;font-size:clamp(24px,7vw,36px);text-shadow:0 3px 0 rgba(43,29,74,.45);margin:10px 0 6px}
  #lojinha h3{color:#fff;font-size:20px;margin:12px 0 6px;text-shadow:0 2px 0 rgba(43,29,74,.35)}
  #lojinha .saldo{display:flex;align-items:center;gap:6px;background:#2b1d4a;color:#ffe14d;font-weight:bold;font-size:24px;border-radius:99px;padding:4px 16px 4px 6px;font-variant-numeric:tabular-nums}
  #lojinha .sair{width:52px;height:52px;border-radius:50%;border:4px solid #fff;background:#ff5d8f;color:#fff;font-size:22px;font-weight:bold;cursor:pointer}
  #lojinha canvas{height:auto;touch-action:pan-y}
  #lojinha #lj-prova{width:min(56vw,230px);aspect-ratio:1;flex:none}
  #lojinha .grade{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;width:100%;max-width:560px}
  #lojinha .item{background:#fffdf5;border:4px solid #fff;border-radius:20px;padding:6px 4px 8px;box-shadow:0 5px 0 rgba(43,29,74,.3);font:inherit;color:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px}
  #lojinha .item canvas{width:100%;max-width:104px;aspect-ratio:1}
  #lojinha .item b{font-size:14px;line-height:1.1}
  #lojinha .item .pr{display:inline-flex;align-items:center;gap:4px;font-weight:bold;font-size:16px;border-radius:99px;padding:2px 10px;background:#ffe9a8}
  #lojinha .item.caro .pr{background:#e6e1ee;color:#77708a}
  #lojinha .item.tem .pr{background:#c9f5d2}
  #lojinha .item.uso{border-color:#ffd23f;background:#fff3c0}
  #lojinha .item.uso .pr{background:#5cd97a;color:#fff}
  #lojinha .item.nao{animation:ljnao .35s}
  #lojinha .item:focus-visible,#lojinha .sair:focus-visible{outline:4px solid #ffd23f;outline-offset:2px}
  #sair-cx{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(43,29,74,.6);font-family:"Comic Sans MS","Chalkboard SE","Trebuchet MS",system-ui,sans-serif}
  #sair-cx .cx{background:#fffdf5;border:5px solid #ffd23f;border-radius:28px;padding:22px 20px;display:flex;flex-direction:column;gap:14px;align-items:stretch;text-align:center;width:min(86vw,330px);color:#2b1d4a;font-size:24px}
  #sair-cx button{font:inherit;font-weight:bold;border:none;border-radius:99px;padding:14px 18px;color:#fff;cursor:pointer;box-shadow:0 5px 0 rgba(43,29,74,.3)}
  #sair-cx .fica{background:#ff5d8f;font-size:26px}#sair-cx .vai{background:#8a7fa8;font-size:20px}
  @keyframes ljnao{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
  .cofre-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;font-size:clamp(17px,5vw,24px);font-weight:bold;color:#5a3300;background:linear-gradient(#ffe67a,#ffc02a);border-radius:999px;padding:10px 22px;border:4px solid #fff;box-shadow:0 6px 0 #c98200,0 9px 14px rgba(0,0,0,.25);font-variant-numeric:tabular-nums}
  .cofre-btn canvas{width:1.3em;height:1.3em}`;
  function coinCanvas(px) {
    const c = document.createElement("canvas"); c.width = c.height = px * 2;
    drawCoin(c.getContext("2d"), px, px, px * 0.92, 0); return c;
  }
  function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function ensureCss() { if (!document.getElementById("cofre-css")) { const s = el("style"); s.id = "cofre-css"; s.textContent = CSS; document.head.appendChild(s); } }
  function preview(cv, hat, trail, t, wing) {
    const g = cv.getContext("2d"), S = cv.width; g.clearRect(0, 0, S, S);
    if (trail) for (let i = 0; i < 9; i++) {
      const k = 1 - ((i / 9 + t * 0.5) % 1), n = i + Math.floor(t * 0.5 + i / 9) * 9;
      drawTrail(g, trail, S * (0.5 + Math.sin(i * 2.4 + t) * 0.34), S * (0.98 - (1 - k) * 0.9), S * 0.075, k, n);
    }
    if (wing != null) { const w = hat === null; g.save(); g.translate(S / 2, S * (w ? 0.52 : 0.2)); g.scale(S * (w ? 0.45 : 0.4), S * (w ? 0.45 : 0.24)); drawWing(g, wing, 0.05, t); g.restore(); }
    if (hat !== null) {
      g.save(); g.translate(S / 2, S * 0.66 + Math.sin(t * 3) * S * 0.012); g.scale(S * 0.24, S * 0.24);
      laraHead(g); drawHat(g, hat, 0.13, t); g.restore();
    }
  }
  function render() {
    shop.querySelector(".saldo span").textContent = d.coins;
    for (const b of shop.querySelectorAll(".item")) {
      const it = b._it, own = !!d.own[it.id], use = d[b._slot] === it.id;
      b.classList.toggle("tem", own); b.classList.toggle("uso", use); b.classList.toggle("caro", !own && (!!it.premio || d.coins < it.price));
      const pr = b.querySelector(".pr"); pr.textContent = "";
      if (use) pr.textContent = "✓ usando"; else if (own) pr.textContent = "usar"; else if (it.premio) pr.textContent = "🏆 prêmio";
      else { const c = coinCanvas(20); c.style.width = c.style.height = "20px"; pr.append(c, String(it.price)); }
    }
  }
  function choose(b) {
    const it = b._it, slot = b._slot;
    if (!d.own[it.id]) {
      if (it.premio || d.coins < it.price) {
        b.classList.remove("nao"); void b.offsetWidth; b.classList.add("nao");
        shop.querySelector("h2").textContent = it.premio || "Faltam " + (it.price - d.coins) + " moedas!";
        if (opts.onNo) opts.onNo(); return;
      }
      d.coins -= it.price; d.own[it.id] = 1; d[slot] = it.id;
      shop.querySelector("h2").textContent = "Oba! É seu!";
      if (opts.onBuy) opts.onBuy();
    } else { d[slot] = d[slot] === it.id ? "" : it.id; if (opts.onUse) opts.onUse(); }
    persist(); render();
  }
  function openShop(o) {
    opts = o || {}; load(); ensureCss(); if (shop) closeShop();
    shop = el("div"); shop.id = "lojinha"; shop.setAttribute("role", "dialog"); shop.setAttribute("aria-label", "Lojinha da Lara");
    const top = el("div", "topo"), sal = el("div", "saldo"), x = el("button", "sair", "✕");
    const cc = coinCanvas(34); cc.style.width = cc.style.height = "34px"; sal.append(cc, el("span", "", d.coins));
    x.setAttribute("aria-label", "Fechar a lojinha"); x.addEventListener("click", closeShop); top.append(sal, x);
    const prova = el("canvas"); prova.id = "lj-prova"; prova.width = prova.height = 420;
    shop.append(top, el("h2", "", "Lojinha da Lara"), prova);
    const minis = [];
    for (const [title, list, slot] of [["Chapéus", HATS, "hat"], ["Asas da asa-delta", WINGS, "wing"], ["Rastros", TRAILS, "trail"]]) {
      shop.append(el("h3", "", title)); const gr = el("div", "grade");
      for (const it of list) {
        const b = el("button", "item"); b._it = it; b._slot = slot;
        const c = el("canvas"); c.width = c.height = 180; minis.push([c, it.id, slot]);
        b.append(c, el("b", "", it.name), el("span", "pr")); b.addEventListener("click", () => choose(b)); gr.append(b);
      }
      shop.append(gr);
    }
    // não deixa o toque da lojinha virar toque do jogo
    for (const ev of ["pointerdown", "touchstart", "mousedown"]) shop.addEventListener(ev, (e) => e.stopPropagation());
    document.body.append(shop); render();
    const t0 = performance.now(); let lastMini = 0;
    const tick = (now) => {
      if (!shop) return; const t = (now - t0) / 1000;
      preview(prova, d.hat, d.trail, t, d.wing);
      if (now - lastMini > 80) { lastMini = now; for (const [c, id, slot] of minis) preview(c, slot === "hat" ? id : null, slot === "trail" ? id : null, t, slot === "wing" ? id : null); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function closeShop() { cancelAnimationFrame(raf); if (shop) shop.remove(); shop = null; syncButtons(); if (opts.onClose) opts.onClose(); }
  // botão "lojinha" com o saldo, para a tela inicial e a do fim
  const btns = [];
  function button(elm, o) { ensureCss(); elm.classList.add("cofre-btn"); btns.push(elm); elm.addEventListener("click", () => openShop(o)); syncButtons(); }
  function syncButtons() { for (const b of btns) { b.textContent = ""; b.append("🛍️ Lojinha ", coinCanvas(24), String(d.coins)); b.setAttribute("aria-label", "Lojinha, " + d.coins + " moedas"); } }

  /* ---------------- sair do joguinho (pergunta antes, para um toque sem querer não acabar a brincadeira) ---------------- */
  let saida = null;
  function sair(para, antes) {
    ensureCss(); if (saida) return; saida = el("div"); saida.id = "sair-cx"; saida.setAttribute("role", "dialog"); const c = el("div", "cx"); c.append(el("b", "", "Quer sair do joguinho?"));
    const a = el("button", "vai", "🏠 Sair"), n = el("button", "fica", "▶ Continuar"); a.addEventListener("click", () => { if (antes) antes(); location.href = para || "../"; }); n.addEventListener("click", () => { saida.remove(); saida = null; });
    c.append(n, a); saida.append(c); for (const ev of ["pointerdown", "touchstart", "mousedown"]) saida.addEventListener(ev, (e) => e.stopPropagation()); document.body.append(saida); n.focus();
  }

  window.Cofre = {
    get coins() { return d.coins; }, get hat() { return d.hat; }, get trail() { return d.trail; }, get open() { return !!shop || !!saida; }, get wing() { return d.wing; }, get total() { return d.total; }, tem(id) { return !!d.own[id]; }, get nTem() { return Object.keys(d.own).length; },
    dar(id) { load(); const novo = !d.own[id]; d.own[id] = 1; persist(); return novo; }, usar(slot, id) { load(); d[slot] = id; persist(); }, sair, reler() { load(); syncButtons(); }, drawWing,
    add(n) { load(); d.coins = Math.max(0, d.coins + n); d.total += Math.max(0, n); persist(); syncButtons(); },
    drawCoin, laraHead, drawHat, drawTrail, star, heart, button, openShop, closeShop, syncButtons,
  };
})();
