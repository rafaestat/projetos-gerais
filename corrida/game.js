/* ====================================================================
   Corrida da Lara — Kart Arco-Íris
   Corrida de kart em pseudo-3D no estilo Mario Kart, feita para crianças.
   - 4 pistas com curvas, morros, rampas e turbos
   - 8 corredores, 3 voltas, posição em tempo real
   - Caixas de item ❓: 🍄 turbo, 🍌 banana, 🐚 concha teleguiada,
     🌟 estrela invencível, ⚡ raio que encolhe os rivais
   - Mini-turbo automático nas curvas (faíscas azul → laranja → rosa)
   - Largada turbo, moedas que deixam o kart mais rápido
   - Copa de 4 corridas com pontos e troféu; 3 velocidades
   - Música e sons gerados na hora (WebAudio), sem arquivos
   - Moedas em todo lugar (inclusive escrevendo LARA na pista), chuva de
     moedas, ímã 🧲; tudo cai no cofrinho (cofre.js) e vira chapéu e rastro
   - Voo de asa-delta por cima de um abismo em cada pista
   - Vácuo: colar atrás de um rival carrega um turbo
   - Obstáculos que atravessam a pista (ovelha, caranguejo, disco voador...)
   - Barriga do dinossauro: o T-Rex engole a Lara e ela sai atirando; cada um
     que morre dá lugar a outro de outra cor (coleção de 8 cores)
   - 3 missões por pista, que valem estrelas
   - Cenário desenhado (cenario.js), com luz, névoa e profundidade
   Controle: arraste o dedo (ou setas) para dirigir; botão grande
   (ou espaço) para usar o item.
   ==================================================================== */

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const canvas = $("game");
  let ctx = canvas.getContext("2d");
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const FONT = "'Comic Sans MS','Chalkboard SE','Trebuchet MS',system-ui,sans-serif";

  /* ---------------- Dados salvos ------------------------------------ */
  const SAVE_KEY = "corridaLara.v2";
  const save = { muted: false, char: 0, color: 0, cc: 0, trophies: {}, stars: {}, dinoIx: 0, dinos: 0 };
  try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || "{}")); } catch (e) { /* sem save */ }
  if (!save.stars || typeof save.stars !== "object") save.stars = {};
  const Cofre = window.Cofre, Cenario = window.Cenario;
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* tudo bem */ }
  }

  /* ---------------- Personagens, karts e velocidades ---------------- */
  const CAR_COLORS = [
    { name: "Rosa", body: "#ff5d8f", dark: "#d63b6e" },
    { name: "Roxo", body: "#a66cff", dark: "#7d44d6" },
    { name: "Azul", body: "#4db5ff", dark: "#2e8ad6" },
    { name: "Verde", body: "#5cd97a", dark: "#36b257" },
    { name: "Amarelo", body: "#ffd23f", dark: "#e0ac00" },
    { name: "Vermelho", body: "#ff5b4d", dark: "#d6362a" },
    { name: "Laranja", body: "#ff9f43", dark: "#d67e22" },
    { name: "Branco", body: "#f4f4f8", dark: "#a9a9b8" },
    { name: "Marrom", body: "#b07a4f", dark: "#7f5434" },
  ];
  const CHARS = [
    { e: "👧", name: "Lara", color: 0, fem: true, back: { type: "girl", c: "#5a3a22" } },
    { e: "🐱", name: "Gatinha", color: 6, fem: true, back: { type: "cat", c: "#ffc94d", in: "#ff9fb5" } },
    { e: "🐶", name: "Totó", color: 2, fem: false, back: { type: "dog", c: "#f3dcb8", ear: "#a0703c" } },
    { e: "🦄", name: "Unicórnio", color: 1, fem: false, back: { type: "unicorn", c: "#ffffff" } },
    { e: "🐼", name: "Panda", color: 7, fem: false, back: { type: "round", c: "#ffffff", ear: "#222228" } },
    { e: "🐸", name: "Sapinho", color: 3, fem: false, back: { type: "frog", c: "#5cd97a" } },
    { e: "🐰", name: "Coelha", color: 4, fem: true, back: { type: "bunny", c: "#f4f4f8", in: "#ffb3d9" } },
    { e: "🦊", name: "Raposa", color: 5, fem: true, back: { type: "fox", c: "#ff8a3d", in: "#3a2a20" } },
    { e: "🐢", name: "Tartaruga", color: 3, fem: true, back: { type: "turtle", c: "#8bd96a" } },
    { e: "🐻", name: "Ursinho", color: 8, fem: false, back: { type: "round", c: "#b07a4f", ear: "#b07a4f", in: "#e0b48a" } },
  ].map((c, i) => ({ ...c, i }));

  const CCS = [
    { id: "50", label: "🐢 Fácil", top: 54, skill: [0.84, 0.95], push: 0.003, aiItems: ["banana", "mush"], aiUse: 0.5, dino: 3 },
    { id: "100", label: "🐇 Médio", top: 62, skill: [0.9, 1.0], push: 0.0042, aiItems: ["banana", "mush", "shell"], aiUse: 0.8, dino: 5 },
    { id: "150", label: "🚀 Rápido", top: 70, skill: [0.94, 1.04], push: 0.0054, aiItems: ["banana", "mush", "shell", "star"], aiUse: 1, dino: 7 },
  ];
  let CC = CCS[save.cc] || CCS[0];

  const ITEM_ICON = { mush: "🍄", banana: "🍌", shell: "🐚", star: "🌟", bolt: "⚡", mag: "🧲" };
  const ROULETTE = ["🍄", "🍌", "🐚", "🌟", "⚡", "🧲"];
  const DRIFT_COLORS = [null, "#4fc3ff", "#ffa726", "#ff4fd8"];
  const PTS = [15, 12, 10, 8, 6, 4, 2, 1];
  const MEDALS = ["🥇", "🥈", "🥉"];

  /* ---------------- Pistas ------------------------------------------ */
  // layout: [entrada, meio, saída, curva, morro]
  const TRACKS = [
    {
      name: "Campo Florido", icon: "🌻", song: 0,
      th: {
        sky: ["#3fa9f5", "#d4f1ff"], sun: "#fff3b0", cloud: "#ffffff", far: "#b7e29a", near: "#98d477",
        grass: ["#6fcf4b", "#86de5f"], rumble: ["#ff5d5d", "#ffffff"], road: ["#5a5a66", "#62626e"], lane: "#ffffff",
        dust: "rgba(120,90,50,0.6)",
        decor: ["🌳", "🌳", "🌻", "🍄", "🌷", "🌳", "🌼", "🌲"], marks: ["🏰", "🎡", "🏡", "🐄", "🎪"],
      },
      layout: [[0, 40, 0, 0, 0], [20, 40, 20, 2.6, 0], [20, 30, 20, 0, 700], [20, 30, 20, 0, -700], [20, 50, 20, -3, 0],
        [0, 30, 0, 0, 0], [15, 25, 15, 2.2, 450], [15, 25, 15, -2.2, -450], [0, 40, 0, 0, 0], [25, 50, 25, -3.2, 0], [0, 30, 0, 0, 0]],
      ramps: [0.68],
      secret: { kind: "space", at: 0.42, side: -1 },
    },
    {
      name: "Praia do Sol", icon: "🏖️", song: 1,
      th: {
        sky: ["#1fa2f0", "#c4f3ff"], sun: "#fff8c9", cloud: "#ffffff", sea: "#22b3e3", far: "#6cc9a0", near: "#f3dca0",
        grass: ["#f2d38b", "#f7de9f"], rumble: ["#ff7a59", "#ffffff"], road: ["#6a6a76", "#72727e"], lane: "#ffffff",
        dust: "rgba(210,170,90,0.7)",
        decor: ["🌴", "🌴", "🦀", "🐚", "⛱️", "🌺", "🌴", "🏐"], marks: ["🏝️", "⛵", "🐳", "🏰", "🎠"],
      },
      layout: [[0, 40, 0, 0, 0], [20, 30, 20, -2.4, 0], [10, 25, 10, 0, 900], [10, 25, 10, 0, -900], [20, 40, 20, 3, 0],
        [0, 30, 0, 0, 0], [15, 20, 15, -2.8, 350], [15, 20, 15, 2.8, -350], [0, 45, 0, 0, 0], [20, 40, 20, 3.4, 0], [0, 30, 0, 0, 0]],
      ramps: [0.5, 0.86],
      secret: { kind: "sea", at: 0.36, side: 1 },
    },
    {
      name: "Reino dos Doces", icon: "🍭", song: 2,
      th: {
        sky: ["#ff8fd0", "#ffe6f5"], sun: "#fff5fb", cloud: "#ffd1ea", far: "#ffc4e1", near: "#ff9ccf",
        grass: ["#fff0f7", "#ffe1ef"], rumble: ["#ff4fa0", "#ffffff"], road: ["#8a5638", "#94603f"], lane: "#ffd1ea",
        dust: "rgba(255,150,200,0.7)",
        decor: ["🍭", "🍬", "🧁", "🍩", "🍦", "🍭", "🍪", "🍓"], marks: ["🎂", "🏰", "🍰", "🍫", "🎠"],
      },
      layout: [[0, 40, 0, 0, 0], [15, 20, 15, 3, 0], [15, 20, 15, -3, 0], [15, 20, 15, 3, 0], [0, 25, 0, 0, 500],
        [20, 30, 20, -2.6, -500], [0, 30, 0, 0, 0], [20, 60, 20, 3.6, 0], [0, 30, 0, 0, 1100], [0, 30, 0, 0, -1100],
        [15, 25, 15, -2.4, 0], [0, 35, 0, 0, 0]],
      ramps: [0.4],
      secret: { kind: "sky", at: 0.47, side: -1 },
    },
    {
      name: "Estrada Arco-Íris", icon: "🌈", song: 3,
      th: {
        sky: ["#090527", "#3b1f7d"], moon: true, stars: true, far: "#2a1b5e", near: "#3b2780", peaks: true,
        grass: ["#1a1240", "#20174e"], rumble: ["#ffffff", "#ffe14d"], rainbow: true,
        dust: "rgba(200,180,255,0.7)",
        decor: ["⭐", "✨", "⭐", "💫", "🌟", "✨"], marks: ["🚀", "🛸", "🪐", "🌙", "🌈"],
      },
      layout: [[0, 40, 0, 0, 0], [25, 40, 25, 2, 1300], [25, 40, 25, -2, -1300], [0, 30, 0, 0, 0], [20, 50, 20, 3.5, 0],
        [10, 20, 10, -1.6, 650], [10, 20, 10, 1.6, -650], [0, 40, 0, 0, 0], [20, 40, 20, -3.6, 0], [0, 40, 0, 0, 0]],
      ramps: [0.3, 0.75],
      secret: { kind: "space", at: 0.5, side: 1 },
    },

    /* ----- Viagem Espacial: uma pista em cada planeta ----- */
    {
      name: "Terra", icon: "🌍", song: 0, space: true, planet: "earth",
      th: {
        sky: ["#3fa9f5", "#d4f1ff"], sun: "#fff3b0", cloud: "#ffffff", sea: "#2a9fd6", far: "#7cc26b", near: "#5fb34e",
        grass: ["#5dc24a", "#6fd05a"], rumble: ["#4db5ff", "#ffffff"], road: ["#5a5a66", "#62626e"], lane: "#ffffff",
        dust: "rgba(120,90,50,0.6)",
        decor: ["🌳", "🏠", "🌲", "🌻", "🏡", "🌳", "🐄", "🐑"], marks: ["🏙️", "🎡", "🗼", "🏰", "🚂"],
      },
      layout: [[0, 40, 0, 0, 0], [20, 40, 20, -2.6, 0], [15, 30, 15, 0, 600], [15, 30, 15, 2.4, -600], [0, 30, 0, 0, 0],
        [20, 40, 20, -3, 300], [20, 40, 20, 3, -300], [0, 40, 0, 0, 0], [25, 40, 25, 2.8, 0], [0, 30, 0, 0, 0]],
      ramps: [0.6],
    },
    {
      name: "Lua", icon: "🌕", song: 3, space: true, planet: "moon",
      th: {
        sky: ["#000005", "#16162c"], stars: true, planet: "earth", planetR: 0.12, far: "#5a5a66", near: "#7a7a86",
        grass: ["#9a9aa6", "#a8a8b4"], rumble: ["#ffffff", "#ff5d5d"], road: ["#3a3a44", "#42424c"], lane: "#ffe14d",
        dust: "rgba(225,225,235,0.8)", grav: 0.22,
        decor: ["🌑", "🛰️", "🧑‍🚀", "🚩", "🌑", "⭐"], marks: ["🚀", "🛸", "🛰️", "📡"],
      },
      layout: [[0, 40, 0, 0, 0], [20, 30, 20, 1.8, 900], [20, 30, 20, -1.8, -900], [0, 40, 0, 0, 0], [20, 40, 20, -2.8, 0],
        [10, 30, 10, 0, 1200], [10, 30, 10, 0, -1200], [20, 40, 20, 3, 0], [0, 40, 0, 0, 0]],
      ramps: [0.2, 0.84],
    },
    {
      name: "Marte", icon: "🔴", song: 2, space: true, planet: "mars",
      th: {
        sky: ["#b9502a", "#f3b07a"], sun: "#fff0d0", far: "#a8432a", near: "#c95a35", peaks: true,
        grass: ["#d8693c", "#e07646"], rumble: ["#ffffff", "#5a2a1a"], road: ["#6b3a2a", "#74412f"], lane: "#ffd8a8",
        dust: "rgba(200,90,50,0.7)", grav: 0.38,
        decor: ["🌋", "👽", "🤖", "🛰️", "⛰️", "🛸"], marks: ["🌋", "🛸", "🤖", "🚀"],
      },
      layout: [[0, 40, 0, 0, 0], [15, 25, 15, 3.2, 400], [15, 25, 15, -3.2, -400], [0, 30, 0, 0, 0], [20, 50, 20, 3.6, 0],
        [0, 25, 0, 0, 800], [0, 25, 0, 0, -800], [15, 30, 15, -2.8, 0], [15, 30, 15, 2.8, 0], [0, 35, 0, 0, 0]],
      ramps: [0.55],
    },
    {
      name: "Saturno", icon: "🪐", song: 3, space: true, planet: "saturn",
      th: {
        sky: ["#120a2a", "#4a2a6a"], stars: true, planet: "saturn", planetR: 0.17, far: "#6a4a8a", near: "#8a6aa0",
        grass: ["#e8d3a0", "#dcc590"], rumble: ["#ffffff", "#9be7ff"], road: ["#4a3a6a", "#544470"], lane: "#9be7ff",
        dust: "rgba(240,220,170,0.7)", grav: 0.45,
        decor: ["💎", "❄️", "☄️", "✨", "⭐", "🧊"], marks: ["🛸", "☄️", "🌟", "🚀"],
      },
      layout: [[0, 40, 0, 0, 0], [30, 50, 30, 2.2, 0], [0, 30, 0, 0, 700], [0, 30, 0, 0, -700], [30, 50, 30, -2.4, 0],
        [0, 40, 0, 0, 0], [20, 40, 20, 3.2, 500], [20, 40, 20, -1.6, -500], [0, 40, 0, 0, 0]],
      ramps: [0.4, 0.7],
    },

    /* ----- Vale dos Dinossauros: fuja do T-Rex! ----- */
    {
      name: "Vale dos Dinossauros", icon: "🦖", song: 5, dino: true,
      th: {
        sky: ["#5fb8e8", "#e3f6d0"], sun: "#fff3b0", cloud: "#ffffff", far: "#4f7d3f", near: "#3e6e33", peaks: true, volcano: true,
        grass: ["#4caf50", "#5abd5d"], rumble: ["#8d5524", "#ffd23f"], road: ["#8a6a4a", "#94714f"], lane: "#ffe9b0",
        dust: "rgba(140,100,60,0.7)",
        decor: ["🌴", "🌿", "🦕", "🥚", "🌴", "🍄", "🌳", "🦴", "🌿"], marks: ["🌋", "🦕", "🦕", "🏕️"],
      },
      layout: [[0, 40, 0, 0, 0], [20, 40, 20, 2.4, 0], [15, 30, 15, 0, 800], [15, 30, 15, -2.6, -800], [0, 30, 0, 0, 0],
        [20, 50, 20, 3.2, 0], [10, 25, 10, -1.8, 500], [10, 25, 10, 1.8, -500], [0, 40, 0, 0, 0], [25, 45, 25, -3, 0], [0, 30, 0, 0, 0]],
      ramps: [0.32, 0.72],
      bombs: [0.2, 0.5, 0.86],
    },
  ];
  // o que cada pista tem de especial: haz = obstáculo que atravessa; gap = o que tem no abismo do voo;
  // fly = onde fica o voo; tuft = miudezas da beira; mis = a missão só dela
  const EXTRA = [
    { haz: "feno", gap: "rio", fly: 0.8, tuft: "grama", mis: "atalho" },
    { haz: "caranguejo", gap: "mar", fly: 0.68, tuft: "areia", mis: "voo" },
    { haz: "rosca", gap: "choco", fly: 0.7, tuft: "doce", mis: "vacuo" },
    { haz: "estrela", gap: "ceu", fly: 0.6, tuft: "brilho", mis: "limpa" },
    { haz: "ovelha", gap: "rio", fly: 0.82, tuft: "grama", mis: "turbo" },
    { haz: "meteoro", gap: "ceu", fly: 0.52, tuft: "pedra", mis: "manobra" },
    { haz: "ufo", gap: "lava", fly: 0.8, tuft: "marte", mis: "limpa" },
    { haz: "gelo", gap: "ceu", fly: 0.84, tuft: "brilho", mis: "voo" },
    { haz: "filhote", gap: "lava", fly: 0.6, tuft: "grama", mis: "ovos" },
    { haz: "carrinho", gap: "lava", fly: 0.46, tuft: "ouro", mis: "voo", rich: true },
  ];
  TRACKS.push({
    name: "Caverna do Tesouro", icon: "🪙", song: 2, nova: true,
    th: {
      sky: ["#1a0b3a", "#a8501e"], stars: true, far: "#3a1d52", near: "#5c2c4a", peaks: true,
      grass: ["#b8792e", "#c98a3a"], rumble: ["#ffd23f", "#fff6c0"], road: ["#4a3a5e", "#524168"], lane: "#ffd23f",
      dust: "rgba(255,200,90,0.7)",
      decor: ["ouro", "💎", "tocha", "ouro", "🌑", "bau", "💎"], marks: ["bau", "🏰", "bau", "ouro"],
    },
    layout: [[0, 40, 0, 0, 0], [20, 35, 20, 2.8, 500], [15, 25, 15, -2.4, -500], [0, 50, 0, 0, 0], [20, 40, 20, -3.2, 0],
      [10, 25, 10, 1.8, 900], [10, 25, 10, -1.8, -900], [0, 30, 0, 0, 0], [25, 45, 25, 3.4, 0], [0, 35, 0, 0, 0]],
    ramps: [0.26, 0.8],
  });
  TRACKS.forEach((t, i) => Object.assign(t, EXTRA[i]));
  const CUP_LIST = [0, 1, 2, 3, 8], SPACE_LIST = [4, 5, 6, 7];

  const SMALL_DECOR = ["🍄", "🌷", "🌼", "🦀", "🐚", "🏐", "🌺", "🍓", "🍬", "🍪", "🚩", "🧑‍🚀", "👽", "🤖", "💎", "❄️", "🧊", "🐑", "🐄", "🥚", "🦴", "🌿"];

  /* ---------------- Tela e projeção --------------------------------- */
  const SEG_L = 200, DRAW = 72, CAM_DIST = 1100, LAPS = 3, NR = 8, START = 12;
  const lineZ = START * SEG_L, FLY = 26;   // FLY = tamanho do abismo, em fatias
  let W = 0, H = 0, dpr = 1, HOR = 0, FOCAL = 1, CAM_H = 1000, PLAYER_Y = 0;
  let ROAD_W = 1500, KW = 500, CURVE_K = 1, bgKey = "";
  const clouds = [], stars = [];
  // celular engasgando? desenha com um pouco menos de pontos (quase não se nota) e volta a ficar liso
  let QUAL = 1, slowN = 0, okN = 0;
  function governor(ms) {
    if (ms > 200 || ms <= 0) return;
    okN++; if (ms > 23) slowN++;
    if (okN >= 100) { if (slowN > 55 && QUAL > 0.6) { QUAL = QUAL > 0.8 ? 0.75 : 0.58; resize(); } okN = slowN = 0; }
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2400000 / Math.max(1, W * H))) * QUAL;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const land = W > H;
    HOR = H * (land ? 0.44 : 0.4);
    FOCAL = Math.min(W * 1.05, H * 0.5);
    PLAYER_Y = H * (land ? 0.88 : 0.85);
    CAM_H = (CAM_DIST * (PLAYER_Y - HOR)) / FOCAL;
    // em pé a pista fica mais larga que a tela; deitado cabe inteira
    ROAD_W = (((land ? 0.78 : 1.35) * W) / 2) * CAM_DIST / FOCAL;
    KW = 0.34 * ROAD_W;
    CURVE_K = ROAD_W / 1400;
    bgKey = "";
  }
  window.addEventListener("resize", resize);
  resize();

  function rng(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------- Sons e música (WebAudio, sem arquivos) ---------- */
  let AC = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null, eng = null;
  const muteBtn = $("mute-btn");

  function ensureAudio() {
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        master = AC.createGain();
        // limitador: muitos sons juntos (quadrada/serra) estouravam e distorciam
        const lim = AC.createDynamicsCompressor();
        lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 12;
        lim.attack.value = 0.003; lim.release.value = 0.15;
        master.connect(lim);
        lim.connect(AC.destination);
        musicBus = AC.createGain();
        musicBus.gain.value = 0.5;
        musicBus.connect(master);
        sfxBus = AC.createGain();
        sfxBus.gain.value = 0.9;
        sfxBus.connect(master);
        noiseBuf = AC.createBuffer(1, Math.floor(AC.sampleRate * 0.5), AC.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        applyMute();
      } catch (e) { AC = null; }
    }
    if (AC && AC.state === "suspended") AC.resume().catch(() => {});
  }
  function applyMute() {
    if (master) master.gain.value = save.muted ? 0 : 0.8;
    muteBtn.textContent = save.muted ? "🔇" : "🔊";
  }
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function osc(t, f, dur, type, vol, f2, bus) {
    try {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(bus || sfxBus);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (e) { /* sem som, sem drama */ }
  }
  function noiseAt(t, dur, vol, freq, bus) {
    try {
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
      s.buffer = noiseBuf;
      f.type = "highpass";
      f.frequency.value = freq || 1000;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(bus || sfxBus);
      s.start(t);
      s.stop(t + dur + 0.02);
    } catch (e) { /* ok */ }
  }
  function tone(f, dur, type, vol, delay, f2) {
    if (AC) osc(AC.currentTime + (delay || 0), f, dur, type, vol, f2);
  }
  function arp(notes, gap, dur, type, vol) { notes.forEach((m, i) => tone(mtof(m), dur, type, vol, i * gap)); }

  const sfx = {
    // a escadinha sobe quando ela pega moedas em sequência
    coin: (n) => { const f = 990 * Math.pow(2, ([0, 2, 4, 7, 9][(n || 0) % 5] + 12 * (Math.floor((n || 0) / 5) % 2)) / 12); tone(f, 0.07, "triangle", 0.15); tone(f * 1.5, 0.12, "triangle", 0.11, 0.05); },
    big: () => arp([84, 88, 91, 96], 0.045, 0.12, "triangle", 0.15),
    fly: () => { arp([67, 72, 76, 79, 84, 88], 0.07, 0.22, "triangle", 0.12); if (AC) noiseAt(AC.currentTime, 1.4, 0.1, 900); },
    draft: () => { if (AC) noiseAt(AC.currentTime, 0.5, 0.12, 1800); tone(330, 0.4, "sine", 0.12, 0, 990); },
    box: () => arp([84, 88, 91], 0.04, 0.08, "square", 0.06),
    tick: () => tone(900 + Math.random() * 500, 0.03, "square", 0.04),
    get: () => arp([79, 84, 88, 91], 0.05, 0.1, "triangle", 0.14),
    boost: () => { tone(220, 0.35, "sawtooth", 0.08, 0, 880); if (AC) noiseAt(AC.currentTime, 0.3, 0.06, 2000); },
    spark: (l) => tone(1000 + l * 350, 0.07, "square", 0.06),
    hit: () => { tone(500, 0.45, "sawtooth", 0.12, 0, 70); tone(700, 0.3, "square", 0.05, 0.05, 200); },
    bump: () => tone(130, 0.15, "sawtooth", 0.14),
    banana: () => tone(300, 0.18, "sine", 0.18, 0, 620),
    shell: () => tone(500, 0.25, "square", 0.08, 0, 1300),
    star: () => arp([72, 76, 79, 84, 88, 91, 96], 0.06, 0.12, "square", 0.08),
    bolt: () => { if (AC) noiseAt(AC.currentTime, 0.5, 0.25, 300); tone(1600, 0.6, "sawtooth", 0.1, 0, 90); },
    jump: () => tone(300, 0.25, "sine", 0.16, 0, 900),
    pass: () => tone(1046, 0.1, "triangle", 0.12),
    lap: () => arp([72, 76, 79], 0.08, 0.14, "square", 0.1),
    last: () => arp([72, 72, 72, 77, 81, 84], 0.11, 0.18, "square", 0.11),
    count: (go) => tone(go ? 880 : 440, go ? 0.5 : 0.18, "square", 0.16),
    win: () => arp([72, 76, 79, 84, 79, 84, 88], 0.13, 0.25, "triangle", 0.2),
    blip: () => tone(700, 0.08, "square", 0.1),
    roar: () => {
      if (AC) noiseAt(AC.currentTime, 1.7, 0.3, 90);
      tone(115, 1.5, "sawtooth", 0.17, 0, 42);
      tone(170, 1.2, "sawtooth", 0.1, 0.06, 58);
      tone(78, 1.6, "square", 0.07, 0, 38);
    },
    chomp: () => { tone(320, 0.09, "square", 0.2, 0, 90); tone(320, 0.09, "square", 0.2, 0.16, 90); },
    kaboom: () => { if (AC) noiseAt(AC.currentTime, 0.7, 0.35, 60); tone(130, 0.6, "sine", 0.28, 0, 35); },
    chime: () => arp([88, 91, 95, 100], 0.06, 0.14, "sine", 0.12),
    secret: () => arp([84, 88, 91, 96, 100, 103], 0.06, 0.16, "triangle", 0.13),
    rocket: () => { if (AC) noiseAt(AC.currentTime, 1.8, 0.2, 120); tone(70, 1.6, "sawtooth", 0.08, 0, 420); },
    pop: () => { if (AC) noiseAt(AC.currentTime, 0.3, 0.16, 500); tone(1400 + Math.random() * 800, 0.08, "triangle", 0.05, 0.05); },
  };

  // músicas: 32 colcheias, notas MIDI (0 = pausa)
  const SONGS = [
    { bpm: 150, wave: "square", vol: 0.045,
      lead: [72, 0, 76, 79, 0, 76, 79, 0, 81, 79, 76, 0, 74, 0, 72, 0, 77, 0, 81, 84, 0, 81, 77, 0, 79, 77, 76, 74, 76, 0, 0, 0],
      bass: [48, 0, 48, 0, 55, 0, 55, 0, 53, 0, 53, 0, 55, 0, 55, 0, 53, 0, 53, 0, 57, 0, 57, 0, 55, 0, 55, 0, 48, 0, 55, 0] },
    { bpm: 132, wave: "triangle", vol: 0.09,
      lead: [77, 0, 81, 0, 84, 81, 0, 79, 77, 0, 74, 0, 72, 0, 74, 77, 79, 0, 82, 0, 86, 82, 0, 79, 81, 79, 77, 74, 77, 0, 0, 0],
      bass: [41, 0, 48, 41, 0, 48, 41, 0, 46, 0, 53, 46, 0, 53, 46, 0, 48, 0, 55, 48, 0, 55, 48, 0, 41, 0, 48, 0, 41, 0, 48, 0] },
    { bpm: 160, wave: "square", vol: 0.04,
      lead: [79, 83, 86, 83, 79, 0, 81, 0, 83, 81, 79, 76, 74, 0, 0, 0, 76, 79, 83, 79, 76, 0, 78, 0, 79, 78, 76, 74, 79, 0, 0, 0],
      bass: [43, 0, 50, 0, 43, 0, 50, 0, 48, 0, 55, 0, 50, 0, 57, 0, 45, 0, 52, 0, 50, 0, 57, 0, 48, 0, 50, 0, 43, 0, 50, 0] },
    { bpm: 144, wave: "triangle", vol: 0.09,
      lead: [69, 72, 76, 81, 79, 76, 72, 76, 74, 77, 81, 86, 84, 81, 77, 81, 72, 76, 79, 84, 83, 79, 76, 79, 81, 0, 76, 0, 81, 0, 0, 0],
      bass: [45, 0, 45, 57, 45, 0, 45, 57, 50, 0, 50, 62, 50, 0, 50, 62, 48, 0, 48, 60, 52, 0, 52, 64, 45, 0, 52, 0, 45, 0, 0, 0] },
    // festa do pódio
    { bpm: 140, wave: "square", vol: 0.05,
      lead: [72, 76, 79, 84, 0, 79, 84, 0, 88, 0, 86, 84, 79, 0, 0, 0, 77, 81, 84, 89, 0, 84, 89, 0, 91, 0, 89, 88, 84, 0, 0, 0],
      bass: [48, 0, 55, 0, 48, 0, 55, 0, 52, 0, 55, 0, 48, 0, 55, 0, 53, 0, 57, 0, 53, 0, 57, 0, 55, 0, 59, 0, 48, 0, 55, 0] },
    // selva dos dinossauros
    { bpm: 128, wave: "triangle", vol: 0.09,
      lead: [64, 67, 69, 0, 72, 69, 67, 0, 64, 67, 69, 72, 74, 0, 72, 0, 76, 74, 72, 0, 69, 67, 64, 0, 62, 64, 67, 69, 64, 0, 0, 0],
      bass: [40, 0, 40, 47, 0, 40, 45, 0, 40, 0, 40, 47, 0, 43, 45, 0, 36, 0, 36, 43, 0, 36, 41, 0, 38, 0, 38, 45, 0, 43, 40, 0] },
  ];
  const music = { on: false, paused: false, song: 0, step: 0, next: 0, tempo: 1, timer: 0 };

  function musicPlay(i, tempo) {
    if (!AC) return;
    music.on = true; music.paused = false;
    music.song = i; music.step = 0; music.tempo = tempo || 1;
    music.next = AC.currentTime + 0.08;
    if (!music.timer) music.timer = setInterval(musicTick, 40);
  }
  function musicStop() { music.on = false; }
  function musicTick() {
    if (!music.on || music.paused || !AC || AC.state !== "running") return;
    const S = SONGS[music.song];
    const step = 60 / (S.bpm * music.tempo) / 2;
    if (music.next < AC.currentTime - 0.1) music.next = AC.currentTime + 0.03;
    while (music.next < AC.currentTime + 0.35) {
      const i = music.step % S.lead.length, t = music.next;
      if (S.lead[i]) osc(t, mtof(S.lead[i]), step * 0.9, S.wave, S.vol, 0, musicBus);
      if (S.bass[i]) osc(t, mtof(S.bass[i]), step * 1.6, "triangle", 0.12, 0, musicBus);
      if (i % 4 === 0) osc(t, 150, 0.12, "sine", 0.22, 45, musicBus);
      if (i % 4 === 2) noiseAt(t, 0.04, 0.04, 7000, musicBus);
      music.next += step;
      music.step++;
    }
  }

  function engineOn() {
    if (!AC || eng) return;
    try {
      const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
      o.type = "sawtooth";
      o.frequency.value = 50;
      f.type = "lowpass";
      f.frequency.value = 420;
      g.gain.value = 0;
      o.connect(f); f.connect(g); g.connect(sfxBus);
      o.start();
      eng = { o, g };
    } catch (e) { eng = null; }
  }
  function engineSet(speed, vol) {
    if (!eng) return;
    const t = AC.currentTime;
    eng.o.frequency.setTargetAtTime(45 + speed * 1.3, t, 0.08);
    eng.g.gain.setTargetAtTime(vol, t, 0.1);
  }
  function engineOff() {
    if (!eng) return;
    try { eng.o.stop(); } catch (e) { /* ok */ }
    eng = null;
  }

  /* ---------------- Emojis em cache (bem mais rápido no celular) ---- */
  const emoCache = new Map();
  function emo(e, size) {
    const res = size > 120 ? 256 : 112;
    const key = e + res;
    let c = emoCache.get(key);
    if (!c) {
      c = document.createElement("canvas");
      c.width = c.height = res;
      const g = c.getContext("2d");
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = Math.floor(res * 0.8) + "px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
      g.fillText(e, res / 2, res * 0.54);
      emoCache.set(key, c);
    }
    return c;
  }
  function drawEmo(e, x, yb, size) {
    if (size < 2) return;
    ctx.drawImage(emo(e, size), x - size / 2, yb - size, size, size);
  }

  /* ---------------- Construção da pista ----------------------------- */
  let T = TRACKS[0], trackIdx = 0, segments = [], N = 1, trackLen = 1, boxSegs = [], bombSegs = [];
  const idxOf = (z) => ((Math.floor(z / SEG_L) % N) + N) % N;
  const modL = (z) => ((z % trackLen) + trackLen) % trackLen;
  const wrapS = (d) => (((d % trackLen) + trackLen * 1.5) % trackLen) - trackLen / 2;
  function elevAt(z) {
    const s = z / SEG_L, i = Math.floor(s), t = s - i;
    const a = segments[((i % N) + N) % N].y, b = segments[(((i + 1) % N) + N) % N].y;
    return a + (b - a) * t;
  }

  function buildTrack(ti) {
    trackIdx = ti;
    T = TRACKS[ti];
    const r = rng(1234 + ti * 7919);
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    segments = [];
    let y = 0;
    const add = (enter, hold, leave, curve, hill) => {
      const total = enter + hold + leave, y0 = y;
      for (let i = 0; i < total; i++) {
        const c = i < enter ? curve * (i / enter) : i < enter + hold ? curve : curve * (1 - (i - enter - hold) / leave);
        segments.push({
          curve: c, y: y0 + hill * (0.5 - 0.5 * Math.cos((Math.PI * i) / total)),
          sprites: [], coins: [], boxes: null, boost: null, ramp: false, gap: 0, tuft: null,
        });
      }
      y = y0 + hill;
    };
    for (const L of T.layout) add(L[0], L[1], L[2], L[3], L[4]);
    if (Math.abs(y) > 1) add(0, 30, 0, 0, -y);
    N = segments.length;
    trackLen = N * SEG_L;
    const free = (i) => { const s = segments[i]; return !s.boxes && !s.boost && !s.ramp && !s.gap && !s.fly; };
    // voo de asa-delta: rampa de decolagem + abismo (longe da largada e do atalho)
    {
      let i = Math.floor(T.fly * N);
      const sec = T.secret ? Math.floor(T.secret.at * N) : -999;
      const ok = (j) => { if (j < START + 60 || j + FLY + 24 > N || (sec > 0 && j - 40 < sec && j + FLY + 40 > sec)) return false; for (let q = 0; q < FLY; q += 3) if (Math.abs(segments[j + q].curve) > 2.4) return false; return true; };
      for (let n = 0; n < N && !ok(i); n++) i = (i + 1) % N;
      if (ok(i)) { segments[i].fly = true; for (let q = 1; q <= FLY; q++) segments[i + q].gap = q; }
    }

    // enfeites na beira da pista (bichinhos e flores ficam menores que árvores)
    const deco = (e, off, s) => ({ e, off, s: SMALL_DECOR.includes(e) ? s * 0.5 : s });
    for (let i = 0; i < N; i += 3 + Math.floor(r() * 3)) {
      const side = r() < 0.5 ? -1 : 1;
      if (segments[i].gap) continue;
      segments[i].sprites.push(deco(pick(T.th.decor), side * (1.4 + r() * 1.3), 0.42 + r() * 0.3));
      if (r() < 0.55) segments[i].sprites.push(deco(pick(T.th.decor), -side * (2.3 + r() * 2.2), 0.5 + r() * 0.35));
    }
    for (let i = 0; i < N; i++) if (!segments[i].gap && r() < 0.62) segments[i].tuft = { off: (r() < 0.5 ? -1 : 1) * (1.28 + r() * r() * 3), s: 0.12 + r() * 0.13 };
    T.th.marks.forEach((e, k) => {
      const i = (START + 25 + Math.floor(((k + 0.4) * N) / T.th.marks.length)) % N;
      segments[i].sprites.push({ e, off: (k % 2 ? 1 : -1) * (3.2 + r() * 0.8), s: 1.5 });
    });
    // fileiras de caixas de item ❓
    boxSegs = [];
    for (let k = 0; k < 5; k++) {
      let i = (START + 45 + Math.floor((k * N) / 5)) % N;
      while (!free(i)) i = (i + 1) % N;
      segments[i].boxes = [-0.6, -0.2, 0.2, 0.6].map((off) => ({ off, t: 0 }));
      boxSegs.push(segments[i]);
    }
    // turbos no chão
    for (let k = 0; k < 4; k++) {
      let i = (START + 130 + Math.floor((k * N) / 4)) % N;
      for (let n = 0; n < 80 && (Math.abs(segments[i].curve) > 0.4 || !free(i)); n++) i = (i + 1) % N;
      segments[i].boost = { off: r() * 0.9 - 0.45 };
    }
    // rampas
    const rampAt = [];
    for (const f of T.ramps) {
      let i = Math.floor(f * N) % N;
      for (let n = 0; n < 80 && (Math.abs(segments[i].curve) > 0.3 || !free(i)); n++) i = (i + 1) % N;
      segments[i].ramp = true; rampAt.push(i);
    }
    // trechos com bombas 💣
    bombSegs = [];
    for (const f of T.bombs || []) {
      let i = Math.floor(f * N) % N;
      for (let n = 0; n < 80 && !free(i); n++) i = (i + 1) % N;
      [[-0.55, 0.55], [0], [-0.75, 0.15, 0.85]].forEach((pat, m) => {
        const sg = segments[(i + m * 7) % N];
        if (sg.boxes || sg.ramp || sg.gap || sg.fly) return;
        sg.bombs = pat.map((off) => ({ off, t: 0, boom: 0 }));
        bombSegs.push(sg);
      });
    }
    // atalho secreto, com dicas: placa com seta + trilha de estrelinhas até a entrada
    if (T.secret) {
      let i = Math.floor(T.secret.at * N) % N;
      const ok = (j) => Math.abs(segments[j].curve) < 0.8 && !segments[j].ramp && !segments[j].boxes && !segments[j].gap;
      for (let n = 0; n < 120 && !ok(i); n++) i = (i + 1) % N;
      const side = T.secret.side;
      segments[i].secret = { kind: T.secret.kind, side, x: side * 1.5 };
      for (let k = 1; k <= 8; k++) segments[(i - k * 2 + N) % N].hint = side * (1.45 - k * 0.05);
      segments[(i - 34 + N) % N].sign = side;
      for (let j = i - 22; j <= i + 4; j++) {
        const sg = segments[(j + N) % N];
        sg.sprites = sg.sprites.filter((sp) => sp.off * side < 0 || Math.abs(sp.off) > 2.6);
      }
    }
    placeCoins(r, rampAt);
    buildFog();
    bgKey = "";
    // céu
    clouds.length = 0;
    for (let i = 0; i < 6; i++) clouds.push({ x: Math.random(), y: 0.08 + Math.random() * 0.5, s: 0.6 + Math.random() * 0.9 });
    stars.length = 0;
    for (let i = 0; i < 80; i++) stars.push({ x: Math.random(), y: Math.random() * 0.95, s: 0.6 + Math.random() * 1.8, ph: Math.random() * 9 });
  }

  /* ---------------- Moedas na pista: desenhos, cobrinhas, letras ---------------- */
  const GLYPH = {
    L: ["#...", "#...", "#...", "#...", "####"], A: [".##.", "#..#", "####", "#..#", "#..#"], R: ["###.", "#..#", "###.", "#.#.", "#..#"],
    heart: [".#.#.", "#####", "#####", ".###.", "..#.."], arrow: ["..#..", ".###.", "#####", "..#..", "..#.."], star: ["..#..", "#####", ".###.", "##.##"],
  };
  function placeCoins(r, rampAt) {
    const put = (i, off, h, kind) => { const sg = segments[((i % N) + N) % N]; if (sg.boxes || sg.bombs || (sg.gap && !h)) return; sg.coins.push({ off, h: h || 0, k: kind || 0, taken: false }); };
    const glyph = (i, G, sp) => { const w = G[0].length; G.forEach((row, j) => { for (let c = 0; c < w; c++) if (row[c] === "#") put(i + (G.length - 1 - j) * 2, (c - (w - 1) / 2) * (sp || 0.24)); }); return G.length * 2; };
    // no voo: um arco de moedas grandes e pequenas no caminho da asa
    const f0 = segments.findIndex((sg) => sg.fly);
    if (f0 >= 0) for (let q = 3; q <= FLY + 4; q++) { const t = q / (FLY + 6); put(f0 + q, Math.sin(t * Math.PI * 2.5) * 0.55, 60 + Math.sin(t * Math.PI) * 230, q % 6 === 0 ? 1 : 0); }
    // em cima das rampas
    for (const i of rampAt) for (let m = 2; m < 12; m += 1) put(i + m, 0, 40 + Math.sin((m / 13) * Math.PI) * 130, m === 7 ? 1 : 0);
    // LARA escrito no chão, logo depois da primeira curva de caixas
    let i = START + 54;
    const clear = (a, n) => { for (let q = -2; q < n; q++) { const sg = segments[(a + q + N) % N]; if (sg.gap || sg.fly || sg.ramp || sg.coins.length) return false; } return true; };
    let word = false, k = 0;
    while (i < N - 16) {
      if (!word && clear(i, 58)) { word = true; for (const ch of "LARA") i += glyph(i, GLYPH[ch], 0.3) + 5; i += 10; continue; }
      if (!clear(i, 22)) { i += 3; continue; }
      const kind = Math.floor(r() * 6), lane = r() * 1.1 - 0.55;
      if (kind === 0) { for (let m = 0; m < 9; m++) put(i + m * 2, lane); i += 18; }
      else if (kind === 1) { const a = 0.6 * (r() < 0.5 ? -1 : 1); for (let m = 0; m < 16; m++) put(i + m * 1.5 | 0, Math.sin((m / 15) * Math.PI * 2) * a); i += 24; }
      else if (kind === 2) i += glyph(i, GLYPH.heart);
      else if (kind === 3) i += glyph(i, GLYPH.star);
      else if (kind === 4) { for (let m = 0; m < 7; m++) { put(i + m * 2, -0.62); put(i + m * 2, 0.62); } i += 14; }
      else i += glyph(i, GLYPH.arrow);
      // uma moedona de vez em quando, num canto mais difícil (no Vale dos Dinossauros é um ovo dourado)
      if (k++ % 2 === 0) put(i + 5, (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.2), 0, T.dino ? 2 : 1);
      i += (T.rich ? 8 : 24) + Math.floor(r() * 16);
    }
  }

  /* ---------------- Estado da corrida ------------------------------- */
  let state = "menu", pausedFrom = "race", mode = "free", gp = null;
  let racers = [], player = null, karts = [], bananas = [], shells = [];
  let targetNX = 0, countT = 0, finishCount = 0, finishT = 0, raceT = 0;
  let shake = 0, flash = 0, hillOff = 0, lastRank = NR, posPop = 0;
  let msgText = "", msgColor = "#fff", msgT = 0, msgMax = 1;
  let rocketOK = false, raceLabel = "";
  const particles = [], confetti = [];
  let dyn = [], hazs = [], rainT = 0, rainAt = 9, mis = {}, camUp = 0, camBack = 0, camRoll = 0, plX = 0, plY = 0;
  // moeda solta no mundo (cai do céu ou espalha quando ela bate)
  function dropCoin(z, x, h, k) { if (dyn.length < 90) dyn.push({ z, x, h, vh: 0, life: 900, k: k || 0 }); }
  function loseCoins(r) {
    r.coins -= Math.min(r.coins, 2);
    if (!r.isPlayer || state !== "race") return;
    const n = Math.min(4, r.got); r.got -= n; r.chain = 0; mis.hits++;
    for (let i = 0; i < n; i++) dropCoin(r.z + 900 + i * 420, clamp(r.x + (Math.random() - 0.5) * 1.1, -0.85, 0.85), 260 + i * 60);
  }

  function msg(text, color, dur) {
    msgText = text;
    msgColor = color || "#fff";
    msgT = msgMax = dur || 80;
  }

  function makeRacer(ch, color, isPlayer, g) {
    const x0 = g % 2 ? 0.4 : -0.4;
    return {
      ch, e: ch.e, name: ch.name, body: color.body, dark: color.dark, isPlayer,
      z: lineZ - 160 - g * 240, x: x0, steerX: x0, lane: x0, laneT: 60 + Math.random() * 120,
      speed: 0, skill: 1, lap: 1, finished: false, place: 0, rank: g + 1, coins: 0,
      item: null, itemN: 0, roulT: 0, useT: 0,
      boostT: 0, starT: 0, spinT: 0, smallT: 0, bumpT: 0,
      jumpH: 0, jumpV: 0, trick: false, trickA: 0,
      driftT: 0, driftLvl: 0, driftDir: 0, off: false, eatenT: 0, glide: false, magT: 0, draftT: 0, got: 0, chain: 0, chainT: 0,
    };
  }

  function resetRace() {
    const me = CHARS[save.char] || CHARS[0];
    const rivals = CHARS.filter((c) => c !== me).slice(0, NR - 1);
    player = makeRacer(me, CAR_COLORS[save.color] || CAR_COLORS[me.color], true, NR - 1);
    karts = rivals.map((c, i) => makeRacer(c, CAR_COLORS[c.color], false, i));
    const [lo, hi] = CC.skill;
    const sk = karts.map((_, i) => lo + ((hi - lo) * i) / (karts.length - 1)).sort(() => Math.random() - 0.5);
    karts.forEach((k, i) => (k.skill = sk[i]));
    racers = [player, ...karts];
    bananas = [];
    shells = [];
    particles.length = 0;
    confetti.length = 0;
    targetNX = player.x;
    secret = null; belly = null; killT = 0; setRex();
    dyn = []; rainT = 0; rainAt = 1.15 + Math.random() * 0.6; camUp = 0; camBack = 0; camRoll = 0;
    mis = { hits: 0, voo: 0, vacuo: 0, turbo: 0, manobra: 0, atalho: 0, ovos: 0 };
    // obstáculos espalhados, mais deles nas velocidades maiores
    hazs = [];
    const hn = [3, 5, 7][CCS.indexOf(CC)] || 3;
    for (let k = 0; k < hn; k++) {
      let i = Math.floor(((k + 0.6) / hn) * N) % N;
      const bad = (j) => { if (j < START + 30) return true; for (let q = -5; q <= 5; q++) { const sg = segments[(j + q + N) % N]; if (sg.gap || sg.fly || sg.ramp || sg.boxes || sg.bombs || sg.secret || sg.hint) return true; } return false; };
      for (let n = 0; n < N && bad(i); n++) i = (i + 1) % N;
      hazs.push({ z: i * SEG_L, x: 0, dir: 1, t: Math.random() * 500, v: 0.012 + 0.004 * CCS.indexOf(CC) + Math.random() * 0.006, off: 0 });
    }
    dino = T.dino ? { z: Math.min(...racers.map((r) => r.z)) - 3000, x: 0, speed: 0, mode: "wait", t: 540, turn: true, target: null, anim: 0, step: 0, stepT: 0 } : null;
    finishCount = 0; raceT = 0; shake = 0; flash = 0; msgT = 0; lastRank = NR; rocketOK = false;
    for (const s of segments) {
      for (const c of s.coins) c.taken = false;
      if (s.boxes) for (const b of s.boxes) b.t = 0;
      if (s.bombs) for (const b of s.bombs) { b.t = 0; b.boom = 0; }
    }
  }

  /* ---------------- Itens ------------------------------------------- */
  function rollItem(rank) {
    const f = (rank - 1) / (NR - 1); // 0 = liderando, 1 = último
    const table = f < 0.2 ? [["banana", 4], ["shell", 3], ["mush", 2], ["mag", 3]]
      : f < 0.6 ? [["banana", 3], ["shell", 3], ["mush", 3], ["mush3", 1], ["star", 1], ["mag", 3]]
        : [["mush3", 3], ["shell", 2], ["star", 3], ["bolt", 2], ["mush", 2], ["mag", 1]];
    let sum = 0;
    for (const t of table) sum += t[1];
    let x = Math.random() * sum;
    for (const t of table) { x -= t[1]; if (x <= 0) return t[0]; }
    return "mush";
  }

  function useItem(r) {
    if (!r.item || r.roulT > 0) return;
    const me = r.isPlayer && state === "race";
    const it = r.item;
    if (it === "mush") {
      r.boostT = Math.max(r.boostT, 75);
      if (me) sfx.boost();
    } else if (it === "banana") {
      bananas.push({ z: modL(r.z - 260), x: r.x, age: 0, owner: r });
      if (bananas.length > 14) bananas.shift();
      if (me) sfx.banana();
    } else if (it === "shell") {
      const target = racers.find((o) => o.rank === r.rank - 1) || null;
      shells.push({ z: r.z + 200, x: r.x, target, owner: r, life: 330, spd: Math.max(r.speed, CC.top) * 1.55 });
      if (me) sfx.shell();
    } else if (it === "star") {
      r.starT = 420;
      if (me) { sfx.star(); msg("SUPER ESTRELA! 🌟", "#ffe14d", 70); }
    } else if (it === "mag") {
      r.magT = 540;
      if (me) { sfx.star(); msg("ÍMÃ DE MOEDAS! 🧲", "#ff8fa8", 70); }
    } else if (it === "bolt") {
      for (const o of racers) if (o !== r && o.starT <= 0) { o.smallT = 300; o.spinT = Math.max(o.spinT, 30); o.item = null; o.roulT = 0; }
      flash = 16;
      sfx.bolt();
      if (me) msg("RAIO! ⚡", "#ffe14d", 70);
    }
    r.itemN--;
    if (r.itemN <= 0) r.item = null;
  }

  function blast(r) {
    const me = r.isPlayer && state === "race";
    if (state === "race" && Math.abs(wrapS(r.z - player.z)) < 3000) sfx.kaboom();
    if (r.starT > 0) return;
    r.jumpH = 1; r.jumpV = 11; r.trick = false; r.trickA = 0;
    r.spinT = 70; r.speed *= 0.3; r.driftT = 0; r.driftLvl = 0;
    if (me) { shake = 16; flash = 8; loseCoins(r); msg("BUM! 💥", "#ff8a3d", 60); }
  }

  /* ---------------- O dinossauro --------------------------------------
     Corre atrás de quem está ficando para trás. Quando alcança, come:
     o kart some um pouquinho (os outros passam) e depois volta. */
  let dino = null, rexBgShift = 0;
  function updateDino(dt) {
    const D = dino;
    if (D.anim > 0) D.anim -= dt;
    if (D.introT > 0) { D.introT -= dt; if (D.introT > 40) shake = Math.max(shake, 5); }
    const alive = racers.filter((r) => !r.finished && r.eatenT <= 0 && !(r === player && secret));
    // uma caçada é atrás da Lara (mesmo ela ganhando), a outra é atrás do rival que ficou para trás
    const lara = alive.includes(player) && state === "race", outros = alive.filter((r) => r !== player);
    const last = D.turn && lara ? player : outros.length ? outros.reduce((a, b) => (b.z < a.z ? b : a)) : null;
    if (D.mode === "morto") {
      D.t -= dt; D.speed = 0;
      if (D.t > 55) D.z = Math.max(D.z, player.z + 1700);   // cai ao lado dela, bem à vista
      if (D.t <= 0) { setRex(); D.mode = "rest"; D.t = 260; D.z = player.z - 9000; if (state === "race") msg("Agora vem o dino " + DINOC[rexIx].n + "!", DINOC[rexIx].txt, 90); }
      return;
    }
    if (D.mode === "wait" || D.mode === "rest") {
      D.t -= dt;
      if (last) D.speed = clamp(last.speed * 0.9 + (last.z - (D.mode === "wait" ? 3500 : 5000) - D.z) * 0.02, 0, 120);
      if (D.t <= 0 && last) {
        D.mode = "chase";
        if (state === "race") {
          if (!D.introDone) {
            sfx.roar();   // o rugido é só um por corrida, para continuar assustador
            D.introDone = true; D.introT = 150; shake = Math.max(shake, 14);
            for (let i = 0; i < 60; i++) addP(Math.random() * W, H, (Math.random() - 0.5) * 8, -6 - Math.random() * 9, 70, DEBRIS[i % DEBRIS.length], 4 + Math.random() * 7, true);
          }
          else if (last === player) msg("🦖 O DINOSSAURO VEM AÍ! CORRE!", "#ff5b4d", 90);
        }
      }
    } else if (D.mode === "chase") {
      if (!last) { D.mode = "rest"; D.t = 200; }
      else {
        D.target = last;
        const gap = last.z - D.z;
        D.speed = gap > 3500 ? last.speed * 1.3 + 10 : Math.max(last.speed + CC.dino + (last === player ? 3 : 1), 25);
        D.x += (last.x - D.x) * Math.min(1, 0.04 * dt);
        if (gap < 200 && last.jumpH < 150 && !(D.introT > 0)) {
          if (last.starT > 0) {
            // com a estrela, o dinossauro é que foge!
            D.mode = "rest"; D.t = 300; D.z -= 2000;
            if (last.isPlayer && state === "race") msg("O dino fugiu da estrela! 🌟", "#ffe14d", 70);
          } else eatRacer(last);
        }
      }
    } else if (D.mode === "eat") {
      D.t -= dt;
      D.speed = 0;
      if (D.t <= 0) { D.mode = "rest"; D.t = 200; D.z -= 2500; }
    }
    D.z += D.speed * dt;
    D.step += D.speed * dt;
    // passos pesados quando ele vem atrás da Lara
    const g = player.z - D.z;
    if (state === "race" && D.mode === "chase" && D.target === player && g > 0 && g < 3500) {
      D.stepT -= dt;
      if (D.stepT <= 0) {
        D.stepT = 26;
        tone(65, 0.14, "sine", 0.3 * (1 - g / 3500));
        if (g < 1600) shake = Math.max(shake, 3);
      }
    }
  }
  function eatRacer(r) {
    dino.mode = "eat"; dino.t = 110; dino.anim = 40;
    r.eatenT = 110; r.speed = 0; r.item = null; r.roulT = 0; r.boostT = 0; r.driftT = 0; r.driftLvl = 0;
    dino.turn = !r.isPlayer;
    if (state !== "race") return;
    sfx.chomp();
    if (r.isPlayer) enterBelly(r);
    else msg("🦖 NHAC! Comeu " + (r.ch.fem ? "a " : "o ") + r.name + "!", "#ff9f43", 70);
  }

  /* ---------------- Dentro da barriga ----------------
     A Lara fica em pé no kart, de costas, com o canhãozinho na mão ESQUERDA (lado esquerdo da tela).
     Apertar atira; segurar também. A barriga perde força, explode, ela sai voando e o dino morre.
     Os rivais andam devagar enquanto isso. Ninguém fica preso: se ela não atirar, depois de um
     tempo a personagem atira sozinha. */
  const DINOC = [
    { n: "VERDE", txt: "#a6f07c", c: { f: "#5aa03c", t: "#7cc455", s: "#3d7a29", d: "#2f5e20", belly: "#c9d98a" } },
    { n: "AZUL", txt: "#8fd0ff", c: { f: "#2f8fe0", t: "#6cc0ff", s: "#1d64ab", d: "#144a82", belly: "#cfeaff" } },
    { n: "VERMELHO", txt: "#ff8d7a", c: { f: "#e0402f", t: "#ff7d68", s: "#a52a20", d: "#7a1a16", belly: "#ffd2b8" } },
    { n: "AMARELO", txt: "#ffe14d", c: { f: "#f2b81f", t: "#ffdf6b", s: "#bd8412", d: "#8f5f0a", belly: "#fff3c4" } },
    { n: "ROXO", txt: "#cfa6ff", c: { f: "#8a4fd6", t: "#b98af5", s: "#6232a3", d: "#47227c", belly: "#e6d3ff" } },
    { n: "ROSA", txt: "#ffb0d2", c: { f: "#f0609f", t: "#ff9ec8", s: "#b93d76", d: "#8c2a58", belly: "#ffe0ee" } },
    { n: "LARANJA", txt: "#ffb066", c: { f: "#f07f22", t: "#ffb066", s: "#b85a10", d: "#86400a", belly: "#ffe4c2" } },
    { n: "ARCO-ÍRIS", txt: "#ffffff", c: { get f() { return rbow(0, 52); }, get t() { return rbow(25, 70); }, get s() { return rbow(-20, 40); }, get d() { return rbow(-40, 28); }, belly: "#fff7d8" } },
  ];
  function rbow(o, l) { return "hsl(" + ((Math.floor(nowMs * 0.09) + o + 360) % 360) + ",85%," + l + "%)"; }
  let REX = DINOC[0].c, rexIx = 0, belly = null, killT = 0;
  function setRex() { rexIx = (save.dinoIx | 0) % DINOC.length; REX = DINOC[rexIx].c; }
  setRex();
  function enterBelly(r) {
    dino.t = 1e9; r.eatenT = 1e9; r.glide = false; r.jumpH = 0; r.jumpV = 0; r.trickA = 0; r.spinT = 0;
    shake = 12; vib([80, 50, 80]);
    const max = [12, 16, 20][CCS.indexOf(CC)] || 12;
    belly = { t: 0, ph: "nhac", p: 0, hp: max, max, cd: 0, idle: 0, hold: null, shots: [], goo: [], kick: 0, hit: 0, n: 0, tx: 0, ty: 0, ox: 0, oy: 0 };
  }
  // onde fica cada coisa na tela
  function bellyGeo() {
    const u = Math.min(W, H), b = belly, cx = W * (W > H ? 0.7 : 0.56), fy = H * 0.86;
    const k = { u, cx, fy, head: fy - u * 0.36, gx: cx - u * 0.3, gy: fy - u * 0.2, tx: W * (W > H ? 0.42 : 0.5) + b.ox * u, ty: H * 0.38 + b.oy * u };
    k.a = Math.atan2(k.ty - k.gy, k.tx - k.gx);
    k.mx = k.gx + Math.cos(k.a) * u * 0.27; k.my = k.gy + Math.sin(k.a) * u * 0.27;
    return k;
  }
  function bellyShoot() {
    const b = belly;
    if (!b || b.ph !== "luta" || b.cd > 0 || b.shots.length >= b.hp) return;
    b.cd = 6; b.idle = 0; b.kick = 1; b.shots.push({ k: 0, c: ["#ffe14d", "#7fe7ff", "#ff9bd2"][b.n++ % 3] });
    tone(620 + Math.random() * 120, 0.12, "square", 0.07, 0, 190); if (AC) noiseAt(AC.currentTime, 0.07, 0.1, 1500);
  }
  function updateBelly(dt) {
    const b = belly, g = bellyGeo();
    b.t += dt; b.p += dt; b.cd -= dt; b.idle += dt; b.kick = Math.max(0, b.kick - 0.12 * dt); b.hit = Math.max(0, b.hit - 0.09 * dt);
    // o ponto fraco passeia pela barriga
    const wx = Math.sin(b.t * 0.024) * 0.2, wy = Math.sin(b.t * 0.037) * 0.07; b.ox = wx; b.oy = wy;
    if (b.ph === "nhac" && b.p > 26) { b.ph = "luta"; b.p = 0; b.idle = 0; }
    if (b.ph === "luta") {
      if (b.hold !== null || pad.gas) { if (b.cd <= -4) bellyShoot(); }
      if (b.idle > 420 && b.cd <= -8) { const i = b.idle; bellyShoot(); b.idle = i; }
      if (Math.floor(b.t / 48) !== Math.floor((b.t - dt) / 48)) { tone(58, 0.16, "sine", 0.22); tone(50, 0.16, "sine", 0.16, 0.16); }
      for (const q of b.shots) {
        q.k += dt / 9;
        if (q.k >= 1) {
          b.hp--; b.hit = 1; shake = Math.max(shake, 5); vib(18);
          tone(210 + Math.random() * 60, 0.13, "sine", 0.2, 0, 80);
          for (let i = 0; i < 9; i++) { const a = Math.random() * 6.3, v = g.u * (0.006 + Math.random() * 0.016); b.goo.push({ x: g.tx, y: g.ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v - g.u * 0.006, r: g.u * (0.008 + Math.random() * 0.02), life: 45, c: i % 3 }); }
        }
      }
      b.shots = b.shots.filter((q) => q.k < 1);
      if (b.hp <= 0) { b.ph = "boom"; b.p = 0; b.shots = []; sfx.kaboom(); vib([60, 40, 160]); }
    } else if (b.ph === "boom") {
      shake = Math.max(shake, 14);
      if (b.p > 52) { leaveBelly(); return; }
    }
    for (const q of b.goo) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += g.u * 0.0009 * dt; q.life -= dt; }
    b.goo = b.goo.filter((q) => q.life > 0);
  }
  function leaveBelly() {
    const P = player, D = dino, dead = DINOC[rexIx];
    // o dedo que estava atirando volta a dirigir
    if (belly.hold !== null && belly.hold !== "mouse" && belly.hold !== "key" && steerId === null) steerId = belly.hold;
    belly = null; targetNX = 0;
    P.eatenT = 0; P.x = 0; P.steerX = 0; P.speed = 26; P.boostT = 110; P.starT = Math.max(P.starT, 130); flash = 16; shake = 16;
    D.mode = "morto"; D.t = 130; D.z = P.z + 1700; D.x = 0.95; D.anim = 0;
    save.dinos |= 1 << rexIx; save.dinoIx = ((save.dinoIx | 0) + 1) % DINOC.length; mis.dinos = (mis.dinos | 0) + 1; killT = 190;
    const all = save.dinos === (1 << DINOC.length) - 1;
    if (all) { save.dinos = 0; P.got += 200; rainT = 520; }
    persist();
    msg(all ? "TODAS AS CORES! +200 🪙" : "DINO " + dead.n + " DERROTADO!", dead.txt, 120);
    sfx.win(); spawnConfetti(50);
    for (let i = 0; i < 18; i++) dropCoin(P.z + 1100 + i * 230, Math.sin(i * 0.5) * 0.5, 300 + i * 25, i % 6 === 5 ? 1 : 0);
  }

  function vib(p) { try { if (!save.muted && navigator.vibrate) navigator.vibrate(p); } catch (e) { /* ok */ } }
  function hit(o) {
    if (o.starT > 0) return;
    o.spinT = 70;
    o.speed *= 0.35;
    o.driftT = 0;
    o.driftLvl = 0;
    if (o.isPlayer && state === "race") {
      loseCoins(o);
      shake = 10;
      vib(60);
      sfx.hit();
      msg("Ops! 💫", "#fff", 60);
    }
  }

  /* ---------------- Atualização ------------------------------------- */
  let keyL = false, keyR = false;

  function aiSteer(k, dt) {
    k.laneT -= dt;
    if (k.laneT <= 0) { k.lane = Math.random() * 1.3 - 0.65; k.laneT = 90 + Math.random() * 200; }
    let goal = k.lane;
    const i0 = idxOf(k.z);
    if (!k.item && k.roulT <= 0) {
      for (let q = 2; q < 14; q++) {
        const s = segments[(i0 + q) % N];
        if (!s.boxes) continue;
        let bd = 9;
        for (const b of s.boxes) if (b.t <= 0 && Math.abs(b.off - k.x) < bd) { bd = Math.abs(b.off - k.x); goal = b.off; }
        break;
      }
    }
    for (const b of bananas) {
      const d = wrapS(b.z - k.z);
      if (d > 0 && d < 1100 && Math.abs(b.x - goal) < 0.36) goal = b.x > 0 ? b.x - 0.55 : b.x + 0.55;
    }
    for (let q = 1; q < 8; q++) {
      const sg = segments[(i0 + q) % N];
      if (sg.bombs) for (const b of sg.bombs) if (b.t <= 0 && Math.abs(b.off - goal) < 0.3) goal = b.off > 0 ? b.off - 0.5 : b.off + 0.5;
    }
    for (const h of hazs) {
      const d = wrapS(h.z - k.z);
      if (d > 0 && d < 1500 && Math.abs(h.x - goal) < 0.45) goal = h.x > 0 ? h.x - 0.65 : h.x + 0.65;
    }
    k.steerX = clamp(goal, -0.85, 0.85);
  }

  function physics(r, dt) {
    if (belly && r === player) { r.speed = 0; return; }
    if (r.eatenT > 0) {
      // dentro da barriga do dinossauro: parado, e os outros passam
      r.eatenT -= dt;
      r.speed = 0;
      if (r.eatenT <= 0) {
        r.eatenT = 0;
        r.spinT = 30;
        r.x = clamp(r.x, -0.8, 0.8);
        if (r.isPlayer && state === "race") { msg("Ufa! Escapei! 😅", "#ffffff", 70); flash = 10; sfx.boost(); }
      }
      return;
    }
    const seg = segments[idxOf(r.z)];
    const control = r.isPlayer && state === "race";
    if (r.spinT <= 0) r.x += (r.steerX - r.x) * Math.min(1, (control ? 0.16 : 0.05) * dt) * (r.jumpH > 0 ? 0.5 : 1);
    if (control) r.x -= seg.curve * (r.speed / CC.top) * CC.push * dt * (r.jumpH > 0 ? 0.3 : 1);
    r.x = clamp(r.x, -1.6, 1.6);

    let top = CC.top * (r.isPlayer ? 1 + 0.01 * r.coins : r.skill);
    if (!r.isPlayer && state !== "menu") {
      // elástico: ninguém fica longe demais, a corrida fica sempre emocionante
      const gap = r.z - player.z;
      if (gap > 2500) top *= CC.id === "50" ? 0.8 : 0.9;
      else if (gap < -2500) top *= 1.12;
    }
    if (r.starT > 0) top *= 1.2;
    if (r.boostT > 0) top *= 1.42;
    if (r.smallT > 0) top *= 0.62;
    r.off = Math.abs(r.x) > 1.06 && r.jumpH <= 0;
    if (r.off && r.starT <= 0 && r.boostT <= 0) top *= 0.5;
    // no controle, X é o acelerador: soltou, o carrinho desliza até parar
    let coast = false;
    if (control && pad.on && !pad.gas) { top = 0; coast = true; }
    if (r.spinT > 0) top = 5;
    const a = coast ? 0.03 : r.speed < top ? (r.boostT > 0 ? 0.09 : 0.025) : 0.05;
    r.speed += (top - r.speed) * Math.min(1, a * dt);
    r.z += r.speed * dt;

    // rampa do abismo → abre a asa-delta e voa
    if ((seg.fly || (seg.gap && !r.glide)) && r.jumpH <= 0) {
      r.glide = true; r.jumpV = 8.6; r.jumpH = 1; r.trick = false; r.trickA = 0; r.spinT = 0; r.driftT = 0; r.driftLvl = 0;
      r.boostT = Math.max(r.boostT, 40);
      if (control) { sfx.fly(); vib(40); msg("VOANDO! 🪂", "#7fe7ff", 70); }
    }
    // rampa → pulo com manobra
    if (seg.ramp && r.jumpH <= 0 && Math.abs(r.x) < 1.05) {
      r.jumpV = 9 + r.speed * 0.12;
      r.jumpH = 0.1;
      r.trick = true;
      r.trickA = 0;
      if (r.isPlayer && state === "race") sfx.jump();
    }
    if (r.jumpH > 0) {
      r.jumpH += r.jumpV * dt;
      r.jumpV -= (r.glide ? (seg.gap || seg.fly || r.jumpV > 0 ? 0.115 : 0.3) : T.th.grav || 0.55) * dt;
      if (r.glide && seg.gap) { if (r.jumpH < 60) { r.jumpH = 60; r.jumpV = Math.max(r.jumpV, 0.4); } if (seg.gap < FLY - 8 && r.jumpV < -1.2) r.jumpV = -1.2; }
      if (!r.glide) r.trickA = Math.min(Math.PI * 2, r.trickA + 0.22 * dt);
      if (r.jumpH <= 0) {
        r.jumpH = 0;
        r.trickA = 0;
        if (r.glide) { r.glide = false; r.boostT = Math.max(r.boostT, 55); if (control) { sfx.boost(); msg("POUSO PERFEITO! ✨", "#ffe14d", 55); shake = Math.max(shake, 5); } }
        if (r.trick) {
          r.trick = false;
          r.boostT = Math.max(r.boostT, 45);
          if (r.isPlayer && state === "race") { mis.manobra++; msg("MANOBRA! ✨", "#7fe7ff", 60); sfx.boost(); }
        }
      }
    }

    // mini-turbo automático: ficar numa curva forte carrega as faíscas
    const strong = Math.abs(seg.curve) > 1.5 && r.speed > CC.top * 0.6 && !r.off && r.jumpH <= 0 && r.spinT <= 0;
    if (strong) {
      r.driftT += dt;
      r.driftDir = Math.sign(seg.curve);
      const lvl = r.driftT > 210 ? 3 : r.driftT > 130 ? 2 : r.driftT > 55 ? 1 : 0;
      if (lvl > r.driftLvl && control) sfx.spark(lvl);
      r.driftLvl = lvl;
    } else if (r.driftT > 0) {
      if (r.driftLvl > 0 && !r.off && r.spinT <= 0) {
        r.boostT = Math.max(r.boostT, [0, 35, 60, 90][r.driftLvl]);
        if (control) {
          mis.turbo++;
          sfx.boost();
          msg(["", "Mini-turbo!", "Super turbo!", "ULTRA TURBO!"][r.driftLvl], DRIFT_COLORS[r.driftLvl], 50);
        }
      }
      r.driftT = 0;
      r.driftLvl = 0;
    }

    // vácuo: colar atrás de um rival junta vento e vira turbo
    if (control) {
      let colou = false;
      if (r.jumpH <= 0 && r.boostT <= 0 && !r.off) for (const k of karts) { const d = k.z - r.z; if (d > 260 && d < 1500 && Math.abs(k.x - r.x) < 0.24 && k.eatenT <= 0) { colou = true; break; } }
      r.draftT = colou ? r.draftT + dt : Math.max(0, r.draftT - dt * 2);
      if (r.draftT > 55) { r.draftT = 0; r.boostT = 60; mis.vacuo++; sfx.draft(); msg("VÁCUO! 💨", "#c8f4ff", 50); }
      if (r.chainT > 0) r.chainT -= dt;
    }
    if (r.magT > 0) r.magT -= dt;
    if (r.boostT > 0) r.boostT -= dt;
    if (r.starT > 0) r.starT -= dt;
    if (r.smallT > 0) r.smallT -= dt;
    if (r.spinT > 0) r.spinT -= dt;
    if (r.bumpT > 0) r.bumpT -= dt;
  }

  // pegou uma moeda: v = valor (moedona e ovo dourado valem 5)
  function grabCoin(r, k) {
    const v = k ? 5 : 1;
    if (r.coins < 10) r.coins = Math.min(10, r.coins + v);
    if (state !== "race") return;
    const b = r.got; r.got += v;
    r.chain = r.chainT > 0 ? r.chain + 1 : 0; r.chainT = 70;
    if (k) { sfx.big(); if (k === 2) { mis.ovos++; msg("OVO DOURADO! +5 🥚", "#ffe14d", 50); } } else sfx.coin(r.chain);
    if (r.glide) mis.voo++;
    coinPop = 12;
    for (let i = 0; i < (k ? 9 : 3); i++) addP(plX + (Math.random() - 0.5) * 60, plY - 30 - Math.random() * 40, (Math.random() - 0.5) * 5, -2 - Math.random() * 4, 24, i % 2 ? "#ffe14d" : "#fff6c0", 2 + Math.random() * 3);
    if (Math.floor(r.got / 100) > Math.floor(b / 100)) { r.boostT = Math.max(r.boostT, 50); msg(Math.floor(r.got / 100) * 100 + " MOEDAS! 🪙 TURBO!", "#ffe14d", 70); sfx.boost(); }
  }
  let coinPop = 0;
  function pickups(r) {
    if (r.eatenT > 0) return;
    const i0 = idxOf(r.z);
    const me = r.isPlayer && state === "race";
    for (let q = 0; q < 2; q++) {
      const s = segments[(i0 + q) % N];
      if (r.isPlayer) for (const c of s.coins) {
        if (c.taken || Math.abs(c.off - r.x) > 0.27 || (c.h ? r.jumpH < 25 : r.jumpH > 130)) continue;
        c.taken = true; grabCoin(r, c.k);
      }
      if (s.boxes && r.jumpH < 150) {
        for (const b of s.boxes) {
          if (b.t > 0 || Math.abs(b.off - r.x) > 0.24) continue;
          b.t = 200;
          if (!r.item && r.roulT <= 0) r.roulT = r.isPlayer ? 75 : 40;
          if (me) sfx.box();
        }
      }
      if (s.bombs && r.jumpH < 60) {
        for (const b of s.bombs) {
          if (b.t > 0 || Math.abs(b.off - r.x) > 0.22) continue;
          b.t = 360;
          b.boom = 40;
          blast(r);
        }
      }
      if (me && s.sign && s.signLap !== r.lap) {
        s.signLap = r.lap;
        sfx.chime();
        msg("✨ Siga as estrelinhas! ✨", "#ffe14d", 90);
      }
      if (me && s.secret && Math.abs(s.secret.x - r.x) < 0.42 && r.jumpH < 100) {
        startSecret(s.secret.kind);
        return;
      }
      if (s.boost && r.jumpH <= 0 && Math.abs(s.boost.off - r.x) < 0.3 && r.boostT < 30) {
        r.boostT = 80;
        if (me) { sfx.boost(); msg("TURBO! 🔥", "#ffb347", 40); }
      }
    }
  }

  // ímã, moedas soltas, chuva de moedas e obstáculos
  function updateWorld(dt) {
    const P = player, racing = state === "race";
    if (coinPop > 0) coinPop -= dt;
    if (P.magT > 0 && !secret && P.eatenT <= 0) {
      const i0 = idxOf(P.z);
      for (let q = 0; q < 7; q++) for (const c of segments[(i0 + q) % N].coins) if (!c.taken && (q < 2 || Math.random() < 0.1 * dt)) { c.taken = true; grabCoin(P, c.k); }
    }
    if (racing && rainT <= 0 && P.z - lineZ > trackLen * rainAt && !secret) { rainT = 520; rainAt = 99; sfx.star(); vib([60, 40, 60]); msg("CHUVA DE MOEDAS! 🪙", "#ffe14d", 110); music.tempo = 1.25; }
    if (rainT > 0) {
      rainT -= dt;
      if (Math.random() < 0.34 * dt) dropCoin(P.z + 1500 + Math.random() * 5200, Math.random() * 1.7 - 0.85, 900 + Math.random() * 500, Math.random() < 0.06 ? 1 : 0);
      if (rainT <= 0 && P.lap < LAPS) music.tempo = 1;
    }
    for (const c of dyn) {
      c.life -= dt;
      if (c.h > 0) { c.vh -= 0.5 * dt; c.h += c.vh * dt; if (c.h <= 0) { c.h = 0; if (c.vh < -4) { c.vh *= -0.35; c.h = 0.1; } else c.vh = 0; } }
      const d = c.z - P.z;
      if (d < -900) c.life = 0;
      else if (!secret && P.eatenT <= 0 && c.h < 160 && c.h < P.jumpH + 160 && Math.abs(d) < (P.magT > 0 ? 1200 : 230) && Math.abs(c.x - P.x) < (P.magT > 0 ? 9 : 0.3)) { c.life = 0; grabCoin(P, c.k); }
    }
    dyn = dyn.filter((c) => c.life > 0);
    for (const h of hazs) {
      h.t += dt; if (h.off > 0) h.off -= dt;
      const x = Math.sin(h.t * h.v) * 0.95; h.dir = x > h.x ? 1 : -1; h.x = x;
      if (h.off > 0) continue;
      for (const r of racers) {
        if (r.eatenT > 0 || r.jumpH > 90 || (r === P && secret) || Math.abs(wrapS(r.z - h.z)) > 130 || Math.abs(r.x - h.x) > 0.27) continue;
        h.off = 130;
        if (r.starT > 0) { if (r === P && racing) { sfx.kaboom(); for (let i = 0; i < 8; i++) dropCoin(P.z + 700 + i * 260, clamp(h.x + (Math.random() - 0.5) * 0.9, -0.85, 0.85), 200 + Math.random() * 200); } }
        else hit(r);
        break;
      }
    }
  }

  function itemLogic(r, dt) {
    if (r.roulT > 0) {
      r.roulT -= dt;
      if (r.roulT <= 0) {
        const it = r.isPlayer ? rollItem(r.rank) : Math.random() < CC.aiUse ? CC.aiItems[Math.floor(Math.random() * CC.aiItems.length)] : null;
        if (it) {
          r.item = it === "mush3" ? "mush" : it;
          r.itemN = it === "mush3" ? 3 : 1;
          r.useT = 50 + Math.random() * 220;
          if (r.isPlayer && state === "race") sfx.get();
        }
      } else if (r.isPlayer && state === "race" && Math.floor(r.roulT / 5) !== Math.floor((r.roulT + dt) / 5)) {
        sfx.tick();
      }
      return;
    }
    if (r.item && !(r.isPlayer && state === "race")) {
      r.useT -= dt;
      if (r.useT <= 0) { useItem(r); r.useT = 25 + Math.random() * 40; }
    }
  }

  function updateBananas(dt) {
    for (const b of bananas) {
      b.age += dt;
      for (const o of racers) {
        if (o === b.owner && b.age < 40) continue;
        if ((o === player && secret) || o.eatenT > 0) continue;
        if (Math.abs(wrapS(o.z - b.z)) < 120 && Math.abs(o.x - b.x) < 0.24 && o.jumpH < 60) {
          hit(o);
          b.dead = true;
          break;
        }
      }
    }
    bananas = bananas.filter((b) => !b.dead);
  }

  function updateShells(dt) {
    for (const s of shells) {
      s.life -= dt;
      s.z += s.spd * dt;
      if (s.target) {
        const d = s.target.z - s.z;
        if (d < 2200) s.x += (s.target.x - s.x) * Math.min(1, 0.12 * dt);
        if (d < -300) s.target = null;
      }
      for (const o of racers) {
        if (o === s.owner && s.life > 290) continue;
        if ((o === player && secret) || o.eatenT > 0) continue;
        if (Math.abs(wrapS(o.z - s.z)) < 160 && Math.abs(o.x - s.x) < 0.28 && o.jumpH < 150) {
          hit(o);
          s.life = 0;
          break;
        }
      }
      for (const b of bananas) {
        if (s.life > 0 && Math.abs(wrapS(b.z - s.z)) < 120 && Math.abs(b.x - s.x) < 0.25) { b.dead = true; s.life = 0; }
      }
    }
    shells = shells.filter((s) => s.life > 0);
  }

  function bumps(dt) {
    const P = player;
    for (const k of karts) {
      if (secret) break;
      if (k.eatenT > 0 || P.eatenT > 0) continue;
      if (Math.abs(wrapS(k.z - P.z)) > 230 || Math.abs(k.x - P.x) > 0.3 || Math.abs(k.jumpH - P.jumpH) > 80) continue;
      if (P.starT > 0 && k.starT <= 0) { if (k.spinT <= 0) { hit(k); if (state === "race") sfx.bump(); } continue; }
      if (k.starT > 0 && P.starT <= 0) { if (P.spinT <= 0) hit(P); continue; }
      if (P.bumpT > 0) continue;
      const s = P.x < k.x ? -1 : 1;
      P.x += s * 0.13;
      k.x -= s * 0.13;
      k.lane = k.x;
      P.speed *= 0.94;
      k.speed *= 0.94;
      P.bumpT = 22;
      if (state === "race") { shake = Math.max(shake, 5); sfx.bump(); }
    }
    // rivais não ficam um em cima do outro
    for (let i = 0; i < karts.length; i++) {
      for (let j = i + 1; j < karts.length; j++) {
        const a = karts[i], b = karts[j];
        if (Math.abs(wrapS(a.z - b.z)) < 200 && Math.abs(a.x - b.x) < 0.28) {
          const s = a.x < b.x ? -1 : 1;
          a.x += s * 0.012 * dt;
          b.x -= s * 0.012 * dt;
        }
      }
    }
  }

  function update(dt) {
    raceT += dt;
    const racing = state === "race";
    if (racing) {
      if (keyL || pad.l) targetNX -= 0.04 * dt;
      if (keyR || pad.r) targetNX += 0.04 * dt;
      if (pad.ax) targetNX += pad.ax * 0.045 * dt;
      targetNX = clamp(targetNX, -1.35, 1.35);
      player.steerX = targetNX;
    } else {
      aiSteer(player, dt);
    }
    for (const k of karts) aiSteer(k, dt);
    if (killT > 0) killT -= dt;
    if (belly) updateBelly(dt);
    for (const r of racers) if (!(r === player && secret)) physics(r, belly && r !== player ? dt * 0.35 : dt);
    if (secret) updateSecret(dt);
    for (const r of racers) if (!(r === player && secret)) pickups(r);
    for (const r of racers) itemLogic(r, dt);
    updateWorld(dt);
    updateBananas(dt);
    updateShells(dt);
    bumps(dt);
    for (const s of boxSegs) for (const b of s.boxes) if (b.t > 0) b.t -= dt;
    for (const s of bombSegs) for (const b of s.bombs) { if (b.t > 0) b.t -= dt; if (b.boom > 0) b.boom -= dt; }
    if (dino && (state === "race" || state === "finish")) updateDino(dt);

    // voltas e chegada
    for (const r of racers) {
      const dist = r.z - lineZ;
      const lap = Math.max(1, Math.floor(dist / trackLen) + 1);
      if (lap > r.lap) {
        r.lap = lap;
        if (r.isPlayer && racing && lap <= LAPS) onPlayerLap(lap);
      }
      if (!r.finished && dist >= LAPS * trackLen && state !== "menu") {
        r.finished = true;
        r.place = ++finishCount;
        if (r.isPlayer && racing) playerFinished();
      }
    }
    const order = finalOrder();
    order.forEach((r, i) => (r.rank = i + 1));
    if (racing) {
      if (player.rank < lastRank) { sfx.pass(); posPop = 18; }
      lastRank = player.rank;
    }

    if (state === "finish") {
      finishT -= dt;
      if (finishT <= 0) afterRace();
    }

    hillOff -= segments[idxOf(player.z)].curve * player.speed * 0.0025 * dt;
    if (racing || state === "finish") engineSet(player.speed, state === "race" ? 0.03 : 0.015);
  }

  function finalOrder() {
    return racers.slice().sort((a, b) =>
      a.finished && b.finished ? a.place - b.place : a.finished ? -1 : b.finished ? 1 : b.z - a.z);
  }

  function onPlayerLap(lap) {
    for (const s of segments) for (const c of s.coins) c.taken = false; // moedas voltam
    if (lap === LAPS) {
      msg("ÚLTIMA VOLTA!", "#ffd23f", 110);
      sfx.last();
      music.tempo = 1.18;
    } else {
      msg("VOLTA " + lap + "!", "#ffffff", 70);
      sfx.lap();
    }
  }

  function updateCount(dt) {
    const before = Math.ceil(countT);
    countT -= dt / 60;
    const after = Math.ceil(countT);
    if (after < before && after > 0) sfx.count(false);
    if (countT <= 0) {
      state = "race";
      sfx.count(true);
      msg("VAI!", "#ffffff", 50);
      if (rocketOK) {
        player.boostT = 70;
        msg("LARGADA TURBO! 🚀", "#ffd23f", 80);
        sfx.boost();
      }
      for (const k of karts) if (Math.random() < 0.4) k.boostT = 30 + Math.random() * 30;
      musicPlay(T.song, 1);
      engineOn();
    }
  }

  /* ---------------- Efeitos (partículas, confete) ------------------- */
  function addP(x, y, vx, vy, life, c, s, sq) {
    if (particles.length < 240) particles.push({ x, y, vx, vy, life, max: life, c, s, sq });
  }
  let trN = 0;
  function addTr(x, y) { if (particles.length < 240) particles.push({ x, y, vx: (Math.random() - 0.5) * 3, vy: 1.5 + Math.random() * 2.5, life: 44, max: 44, s: Math.min(W, H) * 0.024, tr: trN++ }); }
  const DEBRIS = ["#8d5524", "#a0703c", "#5aa03c", "#3d7a29", "#7cc455", "#6b4a3a"];
  function spawnConfetti(n) {
    const cols = ["#ff5d8f", "#ffd23f", "#4db5ff", "#5cd97a", "#a66cff", "#ff9f43"];
    for (let i = 0; i < n; i++) {
      confetti.push({ x: Math.random() * W, y: -Math.random() * H, vy: 1.5 + Math.random() * 2.5, ph: Math.random() * 9, s: 5 + Math.random() * 7, c: cols[i % cols.length] });
    }
  }

  function updateFx(dt) {
    if (state !== "pause" && player && !secret) {
      const pw = (FOCAL / (CAM_DIST + camBack)) * KW, PLAYER_Y = plY || H * 0.85;
      // a câmera sobe junto no voo, afasta no turbo e inclina na curva
      const k3 = 1 - Math.pow(0.9, dt);
      camUp += (player.jumpH * 0.0021 * 0.62 * ROAD_W - camUp) * k3;
      camBack += ((player.boostT > 0 || player.starT > 0 ? 210 : 0) - camBack) * k3 * 0.8;
      const sg = segments[idxOf(player.z)];
      camRoll += ((state === "race" ? clamp(sg.curve * 0.006 + (player.steerX - player.x) * 0.03, -0.035, 0.035) : 0) - camRoll) * k3;
      if (state === "race" && Cofre && Cofre.trail && player.eatenT <= 0 && player.speed > 20 && Math.random() < 0.55 * dt) addTr(W / 2 + (Math.random() - 0.5) * pw * 0.7, PLAYER_Y - pw * 0.62 * (player.jumpH / 100) - pw * 0.08);
      const lift = pw * 0.62 * (player.jumpH / 100);
      const show = state !== "count";
      if (show && player.driftLvl > 0) {
        for (const sd of [-1, 1]) {
          addP(W / 2 + sd * pw * 0.48, PLAYER_Y - lift - 2, sd * (1 + Math.random() * 2.5), -1 - Math.random() * 3, 18, DRIFT_COLORS[player.driftLvl], 2 + Math.random() * 3);
        }
      }
      if (show && player.off && player.speed > 10 && Math.random() < 0.7) {
        addP(W / 2 + (Math.random() - 0.5) * pw, PLAYER_Y, (Math.random() - 0.5) * 2, -1 - Math.random() * 2, 30, T.th.dust, 5 + Math.random() * 7);
      }
      if (show && player.starT > 0 && Math.random() < 0.5) {
        addP(W / 2 + (Math.random() - 0.5) * pw * 1.4, PLAYER_Y - lift - Math.random() * pw * 0.8, 0, -1.5, 25,
          "hsl(" + Math.floor(Math.random() * 360) + ",95%,70%)", 3 + Math.random() * 3);
      }
      // o T-Rex vem destruindo tudo: bloquinhos de árvore e de chão voando
      if (dino && state === "race" && dino.mode === "chase" && dino.target === player && player.eatenT <= 0) {
        const g = player.z - dino.z;
        if (g > 0 && g < 3000 && Math.random() < 0.6 * (1 - g / 3000) + 0.1) {
          const sd = Math.random() < 0.5 ? -1 : 1;
          addP(W / 2 + sd * W * (0.2 + Math.random() * 0.3), H * 0.98, sd * (1 + Math.random() * 3), -5 - Math.random() * 6, 50, DEBRIS[Math.floor(Math.random() * DEBRIS.length)], 3 + Math.random() * 6, true);
        }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.12 * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      if (msgT > 0) msgT -= dt;
      if (shake > 0) shake -= dt;
      if (flash > 0) flash -= dt;
      if (posPop > 0) posPop -= dt;
      for (const c of clouds) {
        c.x += 0.0002 * c.s * dt;
        if (c.x > 1.15) c.x = -0.15;
      }
    }
    for (const f of confetti) {
      f.y += f.vy * dt;
      f.x += Math.sin(nowMs * 0.003 + f.ph) * 1.2;
      if (f.y > H + 20) { f.y = -20; f.x = Math.random() * W; }
    }
  }

  /* ---------------- Desenho ----------------------------------------- */
  const rows = [];
  for (let i = 0; i <= DRAW + 1; i++) rows.push({ z: 0, si: 0, wx: 0, wy: 0, F: 0, x: 0, y: 0, w: 0, clip: 0 });
  const buckets = [];
  for (let i = 0; i <= DRAW + 1; i++) buckets.push([]);
  const tmpRow = { x: 0, y: 0, w: 0 };
  let camX = 0, camY = 0, camZ = 0, frac = 0;

  function draw() {
    if (secret) { drawSecret(); drawHUD(); return; }
    if (belly && belly.ph !== "nhac") { drawBelly(); return; }
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    if (Math.abs(camRoll) > 0.001) { ctx.translate(W / 2, HOR); ctx.rotate(camRoll); ctx.scale(1.035, 1.035); ctx.translate(-W / 2, -HOR); }
    drawBackground();
    if (!player) { ctx.restore(); return; }

    const camD = CAM_DIST + camBack, CH = CAM_H + camUp;
    camZ = player.z - camD;
    camY = elevAt(player.z);
    const base = Math.floor(camZ / SEG_L);
    frac = camZ / SEG_L - base;

    // posição de cada "fatia" da pista no mundo
    let wx = 0, dx = -segments[((base % N) + N) % N].curve * frac * CURVE_K;
    for (let j = 0; j <= DRAW + 1; j++) {
      const r = rows[j];
      r.z = (j - frac) * SEG_L;
      r.si = (((base + j) % N) + N) % N;
      r.wx = wx;
      r.wy = segments[r.si].y;
      wx += dx;
      dx += segments[r.si].curve * CURVE_K;
    }
    // a câmera fica centrada no kart da jogadora
    const pj = camD / SEG_L + frac, pi = Math.floor(pj), pt = pj - pi;
    camX = rows[pi].wx + (rows[pi + 1].wx - rows[pi].wx) * pt + player.x * ROAD_W;
    for (let j = 0; j <= DRAW + 1; j++) {
      const r = rows[j];
      r.F = FOCAL / Math.max(r.z, 30);
      r.x = W / 2 + r.F * (r.wx - camX);
      r.y = Math.round((HOR + r.F * (CH + camY - r.wy)) * dpr) / dpr;
      r.w = r.F * ROAD_W;
    }

    // pista: de perto pra longe, escondendo o que fica atrás dos morros
    let maxY = H + 40;
    rows[0].clip = maxY;
    for (let j = 1; j <= DRAW + 1; j++) {
      const n0 = rows[j - 1], f = rows[j];
      f.clip = maxY;
      if (j > DRAW || f.y >= maxY || f.y >= n0.y) continue;
      let n = n0;
      if (n0.y > maxY) {
        const t = (n0.y - maxY) / (n0.y - f.y);
        tmpRow.x = n0.x + (f.x - n0.x) * t;
        tmpRow.w = n0.w + (f.w - n0.w) * t;
        tmpRow.y = maxY;
        n = tmpRow;
      }
      drawSegment(n, f, n0.si, j);
      maxY = f.y;
    }

    // objetos que se mexem (karts, bananas, conchas)
    for (const b of buckets) b.length = 0;
    const addObj = (rel, kind, ref, nx) => {
      if (rel < 60 || rel >= (DRAW - 1) * SEG_L) return;
      const s = rel / SEG_L + frac, j = Math.floor(s), t = s - j;
      const a = rows[j], b = rows[j + 1];
      const F = FOCAL / rel;
      buckets[j].push({
        d: rel, kind, ref, F,
        x: W / 2 + F * (a.wx + (b.wx - a.wx) * t + nx * ROAD_W - camX),
        y: HOR + F * (CH + camY - (a.wy + (b.wy - a.wy) * t)),
        clip: ref === player ? H + 999 : b.clip,
      });
    };
    for (const r of racers) if (r.eatenT <= 0) addObj(r === player ? camD : camD + wrapS(r.z - player.z), "kart", r, r.x);
    if (dino && wrapS(dino.z - player.z) > 0) addObj(camD + wrapS(dino.z - player.z), "dino", dino, dino.x);
    for (const b of bananas) addObj(camD + wrapS(b.z - player.z), "banana", b, b.x);
    for (const s of shells) addObj(camD + wrapS(s.z - player.z), "shell", s, s.x);
    for (const h of hazs) if (h.off <= 60) addObj(camD + wrapS(h.z - player.z), "haz", h, h.x);
    for (const c of dyn) addObj(camD + (c.z - player.z), "dcoin", c, c.x);

    // enfeites e objetos: de longe pra perto
    for (let j = DRAW; j >= 1; j--) {
      const r = rows[j];
      if (r.z > 60) drawRow(r, rows[j + 1]);
      const bk = buckets[j - 1];
      if (bk.length) {
        if (bk.length > 1) bk.sort((a, b) => b.d - a.d);
        for (const o of bk) {
          if (o.ref === player) drawLoomingRex();
          drawObj(o);
        }
      }
    }

    // partículas
    for (const p of particles) {
      if (p.tr != null) { Cofre.drawTrail(ctx, Cofre.trail, p.x, p.y, p.s, p.life / p.max, p.tr); continue; }
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.c;
      if (p.sq) ctx.fillRect(p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    drawSpeedLines();
    drawHUD();
    if (flash > 0) {
      ctx.fillStyle = "rgba(255,255,230," + clamp(flash / 16, 0, 1) * 0.8 + ")";
      ctx.fillRect(0, 0, W, H);
    }
    for (const f of confetti) {
      ctx.fillStyle = f.c;
      ctx.fillRect(f.x, f.y, f.s, f.s * 0.6);
    }
  }

  function quad(x1, y1, x2, y2, x3, y3, x4, y4) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.closePath();
    ctx.fill();
  }
  // trapézio na pista entre duas fatias, de a até b (fração da meia-largura)
  function roadQuad(n, f, a, b) {
    // desce um tiquinho seguindo a própria inclinação: sem risquinhos entre as fatias
    const k = Math.min(1.2, 2.2 / Math.max(0.5, n.y - f.y)), na = n.x + n.w * a, nb = n.x + n.w * b, fa = f.x + f.w * a, fb = f.x + f.w * b;
    quad(na + (na - fa) * k, n.y + (n.y - f.y) * k, nb + (nb - fb) * k, n.y + (n.y - f.y) * k, fb, f.y, fa, f.y);
  }

  // névoa: as cores da pista vão sumindo na cor do horizonte (tabela pronta por pista)
  const FOGN = 28;
  let LUT = null;
  function hx(c) { return c[0] === "#" ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.match(/[\d.]+/g).slice(0, 3).map(Number); }
  function mixc(a, b, k) { return "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",") + ")"; }
  const GAPC = { rio: ["#2f9fe0", "#5cc0f2", "#8a5a34"], mar: ["#1592c8", "#3fc0e8", "#d8a860"], choco: ["#6a3418", "#8a4a26", "#ff8cc8"], ceu: ["#0c0628", "#1d1250", "#5a48a0"], lava: ["#f2541b", "#ffa52e", "#5a2a20"] };
  function buildFog() {
    const th = T.th, fog = hx(th.sky[1]).map((v) => Math.round(v * 0.86 + 255 * 0.14 * (th.stars ? 0.2 : 1)));
    const ramp = (c, dk) => { const b = hx(c).map((v) => v * (dk || 1)); return Array.from({ length: FOGN }, (_, i) => mixc(b, fog, Math.pow(i / (FOGN - 1), 1.7) * 0.82)); };
    LUT = { grass: th.grass.map((c) => ramp(c)), verge: th.grass.map((c) => ramp(c, 0.86)), rumble: th.rumble.map((c) => ramp(c)), rshade: th.rumble.map((c) => ramp(c, 0.72)), lane: ramp(th.lane || "#ffffff"), gap: GAPC[T.gap].map((c) => ramp(c)),
      road: (th.road || ["#5a5a66", "#62626e"]).map((c) => ramp(c)), edge: (th.road || ["#5a5a66", "#62626e"]).map((c) => ramp(c, 0.78)), shine: (th.road || ["#5a5a66", "#62626e"]).map((c) => ramp(c, 1.13)), black: ramp("#151515"), white: ramp("#f5f5f5"), fog };
  }
  function drawSegment(n, f, si, j) {
    const th = T.th, alt = Math.floor(si / 3) % 2 === 0 ? 0 : 1, sg = segments[si];
    const q = Math.min(FOGN - 1, Math.floor((j / DRAW) * FOGN)), hh = n.y - f.y + 1;
    if (sg.gap) {
      // abismo: água, chocolate, lava ou céu aberto lá embaixo
      ctx.fillStyle = LUT.gap[0][q]; ctx.fillRect(-60, f.y, W + 120, hh);
      if (sg.gap === FLY || sg.gap === 1) { ctx.fillStyle = LUT.gap[2][q]; ctx.fillRect(-60, f.y, W + 120, Math.max(1, hh * 0.45)); }
      ctx.fillStyle = LUT.gap[1][q];
      for (let k = 0; k < 4; k++) { const v = Math.sin(si * 12.9 + k * 78.2) * 43758.5; const x = f.x + ((v - Math.floor(v)) * 8 - 4 + Math.sin(nowMs * 0.0012 + si + k) * 0.25) * f.w, ww = f.w * (0.18 + (k % 3) * 0.1); ctx.fillRect(x, f.y + hh * (0.2 + k * 0.17), ww, Math.max(1, hh * 0.13)); }
      return;
    }
    ctx.fillStyle = LUT.grass[alt][q];
    ctx.fillRect(-60, f.y, W + 120, hh);
    if (j < 44) { ctx.fillStyle = LUT.verge[alt][q]; roadQuad(n, f, -1.42, -1.13); roadQuad(n, f, 1.13, 1.42); }
    ctx.fillStyle = LUT.rumble[alt][q];
    roadQuad(n, f, -1.15, -0.97);
    roadQuad(n, f, 0.97, 1.15);
    if (j < 34) { ctx.fillStyle = LUT.rshade[alt][q]; roadQuad(n, f, -1.15, -1.1); roadQuad(n, f, 1.1, 1.15); }
    if (th.rainbow) ctx.fillStyle = "hsl(" + ((si * 6 + Math.floor(nowMs * 0.03)) % 360) + ",88%," + (alt ? 56 : 63) + "%)";
    else ctx.fillStyle = LUT.road[alt][q];
    roadQuad(n, f, -1, 1);
    if (!th.rainbow && j < 40) {
      ctx.fillStyle = LUT.edge[alt][q]; roadQuad(n, f, -1, -0.86); roadQuad(n, f, 0.86, 1);
      if (j < 26) { ctx.fillStyle = LUT.shine[alt][q]; roadQuad(n, f, -0.3, 0.3); }
      if (j < 16) { // grãozinhos do asfalto
        ctx.fillStyle = LUT.edge[alt][q];
        for (let k = 0; k < 5; k++) { const v = Math.sin(si * 91.7 + k * 37.3) * 9871.3, u = v - Math.floor(v), t = 0.15 + k * 0.17, yy = n.y + (f.y - n.y) * t, ww = n.w + (f.w - n.w) * t, xx = n.x + (f.x - n.x) * t; ctx.fillRect(xx + (u * 1.8 - 0.9) * ww, yy, ww * 0.022, Math.max(1, hh * 0.07)); }
      }
    }
    if (si === START || si === START + 1) {
      for (let k = 0; k < 8; k++) {
        ctx.fillStyle = ((k + si) % 2 ? LUT.black : LUT.white)[q];
        roadQuad(n, f, -1 + k * 0.25, -1 + (k + 1) * 0.25);
      }
    } else {
      ctx.fillStyle = th.rainbow ? "rgba(255,255,255,0.75)" : LUT.lane[q];
      if (j < 50) { roadQuad(n, f, -0.95, -0.925); roadQuad(n, f, 0.925, 0.95); }
      if (!alt) { roadQuad(n, f, -0.35, -0.325); roadQuad(n, f, 0.325, 0.35); }
    }
    // chegando no abismo: listras de aviso
    if (!sg.fly && segments[(si + 6) % N].fly || segments[(si + 3) % N].fly) { ctx.fillStyle = "rgba(255,225,77,0.55)"; roadQuad(n, f, -0.9, 0.9); }
  }

  function withClip(clip, yb, fn) {
    if (yb <= clip + 1) { fn(); return; }
    if (clip <= 0) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-60, -60, W + 120, clip + 60);
    ctx.clip();
    fn();
    ctx.restore();
  }

  function drawRow(r, next) {
    const seg = segments[r.si];
    withClip(r.clip, r.y, () => {
      const far = r.si, fade = clamp((DRAW * SEG_L - r.z) / (9 * SEG_L), 0, 1);
      if (seg.tuft && r.F * ROAD_W > 14) Cenario.deco(ctx, "t:" + T.tuft, r.x + r.F * seg.tuft.off * ROAD_W, r.y, r.F * seg.tuft.s * 1.6 * ROAD_W, far & 1);
      if (seg.ramp) drawRamp(r, next);
      if (seg.fly) { drawRamp(r, next, true); }
      if (seg.boost) drawBoostPad(r, seg.boost.off);
      if (r.si === START) drawFinishBanner(r);
      if (seg.bombs) {
        for (const b of seg.bombs) {
          const bx = r.x + r.F * b.off * ROAD_W, bs = r.F * 0.17 * ROAD_W;
          if (b.t <= 0) drawBomb(bx, r.y, bs);
          else if (b.boom > 0) drawEmo("💥", bx, r.y, bs * (1.6 + (40 - b.boom) * 0.06));
        }
      }
      if (seg.hint) {
        const sz = r.F * 0.12 * ROAD_W;
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(nowMs * 0.01 + r.si);
        ctx.fillStyle = "hsl(" + Math.floor((nowMs * 0.3 + r.si * 30) % 360) + ",100%,75%)";
        sparkle(r.x + r.F * seg.hint * ROAD_W, r.y - sz, sz, nowMs * 0.004 + r.si);
        ctx.globalAlpha = 1;
      }
      if (seg.sign) drawSign(r, seg.sign);
      if (seg.secret) drawEntrance(r, seg.secret);
      if (seg.sprites.length) {
        if (fade < 1) ctx.globalAlpha = fade;
        for (const sp of seg.sprites) { const x = r.x + r.F * sp.off * ROAD_W, z = r.F * sp.s * 1.12 * ROAD_W; if (x > -z && x < W + z && !Cenario.deco(ctx, sp.e, x, r.y + z * 0.03, z, far & 1)) { shadow(x, r.y, z * 0.3); drawEmo(sp.e, x, r.y, z); } }
        ctx.globalAlpha = 1;
      }
      for (const c of seg.coins) if (!c.taken) drawCoinAt(r.x + r.F * c.off * ROAD_W, r.y, r.F, c.h, c.k, r.si);
      if (seg.boxes) {
        for (const b of seg.boxes) if (b.t <= 0) drawBox(r.x + r.F * b.off * ROAD_W, r.y, r.F * 0.22 * ROAD_W, b.off * 3 + r.si);
      }
    });
  }

  function drawObj(o) {
    withClip(o.clip, o.y, () => {
      if (o.kind === "kart") {
        const w = o.F * KW;
        if (o.ref === player) { plX = o.x; plY = o.y; }
        drawKart(o.x, o.y, w, o.ref, w * 0.62 * (o.ref.jumpH / 100));
      } else if (o.kind === "dino") {
        const D = o.ref, sz = Math.min(o.F * 2.6 * KW, H * 0.9);
        const bob = Math.abs(Math.sin(D.step * 0.004)) * sz * 0.06;
        shadow(o.x, o.y, sz * 0.38);
        if (D.mode === "morto") { // cambaleia, cai de lado e some numa nuvem de confete
          const e = 130 - D.t, q = ease(clamp((e - 14) / 26, 0, 1)), z = sz * 0.75;
          ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(q * 1.45 + Math.sin(e * 0.7) * 0.06 * (1 - q)); ctx.scale(-1, 1); drawRexSide(0, 0, z, 0.6, 1, clamp(D.t / 25, 0, 1));
          ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(2, z * 0.035); ctx.beginPath(); ctx.moveTo(z * 0.4, -z * 1.1); ctx.lineTo(z * 0.52, -z * 0.98); ctx.moveTo(z * 0.52, -z * 1.1); ctx.lineTo(z * 0.4, -z * 0.98); ctx.stroke(); ctx.restore();
          for (let i = 0; i < 3; i++) { const a = nowMs * 0.006 + i * 2.1; ctx.fillStyle = "#ffe14d"; sparkle(o.x + z * q * 0.9 - z * 0.45 * (1 - q) + Math.cos(a) * z * 0.28, o.y - z * (1.25 - q * 0.75) + Math.sin(a) * z * 0.08, z * 0.08, a); }
          return;
        }
        drawRexSide(o.x, o.y - bob, sz * 0.75, D.step * 0.004, o.x < W / 2 ? 1 : -1);
        if (D.anim > 0) drawEmo("💥", o.x - sz * 0.25, o.y - sz * 0.6, sz * 0.35);
      } else if (o.kind === "dcoin") {
        drawCoinAt(o.x, o.y, o.F, o.ref.h, o.ref.k, o.ref.x * 9);
      } else if (o.kind === "haz") {
        Cenario.haz(ctx, T.haz, o.x, o.y, o.F * 0.42 * ROAD_W, o.ref.t, o.ref.dir);
      } else if (o.kind === "banana") {
        const s = o.F * 0.2 * ROAD_W;
        shadow(o.x, o.y, s * 0.4);
        drawEmo("🍌", o.x, o.y + s * 0.05, s);
      } else {
        const s = o.F * 0.2 * ROAD_W;
        shadow(o.x, o.y, s * 0.4);
        ctx.save();
        ctx.translate(o.x, o.y - s * 0.55);
        ctx.rotate(nowMs * 0.02);
        ctx.drawImage(emo("🐚", s), -s / 2, -s / 2, s, s);
        ctx.restore();
      }
    });
  }

  function shadow(x, y, rx) {
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(x, y, rx, rx * 0.25, 0, 0, 7);
    ctx.fill();
  }
  function circle(x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // moeda na pista: sombra, giro, brilho; k = 1 moedona, 2 ovo dourado. h na mesma medida do pulo
  function drawCoinAt(x, y, F, h, k, ph) {
    const s = F * (k ? 0.3 : 0.17) * ROAD_W; if (s < 2) return;
    const cy = y - F * 0.0021 * h * ROAD_W - s * 0.62 - (k ? Math.sin(nowMs * 0.005 + ph) * s * 0.08 : 0);
    if (s > 6 && h < 60) shadow(x, y, s * 0.36);
    if (k) { const g = 0.35 + 0.2 * Math.sin(nowMs * 0.008); ctx.fillStyle = "rgba(255,230,110," + g.toFixed(2) + ")"; circle(x, cy, s * 0.78); }
    if (k === 2) { ctx.save(); ctx.translate(x, cy); ctx.rotate(Math.sin(nowMs * 0.006 + ph) * 0.15); const g = ctx.createLinearGradient(-s * 0.3, -s * 0.5, s * 0.3, s * 0.5); g.addColorStop(0, "#fff9c8"); g.addColorStop(0.5, "#ffcf3a"); g.addColorStop(1, "#c98200"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -s * 0.56); ctx.bezierCurveTo(s * 0.32, -s * 0.5, s * 0.46, s * 0.44, 0, s * 0.46); ctx.bezierCurveTo(-s * 0.46, s * 0.44, -s * 0.32, -s * 0.5, 0, -s * 0.56); ctx.fill(); ctx.fillStyle = "rgba(160,90,0,0.45)"; for (const [a, b, c] of [[-0.12, -0.12, 0.08], [0.12, 0.08, 0.1], [-0.1, 0.22, 0.07]]) circle(a * s, b * s, c * s); ctx.restore(); }
    else Cofre.drawCoin(ctx, x, cy, s * 0.5, nowMs * 0.0008 + ph * 0.09);
    if (s > 16 && (nowMs * 0.001 + ph * 0.37) % 1.9 < 0.22) { ctx.fillStyle = "#ffffff"; sparkle(x + s * 0.2, cy - s * 0.24, s * 0.26, 0); }
  }

  function drawRamp(n, f, big) {
    if (big) {
      // rampa de decolagem: arco com asa e luzes
      const top = n.F * 1.15 * ROAD_W, w = n.w * 1.16, cols = ["#ff5d8f", "#ffd23f", "#4db5ff"];
      for (const sd of [-1, 1]) { const g = ctx.createLinearGradient(n.x + sd * w - n.w * 0.06, 0, n.x + sd * w + n.w * 0.06, 0); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#8f9cc4"); ctx.fillStyle = g; ctx.fillRect(n.x + sd * w - n.w * 0.055, n.y - top, n.w * 0.11, top); }
      cols.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = n.w * 0.075; ctx.beginPath(); ctx.ellipse(n.x, n.y - top, w - i * n.w * 0.075, top * 0.42 - i * n.w * 0.075, 0, Math.PI, Math.PI * 2); ctx.stroke(); });
      if (n.w > 24) outlined("VOE!", n.x, n.y - top * 1.17, n.w * 0.3, "#ffffff", "#2b1d4a");
    }
    const lift = f.F * 0.28 * ROAD_W;
    for (let k = 0; k < 6; k++) {
      const a = -1 + k / 3, b = a + 1 / 3;
      ctx.fillStyle = k % 2 ? "#ffd23f" : "#ff6fb1";
      quad(n.x + n.w * a, n.y, n.x + n.w * b, n.y, f.x + f.w * b, f.y - lift, f.x + f.w * a, f.y - lift);
    }
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    const cx = (n.x + f.x) / 2, w = n.w * 0.12, top = f.y - lift, bot = n.y;
    quad(cx - w, bot - (bot - top) * 0.25, cx, top + (bot - top) * 0.15, cx + w, bot - (bot - top) * 0.25, cx, bot - (bot - top) * 0.45);
  }

  function drawBoostPad(r, off) {
    const cx = r.x + r.F * off * ROAD_W, cw = r.w * 0.26;
    const glow = Math.floor(nowMs / 110) % 3;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i === glow ? "#fff27a" : i % 2 ? "#ff8c00" : "#ffc400";
      const yy = r.y - r.F * (40 + i * 130), hh = r.F * 110;
      quad(cx - cw, yy, cx, yy - hh, cx + cw, yy, cx, yy - hh * 0.45);
    }
  }

  function drawFinishBanner(r) {
    const poleH = r.F * 0.9 * ROAD_W, bw = r.F * 0.07 * ROAD_W;
    ctx.fillStyle = "#e9eef2";
    ctx.fillRect(r.x - r.w * 1.15 - bw, r.y - poleH, bw, poleH);
    ctx.fillRect(r.x + r.w * 1.15, r.y - poleH, bw, poleH);
    const bh = r.F * 0.2 * ROAD_W, by = r.y - poleH;
    const left = r.x - r.w * 1.15 - bw, total = 2 * (r.w * 1.15 + bw), cols = 12, cw = total / cols;
    for (let i = 0; i < cols; i++) {
      for (let jj = 0; jj < 2; jj++) {
        ctx.fillStyle = (i + jj) % 2 ? "#151515" : "#ffffff";
        ctx.fillRect(left + i * cw, by + (jj * bh) / 2, cw + 0.5, bh / 2);
      }
    }
    const bs = r.F * 0.35 * ROAD_W;
    drawEmo("🎈", left + bw / 2, by + bh * 0.2, bs);
    drawEmo("🎈", left + total - bw / 2, by + bh * 0.2, bs);
  }

  function drawCoin(x, y, s, ph) { Cofre.drawCoin(ctx, x, y - s / 2, s / 2, nowMs * 0.0008 + ph); }
  function drawBox(x, y, s, ph) {
    if (s < 3) return;
    const bob = Math.sin(nowMs * 0.004 + ph) * s * 0.08;
    shadow(x, y, s * 0.4);
    ctx.save();
    ctx.translate(x, y - s * 0.8 + bob);
    ctx.rotate(Math.sin(nowMs * 0.002 + ph) * 0.35);
    ctx.fillStyle = "hsla(" + Math.floor((nowMs * 0.15 + ph * 40) % 360) + ",95%,65%,0.88)";
    roundRect(-s / 2, -s / 2, s, s, s * 0.2);
    ctx.fill();
    ctx.lineWidth = Math.max(1, s * 0.07);
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "bold " + Math.round(s * 0.7) + "px " + FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", 0, s * 0.05);
    ctx.restore();
  }

  function drawBomb(x, y, s) {
    if (s < 3) return;
    shadow(x, y, s * 0.4);
    const cy = y - s * 0.5;
    ctx.fillStyle = "#2b2b3a";
    circle(x, cy, s * 0.5);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    circle(x - s * 0.17, cy - s * 0.17, s * 0.12);
    ctx.fillStyle = "#777788";
    ctx.fillRect(x - s * 0.12, cy - s * 0.62, s * 0.24, s * 0.16);
    ctx.strokeStyle = "#c9a86a";
    ctx.lineWidth = Math.max(1, s * 0.06);
    ctx.beginPath();
    ctx.moveTo(x, cy - s * 0.6);
    ctx.quadraticCurveTo(x + s * 0.1, cy - s * 0.9, x + s * 0.3, cy - s * 0.85);
    ctx.stroke();
    ctx.fillStyle = Math.floor(nowMs / 90) % 2 ? "#ffe14d" : "#ff6a00";
    sparkle(x + s * 0.3, cy - s * 0.85, s * (0.16 + Math.random() * 0.08), nowMs * 0.02);
    if (Math.floor(nowMs / 400) % 2) { ctx.fillStyle = "#ff3b3b"; circle(x + s * 0.18, cy + s * 0.1, s * 0.07); }
  }

  // cabecinha vista de costas (a gente vê os karts por trás!)
  function drawDriverBack(r, w, h) {
    const b = r.ch.back, R = w * 0.27, hy = -h * 1.34;
    ctx.fillStyle = r.dark;
    roundRect(-w * 0.22, -h * 1.12, w * 0.44, h * 0.5, w * 0.1);
    ctx.fill();
    const tri = (sd, col, k) => {
      ctx.fillStyle = col;
      quad(sd * R * 0.2 * k + sd * R * 0.15, hy - R * 0.8, sd * R * 0.98, hy - R * 0.25, sd * R * 0.82, hy - R * (0.6 + 0.75 * k), sd * R * 0.82, hy - R * (0.6 + 0.75 * k));
    };
    if (b.type === "cat" || b.type === "fox") {
      for (const sd of [-1, 1]) {
        tri(sd, b.c, 1);
        ctx.fillStyle = b.in;
        quad(sd * R * 0.5, hy - R * 0.8, sd * R * 0.82, hy - R * 0.55, sd * R * 0.8, hy - R * 1.25, sd * R * 0.8, hy - R * 1.25);
      }
    } else if (b.type === "bunny") {
      for (const sd of [-1, 1]) {
        ctx.fillStyle = b.c;
        ctx.beginPath(); ctx.ellipse(sd * R * 0.42, hy - R * 1.35, R * 0.26, R * 0.75, sd * 0.15, 0, 7); ctx.fill();
        ctx.fillStyle = b.in;
        ctx.beginPath(); ctx.ellipse(sd * R * 0.42, hy - R * 1.35, R * 0.13, R * 0.55, sd * 0.15, 0, 7); ctx.fill();
      }
    } else if (b.type === "round") {
      for (const sd of [-1, 1]) {
        ctx.fillStyle = b.ear;
        circle(sd * R * 0.75, hy - R * 0.72, R * 0.36);
        if (b.in) { ctx.fillStyle = b.in; circle(sd * R * 0.75, hy - R * 0.72, R * 0.18); }
      }
    } else if (b.type === "frog") {
      ctx.fillStyle = b.c;
      for (const sd of [-1, 1]) circle(sd * R * 0.5, hy - R * 0.78, R * 0.4);
    } else if (b.type === "unicorn") {
      ctx.fillStyle = "#ffd23f";
      quad(-R * 0.16, hy - R * 0.8, R * 0.16, hy - R * 0.8, 0, hy - R * 1.65, 0, hy - R * 1.65);
      for (const sd of [-1, 1]) tri(sd, b.c, 0.6);
    }
    // cabeça
    ctx.fillStyle = b.c;
    circle(0, hy, b.type === "turtle" ? R * 0.85 : R);
    if (b.type !== "girl") shadeBall(0, hy, b.type === "turtle" ? R * 0.85 : R);
    if (b.type === "girl") {
      // maria-chiquinha com lacinhos, balançando na curva
      const sw = clamp((r.steerX - r.x) * -0.5, -0.4, 0.4) + Math.sin(nowMs * 0.012) * 0.05;
      for (const sd of [-1, 1]) {
        ctx.save(); ctx.translate(sd * R * 0.72, hy - R * 0.5); ctx.rotate(-sd * 1.05 + sw);
        ctx.fillStyle = "#6e4526"; ctx.beginPath(); ctx.ellipse(0, R * 0.68, R * 0.34, R * 0.62, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255,220,170,0.28)"; ctx.beginPath(); ctx.ellipse(-sd * R * 0.1, R * 0.6, R * 0.07, R * 0.32, 0, 0, 7); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = "#7a4d2b"; circle(0, hy, R); shadeBall(0, hy, R);
      ctx.strokeStyle = "rgba(60,30,10,0.45)"; ctx.lineWidth = Math.max(1, R * 0.05);
      ctx.beginPath(); ctx.moveTo(0, hy - R); ctx.lineTo(0, hy + R * 0.7); ctx.stroke();
      for (const sd of [-1, 1]) { // lacinho
        const lx = sd * R * 0.8, ly = hy - R * 0.52; ctx.fillStyle = "#ff5d8f"; quad(lx, ly, lx - R * 0.34, ly - R * 0.26, lx - R * 0.34, ly + R * 0.22, lx, ly); quad(lx, ly, lx + R * 0.34, ly - R * 0.26, lx + R * 0.34, ly + R * 0.22, lx, ly); ctx.fillStyle = "#c9315f"; circle(lx, ly, R * 0.1);
      }
    } else if (b.type === "dog") {
      ctx.fillStyle = b.ear;
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * R * 0.92, hy + R * 0.1, R * 0.28, R * 0.6, -sd * 0.3, 0, 7); ctx.fill(); }
    } else if (b.type === "unicorn") {
      ["#ff9be0", "#a66cff", "#4db5ff"].forEach((c, k) => {
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.ellipse((k - 1) * R * 0.22, hy + R * 0.05, R * 0.2, R * 0.85, 0, 0, 7); ctx.fill();
      });
    } else if (b.type === "turtle") {
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      circle(0, hy + R * 0.2, R * 0.5);
    }
  }

  function flame(cx, cy, len, wid) {
    ctx.beginPath();
    ctx.moveTo(cx - wid, cy);
    ctx.quadraticCurveTo(cx, cy + len * 1.3, cx + wid, cy);
    ctx.closePath();
    ctx.fill();
  }

  // carroceria pronta por cor (luz em cima, sombra embaixo), carimbada em cada kart
  const bodyCache = new Map();
  function kartBody(col, dark) {
    const key = col + dark; let c = bodyCache.get(key); if (c) return c;
    c = document.createElement("canvas"); c.width = 320; c.height = 240;
    const o = ctx; ctx = c.getContext("2d"); ctx.translate(160, 220); ctx.scale(240, 240);   // 1 = largura do kart
    const H1 = 0.62, G = (y0, y1, ...cs) => { const g = ctx.createLinearGradient(0, y0, 0, y1); cs.forEach((v, i) => g.addColorStop(i / (cs.length - 1), v)); return g; };
    const lt = (cc, k) => { const v = cc[0] === "#" ? [1, 3, 5].map((i) => parseInt(cc.slice(i, i + 2), 16)) : null; return v ? "rgb(" + v.map((n) => Math.round(n + (255 - n) * k)).join(",") + ")" : cc; };
    // eixo e fundo
    ctx.fillStyle = "#2a2a36"; roundRect(-0.46, -H1 * 0.36, 0.92, H1 * 0.26, 0.05); ctx.fill();
    // laterais bojudas
    for (const d of [-1, 1]) { ctx.fillStyle = G(-H1 * 0.74, -H1 * 0.2, lt(col, 0.3), col, dark); ctx.beginPath(); ctx.ellipse(d * 0.3, -H1 * 0.44, 0.15, H1 * 0.27, 0, 0, 7); ctx.fill(); }
    // corpo
    ctx.fillStyle = G(-H1 * 0.86, -H1 * 0.18, lt(col, 0.45), col, col, dark);
    ctx.beginPath(); ctx.moveTo(-0.3, -H1 * 0.84); ctx.quadraticCurveTo(0, -H1 * 0.94, 0.3, -H1 * 0.84); ctx.quadraticCurveTo(0.43, -H1 * 0.6, 0.41, -H1 * 0.2); ctx.lineTo(-0.41, -H1 * 0.2); ctx.quadraticCurveTo(-0.43, -H1 * 0.6, -0.3, -H1 * 0.84); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.beginPath(); ctx.ellipse(-0.1, -H1 * 0.79, 0.17, H1 * 0.045, -0.06, 0, 7); ctx.fill();
    // motorzinho cromado
    ctx.fillStyle = "#33343f"; roundRect(-0.17, -H1 * 0.42, 0.34, H1 * 0.2, 0.03); ctx.fill();
    ctx.fillStyle = "#565a6c"; for (let i = 0; i < 4; i++) ctx.fillRect(-0.15, -H1 * (0.39 - i * 0.045), 0.3, H1 * 0.018);
    // aerofólio
    ctx.fillStyle = dark; for (const d of [-1, 1]) ctx.fillRect(d * 0.24 - 0.02, -H1 * 1.0, 0.04, H1 * 0.24);
    ctx.fillStyle = G(-H1 * 1.1, -H1 * 0.95, lt(col, 0.5), col, dark); roundRect(-0.45, -H1 * 1.09, 0.9, H1 * 0.14, 0.035); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fillRect(-0.06, -H1 * 1.085, 0.045, H1 * 0.13); ctx.fillRect(0.015, -H1 * 1.085, 0.045, H1 * 0.13);
    ctx.fillStyle = dark; for (const d of [-1, 1]) { roundRect(d * 0.45 - 0.025, -H1 * 1.17, 0.05, H1 * 0.27, 0.02); ctx.fill(); }
    // para-choque, lanternas e escapamentos
    ctx.fillStyle = G(-H1 * 0.27, -H1 * 0.1, "#f4f6fb", "#a9b0c4", "#6c7288"); roundRect(-0.36, -H1 * 0.26, 0.72, H1 * 0.13, 0.04); ctx.fill();
    for (const d of [-1, 1]) {
      const k = ctx.createRadialGradient(d * 0.32, -H1 * 0.5, 0, d * 0.32, -H1 * 0.5, 0.075); k.addColorStop(0, "#fff0e0"); k.addColorStop(0.35, "#ff4a3a"); k.addColorStop(1, "rgba(180,0,20,0.9)"); ctx.fillStyle = k; roundRect(d * 0.32 - 0.05, -H1 * 0.56, 0.1, H1 * 0.12, 0.03); ctx.fill();
      ctx.fillStyle = "#d5d9e6"; circle(d * 0.2, -H1 * 0.15, 0.062); ctx.fillStyle = "#1c1c24"; circle(d * 0.2, -H1 * 0.15, 0.042);
    }
    ctx.fillStyle = "#ffffff"; circle(0, -H1 * 0.62, 0.105); ctx.fillStyle = dark; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.015; ctx.strokeStyle = dark; ctx.beginPath(); ctx.arc(0, -H1 * 0.62, 0.105, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    ctx = o; if (bodyCache.size > 60) bodyCache.clear(); bodyCache.set(key, c); return c;
  }
  // sombreado redondo por cima da cabeça (dá volume)
  let headShade = null;
  function shadeBall(x, y, R) {
    if (!headShade) { headShade = document.createElement("canvas"); headShade.width = headShade.height = 96; const g = headShade.getContext("2d"), k = g.createRadialGradient(34, 30, 4, 48, 48, 48); k.addColorStop(0, "rgba(255,255,255,0.45)"); k.addColorStop(0.35, "rgba(255,255,255,0)"); k.addColorStop(0.72, "rgba(0,0,30,0)"); k.addColorStop(1, "rgba(0,0,30,0.34)"); g.fillStyle = k; g.beginPath(); g.arc(48, 48, 48, 0, 7); g.fill(); }
    ctx.drawImage(headShade, x - R, y - R, R * 2, R * 2);
  }
  function wing(w, h, r) {
    // asa-delta colorida em cima do kart
    const y = -h * 2.6, sp = w * 1.35, f = Math.sin(nowMs * 0.006) * w * 0.02, cols = ["#ff5d8f", "#ffd23f", "#ffffff", "#4db5ff", "#a66cff"];
    ctx.strokeStyle = "#4a4658"; ctx.lineWidth = Math.max(1, w * 0.025); ctx.beginPath(); ctx.moveTo(-w * 0.28, -h * 0.8); ctx.lineTo(-w * 0.1, y); ctx.moveTo(w * 0.28, -h * 0.8); ctx.lineTo(w * 0.1, y); ctx.stroke();
    for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const a = i / 5, b = (i + 1) / 5, yy = (t) => y - w * 0.3 + t * t * w * 0.3 + (t > 0.6 ? f * d : 0), lo = (t) => yy(t) + w * (0.34 - t * 0.24); ctx.fillStyle = r === player ? cols[i] : i % 2 ? r.dark : r.body; quad(d * a * sp, yy(a), d * b * sp, yy(b), d * b * sp, lo(b), d * a * sp, lo(a)); }
    ctx.fillStyle = "rgba(255,255,255,0.28)"; quad(-sp, y - w * 0.02, 0, y - w * 0.3, sp, y - w * 0.02, 0, y - w * 0.2);
  }

  function drawPilot(r, w, h, front) {
    if (front) {
      if (r.isPlayer && r.ch.back.type === "girl") { ctx.save(); ctx.translate(0, -h * 1.24); ctx.scale(w * 0.27, w * 0.27); Cofre.laraHead(ctx, ""); ctx.restore(); }
      else drawEmo(r.e, 0, -h * 0.64, w * 0.62); // virado para a câmera (festa)
    } else drawDriverBack(r, w, h);
    if (r.isPlayer && Cofre.hat) { ctx.save(); ctx.translate(0, front ? -h * 1.24 : -h * 1.34); ctx.scale(w * 0.27, w * 0.27); Cofre.drawHat(ctx, Cofre.hat, 0.1, nowMs * 0.001); ctx.restore(); }
  }
  function drawKart(x, y, w, r, lift, front) {
    if (w < 3) return;
    if (r.smallT > 0) w *= 0.55;
    const h = w * 0.62, sk = clamp(1 - lift / (w * 4), 0.35, 1);
    if (!fl) { ctx.fillStyle = "rgba(0,0,0," + 0.3 * sk + ")"; ctx.beginPath(); ctx.ellipse(x, y, w * 0.6 * sk, w * 0.12 * sk, 0, 0, 7); ctx.fill(); }

    ctx.save();
    ctx.translate(x, y - lift);
    let rot = 0;
    if (r.spinT > 0) rot = r.spinT * 0.3;
    else if (r.driftT > 25) rot = r.driftDir * 0.09 + Math.sin(nowMs * 0.04) * 0.015;
    else if (r.isPlayer) rot = clamp((r.steerX - r.x) * (r.glide ? 0.6 : 0.3), r.glide ? -0.3 : -0.14, r.glide ? 0.3 : 0.14);
    if (r.jumpH > 0 && !r.glide) rot += r.trickA;
    ctx.rotate(rot);
    const star = r.starT > 0, q = Math.floor(nowMs / 60) % 12;
    const body = star ? "hsl(" + q * 30 + ",95%,62%)" : r.body, dark = star ? "hsl(" + (q * 30 + 50) + ",90%,45%)" : r.dark;
    if (r.glide) wing(w, h, r);

    // antena com bandeirinha
    ctx.strokeStyle = "#4a4658"; ctx.lineWidth = Math.max(1, w * 0.018);
    ctx.beginPath(); ctx.moveTo(w * 0.33, -h * 0.75); ctx.lineTo(w * 0.4, -h * 1.62); ctx.stroke();
    ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(w * 0.4, -h * 1.62); const fw = Math.sin(nowMs * 0.015 + r.z * 0.001) * 0.05;
    ctx.quadraticCurveTo(w * 0.5, -h * (1.66 + fw), w * 0.62, -h * (1.52 + fw)); ctx.quadraticCurveTo(w * 0.5, -h * (1.45 + fw), w * 0.4, -h * 1.4); ctx.closePath(); ctx.fill();

    // piloto (de costas o corpo do kart cobre a parte de baixo; na festa ele vira para a câmera)
    if (!front) drawPilot(r, w, h, false);

    // pneus traseiros com relevo girando
    const tp = (r.z * 0.004) % 1;
    for (const d of [-1, 1]) {
      const tx = d * w * 0.48, tw = w * 0.25;
      ctx.fillStyle = "#1d1d25"; roundRect(tx - tw / 2, -h * 0.54, tw, h * 0.57, w * 0.075); ctx.fill();
      ctx.fillStyle = "#3a3a47"; roundRect(tx - tw * 0.36, -h * 0.53, tw * 0.72, h * 0.55, w * 0.05); ctx.fill();
      ctx.fillStyle = "#1d1d25"; for (let i = 0; i < 4; i++) { const yy = -h * 0.5 + h * 0.5 * ((i / 4 + tp / 4) % 1); ctx.fillRect(tx - tw * 0.36, yy, tw * 0.72, h * 0.045); }
      ctx.fillStyle = "rgba(255,255,255,0.14)"; roundRect(tx - tw * 0.36, -h * 0.53, tw * 0.22, h * 0.55, w * 0.03); ctx.fill();
    }
    ctx.drawImage(kartBody(body, dark), -w * 160 / 240, -w * 220 / 240, w * 320 / 240, w * 240 / 240);
    drawEmo(r.e, 0, -h * 0.5, w * 0.16);
    if (front) drawPilot(r, w, h, true);

    // fogo do turbo
    if (r.boostT > 0) {
      ctx.globalCompositeOperation = "lighter";
      for (const sd of [-1, 1]) {
        const len = h * (0.45 + Math.random() * 0.35);
        ctx.fillStyle = "rgba(255,90,20,0.8)"; flame(sd * w * 0.2, -h * 0.14, len, w * 0.09);
        ctx.fillStyle = "rgba(255,200,70,0.95)"; flame(sd * w * 0.2, -h * 0.14, len * 0.62, w * 0.055);
        ctx.fillStyle = "#ffffff"; flame(sd * w * 0.2, -h * 0.14, len * 0.3, w * 0.03);
      }
      ctx.globalCompositeOperation = "source-over";
    }
    // faíscas do mini-turbo
    if (r.driftLvl > 0) {
      ctx.fillStyle = DRIFT_COLORS[r.driftLvl]; ctx.globalCompositeOperation = "lighter";
      for (const sd of [-1, 1]) {
        ctx.globalAlpha = 0.45; circle(sd * w * 0.5, -h * 0.06, w * 0.14); ctx.globalAlpha = 1;
        for (let i = 0; i < 4; i++) sparkle(sd * w * (0.44 + Math.random() * 0.2), -Math.random() * h * 0.24, w * (0.04 + Math.random() * 0.05), Math.random() * 3);
      }
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.restore();

    if (r.magT > 0 && (r.magT > 100 || Math.floor(nowMs / 120) % 2)) { ctx.strokeStyle = "rgba(255,120,150,0.8)"; ctx.lineWidth = Math.max(2, w * 0.03); for (let i = 0; i < 2; i++) { ctx.globalAlpha = 1 - ((nowMs * 0.0016 + i / 2) % 1); ctx.beginPath(); ctx.ellipse(x, y - lift - h * 0.5, w * (0.6 + ((nowMs * 0.0016 + i / 2) % 1) * 0.7), w * (0.5 + ((nowMs * 0.0016 + i / 2) % 1) * 0.5), 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; drawEmo("🧲", x, y - lift - h * 1.9, w * 0.32); }
    if (r.spinT > 0) drawEmo("💫", x, y - lift - h * 1.3, w * 0.42);
    if (star) {
      const k = (nowMs % 500) / 500;
      ctx.fillStyle = "#fff6b0"; for (let i = 0; i < 5; i++) { const a = nowMs * 0.004 + i * 1.256; sparkle(x + Math.cos(a) * w * 0.72, y - lift - h * 0.8 + Math.sin(a) * h * 0.9, w * (0.07 + 0.05 * Math.abs(Math.sin(k * 3 + i))), a); }
    }
  }

  /* ---------------- Fundo: céu, serras e morros feitos uma vez por pista ---------------- */
  let BG = null;
  function layer(w, h, fn) { const c = document.createElement("canvas"), k = Math.min(dpr, 1.5); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const o = ctx; ctx = c.getContext("2d"); ctx.scale(k, k); try { fn(); } finally { ctx = o; } return c; }
  const vary = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  function buildBG() {
    const th = T.th, u = Math.min(W, H), fog = LUT.fog, F = "rgb(" + fog.join(",") + ")", SW = Math.ceil(Math.max(W * 1.35, 520));
    const rgb = (c, k, a) => { const v = hx(c); return "rgba(" + v.map((x) => Math.round(clamp(k > 0 ? x + (255 - x) * k : x * (1 + k), 0, 255))).join(",") + "," + (a == null ? 1 : a) + ")"; };
    // céu
    const sky = layer(W + 120, HOR + 40, () => {
      ctx.translate(60, 30);
      const g = ctx.createLinearGradient(0, -30, 0, HOR); g.addColorStop(0, rgb(th.sky[0], -0.12)); g.addColorStop(0.5, mixc(hx(th.sky[0]), hx(th.sky[1]), 0.45)); g.addColorStop(1, th.sky[1]);
      ctx.fillStyle = g; ctx.fillRect(-60, -30, W + 120, HOR + 70);
      if (th.stars) {
        ctx.globalCompositeOperation = "lighter";
        const cs = ["rgba(150,60,220,", "rgba(60,90,230,", "rgba(230,70,160,", "rgba(40,170,200,"];
        for (let i = 0; i < 9; i++) { const x = vary(i * 3) * W, y = vary(i * 7) * HOR * 0.9, r = u * (0.22 + vary(i) * 0.3), n = ctx.createRadialGradient(x, y, 0, x, y, r); n.addColorStop(0, cs[i % 4] + "0.24)"); n.addColorStop(1, cs[i % 4] + "0)"); ctx.fillStyle = n; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
        ctx.globalCompositeOperation = "source-over";
      }
      if (th.sun) {
        const x = W * 0.8, y = HOR * 0.3, k = ctx.createRadialGradient(x, y, 0, x, y, u * 0.55); k.addColorStop(0, "rgba(255,250,205,0.95)"); k.addColorStop(0.14, "rgba(255,245,190,0.6)"); k.addColorStop(1, "rgba(255,240,190,0)");
        ctx.fillStyle = k; ctx.fillRect(-60, -30, W + 120, HOR + 70);
        ctx.fillStyle = "rgba(255,252,225,0.1)"; for (let i = 0; i < 14; i++) { const a = i * 0.449 + 0.2; quad(x, y, x + Math.cos(a) * W * 1.3, y + Math.sin(a) * W * 1.3, x + Math.cos(a + 0.13) * W * 1.3, y + Math.sin(a + 0.13) * W * 1.3, x, y); }
        ctx.fillStyle = "#fffdf0"; circle(x, y, u * 0.062);
      }
      if (th.moon) { drawPlanet("moon", W * 0.8, HOR * 0.3, u * 0.075); drawPlanet("saturn", W * 0.2, HOR * 0.28, u * 0.05); }
      if (th.planet) { const x = W * 0.24, y = HOR * 0.42, R = u * (th.planetR || 0.12), k = ctx.createRadialGradient(x, y, R * 0.9, x, y, R * 1.7); k.addColorStop(0, "rgba(170,210,255,0.45)"); k.addColorStop(1, "rgba(170,210,255,0)"); ctx.fillStyle = k; circle(x, y, R * 1.7); drawPlanet(th.planet, x, y, R); }
      if (T.song === 0 && !T.space) { ctx.lineWidth = u * 0.016; ["#ff7a7a", "#ffb45e", "#ffe777", "#8fe58f", "#7cc4ff", "#c09aff"].forEach((c, k) => { ctx.strokeStyle = c; ctx.globalAlpha = 0.38; ctx.beginPath(); ctx.arc(W * 0.3, HOR * 1.02, u * (0.5 - k * 0.016), Math.PI, Math.PI * 2); ctx.stroke(); }); ctx.globalAlpha = 1; }
      const mist = ctx.createLinearGradient(0, HOR * 0.55, 0, HOR); mist.addColorStop(0, "rgba(" + fog.join(",") + ",0)"); mist.addColorStop(1, "rgba(" + fog.join(",") + ",0.75)"); ctx.fillStyle = mist; ctx.fillRect(-60, HOR * 0.55, W + 120, HOR * 0.45 + 10);
    });
    // faixa que emenda nas pontas
    const wave = (x, seed, n) => { let v = 0, t = 0; for (let k = 1; k <= n; k++) { const a = 1 / k; v += a * Math.sin((x / SW) * Math.PI * 2 * (k + (seed % 2) + 1) + vary(seed + k * 3) * 6.28); t += a; } return v / t; };
    const Lh = H * 0.24;
    const strip = (col, amp, seed, near) => layer(SW, Lh, () => {
      const y0 = Lh - 2, pk = th.peaks && !near;
      const g = ctx.createLinearGradient(0, y0 - amp * 2, 0, y0); g.addColorStop(0, rgb(col, near ? 0.12 : 0.05)); g.addColorStop(0.55, col); g.addColorStop(1, mixc(hx(col), fog, near ? 0.3 : 0.62));
      if (th.peaks) {
        const n = near ? 9 : 6, P = []; for (let i = 0; i < n; i++) P.push([(i + 0.5 + (vary(i + seed) - 0.5) * 0.5) * SW / n, amp * (1.05 + vary(i * 3 + seed) * 0.95), SW / n * (0.75 + vary(i * 5 + seed) * 0.35)]);
        for (const [x, h, w] of P) for (const o of [-SW, 0, SW]) {
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x + o - w, y0 + 2); ctx.lineTo(x + o, y0 - h); ctx.lineTo(x + o + w, y0 + 2); ctx.fill();
          ctx.fillStyle = "rgba(0,0,20,0.2)"; ctx.beginPath(); ctx.moveTo(x + o, y0 - h); ctx.lineTo(x + o + w, y0 + 2); ctx.lineTo(x + o + w * 0.12, y0 + 2); ctx.lineTo(x + o - w * 0.06, y0 - h * 0.45); ctx.fill();
          if (pk) { ctx.fillStyle = "rgba(255,255,255," + (T.dino ? 0 : 0.5) + ")"; ctx.beginPath(); ctx.moveTo(x + o, y0 - h); ctx.lineTo(x + o + w * 0.2, y0 - h * 0.8); ctx.lineTo(x + o + w * 0.07, y0 - h * 0.84); ctx.lineTo(x + o - w * 0.03, y0 - h * 0.74); ctx.lineTo(x + o - w * 0.2, y0 - h * 0.8); ctx.fill(); }
        }
      } else {
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, Lh); for (let x = 0; x <= SW; x += 6) ctx.lineTo(x, y0 - amp * (1.05 + wave(x, seed, 3) * 0.85)); ctx.lineTo(SW, Lh); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.13)"; ctx.beginPath(); ctx.moveTo(0, Lh); for (let x = 0; x <= SW; x += 6) ctx.lineTo(x, y0 - amp * (0.72 + wave(x + SW * 0.04, seed + 5, 3) * 0.6)); ctx.lineTo(SW, Lh); ctx.fill();
        if (near && !th.sea) for (let i = 0; i < 46; i++) { const x = (i / 46) * SW, y = y0 - amp * (1.0 + wave(x, seed, 3) * 0.85) + 3, e = T.th.decor[(i * 7) % T.th.decor.length], z = H * (0.018 + vary(i) * 0.016); if (vary(i * 9) < 0.75) { ctx.globalAlpha = 0.8; if (!Cenario.deco(ctx, e, x, y + 2, z * 1.6)) circle(x, y, z * 0.4); ctx.globalAlpha = 1; } }
      }
      const m = ctx.createLinearGradient(0, y0 - amp * 0.9, 0, y0); m.addColorStop(0, "rgba(" + fog.join(",") + ",0)"); m.addColorStop(1, "rgba(" + fog.join(",") + "," + (near ? 0.35 : 0.7) + ")"); ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = m; ctx.fillRect(0, y0 - amp, SW, amp + 3); ctx.globalCompositeOperation = "source-over";
    });
    // nuvem fofa com sombra por baixo
    const cl = [0, 1, 2].map((q) => layer(220, 120, () => {
      const B = []; for (let i = 0; i < 8; i++) B.push([38 + i * 20, 78 - Math.sin((i / 7) * Math.PI) * 30 + vary(i + q * 9) * 12, 17 + Math.sin((i / 7) * Math.PI) * 16 + vary(i * 3 + q) * 6]);
      ctx.fillStyle = mixc(hx(th.cloud || "#ffffff"), hx(th.sky[0]), 0.28); for (const [x, y, r] of B) circle(x, y + 6, r); ctx.fillStyle = th.cloud || "#ffffff"; for (const [x, y, r] of B) circle(x, y - 1, r * 0.96); ctx.fillStyle = "rgba(255,255,255,0.7)"; for (const [x, y, r] of B) circle(x - r * 0.2, y - r * 0.3, r * 0.5);
    }));
    BG = { sky, far: strip(th.far, H * 0.058, 3, false), near: strip(th.near, H * (th.sea ? 0.018 : 0.036), 8, true), SW, Lh, cl, fog: F };
    bgKey = trackIdx + "|" + W + "|" + H;
  }
  function strip2(img, par, y) { const o = (((hillOff * par) % BG.SW) + BG.SW) % BG.SW; for (let x = o - BG.SW * 2; x < W + 60; x += BG.SW) if (x + BG.SW > -60) ctx.drawImage(img, x, y, BG.SW + 0.6, BG.Lh); }

  function drawBackground() {
    const th = T.th, u = Math.min(W, H);
    if (bgKey !== trackIdx + "|" + W + "|" + H) buildBG();
    ctx.drawImage(BG.sky, -60, -30, W + 120, HOR + 40);
    if (th.stars) {
      ctx.fillStyle = "#ffffff";
      for (const s of stars) { ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(nowMs * 0.002 + s.ph)); ctx.fillRect(s.x * W, s.y * HOR, s.s, s.s); if (s.s > 2.1) { ctx.fillRect(s.x * W - 4, s.y * HOR + 0.8, 10, 0.8); ctx.fillRect(s.x * W + 0.8, s.y * HOR - 4, 0.8, 10); } }
      ctx.globalAlpha = 1;
    }
    if (th.cloud) clouds.forEach((c, i) => { const w = c.s * u * 0.36; ctx.globalAlpha = 0.93; ctx.drawImage(BG.cl[i % 3], c.x * (W + w) - w * 0.8 + hillOff * 0.04 % W, c.y * HOR - w * 0.27, w, w * 0.545); ctx.globalAlpha = 1; });
    if (rainT > 0) { // céu dourado na chuva de moedas
      const a = Math.min(1, rainT / 60, (520 - rainT) / 40); const g = ctx.createLinearGradient(0, 0, 0, HOR); g.addColorStop(0, "rgba(255,180,20," + 0.55 * a + ")"); g.addColorStop(1, "rgba(255,240,150," + 0.35 * a + ")"); ctx.fillStyle = g; ctx.fillRect(-60, -60, W + 120, HOR + 70);
      for (let i = 0; i < 12; i++) { const k = (nowMs * 0.0006 + vary(i)) % 1; ctx.globalAlpha = a; Cofre.drawCoin(ctx, vary(i * 5) * W, k * HOR * 1.05 - 10, u * (0.012 + vary(i * 3) * 0.013), nowMs * 0.001 + i); } ctx.globalAlpha = 1;
    }
    strip2(BG.far, 0.2, HOR - BG.Lh + 3);
    if (th.volcano) {
      const vx = W * 0.7, vw = W * 0.2, vh = H * 0.13, g = ctx.createLinearGradient(vx - vw, 0, vx + vw, 0); g.addColorStop(0, "#8f6250"); g.addColorStop(0.55, "#6b4a3a"); g.addColorStop(1, "#452c26");
      ctx.fillStyle = g; quad(vx - vw, HOR + 2, vx - vw * 0.22, HOR - vh, vx + vw * 0.22, HOR - vh, vx + vw, HOR + 2);
      ctx.fillStyle = "#ff6a00"; ctx.beginPath(); ctx.moveTo(vx - vw * 0.22, HOR - vh); ctx.lineTo(vx + vw * 0.22, HOR - vh); ctx.lineTo(vx + vw * 0.16, HOR - vh * 0.8); ctx.lineTo(vx + vw * 0.08, HOR - vh * 0.45); ctx.lineTo(vx, HOR - vh * 0.75); ctx.lineTo(vx - vw * 0.1, HOR - vh * 0.6); ctx.fill();
      ctx.fillStyle = "rgba(255,190,60," + (0.35 + 0.2 * Math.sin(nowMs * 0.004)) + ")"; circle(vx, HOR - vh, vw * 0.3);
      ctx.fillStyle = "rgba(120,120,130,0.5)";
      for (let i = 0; i < 4; i++) { const k = ((nowMs * 0.00015 + i / 4) % 1), ps = Math.min(vw, H * 0.5); puff(vx + Math.sin(k * 6 + i) * ps * 0.2, HOR - vh - k * H * 0.2, ps * (0.06 + k * 0.08)); }
    }
    if (th.sea) {
      const g = ctx.createLinearGradient(0, HOR - H * 0.03, 0, HOR); g.addColorStop(0, th.sea); g.addColorStop(1, "#9be4f4"); ctx.fillStyle = g; ctx.fillRect(-60, HOR - H * 0.03, W + 120, H * 0.03 + 3);
      ctx.fillStyle = "rgba(255,255,255,0.65)"; for (let i = 0; i < 16; i++) { const y = HOR - H * 0.028 + vary(i) * H * 0.026; ctx.fillRect(((vary(i * 3) * W + nowMs * 0.006 * (1 + vary(i))) % (W + 40)) - 20, y, W * 0.05 * Math.abs(Math.sin(nowMs * 0.001 + i)), 1.4); }
    }
    if (T.dino && !(dino && (dino.mode === "chase" || dino.mode === "eat" || dino.mode === "morto"))) {
      // o T-Rex gigante passeando atrás dos morros
      const rs = H * 0.26, k = ((nowMs + rexBgShift) * 0.000025) % 1.4 - 0.2;
      const step = Math.abs(Math.sin(nowMs * 0.004)) * rs * 0.03;
      drawRexSide(k * W, HOR + rs * 0.08 - step, rs, nowMs * 0.004, 1, 0.9);
    }
    strip2(BG.near, 0.45, HOR - BG.Lh + 4);
    ctx.fillStyle = LUT.grass[0][FOGN - 1];
    ctx.fillRect(-60, HOR, W + 120, H - HOR + 60);
  }

  function drawSpeedLines() {
    if (!player || state !== "race") return;
    const u = Math.min(W, H);
    if (player.draftT > 8) { // vento passando enquanto ela cola no rival
      const k = Math.min(1, player.draftT / 55); ctx.strokeStyle = "rgba(210,245,255," + 0.75 * k + ")"; ctx.lineCap = "round";
      for (let i = 0; i < 9; i++) { const sd = i % 2 ? 1 : -1, z = (nowMs * 0.0024 + vary(i)) % 1, x = W / 2 + sd * u * (0.1 + z * 0.24), y = HOR + (H - HOR) * (0.12 + z * 0.75); ctx.lineWidth = 1 + z * 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sd * u * 0.03, y + u * 0.13 * z); ctx.stroke(); }
      ctx.lineCap = "butt"; ctx.strokeStyle = "rgba(200,244,255,0.75)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(plX, plY - u * 0.09, u * 0.17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
    }
    if (player.boostT <= 0 && player.starT <= 0) return;
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, r1 = u * (0.45 + Math.random() * 0.2), r2 = r1 + u * (0.1 + Math.random() * 0.25);
      ctx.lineWidth = 2 + Math.random() * 3;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * r1, H * 0.5 + Math.sin(a) * r1);
      ctx.lineTo(W / 2 + Math.cos(a) * r2, H * 0.5 + Math.sin(a) * r2);
      ctx.stroke();
    }
  }

  /* ---------------- Placar na tela (HUD) ---------------------------- */
  function outlined(text, x, y, size, fill, stroke, align) {
    ctx.font = "bold " + Math.round(size) + "px " + FONT;
    ctx.textAlign = align || "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = size * 0.16;
    ctx.strokeStyle = stroke || "rgba(0,0,0,0.55)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill || "#fff";
    ctx.fillText(text, x, y);
  }
  function pill(x, y, w, h) {
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    roundRect(x, y, w, h, h / 2);
    ctx.fill();
  }

  let speedoV = 0;
  function drawHUD() {
    if (!(state === "race" || state === "count" || state === "finish" || state === "pause")) return;
    const u = Math.min(W, H), fs = clamp(u * 0.05, 15, 28);
    // volta
    const lapTxt = "VOLTA " + Math.min(player.lap, LAPS) + "/" + LAPS;
    ctx.font = "bold " + Math.round(fs) + "px " + FONT;
    const lw = ctx.measureText(lapTxt).width + fs * 1.3;
    pill(12, 12, lw, fs * 1.7);
    outlined(lapTxt, 12 + lw / 2, 12 + fs * 0.88, fs);
    // moedas
    const cy = 12 + fs * 2.1;
    pill(12, cy, fs * 4.4, fs * 1.7);
    drawCoin(12 + fs * 1.0, cy + fs * 1.44, fs * (1.25 + Math.max(0, coinPop) * 0.05), 0);
    outlined(String(player.got), 12 + fs * 1.85, cy + fs * 0.88, fs * (1.1 + Math.max(0, coinPop) * 0.02), "#ffe14d", null, "left");

    // fila de posições com as carinhas
    const order = racers.slice().sort((a, b) => a.rank - b.rank);
    const btn = clamp(u * 0.24, 84, 124), yStart = cy + fs * 2.3;
    const sp = clamp(Math.min(H * 0.058, (H - btn - 40 - yStart) / NR), 16, 46), rr = sp * 0.42, x0 = 12 + rr;
    let y0 = yStart + rr;
    for (const r of order) {
      const me = r === player;
      ctx.fillStyle = me ? "#ffe14d" : "rgba(255,255,255,0.85)";
      circle(x0, y0, me ? rr * 1.15 : rr);
      ctx.fillStyle = r.body;
      circle(x0, y0, (me ? rr * 1.15 : rr) * 0.8);
      drawEmo(r.e, x0, y0 + rr * 0.75, rr * 1.5);
      y0 += sp;
    }

    // posição grande
    if (state !== "count") {
      const p = player.rank, size = u * 0.15 * (1 + Math.max(0, posPop) * 0.02);
      const col = p === 1 ? "#ffd23f" : p === 2 ? "#e4ebf2" : p === 3 ? "#f0a35e" : "#8fd3ff";
      outlined(p + "º", W - 16, H - size * 0.62 - 10, size, col, "#2b1d4a", "right");
    }

    // velocímetro (canto direito, acima da posição)
    {
      const kmh = Math.max(0, player.speed * 2);
      speedoV += (kmh - speedoV) * 0.25;
      const R = clamp(u * 0.11, 40, 78);
      const cxS = W - 16 - R * 1.1;
      const cyS = H - u * 0.15 * 1.6 - 14 - R * 1.12;
      const MAX = 200, a0 = Math.PI * 0.75, sw = Math.PI * 1.5;
      ctx.save();
      ctx.fillStyle = "rgba(20,14,40,0.55)";
      circle(cxS, cyS, R * 1.12);
      // faixa colorida: verde → amarelo → vermelho
      const cols = ["#4cd964", "#4cd964", "#a8e04a", "#ffd23f", "#ff9f40", "#ff5d5d"];
      ctx.lineWidth = R * 0.14;
      ctx.lineCap = "butt";
      for (let i = 0; i < cols.length; i++) {
        ctx.strokeStyle = cols[i];
        ctx.beginPath();
        ctx.arc(cxS, cyS, R * 0.92, a0 + (sw * i) / cols.length, a0 + (sw * (i + 1)) / cols.length);
        ctx.stroke();
      }
      // risquinhos a cada 20 km/h
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1.5, R * 0.035);
      for (let v = 0; v <= MAX; v += 20) {
        const a = a0 + (v / MAX) * sw, big = v % 40 === 0;
        ctx.beginPath();
        ctx.moveTo(cxS + Math.cos(a) * R * (big ? 0.62 : 0.7), cyS + Math.sin(a) * R * (big ? 0.62 : 0.7));
        ctx.lineTo(cxS + Math.cos(a) * R * 0.8, cyS + Math.sin(a) * R * 0.8);
        ctx.stroke();
      }
      // ponteiro
      const an = a0 + (clamp(speedoV, 0, MAX) / MAX) * sw;
      ctx.strokeStyle = player.boostT > 0 || player.starT > 0 ? "#ffd23f" : "#ff3b5c";
      ctx.lineWidth = Math.max(3, R * 0.07);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cxS - Math.cos(an) * R * 0.12, cyS - Math.sin(an) * R * 0.12);
      ctx.lineTo(cxS + Math.cos(an) * R * 0.78, cyS + Math.sin(an) * R * 0.78);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      circle(cxS, cyS, R * 0.1);
      ctx.restore();
      outlined(String(Math.round(speedoV)), cxS, cyS + R * 0.52, R * 0.36, player.boostT > 0 ? "#ffd23f" : "#ffffff");
      outlined("km/h", cxS, cyS + R * 0.82, R * 0.2, "#d8e8ff");
    }

    // contagem regressiva com semáforo
    if (state === "count") {
      const n = Math.ceil(countT);
      const lw2 = u * 0.36, lh = lw2 * 0.36, lx = W / 2 - lw2 / 2, ly = H * 0.12;
      ctx.fillStyle = "#2b2b3a";
      roundRect(lx, ly, lw2, lh, lh * 0.3);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const on = 3 - n >= i;
        ctx.fillStyle = on ? "#ff3b3b" : "#55556a";
        circle(lx + lw2 * (0.2 + i * 0.3), ly + lh / 2, lh * 0.33);
      }
      const p = 1 + (countT % 1) * 0.5;
      outlined(String(n), W / 2, H * 0.33, H * 0.14 * p, "#fff", "#d63b6e");
      outlined(raceLabel, W / 2, H * 0.45, clamp(u * 0.055, 15, 30));
      if (n <= 2) outlined("Toque na tela: largada turbo! 🚀", W / 2, H * 0.505, clamp(u * 0.042, 13, 22), "#ffe14d");
      drawMissions(u);
      if (T.dino) outlined("🦖 Vem aí o dino " + DINOC[rexIx].n + "!", W / 2, H * 0.565, clamp(u * 0.04, 12, 22), "#ffffff");
    }

    // dinossauro vindo atrás da Lara
    if (dino && state === "race" && dino.mode === "chase" && dino.target === player && player.eatenT <= 0) {
      const g = player.z - dino.z;
      if (g > 0 && g < 4500) {
        const k = 1 - g / 4500;
        const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
        vg.addColorStop(0, "rgba(255,40,40,0)");
        vg.addColorStop(1, "rgba(255,40,40," + (0.5 * k * (0.75 + 0.25 * Math.sin(nowMs * 0.015))) + ")");
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);
        const cy = H * (W > H ? 0.3 : 0.45);
        if (!(dino.introT > 0)) outlined("CORRE!", W / 2, cy, clamp(u * 0.08, 22, 44) * (1 + Math.sin(nowMs * 0.02) * 0.06), "#ffffff", "#d6362a");
      }
    }
    if (dino && dino.introT > 0 && state === "race") drawRexIntro(u);
    if (belly) drawChomp(u);
    if (killT > 0 && state === "race") drawDinoStrip(H * (W > H ? 0.42 : 0.375), u, clamp(killT / 25, 0, 1));

    // mensagens grandes
    if (msgT > 0 && msgText) {
      const age = msgMax - msgT;
      const sc = age < 8 ? 0.5 + age / 16 : 1;
      ctx.globalAlpha = clamp(msgT / 15, 0, 1);
      let ms = clamp(u * 0.1, 26, 64);
      ctx.font = "bold " + Math.round(ms) + "px " + FONT;
      const mw = ctx.measureText(msgText).width;
      if (mw > W * 0.9) ms *= (W * 0.9) / mw;
      outlined(msgText, W / 2, H * 0.3, ms * sc, msgColor, "#2b1d4a");
      ctx.globalAlpha = 1;
    }
  }

  /* ---------------- Missões: três estrelas por pista ---------------- */
  const MIS = { atalho: ["🤫", "Ache o atalho secreto", 1], voo: ["🪂", "Pegue 30 moedas voando", 30], vacuo: ["💨", "Use o vácuo 2 vezes", 2], turbo: ["⚡", "Faça 6 mini-turbos", 6], manobra: ["✨", "Faça 5 manobras no ar", 5], limpa: ["😎", "Bata no máximo 2 vezes", 0], ovos: ["🥚", "Pegue 5 ovos dourados", 5] };
  const coinGoal = () => (T.rich ? 1.3 : 1) * [250, 330, 400][CCS.indexOf(CC)] | 0;
  const misOk = () => (T.mis === "limpa" ? mis.hits <= 2 : mis[T.mis] >= MIS[T.mis][2]);
  const misRows = () => [["🏅", "Suba no pódio", player.finished && player.place <= 3], ["🪙", "Pegue " + coinGoal() + " moedas", player.got >= coinGoal()], [MIS[T.mis][0], MIS[T.mis][1], misOk()]];
  function drawMissions(u) {
    const bw = Math.min(W * 0.84, 380), rh = clamp(u * 0.075, 26, 38), x = W / 2 - bw / 2, y = H * (W > H ? 0.62 : 0.6), had = save.stars[trackIdx] | 0;
    ctx.fillStyle = "rgba(43,29,74,0.78)"; roundRect(x, y, bw, rh * 3 + 16, 18); ctx.fill();
    misRows().forEach((m, i) => {
      const yy = y + 8 + rh * (i + 0.5); ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.font = Math.round(rh * 0.56) + "px " + FONT; ctx.fillStyle = "#fff"; ctx.fillText(m[0], x + 14, yy);
      ctx.font = "bold " + Math.round(fitFont(m[1], rh * 0.5, bw - rh * 2.6)) + "px " + FONT; ctx.fillText(m[1], x + 14 + rh * 0.95, yy);
      Cofre.star(ctx, x + bw - rh * 0.7, yy, rh * 0.34, rh * 0.15); ctx.fillStyle = had & (1 << i) ? "#ffd23f" : "rgba(255,255,255,0.25)"; ctx.fill();
    });
  }

  // NHAC! A boca do dinossauro fecha na tela toda e a Lara cai na barriga
  function drawChomp(u) {
    const c = clamp(belly.p / 22, 0, 1), S = Math.max(W * 1.1, H * 0.75);
    drawRex(W / 2, H * 0.42 - S * 0.18 * (1 - c), S, 1 - c, nowMs * 0.06);
    outlined("NHAC!", W / 2, H * 0.2, clamp(u * 0.16, 40, 100) * (0.7 + 0.3 * c), "#ffe14d", "#2b1d4a");
  }

  // carinha de dino da coleção; apagada = ainda falta
  function dinoIcon(x, y, s, i, on, now) {
    const C = DINOC[i].c; ctx.save(); ctx.translate(x, y); if (now) ctx.scale(1 + Math.sin(nowMs * 0.012) * 0.1, 1 + Math.sin(nowMs * 0.012) * 0.1);
    if (!on && !now) ctx.globalAlpha *= 0.35;
    ctx.fillStyle = on || now ? C.d : "#8a84a0"; for (let k = -1; k <= 1; k++) ctx.fillRect(k * s * 0.28 - s * 0.09, -s * 0.6, s * 0.18, s * 0.2);
    ctx.fillStyle = on || now ? C.f : "#a7a2ba"; roundRect(-s * 0.48, -s * 0.46, s * 0.96, s * 0.9, s * 0.16); ctx.fill();
    ctx.fillStyle = on || now ? C.t : "#bdb9cc"; roundRect(-s * 0.42, -s * 0.42, s * 0.84, s * 0.18, s * 0.08); ctx.fill();
    ctx.fillStyle = "#fffdf0"; for (let k = -2; k <= 2; k++) ctx.fillRect(k * s * 0.17 - s * 0.05, s * 0.22, s * 0.1, s * 0.13);
    if (on) { ctx.strokeStyle = "#1a1026"; ctx.lineWidth = Math.max(1.5, s * 0.08); for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * s * 0.22 - s * 0.09, -s * 0.15); ctx.lineTo(d * s * 0.22 + s * 0.09, s * 0.05); ctx.moveTo(d * s * 0.22 + s * 0.09, -s * 0.15); ctx.lineTo(d * s * 0.22 - s * 0.09, s * 0.05); ctx.stroke(); } }
    else { ctx.fillStyle = "#1a1026"; for (const d of [-1, 1]) ctx.fillRect(d * s * 0.22 - s * 0.06, -s * 0.14, s * 0.12, s * 0.17); }
    ctx.restore();
  }
  function drawDinoStrip(y, u, al) {
    const n = DINOC.length, gap = Math.min(W * 0.105, 52), s = gap * 0.78, x0 = W / 2 - ((n - 1) * gap) / 2;
    ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = "rgba(43,29,74,0.72)"; roundRect(x0 - gap * 0.7, y - gap * 0.62, gap * (n + 0.4), gap * 1.2, gap * 0.4); ctx.fill();
    for (let i = 0; i < n; i++) dinoIcon(x0 + i * gap, y + s * 0.06, s, i, !!(save.dinos & (1 << i)), !!belly && i === rexIx);
    ctx.restore();
  }

  // o canhãozinho de estrelas: cano para +x, empunhadura na mão dela
  function drawBlaster(u, kick, glow) {
    ctx.save(); ctx.translate(-kick * u * 0.035, 0);
    const G = (y0, y1, a, b) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    ctx.strokeStyle = "#2b1d4a"; ctx.lineWidth = u * 0.012; ctx.lineJoin = "round";
    ctx.fillStyle = "#5a3aa8"; roundRect(-u * 0.035, 0, u * 0.06, u * 0.11, u * 0.02); ctx.fill(); ctx.stroke();
    ctx.fillStyle = G(-u * 0.07, u * 0.05, "#c08bff", "#6a35c9"); roundRect(-u * 0.12, -u * 0.07, u * 0.25, u * 0.115, u * 0.045); ctx.fill(); ctx.stroke();
    ctx.fillStyle = G(-u * 0.05, u * 0.03, "#fff0a0", "#f0a800"); roundRect(u * 0.1, -u * 0.048, u * 0.13, u * 0.07, u * 0.016); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ff5d8f"; roundRect(u * 0.215, -u * 0.066, u * 0.05, u * 0.106, u * 0.02); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 3; i++) { ctx.fillStyle = Math.floor(nowMs / 90 + i) % 3 === 0 || glow ? "#d8ffe0" : "#4be07a"; circle(-u * 0.07 + i * u * 0.06, -u * 0.014, u * 0.018); }
    if (kick > 0.4) { ctx.fillStyle = "#fff6c0"; sparkle(u * 0.31, -u * 0.012, u * 0.1 * kick, nowMs * 0.02); }
    ctx.restore();
  }

  function drawBelly() {
    const b = belly, k = bellyGeo(), u = k.u, t = b.t, R = REX, dmg = 1 - b.hp / b.max, br = Math.sin(t * 0.065) * 0.02 + b.hit * 0.03, M = Math.max(W, H);
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    // paredes da barriga, da cor do dinossauro, respirando
    ctx.fillStyle = R.d; ctx.fillRect(-30, -30, W + 60, H + 60);
    for (let i = 6; i >= 0; i--) {
      const q = 0.2 + i * 0.145, y = H * 0.4, rx = Math.max(W * 0.5, u * 0.5) * q * 1.75 * (1 + br * (i % 2 ? 1 : -1)), ry = H * 0.5 * q * 1.6 * (1 + br);
      ctx.fillStyle = i === 0 ? R.belly : i === 2 ? R.t : i % 2 ? R.s : R.f; ctx.beginPath();
      for (let a = 0; a <= 40; a++) { const an = (a / 40) * Math.PI * 2, w = 1 + Math.sin(an * 5 + i * 1.7 + t * 0.03) * 0.045; ctx[a ? "lineTo" : "moveTo"](W / 2 + Math.cos(an) * rx * w, y + Math.sin(an) * ry * w); }
      ctx.fill();
    }
    const pk = ctx.createRadialGradient(W / 2, H * 0.38, 0, W / 2, H * 0.42, M * 0.62); pk.addColorStop(0, "rgba(255,255,240,0.5)"); pk.addColorStop(0.3, "rgba(255,255,220,0.12)"); pk.addColorStop(0.65, "rgba(20,0,40,0.1)"); pk.addColorStop(1, "rgba(20,0,40,0.6)");
    ctx.fillStyle = pk; ctx.fillRect(-30, -30, W + 60, H + 60);
    // ponto fraco: um galo que incha e racha a cada tiro
    {
      const r = u * (0.115 + dmg * 0.05) * (1 + b.hit * 0.22 + Math.sin(t * 0.13) * 0.04);
      ctx.save(); ctx.translate(k.tx, k.ty);
      ctx.fillStyle = "rgba(255,240,150,0.28)"; circle(0, 0, r * 1.5); ctx.fillStyle = "rgba(60,0,30,0.35)"; circle(0, r * 0.12, r * 1.12);
      const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.1); g.addColorStop(0, "#ffe0d8"); g.addColorStop(0.4, b.hit > 0.5 ? "#ffffff" : "#ff6b7d"); g.addColorStop(1, "#b0142f"); ctx.fillStyle = g; circle(0, 0, r);
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.arc(0, 0, r * 0.66, 0, 7); ctx.stroke(); Cofre.star(ctx, 0, 0, r * 0.38, r * 0.17); ctx.fillStyle = "#ffe14d"; ctx.fill();
      ctx.strokeStyle = "#fffbd0"; ctx.lineCap = "round"; const nc = Math.floor(dmg * 9.9);
      for (let i = 0; i < nc; i++) { const a = i * 2.4 + 0.5, l = r * (1.2 + vary(i) * 1.6 * (0.4 + dmg)); ctx.lineWidth = u * 0.012 * (0.6 + dmg); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a + 0.18) * (r + l * 0.45), Math.sin(a + 0.18) * (r + l * 0.45)); ctx.lineTo(Math.cos(a - 0.05) * (r + l), Math.sin(a - 0.05) * (r + l)); ctx.stroke(); }
      ctx.restore();
    }
    // coisas que ele já engoliu, boiando no suco da barriga
    const ay = H * 0.83, wave = (x, o) => ay + Math.sin(x * 0.018 + t * 0.05 + o) * u * 0.012;
    [["🦴", 0.12, 0.11], ["👟", 0.88, 0.1], ["🐟", 0.3, 0.085], ["🍌", 0.76, 0.08]].forEach(([e, x, z], i) => { ctx.save(); ctx.translate(W * x, wave(W * x, 0) + u * 0.02); ctx.rotate(Math.sin(t * 0.04 + i * 2) * 0.3); drawEmo(e, 0, u * z * 0.5, u * z); ctx.restore(); });
    // a personagem em pé no kart, de costas
    const P = player, bob = Math.sin(t * 0.05) * u * 0.01, girl = P.ch.back.type === "girl", skin = girl ? "#f7c9a3" : P.ch.back.c, cloth = girl ? "#ff5d8f" : P.dark, kw = u * 0.42;
    ctx.save(); ctx.translate(k.cx, k.fy + bob);
    ctx.save(); ctx.translate(0, u * 0.13); ctx.drawImage(kartBody(P.body, P.dark), -kw * 160 / 240, -kw * 220 / 240, kw * 320 / 240, kw); ctx.restore();
    ctx.lineCap = "round"; ctx.strokeStyle = skin; ctx.lineWidth = u * 0.045;
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * u * 0.035, -u * 0.14); ctx.lineTo(d * u * 0.045, -u * 0.05); ctx.stroke(); }
    // braço direito no equilíbrio, braço esquerdo segurando o canhão
    const hx2 = k.gx - k.cx, hy2 = k.gy - k.fy, sh = -u * 0.225;
    ctx.lineWidth = u * 0.04; ctx.beginPath(); ctx.moveTo(u * 0.07, sh); ctx.quadraticCurveTo(u * 0.17, sh + u * 0.04, u * 0.17, sh - u * 0.05 + Math.sin(t * 0.12) * u * 0.012); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-u * 0.07, sh); ctx.quadraticCurveTo(-u * 0.17, sh + u * 0.08, hx2, hy2 + u * 0.045); ctx.stroke();
    ctx.fillStyle = cloth; ctx.beginPath(); ctx.moveTo(-u * 0.075, -u * 0.26); ctx.lineTo(u * 0.075, -u * 0.26); ctx.lineTo(u * 0.125, -u * 0.1); ctx.quadraticCurveTo(0, -u * 0.075, -u * 0.125, -u * 0.1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.3)"; ctx.fillRect(-u * 0.105, -u * 0.125, u * 0.21, u * 0.014);
    const hw = u * 0.34, hh = hw * 0.62; ctx.save(); ctx.translate(0, -u * 0.36 + hh * 1.34); ctx.beginPath(); ctx.rect(-u, -u * 2, u * 2, u * 2 - hh * 0.92); ctx.clip(); drawPilot(P, hw, hh, false); ctx.restore();
    ctx.restore();
    // canhão na mão esquerda
    ctx.save(); ctx.translate(k.gx, k.gy + bob); ctx.rotate(k.a); if (Math.cos(k.a) < 0) ctx.scale(1, -1); drawBlaster(u, b.kick, b.hold !== null); ctx.fillStyle = skin; circle(-u * 0.003, u * 0.052, u * 0.031); ctx.restore();
    // tiros e gosma da cor dele
    for (const q of b.shots) { const x = lerp(k.mx, k.tx, q.k), y = lerp(k.my, k.ty, q.k); for (let i = 3; i >= 0; i--) { ctx.globalAlpha = 1 - i * 0.24; ctx.fillStyle = i ? q.c : "#ffffff"; circle(lerp(k.mx, k.tx, Math.max(0, q.k - i * 0.07)), lerp(k.my, k.ty, Math.max(0, q.k - i * 0.07)), u * (0.03 - i * 0.005)); } ctx.globalAlpha = 1; Cofre.star(ctx, x, y, u * 0.035, u * 0.015); ctx.fillStyle = q.c; ctx.fill(); }
    for (const q of b.goo) { ctx.globalAlpha = clamp(q.life / 18, 0, 1); ctx.fillStyle = q.c === 0 ? R.t : q.c === 1 ? R.f : "#ff7d95"; circle(q.x, q.y, q.r); } ctx.globalAlpha = 1;
    // suco da barriga na frente do kart, com bolhas
    for (const [o, c, dy] of [[0, "rgba(170,235,60,0.62)", 0.075], [2.4, "rgba(120,205,40,0.8)", 0.115]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-30, H + 40); for (let x = -30; x <= W + 30; x += 14) ctx.lineTo(x, wave(x, o) + u * dy); ctx.lineTo(W + 30, H + 40); ctx.fill(); }
    ctx.fillStyle = "rgba(240,255,180,0.75)"; for (let i = 0; i < 12; i++) { const z = (t * 0.008 + vary(i)) % 1; circle(vary(i * 3) * W, H - z * (H - ay - u * 0.06), u * (0.006 + vary(i * 7) * 0.013) * (1 - z * 0.4)); }
    ctx.restore();

    if (b.ph === "luta") {
      // força da barriga
      const bw = Math.min(W * 0.6, 340), bx = (W - bw) / 2, by = Math.max(18, H * 0.035), bh = clamp(u * 0.055, 18, 28);
      ctx.fillStyle = "rgba(43,29,74,0.8)"; roundRect(bx - 5, by - 5, bw + 10, bh + 10, bh * 0.7); ctx.fill(); ctx.fillStyle = "#5a1626"; roundRect(bx, by, bw, bh, bh / 2); ctx.fill();
      ctx.fillStyle = b.hit > 0.6 ? "#ffffff" : "#ff5b4d"; roundRect(bx, by, Math.max(bh, bw * b.hp / b.max), bh, bh / 2); ctx.fill();
      outlined("DINO " + DINOC[rexIx].n, W / 2, by + bh * 0.54, bh * 0.68, DINOC[rexIx].txt, "#2b1d4a");
      drawDinoStrip(by + bh + Math.min(W * 0.105, 52) * 0.9, u, 1);
      if (b.p < 70 || b.idle > 55) {
        const z = fitFont("APERTE A ARMA!", clamp(u * 0.1, 26, 60), W * (W > H ? 0.4 : 0.86)) * (1 + Math.sin(nowMs * 0.012) * 0.05);
        outlined("APERTE A ARMA!", W > H ? W * 0.24 : W / 2, H * (W > H ? 0.68 : 0.575), z, "#ffe14d", "#2b1d4a");
        const rr = u * (0.15 + 0.03 * Math.sin(nowMs * 0.012)); ctx.strokeStyle = "rgba(255,225,77,0.95)"; ctx.lineWidth = u * 0.014; ctx.beginPath(); ctx.arc(k.gx, k.gy, rr, 0, 7); ctx.stroke();
        drawEmo("👆", k.gx - u * 0.02, k.gy + u * (0.22 + 0.025 * Math.sin(nowMs * 0.02)), u * 0.13);
      }
      outlined(P.rank + "º", W - 16, H - u * 0.1, u * 0.12, P.rank === 1 ? "#ffd23f" : "#ffffff", "#2b1d4a", "right");
    } else {
      // rachou! a luz de fora entra e tudo explode
      const q = clamp(b.p / 50, 0, 1); ctx.save(); ctx.translate(k.tx, k.ty); ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 16; i++) { const a = i * 0.3927 + b.p * 0.012, w = 0.03 + q * 0.13; ctx.fillStyle = "rgba(255,240,170," + (0.25 + 0.5 * q) + ")"; quad(0, 0, Math.cos(a - w) * M * 1.4 * Math.min(1, q * 2), Math.sin(a - w) * M * 1.4 * Math.min(1, q * 2), Math.cos(a + w) * M * 1.4 * Math.min(1, q * 2), Math.sin(a + w) * M * 1.4 * Math.min(1, q * 2), 0, 0); }
      ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#fffdf0"; circle(0, 0, u * 0.1 + q * q * q * M * 1.2); ctx.restore();
      if (q < 0.92) outlined("BUUUM!", W / 2, H * 0.5, clamp(u * 0.2, 50, 130) * (0.7 + ease(clamp(q * 3, 0, 1)) * 0.4), "#ff5b4d", "#ffffff");
    }
    for (const f of confetti) { ctx.fillStyle = f.c; ctx.fillRect(f.x, f.y, f.s, f.s * 0.6); }
  }

  // a cabeçona do T-Rex logo atrás do kart da Lara, de boca aberta
  function drawLoomingRex() {
    if (!dino || state !== "race" || dino.mode !== "chase" || dino.target !== player || player.eatenT > 0 || secret) return;
    const g = player.z - dino.z;
    if (g <= 0 || g > 4500) return;
    const k = 1 - g / 4500;
    const S = Math.min(W * 0.95, H * 0.6) * (0.6 + 0.45 * k);
    const hx = W / 2 + clamp((dino.x - player.x) * W * 0.25, -W * 0.2, W * 0.2);
    const open = 0.35 + 0.6 * Math.abs(Math.sin(nowMs * 0.008));
    drawRex(hx, lerp(H + S * 0.75, PLAYER_Y - S * 0.32, ease(k)), S, open, nowMs * 0.06);
  }

  function fitFont(text, size, maxW) {
    ctx.font = "bold " + Math.round(size) + "px " + FONT;
    const w = ctx.measureText(text).width;
    return w > maxW ? (size * maxW) / w : size;
  }

  // a entrada: a cabeçona sobe pela tela rugindo
  function drawRexIntro(u) {
    const t = 150 - dino.introT;
    const rise = ease(clamp(t / 30, 0, 1)) * (1 - ease(clamp((t - 120) / 30, 0, 1)));
    ctx.fillStyle = "rgba(0,0,0," + 0.35 * rise + ")";
    ctx.fillRect(0, 0, W, H);
    const S = Math.min(W * 0.95, H * 0.6);
    drawRex(W / 2, lerp(H + S * 0.75, H * (W > H ? 0.5 : 0.5), rise), S, 0.6 + 0.4 * Math.abs(Math.sin(t * 0.12)), t);
    for (const p of particles) {
      if (!p.sq) continue;
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
    }
    ctx.globalAlpha = 1;
    if (rise > 0.5) {
      ctx.globalAlpha = clamp((rise - 0.5) * 2, 0, 1);
      outlined("O T-REX ACORDOU!", W / 2, H * 0.12, fitFont("O T-REX ACORDOU!", clamp(u * 0.09, 24, 56), W * 0.9) * (1 + Math.sin(t * 0.3) * 0.04), "#ff5b4d", "#2b1d4a");
      ctx.globalAlpha = 1;
    }
  }

  // bloquinho 3D: frente + topo (mais claro) + lado (mais escuro)
  function vbox(x, y, w, h, front, top, side, d) {
    ctx.fillStyle = top;
    quad(x, y, x + w, y, x + w + d, y - d, x + d, y - d);
    ctx.fillStyle = side;
    quad(x + w, y, x + w + d, y - d, x + w + d, y + h - d, x + w, y + h);
    ctx.fillStyle = front;
    ctx.fillRect(x, y, w, h);
  }

  // T-Rex gigante de bloquinhos, de frente (boca aberta = open de 0 a 1)
  function drawRex(cx, cy, S, open, t) {
    const gap = open * S * 0.4, d = S * 0.07, R = REX;
    ctx.save();
    ctx.translate(cx, cy);
    // pescoço e corpo
    vbox(-S * 0.42, gap + S * 0.12, S * 0.84, S * 1.7, R.f, R.t, R.s, d);
    ctx.fillStyle = R.belly;
    ctx.fillRect(-S * 0.2, gap + S * 0.4, S * 0.4, S * 1.5);
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    for (let i = 0; i < 6; i++) ctx.fillRect(-S * 0.2, gap + S * (0.5 + i * 0.18), S * 0.4, S * 0.02);
    // bracinhos de bloquinho com garras
    for (const sd of [-1, 1]) {
      const wig = Math.sin(t * 0.2 + sd) * S * 0.03, ax = sd > 0 ? S * 0.42 : -S * 0.58;
      vbox(ax, gap + S * 0.55 + wig, S * 0.16, S * 0.08, R.f, R.t, R.s, d * 0.5);
      ctx.fillStyle = "#fffdf0";
      for (let c = 0; c < 2; c++) ctx.fillRect(ax + (sd > 0 ? S * 0.13 : -S * 0.02) , gap + S * 0.55 + wig + c * S * 0.045, S * 0.04, S * 0.03);
    }
    // mandíbula de baixo
    vbox(-S * 0.44, gap, S * 0.88, S * 0.3, R.f, R.t, R.s, d);
    ctx.fillStyle = R.belly;
    ctx.fillRect(-S * 0.3, gap + S * 0.18, S * 0.6, S * 0.12);
    // boca por dentro
    if (gap > 1) {
      ctx.fillStyle = "#6a0c18";
      ctx.fillRect(-S * 0.4, 0, S * 0.8, gap + S * 0.01);
      ctx.fillStyle = "#e0566a";
      ctx.fillRect(-S * 0.22, gap - Math.min(S * 0.08, gap * 0.45), S * 0.44, Math.min(S * 0.08, gap * 0.45));
    }
    // dentes de baixo (quadradinhos)
    ctx.fillStyle = "#fffdf0";
    for (let i = 0; i < 7; i++) {
      const x = -S * 0.38 + i * S * 0.12, L = i === 0 || i === 6 ? S * 0.12 : S * 0.07;
      ctx.fillRect(x, gap - L, S * 0.07, L);
    }
    // cabeça
    vbox(-S * 0.5, -S * 0.64, S, S * 0.66, R.f, R.t, R.s, d);
    // espinhos no topo
    for (let i = -3; i <= 3; i++) vbox(i * S * 0.1 - S * 0.03, -S * 0.72 - d, S * 0.06, S * 0.08, R.d, R.s, R.d, d * 0.5);
    // manchas
    ctx.fillStyle = R.d;
    for (const [dx, dy, w] of [[-0.42, -0.12, 0.08], [0.3, -0.08, 0.07], [-0.1, -0.2, 0.05], [0.36, -0.58, 0.06], [-0.3, -0.56, 0.05]]) ctx.fillRect(dx * S, dy * S, w * S, w * S);
    // narinas
    ctx.fillStyle = "#14240e";
    for (const sd of [-1, 1]) ctx.fillRect(sd * S * 0.12 - S * 0.03, -S * 0.56, S * 0.06, S * 0.04);
    // olhos quadrados vermelhos e brilhantes + sobrancelha brava
    for (const sd of [-1, 1]) {
      const ex = sd * S * 0.3, ey = -S * 0.36, es = S * 0.15;
      const gl = ctx.createRadialGradient(ex, ey, 0, ex, ey, S * 0.16);
      gl.addColorStop(0, "rgba(255,80,0,0.75)");
      gl.addColorStop(1, "rgba(255,40,0,0)");
      ctx.fillStyle = gl;
      ctx.fillRect(ex - S * 0.16, ey - S * 0.16, S * 0.32, S * 0.32);
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(ex - es / 2, ey - es / 2, es, es);
      ctx.fillStyle = "#ff2a10";
      ctx.fillRect(ex - es * 0.32, ey - es * 0.32, es * 0.64, es * 0.64);
      ctx.fillStyle = "#111";
      ctx.fillRect(ex - es * 0.12, ey - es * 0.32, es * 0.24, es * 0.64);
      ctx.save();
      ctx.translate(ex, ey - es * 0.75);
      ctx.rotate(sd * 0.35);
      ctx.fillStyle = R.d;
      ctx.fillRect(-es * 0.8, -es * 0.18, es * 1.6, es * 0.36);
      ctx.restore();
    }
    // dentes de cima (quadradinhos, com dois dentões)
    ctx.fillStyle = "#fffdf0";
    for (let i = 0; i < 8; i++) {
      const x = -S * 0.42 + i * S * 0.11, L = i === 1 || i === 6 ? S * 0.15 : S * 0.08;
      ctx.fillRect(x, S * 0.01, S * 0.075, L);
    }
    ctx.restore();
  }

  // T-Rex de bloquinhos de lado, andando (pés em yb; dir = 1 olha para a direita)
  function drawRexSide(x, yb, S, t, dir, alpha) {
    const R = REX, d = S * 0.04, walk = Math.sin(t);
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.translate(x, yb);
    ctx.scale(dir, 1);
    // pernas (andando)
    vbox(-S * 0.18 + walk * S * 0.06, -S * 0.36, S * 0.13, S * 0.36, R.s, R.t, R.d, d);
    vbox(S * 0.02 - walk * S * 0.06, -S * 0.36, S * 0.13, S * 0.36, R.f, R.t, R.s, d);
    vbox(-S * 0.2 + walk * S * 0.06, -S * 0.06, S * 0.2, S * 0.06, R.s, R.t, R.d, d);
    vbox(S * 0.0 - walk * S * 0.06, -S * 0.06, S * 0.2, S * 0.06, R.f, R.t, R.s, d);
    // rabo
    vbox(-S * 0.62, -S * 0.66 + walk * S * 0.02, S * 0.26, S * 0.16, R.f, R.t, R.s, d);
    vbox(-S * 0.82, -S * 0.62 + walk * S * 0.04, S * 0.22, S * 0.11, R.f, R.t, R.s, d);
    vbox(-S * 0.98, -S * 0.58 + walk * S * 0.06, S * 0.18, S * 0.07, R.f, R.t, R.s, d);
    // corpo
    vbox(-S * 0.38, -S * 0.78, S * 0.62, S * 0.44, R.f, R.t, R.s, d);
    ctx.fillStyle = R.belly;
    ctx.fillRect(-S * 0.2, -S * 0.5, S * 0.44, S * 0.16);
    // bracinho
    vbox(S * 0.22, -S * 0.58, S * 0.12, S * 0.05, R.f, R.t, R.s, d * 0.5);
    // pescoço e cabeça
    vbox(S * 0.1, -S * 0.98, S * 0.22, S * 0.28, R.f, R.t, R.s, d);
    const jaw = Math.abs(Math.sin(t * 0.7)) * S * 0.06;
    vbox(S * 0.16, -S * 1.12, S * 0.5, S * 0.22, R.f, R.t, R.s, d);
    vbox(S * 0.2, -S * 0.9 + jaw, S * 0.42, S * 0.08, R.f, R.t, R.s, d * 0.5);
    ctx.fillStyle = "#6a0c18";
    ctx.fillRect(S * 0.2, -S * 0.9, S * 0.42, jaw);
    ctx.fillStyle = "#fffdf0";
    for (let i = 0; i < 5; i++) ctx.fillRect(S * 0.26 + i * S * 0.075, -S * 0.9, S * 0.04, S * 0.04);
    for (let i = 0; i < 4; i++) ctx.fillRect(S * 0.3 + i * S * 0.075, -S * 0.86 + jaw, S * 0.04, S * 0.035);
    // olho vermelho e espinhos
    ctx.fillStyle = "#ff2a10";
    ctx.fillRect(S * 0.42, -S * 1.07, S * 0.08, S * 0.06);
    ctx.fillStyle = "#111";
    ctx.fillRect(S * 0.46, -S * 1.07, S * 0.025, S * 0.06);
    ctx.fillStyle = R.d;
    for (let i = 0; i < 5; i++) ctx.fillRect(-S * 0.3 + i * S * 0.12, -S * 0.84, S * 0.06, S * 0.06);
    ctx.restore();
  }

  /* ---------------- Botão de item e pausa --------------------------- */
  const itemBtn = $("item-btn"), itemIcon = $("item-icon"), itemCount = $("item-count");
  const pauseBtn = $("pause-btn");
  let itemKey = "";
  function syncButtons() {
    const vis = (state === "race" || state === "count") && !secret && !belly;
    let icon = "", cls = "empty", n = "";
    if (vis && player.roulT > 0) { icon = ROULETTE[Math.floor(nowMs / 70) % ROULETTE.length]; cls = "rolling"; }
    else if (vis && player.item) { icon = ITEM_ICON[player.item]; cls = "ready"; n = player.itemN > 1 ? "x" + player.itemN : ""; }
    const key = state + !!secret + !!belly + "|" + icon + "|" + cls + "|" + n;
    if (key === itemKey) return;
    itemKey = key;
    itemBtn.className = (vis ? "" : "hidden ") + cls;
    itemIcon.textContent = icon;
    itemCount.textContent = n;
    pauseBtn.classList.toggle("hidden", !(vis || belly || state === "finish"));
  }

  /* ---------------- Controles --------------------------------------- */
  let steerId = null;
  function steerTo(cx) { targetNX = clamp(((cx / W) * 2 - 1) * 1.7, -1.35, 1.35); }
  let pressX = 0, pressY = 1e9;
  // atira dentro da barriga ou usa o item, conforme o lugar
  function acao() { if (belly) bellyShoot(); else if (state === "race" && !secret) useItem(player); }
  function onPress() {
    if (state === "count" && countT <= 2.05) rocketOK = true;
    if (state === "party" && party.t > (party.mini ? 40 : 150)) endParty();
    if (state === "travel" && travel.t > 60 && pressY < H * 0.15) endTravel();
  }
  canvas.addEventListener("touchstart", (e) => {
    e.preventDefault();
    if (belly && state === "race") { belly.hold = e.changedTouches[0].identifier; bellyShoot(); return; }
    for (const t of e.changedTouches) if (steerId === null) { steerId = t.identifier; steerTo(t.clientX); }
    pressY = e.changedTouches[0].clientY;
    onPress();
  }, { passive: false });
  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) if (t.identifier === steerId) steerTo(t.clientX);
  }, { passive: false });
  const endTouch = (e) => { for (const t of e.changedTouches) { if (t.identifier === steerId) steerId = null; if (belly && belly.hold === t.identifier) belly.hold = null; } };
  canvas.addEventListener("touchend", endTouch);
  canvas.addEventListener("touchcancel", endTouch);
  canvas.addEventListener("mouseup", () => { if (belly && belly.hold === "mouse") belly.hold = null; });
  canvas.addEventListener("mousedown", (e) => { if (belly && state === "race") { belly.hold = "mouse"; bellyShoot(); return; } steerTo(e.clientX); pressY = e.clientY; onPress(); });
  canvas.addEventListener("mousemove", (e) => { if (e.buttons) steerTo(e.clientX); });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  window.addEventListener("keydown", (e) => {
    const k = e.key;
    if (Cofre.open) { if (k === "Escape") Cofre.closeShop(); return; }
    pad.on = false; pressY = k === "Enter" ? 0 : 1e9;
    if (k === "ArrowLeft" || k === "a") keyL = true;
    else if (k === "ArrowRight" || k === "d") keyR = true;
    else if (k === " " || k === "ArrowUp" || k === "x") {
      if (belly && state === "race") belly.hold = "key";
      if (state === "race") acao();
      e.preventDefault();
    } else if (k === "Escape" || k === "p") {
      if (state === "pause") resume();
      else pause();
    }
    onPress();
  });
  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a") keyL = false;
    if (e.key === "ArrowRight" || e.key === "d") keyR = false;
    if (belly && belly.hold === "key") belly.hold = null;
  });
  itemBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (state === "race") acao();
    onPress();
  });
  pauseBtn.addEventListener("click", pause);

  /* ---------------- Controle (joystick PS4/Xbox/genérico) ----------- */
  // Analógico esquerdo ou setinhas = direção; X ou R2 = acelerar (segurar);
  // Bolinha ou R1 = jogar o item; Options/Start = pausa. O navegador só "enxerga" o controle depois do
  // primeiro botão apertado com a aba em foco.
  const pad = { l: false, r: false, ax: 0, gas: false, on: false, prev: [] };
  function pollPad() {
    const list = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp = null;
    for (const g of list) if (g && g.connected) { gp = g; break; }
    if (!gp) { pad.l = pad.r = pad.gas = pad.on = false; pad.ax = 0; return; }
    const b = (i) => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
    let ax = gp.axes[0] || 0;
    if (Math.abs(ax) < 0.25) ax = 0;
    pad.ax = ax;
    pad.l = b(14); pad.r = b(15);
    const now = gp.buttons.map((x, i) => b(i));
    const hit = (i) => now[i] && !pad.prev[i];
    pad.gas = b(0) || b(7);
    if (now.some((v) => v) || ax) pad.on = true;
    if (hit(1) || hit(5)) {
      if (state === "race") acao();
      ensureAudio();
      onPress();
    }
    if (hit(0) || hit(7) || hit(2) || hit(3)) { ensureAudio(); if (belly && state === "race") bellyShoot(); pressY = hit(3) ? 0 : 1e9; onPress(); }
    if (hit(9)) { if (state === "pause") resume(); else if (state === "race" || state === "count") pause(); }
    pad.prev = now;
  }
  window.addEventListener("gamepadconnected", () => { ensureAudio(); });

  /* ---------------- Telas ------------------------------------------- */
  const screens = { title: $("title-screen"), setup: $("setup-screen"), track: $("track-screen"), results: $("results-screen"), pause: $("pause-screen") };
  function show(name) { for (const k in screens) screens[k].classList.toggle("hidden", k !== name); }

  function buildPickers() {
    const cp = $("char-picker");
    CHARS.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "char-opt";
      b.innerHTML = '<span class="e">' + c.e + '</span><span class="n">' + c.name + "</span>";
      b.addEventListener("click", () => { save.char = i; save.color = c.color; persist(); refreshPickers(); sfx.blip(); });
      cp.appendChild(b);
    });
    const kp = $("car-picker");
    CAR_COLORS.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "car-swatch";
      b.style.background = c.body;
      b.title = c.name;
      b.addEventListener("click", () => { save.color = i; persist(); refreshPickers(); sfx.blip(); });
      kp.appendChild(b);
    });
    const vp = $("cc-picker");
    CCS.forEach((c, i) => {
      const b = document.createElement("button");
      b.className = "cc-opt";
      b.textContent = c.label;
      b.addEventListener("click", () => { save.cc = i; CC = c; persist(); refreshPickers(); sfx.blip(); });
      vp.appendChild(b);
    });
    const tp = $("track-picker");
    TRACKS.forEach((t, i) => {
      if (t.space) return;
      const b = document.createElement("button");
      b.className = "track-card";
      b.style.background = "linear-gradient(180deg," + t.th.sky[0] + "," + t.th.sky[1] + " 55%," + t.th.grass[0] + " 56%)";
      b.innerHTML = '<span class="e">' + t.icon + '</span><span class="n">' + t.name + '</span><span class="st" data-t="' + i + '"></span>' + (t.nova ? '<i class="nova">NOVA</i>' : "");
      b.addEventListener("click", () => startRace(i));
      tp.appendChild(b);
    });
  }
  function renderTrackStars() { document.querySelectorAll(".track-card .st").forEach((el) => { const b = save.stars[el.dataset.t] | 0; el.innerHTML = [1, 2, 4].map((k) => '<b class="' + (b & k ? "on" : "") + '">★</b>').join(""); }); }
  function refreshPickers() {
    [...$("char-picker").children].forEach((el, i) => el.classList.toggle("selected", i === save.char));
    [...$("car-picker").children].forEach((el, i) => el.classList.toggle("selected", i === save.color));
    [...$("cc-picker").children].forEach((el, i) => el.classList.toggle("selected", i === save.cc));
  }
  function renderShelf() {
    $("trophy-shelf").innerHTML = CCS.map((c) => {
      const p = save.trophies[c.id];
      const t = p === 1 ? "🏆" : p === 2 ? "🥈" : p === 3 ? "🥉" : "🏆";
      return '<div class="shelf-item' + (p ? "" : " empty") + '"><span class="t">' + t + "</span><span>" + c.label + "</span></div>";
    }).join("") + (() => {
      const p = save.trophies.space;
      return '<div class="shelf-item' + (p ? "" : " empty") + '"><span class="t">' + (p === 2 ? "🥈" : p === 3 ? "🥉" : "🏆") + "</span><span>🚀 Espaço</span></div>";
    })();
  }

  function goMenu() {
    musicStop();
    engineOff();
    state = "menu";
    gp = null;
    buildTrack(Math.floor(Math.random() * TRACKS.length));
    resetRace();
    show("title");
    renderShelf(); renderTrackStars();
    if (AC) musicPlay(0, 0.9);
  }

  function startRace(ti) {
    ensureAudio();
    musicStop();
    engineOff();
    CC = CCS[save.cc] || CCS[0];
    buildTrack(ti);
    resetRace();
    state = "count";
    countT = 3.999;
    sfx.count(false);
    raceLabel = (gp ? (mode === "space" ? "Planeta " : "Corrida ") + (gp.race + 1) + "/" + gp.list.length + " · " : "") + T.icon + " " + T.name;
    show(null);
  }

  function playerFinished() {
    secret = null;
    state = "finish";
    finishT = 210;
    const p = player.place;
    msg(p === 1 ? "🏆 1º LUGAR! 🏆" : "CHEGADA! " + p + "º", p <= 3 ? "#ffd23f" : "#ffffff", 200);
    musicStop();
    sfx.win();
    player.item = null;
    player.roulT = 0;
    spawnConfetti(p <= 3 ? 120 : 60);
  }

  const resMedal = $("res-medal"), resTitle = $("res-title"), resSub = $("res-sub"), resTable = $("res-table");
  const resNext = $("res-next"), resAlt = $("res-alt");
  let onNext = null, onAlt = null;
  resNext.addEventListener("click", () => onNext && onNext());
  resAlt.addEventListener("click", () => onAlt && onAlt());
  $("res-menu").addEventListener("click", goMenu);

  function rowsHtml(list) {
    return list.map((x) =>
      '<div class="res-row' + (x.me ? " me" : "") + '"><span class="p">' + x.p + '</span><span class="f">' + x.e +
      '</span><span class="nm">' + x.name + '</span><span class="pt">' + (x.pts || "") + "</span></div>").join("");
  }

  function showResults() {
    state = "results";
    engineOff();
    const order = finalOrder();
    order.forEach((r, i) => { r.finished = true; r.place = i + 1; });
    if (gp) order.forEach((r, i) => (gp.pts[r.ch.i] += PTS[i]));
    const p = player.place, me = player.ch;
    resMedal.textContent = p <= 3 ? MEDALS[p - 1] : "🎉";
    resTitle.textContent = p === 1 ? (me.name + (me.fem ? " campeã!" : " campeão!")).toUpperCase() + " 🏆" : "Muito bem, " + me.name + "! 🎉";
    // tudo vai para o cofrinho: as moedas da pista, um prêmio pela posição e outro pelas estrelas novas
    const rows = misRows(), old = save.stars[trackIdx] | 0; let bits = 0;
    rows.forEach((m, i) => { if (m[2]) bits |= 1 << i; });
    const fresh = [0, 1, 2].filter((i) => bits & (1 << i) && !(old & (1 << i))).length, prize = [30, 20, 10][p - 1] || 5, total = player.got + prize + fresh * 15;
    save.stars[trackIdx] = old | bits; persist();
    Cofre.add(total); renderTrackStars();
    window.Nuvem.partida({ Onde: TRACKS[trackIdx].name, "Nível": CC.label, Lugar: p, Moedas: player.got, Segundos: Math.round(raceT / 60), Personagem: me.name, Modo: gp ? (mode === "space" ? "Espaço" : "Copa") : "Livre" });
    resSub.textContent = p + "º lugar  •  " + player.got + " + " + (prize + fresh * 15) + " = " + total + " moedas no cofrinho!";
    $("res-stars").innerHTML = rows.map((m) => '<div class="mis' + (m[2] ? " ok" : "") + '"><b>★</b><span>' + m[0] + " " + m[1] + "</span></div>").join("");
    $("res-stars").classList.remove("hidden");
    resTable.innerHTML = rowsHtml(order.map((r, i) => ({
      p: i + 1 + "º", e: r.e, name: r.name, me: r.isPlayer,
      pts: gp ? "+" + PTS[i] + " = " + gp.pts[r.ch.i] : "",
    })));
    if (gp) {
      if (gp.race < gp.list.length - 1) {
        if (mode === "space") {
          resNext.textContent = "VIAJAR PARA " + TRACKS[gp.list[gp.race + 1]].name.toUpperCase() + " 🚀";
          onNext = () => { gp.race++; startTravel(); };
        } else {
          resNext.textContent = "PRÓXIMA PISTA ▶";
          onNext = () => { gp.race++; startRace(gp.list[gp.race]); };
        }
      } else {
        resNext.textContent = "VER TROFÉU 🏆";
        onNext = showTrophy;
      }
      resAlt.classList.add("hidden");
    } else {
      resNext.textContent = "CORRER DE NOVO 🔄";
      onNext = () => startRace(trackIdx);
      resAlt.textContent = "🏁 Outra pista";
      resAlt.classList.remove("hidden");
      onAlt = () => show("track");
    }
    show("results");
  }

  function showTrophy() {
    const me = player.ch;
    const st = racers.map((r) => ({ r, pts: gp.pts[r.ch.i] }))
      .sort((a, b) => b.pts - a.pts || (a.r.isPlayer ? -1 : b.r.isPlayer ? 1 : 0));
    const place = st.findIndex((x) => x.r.isPlayer) + 1;
    const key = mode === "space" ? "space" : CC.id, sp = mode === "space";
    const prev = save.trophies[key];
    if (place <= 3 && (!prev || place < prev)) save.trophies[key] = place;
    persist();
    if (place <= 3) {
      startParty({
        top: st.slice(0, 3).map((x) => x.r), place, big: ["🏆", "🥈", "🥉"][place - 1],
        title: place === 1 ? (me.fem ? "CAMPEÃ " : "CAMPEÃO ") + (sp ? "DO ESPAÇO!" : "DA COPA!") : "TROFÉU DE " + place + "º!",
        sub: (sp ? "Viagem Espacial " : "Copa ") + CC.label + " · " + place + "º lugar geral",
        say: place === 1 ? "Parabéns, " + me.name + "! Você " + (sp ? (me.fem ? "é a campeã do Sistema Solar!" : "é o campeão do Sistema Solar!") : "ganhou a Copa!")
          : "Uau, " + me.name + "! Você ganhou um troféu!",
        onDone: () => trophyScreen(st, place),
      });
      return;
    }
    trophyScreen(st, place);
  }

  function trophyScreen(st, place) {
    const me = player.ch;
    state = "results";
    show("results");
    resMedal.textContent = place === 1 ? "🏆" : place === 2 ? "🥈" : place === 3 ? "🥉" : "🎖️";
    const sp = mode === "space";
    $("res-stars").classList.add("hidden");
    resTitle.textContent = place === 1 ? (me.name + (me.fem ? " campeã" : " campeão") + (sp ? " do Espaço!" : " da Copa!")).toUpperCase()
      : place <= 3 ? "Troféu de " + place + "º lugar! 🎉" : "Que corrida, " + me.name + "! 🎉";
    resSub.textContent = (sp ? "Viagem Espacial " : "Copa ") + CC.label + " · " + place + "º lugar geral";
    resTable.innerHTML = rowsHtml(st.map((x, i) => ({ p: i + 1 + "º", e: x.r.e, name: x.r.name, me: x.r.isPlayer, pts: x.pts + " pts" })));
    resNext.textContent = sp ? "NOVA VIAGEM 🚀" : "NOVA COPA 🔄";
    onNext = beginGP;
    resAlt.classList.add("hidden");
    confetti.length = 0;
    spawnConfetti(place <= 3 ? 180 : 80);
    sfx.win();
  }

  /* ---------------- Túnel de moedas (nos atalhos e na viagem espacial) ----------------
     As moedas vêm do fundo da tela na direção da Lara; arrastar o dedo desvia e pega. */
  let fl = null;
  function flightStart(rocks) { fl = { px: 0, it: [], t: 0, n: 0, next: 24, rock: rocks ? 120 : 1e9, hit: 0, ph: Math.random() * 6 }; targetNX = 0; }
  function flightUpdate(dt) {
    if (!fl) return;
    fl.t += dt; fl.next -= dt; fl.rock -= dt; if (fl.hit > 0) fl.hit -= dt;
    if (keyL || pad.l) targetNX -= 0.05 * dt; if (keyR || pad.r) targetNX += 0.05 * dt; if (pad.ax) targetNX += pad.ax * 0.05 * dt;
    targetNX = clamp(targetNX, -1.2, 1.2);
    fl.px += (clamp(targetNX, -1, 1) - fl.px) * Math.min(1, 0.16 * dt);
    if (fl.next <= 0) { fl.next = 6.5; fl.n++; const x = Math.sin(fl.n * 0.21 + fl.ph) * 0.85; fl.it.push({ z: 1, x, k: fl.n % 14 === 0 ? 1 : 0 }); if (Math.floor(fl.n / 18) % 2) fl.it.push({ z: 1, x: -x, k: 0 }); }
    if (fl.rock <= 0) { fl.rock = 55 + Math.random() * 45; fl.it.push({ z: 1, x: Math.random() * 1.8 - 0.9, rock: true, r: Math.random() * 6 }); }
    for (const c of fl.it) {
      c.z -= 0.0125 * dt;
      if (c.z < 0.06 && c.z > -0.05 && Math.abs(c.x - fl.px) < (c.rock ? 0.24 : 0.3)) {
        if (!c.rock) { c.z = -9; player.chain = player.chainT > 0 ? player.chain + 1 : 0; player.chainT = 70; const v = c.k ? 5 : 1; player.got += v; bankFly += v; coinPop = 12; if (c.k) sfx.big(); else sfx.coin(player.chain); }
        else if (fl.hit <= 0) { c.z = -9; fl.hit = 60; sfx.hit(); vib(60); player.got = Math.max(0, player.got - 3); bankFly = Math.max(0, bankFly - 3); player.chain = 0; }
      }
    }
    if (player.chainT > 0) player.chainT -= dt; if (coinPop > 0 && state === "travel") coinPop -= dt;
    fl.it = fl.it.filter((c) => c.z > -0.25);
  }
  let bankFly = 0;
  function flightDraw(vx, vy) {
    if (!fl) return;
    const u = Math.min(W, H);
    fl.it.sort((a, b) => b.z - a.z);
    for (const c of fl.it) {
      const p = Math.pow(1 - c.z, 3), x = lerp(vx, W / 2 + c.x * W * 0.36, p), y = lerp(vy, H * 0.76, p), r = u * (c.rock ? 0.1 : c.k ? 0.075 : 0.045) * (0.08 + p);
      if (c.rock) { ctx.save(); Cenario.haz(ctx, "meteoro", x, y + r * 0.9, r * 2.1, fl.t + c.r * 20, 1); ctx.restore(); }
      else { if (c.k) { ctx.fillStyle = "rgba(255,230,110,0.4)"; circle(x, y, r * 1.5); } Cofre.drawCoin(ctx, x, y, r, nowMs * 0.0009 + c.x); }
    }
  }
  const flX = () => W / 2 + (fl ? fl.px : 0) * W * 0.36;
  const flWob = () => (fl && fl.hit > 0 ? Math.sin(fl.hit * 0.8) * 9 : 0);

  /* ---------------- Atalhos secretos -------------------------------- */
  let secret = null;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const SECRET_VAN = { space: 0.3, sea: 0.42, sky: 0.36 };
  const SECRET_TXT = { space: "🚀 FOGUETE SECRETO!", sea: "🌊 TÚNEL DO FUNDO DO MAR!", sky: "🌈 ESCORREGADOR NAS NUVENS!" };
  const SEA_LIFE = ["🐠", "🐟", "🐡", "🐙", "🦑", "🐢", "🐬", "🐠", "🐟"];
  const SKY_LIFE = ["🐦", "🦋", "🕊️", "🦄", "🦋", "🐦"];

  function newCritter(pool, anywhere) {
    const dir = Math.random() < 0.5 ? -1 : 1;
    return {
      e: pool[Math.floor(Math.random() * pool.length)], dir,
      x: anywhere ? Math.random() : dir > 0 ? -0.15 : 1.15, y: 0.12 + Math.random() * 0.5,
      v: 0.0015 + Math.random() * 0.003, s: 0.07 + Math.random() * 0.09, ph: Math.random() * 9,
    };
  }

  function startSecret(kind) {
    const dur = 380;
    // atalho de verdade: anda bem mais do que andaria pela pista
    secret = { kind, t: 0, dur, rate: CC.top * 1.05 + 9000 / dur, life: [], bubbles: [], stars: [] };
    const pool = kind === "sea" ? SEA_LIFE : SKY_LIFE;
    for (let i = 0; i < 9; i++) secret.life.push(newCritter(pool, true));
    for (let i = 0; i < 120; i++) secret.stars.push({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() * 2 });
    player.boostT = kind === "space" ? 1e9 : 0;
    player.spinT = 0; player.jumpH = 0; player.driftT = 0; player.driftLvl = 0; player.off = false;
    particles.length = 0;
    mis.atalho++; flightStart(false);
    sfx.secret();
    if (kind === "space") sfx.rocket();
  }

  function updateSecret(dt) {
    const S = secret;
    S.t += dt;
    flightUpdate(dt);
    player.z += S.rate * dt;
    player.speed = CC.top;
    const pool = S.kind === "sea" ? SEA_LIFE : SKY_LIFE;
    for (let i = 0; i < S.life.length; i++) {
      const c = S.life[i];
      c.x += c.v * c.dir * dt;
      if (c.x < -0.2 || c.x > 1.2) S.life[i] = newCritter(pool, false);
    }
    if (S.kind === "sea") {
      if (Math.random() < 0.4) S.bubbles.push({ x: W / 2 + (Math.random() - 0.5) * W * 0.25, y: H * 0.78, r: 2 + Math.random() * 6, v: 1 + Math.random() * 2 });
      if (Math.random() < 0.15) S.bubbles.push({ x: Math.random() * W, y: H + 10, r: 3 + Math.random() * 8, v: 0.8 + Math.random() * 1.5 });
      if (Math.random() < 0.03) tone(600 + Math.random() * 500, 0.08, "sine", 0.05, 0, 1200);
    }
    for (const b of S.bubbles) b.y -= b.v * dt;
    S.bubbles = S.bubbles.filter((b) => b.y > -20);
    if (S.t >= S.dur) endSecret();
  }

  function endSecret() {
    secret = null; fl = null; player.glide = false;
    player.x = 0; player.steerX = 0; targetNX = 0;
    player.boostT = 70;
    player.jumpH = 160; player.jumpV = 0; player.trick = false; // cai de volta na pista
    flash = 14;
    msg("ATALHO SECRETO! 🤫✨", "#ffe14d", 90);
    sfx.boost();
  }

  function puff(x, y, s) {
    ctx.beginPath();
    ctx.arc(x, y, s, 0, 7);
    ctx.arc(x + s * 1.1, y + s * 0.25, s * 0.8, 0, 7);
    ctx.arc(x - s * 1.1, y + s * 0.25, s * 0.8, 0, 7);
    ctx.arc(x, y + s * 0.5, s * 0.9, 0, 7);
    ctx.fill();
  }

  function drawSun(x, y, R) {
    const g = ctx.createRadialGradient(x, y, R * 0.3, x, y, R * 3);
    g.addColorStop(0, "rgba(255,220,120,0.65)");
    g.addColorStop(1, "rgba(255,160,40,0)");
    ctx.fillStyle = g;
    circle(x, y, R * 3);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(nowMs * 0.0003);
    ctx.fillStyle = "rgba(255,230,140,0.35)";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      quad(Math.cos(a - 0.1) * R, Math.sin(a - 0.1) * R, Math.cos(a) * R * 2.1, Math.sin(a) * R * 2.1, Math.cos(a + 0.1) * R, Math.sin(a + 0.1) * R, 0, 0);
    }
    ctx.restore();
    const c = ctx.createRadialGradient(x - R * 0.3, y - R * 0.3, R * 0.1, x, y, R);
    c.addColorStop(0, "#fffbe0");
    c.addColorStop(0.6, "#ffd23f");
    c.addColorStop(1, "#ff9d00");
    ctx.fillStyle = c;
    circle(x, y, R);
  }

  const PLANET_COL = { earth: ["#8fdcff", "#1f6fd1"], moon: ["#ffffff", "#8e8e9a"], mars: ["#ffb98a", "#c4482a"], saturn: ["#fff0c4", "#c9a060"], jupiter: ["#ffe6c4", "#c4834a"] };
  function planetRing(x, y, R, a0, a1) {
    ctx.strokeStyle = "rgba(235,205,150,0.9)";
    ctx.lineWidth = R * 0.22;
    ctx.beginPath(); ctx.ellipse(x, y, R * 1.9, R * 0.5, -0.3, a0, a1); ctx.stroke();
    ctx.strokeStyle = "rgba(255,240,200,0.6)";
    ctx.lineWidth = R * 0.06;
    ctx.beginPath(); ctx.ellipse(x, y, R * 2.15, R * 0.6, -0.3, a0, a1); ctx.stroke();
  }
  function drawPlanet(k, x, y, R) {
    if (R < 1) return;
    if (k === "saturn") planetRing(x, y, R, Math.PI, Math.PI * 2);
    const col = PLANET_COL[k];
    const g = ctx.createRadialGradient(x - R * 0.35, y - R * 0.35, R * 0.1, x, y, R);
    g.addColorStop(0, col[0]);
    g.addColorStop(1, col[1]);
    ctx.fillStyle = g;
    circle(x, y, R);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, R, 0, 7);
    ctx.clip();
    if (k === "earth") {
      ctx.fillStyle = "#4fc35a";
      for (const [dx, dy, rx, ry] of [[-0.35, -0.2, 0.35, 0.25], [0.3, 0.25, 0.3, 0.4], [0.1, -0.55, 0.25, 0.12], [-0.2, 0.5, 0.2, 0.15]]) {
        ctx.beginPath(); ctx.ellipse(x + dx * R, y + dy * R, rx * R, ry * R, 0.5, 0, 7); ctx.fill();
      }
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      for (const [dx, dy, rx] of [[-0.1, -0.3, 0.4], [0.2, 0.1, 0.35], [-0.4, 0.35, 0.25]]) {
        ctx.beginPath(); ctx.ellipse(x + dx * R, y + dy * R, rx * R, 0.06 * R, -0.2, 0, 7); ctx.fill();
      }
    } else if (k === "moon") {
      ctx.fillStyle = "rgba(110,110,125,0.45)";
      for (const [dx, dy, r] of [[-0.3, -0.25, 0.18], [0.35, 0.1, 0.22], [-0.05, 0.45, 0.14], [0.1, -0.5, 0.1], [-0.5, 0.25, 0.1]]) circle(x + dx * R, y + dy * R, r * R);
    } else if (k === "mars") {
      ctx.fillStyle = "rgba(120,40,20,0.45)";
      for (const [dx, dy, rx, ry] of [[-0.3, 0, 0.4, 0.15], [0.3, 0.3, 0.3, 0.12], [0.2, -0.3, 0.25, 0.1]]) {
        ctx.beginPath(); ctx.ellipse(x + dx * R, y + dy * R, rx * R, ry * R, 0.2, 0, 7); ctx.fill();
      }
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.ellipse(x, y - R * 0.92, R * 0.35, R * 0.14, 0, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = "rgba(150,90,40,0.3)";
      for (let i = -3; i <= 3; i++) ctx.fillRect(x - R, y + i * R * 0.27 - R * 0.06, R * 2, R * 0.12);
      if (k === "jupiter") {
        ctx.fillStyle = "rgba(200,70,40,0.6)";
        ctx.beginPath(); ctx.ellipse(x + R * 0.3, y + R * 0.3, R * 0.2, R * 0.1, 0, 0, 7); ctx.fill();
      }
    }
    // lado da noite
    const sh = ctx.createRadialGradient(x - R * 0.5, y - R * 0.5, R * 0.6, x - R * 0.2, y - R * 0.2, R * 1.6);
    sh.addColorStop(0, "rgba(0,0,0,0)");
    sh.addColorStop(1, "rgba(0,0,20,0.55)");
    ctx.fillStyle = sh;
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
    ctx.restore();
    if (k === "saturn") planetRing(x, y, R, 0, Math.PI);
  }

  // placa de dica com seta apontando para o atalho
  function drawSign(r, side) {
    const x = r.x + r.F * side * 1.3 * ROAD_W, s = r.F * 0.4 * ROAD_W, y = r.y;
    if (s < 3) return;
    ctx.fillStyle = "#8a5a2b";
    ctx.fillRect(x - s * 0.05, y - s * 1.1, s * 0.1, s * 1.1);
    ctx.fillStyle = "#ffd23f";
    roundRect(x - s * 0.5, y - s * 1.5, s, s * 0.5, s * 0.08);
    ctx.fill();
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.strokeStyle = "#8a5a2b";
    ctx.stroke();
    const cy = y - s * 1.25;
    ctx.fillStyle = "#ff4fa0";
    ctx.fillRect(Math.min(x - side * s * 0.32, x + side * s * 0.12), cy - s * 0.06, s * 0.44, s * 0.12);
    quad(x + side * s * 0.4, cy, x + side * s * 0.1, cy - s * 0.18, x + side * s * 0.1, cy + s * 0.18, x + side * s * 0.4, cy);
    const bounce = Math.abs(Math.sin(nowMs * 0.008)) * s * 0.2;
    drawEmo("✨", x, y - s * 1.5 - bounce, s * 0.5);
  }

  // entrada do lugar secreto, um pouco fora da pista
  function drawEntrance(r, sec) {
    const x = r.x + r.F * sec.x * ROAD_W, s = r.F * ROAD_W, y = r.y;
    if (s < 4) return;
    ctx.fillStyle = "rgba(255,240,150," + (0.22 + 0.15 * Math.sin(nowMs * 0.008)) + ")";
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.3, s * 0.6, s * 0.5, 0, 0, 7); ctx.fill();
    if (sec.kind === "space") {
      ctx.fillStyle = "#7d7d8c";
      ctx.fillRect(x - s * 0.35, y - s * 0.08, s * 0.7, s * 0.08);
      ctx.save();
      ctx.translate(x, y - s * 0.5);
      ctx.rotate(-Math.PI / 4);
      ctx.drawImage(emo("🚀", s * 0.9), -s * 0.45, -s * 0.45, s * 0.9, s * 0.9);
      ctx.restore();
      ctx.fillStyle = Math.floor(nowMs / 300) % 2 ? "#ff3b3b" : "#ffe14d";
      circle(x - s * 0.3, y - s * 0.12, s * 0.03);
      circle(x + s * 0.3, y - s * 0.12, s * 0.03);
    } else if (sec.kind === "sea") {
      ctx.fillStyle = "#8a8a99";
      ctx.beginPath(); ctx.ellipse(x, y, s * 0.42, s * 0.52, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0b4f9e";
      ctx.beginPath(); ctx.ellipse(x, y, s * 0.31, s * 0.41, 0, Math.PI, Math.PI * 2); ctx.fill();
      drawEmo("🐠", x + Math.sin(nowMs * 0.003) * s * 0.12, y - s * 0.12, s * 0.18);
      drawEmo("🌊", x, y - s * 0.48, s * 0.3);
    } else {
      const cols = ["#ff5b4d", "#ff9f43", "#ffd23f", "#5cd97a", "#4db5ff", "#a66cff"];
      ctx.lineWidth = s * 0.06;
      cols.forEach((c, k) => {
        ctx.strokeStyle = c;
        ctx.beginPath(); ctx.arc(x, y, s * (0.5 - k * 0.06), Math.PI, Math.PI * 2); ctx.stroke();
      });
      drawEmo("☁️", x - s * 0.45, y + s * 0.08, s * 0.35);
      drawEmo("☁️", x + s * 0.45, y + s * 0.08, s * 0.35);
    }
  }

  function drawSecret() {
    const S = secret, p = S.t / S.dur, u = Math.min(W, H), t = S.t;
    if (S.kind === "space") drawSecretSpace(S, p, u, t);
    else if (S.kind === "sea") drawSecretSea(S, p, u, t);
    else drawSecretSky(S, p, u, t);
    if (t < 150) {
      ctx.globalAlpha = clamp((150 - t) / 30, 0, 1);
      outlined(SECRET_TXT[S.kind], W / 2, H * 0.24, clamp(u * 0.07, 18, 42), "#ffe14d", "#2b1d4a");
      ctx.globalAlpha = 1;
    }
    // clarão branco na entrada e na saída
    const fade = Math.max(0, 1 - t / 25, 1 - (S.dur - t) / 25);
    if (fade > 0) {
      ctx.fillStyle = "rgba(255,255,255," + clamp(fade, 0, 1) + ")";
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawSecretSpace(S, p, u, t) {
    const space = ease(clamp(p / 0.25, 0, 1)) * (1 - ease(clamp((p - 0.82) / 0.18, 0, 1)));
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#3fa9f5");
    sky.addColorStop(1, "#d4f1ff");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = space;
    const sp = ctx.createLinearGradient(0, 0, 0, H);
    sp.addColorStop(0, "#02010a");
    sp.addColorStop(1, "#1a0b3d");
    ctx.fillStyle = sp;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff";
    for (const st of S.stars) ctx.fillRect(st.x * W, ((st.y + t * 0.004 * st.s) % 1) * H, st.s, st.s * (1 + 5 * space));
    // o Sol e os planetas lá de longe
    drawSun(W * 0.82, H * 0.14, u * 0.07);
    drawPlanet("saturn", W * 0.2, H * 0.2 + t * 0.03, u * 0.06);
    drawPlanet("mars", W * 0.86, H * 0.42 + t * 0.04, u * 0.035);
    drawPlanet("jupiter", W * 0.12, H * 0.5 + t * 0.02, u * 0.05);
    ctx.globalAlpha = 1;
    // a Lua passando
    const qm = clamp((p - 0.3) / 0.45, 0, 1);
    if (qm > 0 && qm < 1) drawPlanet("moon", lerp(W * 1.25, -W * 0.25, qm), H * 0.34, u * (0.1 + 0.08 * Math.sin(qm * Math.PI)));
    // a Terra ficando pequenininha lá embaixo
    const qe = ease(clamp((p - 0.05) / 0.6, 0, 1));
    if (p < 0.86) drawPlanet("earth", lerp(W / 2, W * 0.22, qe), lerp(H + W * 0.9, H * 0.84, qe), lerp(W * 1.1, u * 0.11, qe));
    const qc = clamp((p - 0.2) / 0.25, 0, 1);
    if (qc > 0 && qc < 1) drawEmo("☄️", lerp(W * 1.1, -W * 0.1, qc), lerp(H * 0.1, H * 0.32, qc), u * 0.12);
    const qa = clamp((p - 0.45) / 0.3, 0, 1);
    if (qa > 0 && qa < 1) drawEmo("🧑‍🚀", lerp(-W * 0.1, W * 1.1, qa), H * 0.5 + Math.sin(t * 0.05) * 15, u * 0.13);
    const qs = clamp((p - 0.6) / 0.22, 0, 1);
    if (qs > 0 && qs < 1) drawEmo("🛰️", lerp(W * 1.1, -W * 0.1, qs), H * 0.24, u * 0.1);
    // nuvens na subida e na descida
    if (space < 0.98) {
      ctx.globalAlpha = 1 - space;
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 7; i++) puff(((i * 0.37) % 1) * W, (((i * 0.17 + t * 0.02) % 1.2) - 0.1) * H, u * 0.07);
      ctx.globalAlpha = 1;
    }
    // kart-foguete
    const y = H * 0.76 + Math.sin(t * 0.08) * 6, w = u * 0.32;
    ctx.fillStyle = "#ff6a00";
    flame(flX(), y - w * 0.06, w * 0.9 + Math.random() * w * 0.2, w * 0.22);
    ctx.fillStyle = "#ffe14d";
    flame(flX(), y - w * 0.06, w * 0.5, w * 0.12);
    flightDraw(W / 2, H * SECRET_VAN.space);
    drawKart(flX() + flWob(), y, w, player, 0);
  }

  function drawSecretSea(S, p, u, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2aa8e8");
    g.addColorStop(0.5, "#0f5fa8");
    g.addColorStop(1, "#062a5a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    for (let i = 0; i < 6; i++) {
      const x = W * (i / 5) + Math.sin(t * 0.01 + i) * 40;
      quad(x - 20, 0, x + 30, 0, x + 140, H * 0.8, x - 60, H * 0.8);
    }
    const qw = clamp((p - 0.15) / 0.65, 0, 1);
    if (qw > 0 && qw < 1) {
      ctx.globalAlpha = 0.85;
      drawEmo("🐳", lerp(-W * 0.3, W * 1.3, qw), H * 0.36, u * 0.42);
      ctx.globalAlpha = 1;
    }
    // túnel de vidro
    const cx = W / 2, cy = H * 0.42;
    for (let i = 0; i < 9; i++) {
      const z = (i / 9 + t * 0.01) % 1, sc = 0.04 + z * z * 1.7;
      ctx.strokeStyle = "rgba(190,245,255," + z * 0.55 + ")";
      ctx.lineWidth = 2 + sc * 10;
      ctx.beginPath();
      ctx.ellipse(cx, cy + sc * H * 0.15, W * 0.55 * sc, H * 0.42 * sc, 0, 0, 7);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(120,230,255,0.35)";
    quad(cx - 4, cy, cx + 4, cy, W * 0.95, H, W * 0.05, H);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let i = 0; i < 6; i++) {
      const z = (i / 6 + t * 0.02) % 1, z2 = Math.min(1, z + 0.07);
      const y1 = cy + (H - cy) * z * z, y2 = cy + (H - cy) * z2 * z2;
      quad(cx - (1 + z * z * W * 0.02), y1, cx + (1 + z * z * W * 0.02), y1, cx + (1 + z2 * z2 * W * 0.02), y2, cx - (1 + z2 * z2 * W * 0.02), y2);
    }
    // algas balançando
    ctx.strokeStyle = "#2fbf71";
    ctx.lineCap = "round";
    ctx.lineWidth = 8;
    for (let i = 0; i < 8; i++) {
      const x = (i < 4 ? i * 0.06 : 0.76 + (i - 4) * 0.06) * W + 10, h = H * (0.15 + (i % 3) * 0.06);
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.quadraticCurveTo(x + Math.sin(t * 0.05 + i) * 25, H - h * 0.5, x + Math.sin(t * 0.04 + i) * 15, H - h);
      ctx.stroke();
    }
    ctx.lineCap = "butt";
    drawEmo("🦀", W * 0.13 + Math.sin(t * 0.03) * 20, H, u * 0.1);
    drawEmo("🐚", W * 0.88, H, u * 0.08);
    // bichinhos nadando
    for (const c of S.life) {
      ctx.save();
      ctx.translate(c.x * W, c.y * H + Math.sin(t * 0.05 + c.ph) * 8);
      if (c.dir > 0) ctx.scale(-1, 1);
      drawEmo(c.e, 0, (u * c.s) / 2, u * c.s);
      ctx.restore();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 1.5;
    for (const b of S.bubbles) {
      ctx.beginPath();
      ctx.arc(b.x + Math.sin(b.y * 0.05) * 4, b.y, b.r, 0, 7);
      ctx.stroke();
    }
    // kart dentro de uma bolha
    const y = H * 0.8 + Math.sin(t * 0.06) * 5, w = u * 0.3, fx = flX();
    flightDraw(cx, cy);
    drawKart(fx, y, w, player, 0);
    ctx.fillStyle = "rgba(200,240,255,0.15)";
    circle(fx, y - w * 0.45, w * 0.78);
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(fx, y - w * 0.45, w * 0.78, 0, 7); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.beginPath(); ctx.ellipse(fx - w * 0.4, y - w * 0.85, w * 0.1, w * 0.18, 0.6, 0, 7); ctx.fill();
  }

  function drawSecretSky(S, p, u, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#7fc8ff");
    g.addColorStop(1, "#ffe3f3");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    drawSun(W * 0.82, H * 0.12, u * 0.06);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (let i = 0; i < 8; i++) {
      const z = (i / 8 + t * 0.006) % 1;
      const side = i % 2 ? 1 : -1;
      puff(W / 2 + side * (W * 0.1 + z * z * W * 0.7), H * 0.36 + z * z * H * 0.5, u * (0.02 + z * z * 0.16));
    }
    // escorregador de arco-íris
    const cx = W / 2, cy = H * 0.36, cols = ["#ff5b4d", "#ff9f43", "#ffd23f", "#5cd97a", "#4db5ff", "#a66cff"];
    cols.forEach((c, k) => {
      const a = -1 + k / 3, b = a + 1 / 3;
      ctx.fillStyle = c;
      quad(cx + a * 4, cy, cx + b * 4, cy, cx + b * W * 0.62, H, cx + a * W * 0.62, H);
    });
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 6; i++) {
      const z = (i / 6 + t * 0.02) % 1, z2 = Math.min(1, z + 0.05);
      const y1 = cy + (H - cy) * z * z, y2 = cy + (H - cy) * z2 * z2;
      for (const sd of [-1, 1]) {
        const xa = cx + sd * W * 0.62 * z * z, xb = cx + sd * W * 0.62 * z2 * z2;
        quad(xa - 2, y1, xa + 2, y1, xb + 3, y2, xb - 3, y2);
      }
    }
    for (const c of S.life) {
      ctx.save();
      ctx.translate(c.x * W, c.y * H * 0.8 + Math.sin(t * 0.05 + c.ph) * 10);
      if (c.dir > 0) ctx.scale(-1, 1);
      drawEmo(c.e, 0, (u * c.s) / 2, u * c.s);
      ctx.restore();
    }
    const y = H * 0.82 + Math.sin(t * 0.07) * 5, w = u * 0.3;
    flightDraw(cx, cy);
    ctx.fillStyle = "#fff6b0";
    for (let i = 0; i < 6; i++) sparkle(flX() + (Math.random() - 0.5) * w * 1.3, y - Math.random() * w * 0.9, w * 0.05, t * 0.1 + i);
    drawKart(flX(), y, w, player, 0);
  }

  /* ---------------- Viagem Espacial: viagem entre planetas ---------- */
  let travel = null;
  function beginGP() {
    gp = { race: 0, list: mode === "space" ? SPACE_LIST : CUP_LIST, pts: CHARS.map(() => 0) };
    if (mode === "space") startTravel();
    else startRace(gp.list[0]);
  }
  function startTravel() {
    ensureAudio();
    musicStop();
    engineOff();
    CC = CCS[save.cc] || CCS[0];
    const to = TRACKS[gp.list[gp.race]], from = gp.race > 0 ? TRACKS[gp.list[gp.race - 1]] : null;
    buildTrack(gp.list[gp.race]);
    resetRace();
    for (const r of racers) r.boostT = 1e9;
    travel = { from, to, t: 0, dur: 780, stars: [] };
    bankFly = 0; player.got = 0; player.glide = true; flightStart(true);
    for (let i = 0; i < 140; i++) travel.stars.push({ a: Math.random() * Math.PI * 2, r: Math.random() * Math.max(W, H) * 0.7, v: 0.5 + Math.random() });
    state = "travel";
    show(null);
    musicPlay(3, 1.1);
    sfx.rocket();
  }
  function updateTravel(dt) {
    travel.t += dt; flightUpdate(dt);
    const M = Math.max(W, H) * 0.75;
    for (const st of travel.stars) {
      st.r += (1 + st.r * 0.03) * st.v * dt;
      if (st.r > M) { st.r = Math.random() * 30; st.a = Math.random() * Math.PI * 2; }
    }
    if (travel.t >= travel.dur) endTravel();
  }
  function endTravel() {
    travel = null; fl = null; if (bankFly > 0) Cofre.add(bankFly); bankFly = 0;
    startRace(gp.list[gp.race]);
  }
  function drawTravel() {
    const tr = travel, p = tr.t / tr.dur, u = Math.min(W, H), t = tr.t, cy = H * 0.45;
    const bg = ctx.createRadialGradient(W / 2, cy, 10, W / 2, cy, Math.max(W, H) * 0.8);
    bg.addColorStop(0, "#3a1c86");
    bg.addColorStop(0.5, "#170a44");
    bg.addColorStop(1, "#03020c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    // nebulosa e anéis de luz passando
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 7; i++) { const z = (i / 7 + t * 0.0045) % 1, r = Math.pow(z, 2.4) * Math.max(W, H) * 0.85; if (r < 6) continue; ctx.globalAlpha = z * 0.3; ctx.strokeStyle = "hsl(" + ((i * 51 + t) % 360) + ",90%,60%)"; ctx.lineWidth = 2 + z * z * u * 0.09; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.36, r, r * 1.05, 0, 0, 7); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    // estrelas passando rapidinho (velocidade da luz!)
    ctx.strokeStyle = "#ffffff";
    const M = Math.max(W, H) * 0.75;
    for (const st of tr.stars) {
      ctx.globalAlpha = Math.min(1, st.r / 200);
      ctx.lineWidth = 1 + (st.r / M) * 2;
      const c = Math.cos(st.a), si = Math.sin(st.a);
      ctx.beginPath();
      ctx.moveTo(W / 2 + c * st.r * 0.88, cy + si * st.r * 0.88);
      ctx.lineTo(W / 2 + c * st.r, cy + si * st.r);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    drawSun(W * 0.15, H * 0.15, u * 0.09);
    drawPlanet("jupiter", W * 0.87, H * 0.62 + t * 0.03, u * 0.05);
    if (tr.from) {
      const q = ease(clamp(p / 0.55, 0, 1));
      drawPlanet(tr.from.planet, lerp(W * 0.5, W * 0.06, q), lerp(H * 1.05, H * 0.9, q), lerp(u * 0.55, u * 0.04, q));
    }
    const q2 = ease(clamp((p - 0.2) / 0.8, 0, 1));
    drawPlanet(tr.to.planet, lerp(W * 0.82, W * 0.5, q2), lerp(H * 0.32, H * 0.36, q2), lerp(u * 0.03, u * 0.26, q2));
    // todo mundo voando junto
    const spots = [[0.2, 0.62, 0.14], [0.8, 0.6, 0.14], [0.32, 0.53, 0.1], [0.68, 0.52, 0.1]];
    karts.slice(0, 4).forEach((k, i) => {
      const [sx, sy, sw] = spots[i];
      drawKart(W * sx, H * sy + Math.sin(t * 0.06 + i) * 5, u * sw, k, 0);
    });
    flightDraw(W / 2, H * 0.36);
    drawKart(flX() + flWob(), H * 0.8 + Math.sin(t * 0.07) * 6, u * 0.28, player, 0);
    const cs = clamp(u * 0.05, 15, 28); pill(12, H * 0.16, cs * 4.4, cs * 1.7); Cofre.drawCoin(ctx, 12 + cs, H * 0.16 + cs * 0.85, cs * (0.6 + Math.max(0, coinPop) * 0.02), nowMs * 0.0008); outlined(String(bankFly), 12 + cs * 1.85, H * 0.16 + cs * 0.9, cs * 1.1, "#ffe14d", null, "left");
    if (t < 240) { ctx.globalAlpha = clamp((240 - t) / 40, 0, 1); outlined("Arraste o dedo e pegue as moedas!", W / 2, H * 0.55, fitFont("Arraste o dedo e pegue as moedas!", clamp(u * 0.055, 15, 30), W * 0.9), "#ffe14d", "#2b1d4a"); ctx.globalAlpha = 1; }
    outlined(tr.from ? "🚀 Viajando pelo espaço..." : "🚀 Decolando!", W / 2, H * 0.06, clamp(u * 0.055, 15, 30), "#ffffff", "#2b1d4a");
    const label = "Próxima parada: " + tr.to.name.toUpperCase() + " " + tr.to.icon;
    let ns = clamp(u * 0.08, 20, 48) * (1 + Math.sin(t * 0.08) * 0.04);
    ctx.font = "bold " + Math.round(ns) + "px " + FONT;
    const lw = ctx.measureText(label).width;
    if (lw > W * 0.92) ns *= (W * 0.92) / lw;
    outlined(label, W / 2, H * 0.93, ns, "#ffe14d", "#2b1d4a");
    if (t > 60) {
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 0.1);
      outlined("Pular ⏭", W / 2, H * 0.115, clamp(u * 0.045, 14, 22), "#ffffff", "#2b1d4a");
      ctx.globalAlpha = 1;
    }
    const fade = clamp((t - (tr.dur - 25)) / 25, 0, 1);
    if (fade > 0) {
      ctx.fillStyle = "rgba(255,255,255," + fade + ")";
      ctx.fillRect(0, 0, W, H);
    }
  }

  /* ---------------- Festa do pódio (1º, 2º e 3º lugar) ------------- */
  let party = null;
  const GLITTER = ["#ffffff", "#ffe14d", "#ff9be0", "#9be7ff", "#ffd23f", "#c8a2ff"];

  function afterRace() {
    const p = player.place, me = player.ch, top = finalOrder().slice(0, 3);
    if (p > 3) {
      // fora do pódio: festinha rápida com os 3 primeiros
      startParty({ mini: true, top, place: p, big: "🏁", title: "PÓDIO!", sub: me.name + " chegou em " + p + "º · vamos de novo! 💪", onDone: showResults });
      return;
    }
    startParty({
      top, place: p, big: MEDALS[p - 1],
      title: p === 1 ? me.name.toUpperCase() + (me.fem ? " CAMPEÃ!" : " CAMPEÃO!") : p + "º LUGAR!",
      sub: p === 1 ? "Você ganhou a corrida! 🏁" : "Você subiu no pódio! 🎉",
      say: p === 1 ? "Parabéns, " + me.name + "! Você " + (me.fem ? "é a campeã!" : "é o campeão!")
        : p === 2 ? "Uau, " + me.name + "! Segundo lugar!" : "Muito bem, " + me.name + "! Terceiro lugar!",
      onDone: showResults,
    });
  }

  function startParty(o) {
    const mini = !!o.mini, grand = !mini && o.place === 1;
    party = { ...o, mini, grand, t: 0, fx: [], glitter: [], balloons: [], nextBoom: 5 };
    for (let i = 0; i < (mini ? 30 : grand ? 170 : 80); i++) {
      party.glitter.push({ x: Math.random() * W, y: Math.random() * H, vy: 0.4 + Math.random() * 1.3, s: 3 + Math.random() * 7, ph: Math.random() * 9, c: GLITTER[i % GLITTER.length] });
    }
    for (let i = 0; i < (mini ? 5 : grand ? 22 : 12); i++) {
      party.balloons.push({ x: Math.random() * W, y: H + Math.random() * H, vy: 0.8 + Math.random() * 1.4, hue: Math.floor(Math.random() * 360), ph: Math.random() * 9, s: 0.7 + Math.random() * 0.6 });
    }
    for (const r of party.top) { r.spinT = 0; r.boostT = 0; r.driftT = 0; r.driftLvl = 0; r.smallT = 0; r.jumpH = 0; r.trickA = 0; }
    if (party.top.includes(player)) player.starT = 1e9; // kart arco-íris brilhando
    state = "party";
    show(null);
    engineOff();
    musicStop();
    confetti.length = 0;
    if (mini) {
      sfx.lap();
      musicPlay(4, 1.15);
      spawnConfetti(60);
      return;
    }
    sfx.win();
    setTimeout(() => { if (state === "party") musicPlay(4, 1); }, 900);
    spawnConfetti(grand ? 320 : 160);
    try { if (navigator.vibrate) navigator.vibrate([90, 60, 90, 60, 250]); } catch (e) { /* ok */ }
    // voz comemorando com o nome dela
    try {
      if (!save.muted && window.speechSynthesis && o.say) {
        const u = new SpeechSynthesisUtterance(o.say);
        u.lang = "pt-BR";
        u.pitch = 1.4;
        u.rate = 1.0;
        setTimeout(() => window.speechSynthesis.speak(u), 600);
      }
    } catch (e) { /* sem voz, tudo bem */ }
  }

  function endParty() {
    const done = party.onDone;
    party = null;
    player.starT = 0;
    musicStop();
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* ok */ }
    done();
  }

  function boom() {
    const u = Math.min(W, H), hue = Math.floor(Math.random() * 360);
    const x = W * (0.1 + Math.random() * 0.8), y = H * (0.08 + Math.random() * 0.4);
    const n = 50, k = u / 420;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.1, v = (2.2 + Math.random() * 3.6) * k;
      party.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 55 + Math.random() * 35, max: 90, hue: hue + Math.random() * 40, s: (1.6 + Math.random() * 2.2) * k });
    }
    if (party.fx.length > 700) party.fx.splice(0, party.fx.length - 700);
    sfx.pop();
  }

  function updateParty(dt) {
    const p = party;
    p.t += dt;
    p.nextBoom -= dt;
    if (p.nextBoom <= 0) {
      boom();
      if (Math.random() < (p.grand ? 0.7 : 0.35)) boom();
      p.nextBoom = p.mini ? 35 + Math.random() * 30 : p.grand ? 7 + Math.random() * 14 : 16 + Math.random() * 28;
    }
    if (p.mini && p.t > 240) { endParty(); return; }
    for (let i = p.fx.length - 1; i >= 0; i--) {
      const f = p.fx[i];
      f.x += f.vx * dt; f.y += f.vy * dt;
      f.vy += 0.045 * dt; f.vx *= 0.985; f.vy *= 0.985;
      f.life -= dt;
      if (f.life <= 0) p.fx.splice(i, 1);
    }
    for (const g of p.glitter) { g.y += g.vy * dt; g.x += Math.sin(p.t * 0.03 + g.ph) * 0.4; if (g.y > H + 10) { g.y = -10; g.x = Math.random() * W; } }
    for (const b of p.balloons) { b.y -= b.vy * dt; if (b.y < -120) { b.y = H + 60; b.x = Math.random() * W; } }
  }

  function sparkle(x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    quad(0, -s, s * 0.28, 0, 0, s, -s * 0.28, 0);
    quad(-s, 0, 0, -s * 0.28, s, 0, 0, s * 0.28);
    ctx.restore();
  }

  function drawParty() {
    const p = party, t = p.t, u = Math.min(W, H), land = W > H;
    // fundo com raios de arco-íris girando
    const bg = ctx.createRadialGradient(W / 2, H * 0.6, 10, W / 2, H * 0.6, Math.max(W, H) * 0.85);
    bg.addColorStop(0, "#7a3fc4");
    bg.addColorStop(1, "#160b38");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H * 0.62);
    ctx.rotate(t * 0.004);
    const R = Math.max(W, H) * 1.2;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      ctx.fillStyle = "hsla(" + Math.floor((i * 20 + t * 2) % 360) + ",95%,65%,0.16)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R);
      ctx.lineTo(Math.cos(a + Math.PI / 18) * R, Math.sin(a + Math.PI / 18) * R);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // fogos de artifício
    ctx.globalCompositeOperation = "lighter";
    for (const f of p.fx) {
      ctx.globalAlpha = clamp(f.life / 60, 0, 1) * (0.55 + Math.random() * 0.45);
      ctx.fillStyle = "hsl(" + Math.floor(f.hue % 360) + ",100%," + (55 + Math.random() * 25) + "%)";
      circle(f.x, f.y, f.s);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    // balões subindo
    for (const b of p.balloons) {
      const bx = b.x + Math.sin(t * 0.02 + b.ph) * 12, r = u * 0.05 * b.s;
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx, b.y + r * 1.2);
      ctx.quadraticCurveTo(bx + 8, b.y + r * 2.2, bx, b.y + r * 3.2);
      ctx.stroke();
      ctx.fillStyle = "hsl(" + b.hue + ",90%,62%)";
      ctx.beginPath();
      ctx.ellipse(bx, b.y, r * 0.85, r * 1.1, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.ellipse(bx - r * 0.3, b.y - r * 0.4, r * 0.18, r * 0.3, -0.4, 0, 7);
      ctx.fill();
    }

    // pódio com os 3 primeiros
    const bw = Math.min(W * 0.28, 170, land ? H * 0.32 : 999), baseY = H * 0.9;
    if (p.grand) {
      // arco-íris gigante atrás do pódio
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = bw * 0.16;
      ["#ff5b4d", "#ff9f43", "#ffd23f", "#5cd97a", "#4db5ff", "#a66cff"].forEach((c, k) => {
        ctx.strokeStyle = c;
        ctx.beginPath();
        ctx.arc(W / 2, baseY, bw * (1.9 - k * 0.16) + Math.sin(t * 0.05) * 4, Math.PI, Math.PI * 2);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
    const spots = [
      { place: 2, x: W / 2 - bw * 1.04, h: H * 0.15, c: "#e4ebf2", d: "#9fb0c2" },
      { place: 1, x: W / 2, h: H * 0.21, c: "#ffd23f", d: "#d9a400" },
      { place: 3, x: W / 2 + bw * 1.04, h: H * 0.11, c: "#f0a35e", d: "#c07030" },
    ];
    for (const sp of spots) {
      const top = baseY - sp.h;
      ctx.fillStyle = sp.d;
      ctx.fillRect(sp.x - bw / 2, top, bw, sp.h);
      ctx.fillStyle = sp.c;
      ctx.fillRect(sp.x - bw / 2 + 4, top + 4, bw - 8, sp.h - 4);
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.fillRect(sp.x - bw / 2 + 4, top + 4, bw - 8, Math.max(4, sp.h * 0.08));
      outlined(String(sp.place), sp.x, top + sp.h * 0.55, Math.min(sp.h * 0.6, bw * 0.6), "#ffffff", sp.d);
      const r = p.top[sp.place - 1];
      if (!r) continue;
      const kw = bw * 0.78, me = r.isPlayer;
      const jump = me ? Math.abs(Math.sin(t * 0.09)) * u * 0.07 : Math.abs(Math.sin(t * 0.05 + sp.place)) * u * 0.012;
      if (me) {
        ctx.fillStyle = "rgba(255,240,150,0.25)";
        circle(sp.x, top - kw * 0.45 - jump, kw * 0.85);
      }
      drawKart(sp.x, top, kw, r, jump, true);
      if (p.grand && me) {
        ctx.fillStyle = "#ffe14d";
        for (let i = 0; i < 12; i++) {
          const a = t * 0.05 + (i / 12) * Math.PI * 2;
          sparkle(sp.x + Math.cos(a) * kw * 0.95, top - kw * 0.45 - jump + Math.sin(a) * kw * 0.75, kw * (0.05 + 0.03 * Math.abs(Math.sin(t * 0.1 + i))), a);
        }
      }
      if (sp.place === 1) drawEmo("👑", sp.x, top - jump - kw * 0.98, kw * 0.42);
    }

    // medalha / troféu girando com brilhos
    const ms = u * (land ? 0.26 : 0.22), wob = Math.sin(t * 0.06) * 0.12;
    const medals = land ? [[W * 0.12, H * 0.62], [W * 0.88, H * 0.62]] : [[W / 2, H * 0.37]];
    for (const [mx, my] of medals) {
      ctx.save();
      ctx.translate(mx, my - ms / 2 + Math.sin(t * 0.05) * 6);
      ctx.rotate(wob);
      drawEmo(p.big, 0, ms / 2, ms);
      ctx.restore();
      ctx.fillStyle = "#fff6b0";
      for (let i = 0; i < 8; i++) {
        const a = t * 0.03 + (i / 8) * Math.PI * 2, rr = ms * 0.75;
        sparkle(mx + Math.cos(a) * rr, my - ms / 2 + Math.sin(a) * rr, ms * (0.07 + 0.05 * Math.abs(Math.sin(t * 0.1 + i))), a);
      }
    }

    // título brilhante
    let ts = clamp(u * 0.12, 28, 76) * (1 + Math.sin(t * 0.08) * 0.05);
    ctx.font = "900 " + Math.round(ts) + "px " + FONT;
    const tw = ctx.measureText(p.title).width;
    if (tw > W * 0.92) ts *= (W * 0.92) / tw;
    ctx.font = "900 " + Math.round(ts) + "px " + FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    const ty = H * (land ? 0.13 : 0.11);
    const grad = ctx.createLinearGradient(W / 2 - W * 0.4, 0, W / 2 + W * 0.4, 0);
    for (let i = 0; i <= 4; i++) grad.addColorStop(i / 4, "hsl(" + Math.floor((t * 3 + i * 50) % 360) + ",100%,65%)");
    ctx.lineWidth = ts * 0.32;
    ctx.strokeStyle = "#2b1d4a";
    ctx.strokeText(p.title, W / 2, ty);
    ctx.lineWidth = ts * 0.14;
    ctx.strokeStyle = "#ffffff";
    ctx.strokeText(p.title, W / 2, ty);
    ctx.fillStyle = grad;
    ctx.fillText(p.title, W / 2, ty);
    let ss = clamp(u * 0.05, 15, 28);
    ctx.font = "bold " + Math.round(ss) + "px " + FONT;
    const sw = ctx.measureText(p.sub).width;
    if (sw > W * 0.92) ss *= (W * 0.92) / sw;
    outlined(p.sub, W / 2, ty + ts * 0.95, ss, "#fff6b0", "#2b1d4a");

    // purpurina caindo por cima de tudo
    for (const g of p.glitter) {
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.12 + g.ph));
      ctx.fillStyle = g.c;
      sparkle(g.x, g.y, g.s, t * 0.05 + g.ph);
    }
    ctx.globalAlpha = 1;
    for (const f of confetti) {
      ctx.fillStyle = f.c;
      ctx.fillRect(f.x, f.y, f.s, f.s * 0.6);
    }

    if (t > (p.mini ? 40 : 150)) {
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 0.1);
      outlined("Toque para continuar ▶", W / 2, H * 0.955, clamp(u * 0.045, 14, 24), "#ffffff", "#2b1d4a");
      ctx.globalAlpha = 1;
    }
  }

  function pause() {
    if (!(state === "race" || state === "count" || state === "finish")) return;
    pausedFrom = state;
    state = "pause";
    music.paused = true;
    engineSet(0, 0);
    show("pause");
  }
  function resume() {
    if (state !== "pause") return;
    state = pausedFrom;
    music.paused = false;
    show(null);
  }

  $("cup-btn").addEventListener("click", () => { mode = "cup"; show("setup"); });
  $("free-btn").addEventListener("click", () => { mode = "free"; show("setup"); });
  $("space-btn").addEventListener("click", () => { mode = "space"; show("setup"); });
  $("setup-go").addEventListener("click", () => {
    if (mode === "free") show("track");
    else beginGP();
  });
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => show(b.dataset.go)));
  $("resume-btn").addEventListener("click", resume);
  // sair no meio não perde as moedas que ela já pegou
  function guardaMoedas() { if (player && player.got > 0) { Cofre.add(player.got); player.got = 0; } }
  addEventListener("tempo-acabou", guardaMoedas);
  $("quit-btn").addEventListener("click", () => { window.Nuvem.saiu(); guardaMoedas(); goMenu(); });
  window.Nuvem.configura({ onde: () => (["race", "count", "pause"].includes(state) && player ? { Onde: TRACKS[trackIdx].name, "Nível": CC.label, Moedas: player.got, Segundos: Math.round(raceT / 60), Lugar: player.rank || "", Volta: player.lap || "" } : null) });
  $("casa-btn").addEventListener("click", () => { guardaMoedas(); location.href = "../"; });
  muteBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    save.muted = !save.muted;
    persist();
    ensureAudio();
    applyMute();
  });
  // som só pode começar depois do primeiro toque
  document.addEventListener("pointerdown", () => {
    ensureAudio();
    if (state === "menu" && !music.on) musicPlay(0, 0.9);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { pause(); if (AC) AC.suspend().catch(() => {}); }
    else if (AC) AC.resume().catch(() => {});
  });

  /* ---------------- Loop principal ---------------------------------- */
  let lastT = 0, nowMs = 0;
  function loop(t) {
    if (lastT && state !== "menu" && state !== "pause") governor(t - lastT);
    const dt = Math.min((t - lastT) / 16.667, 3) || 1;
    lastT = t;
    nowMs = t;
    try { pollPad(); } catch (e) { /* sem controle, segue o jogo */ }
    try {
      if (state === "travel") { updateTravel(dt); if (travel) drawTravel(); syncButtons(); requestAnimationFrame(loop); return; }
      if (state === "party") { updateParty(dt); updateFx(dt); if (party) drawParty(); else draw(); syncButtons(); requestAnimationFrame(loop); return; }
      if (state === "count") updateCount(dt);
      else if (state !== "pause") update(dt);
      updateFx(dt);
      draw();
      syncButtons();
    } catch (e) {
      // nunca deixar o jogo morrer em silêncio
      if (window.console) console.error(e);
    }
    requestAnimationFrame(loop);
  }

  // ganchos para testes automáticos
  window.__corrida = {
    step(n) { for (let i = 0; i < n; i++) { if (state === "count") updateCount(1); else if (state === "race" || state === "finish") update(1); } }, set cc(i) { save.cc = i; },
    get mis() { return mis; }, get hazs() { return hazs; }, get dyn() { return dyn; }, get fl() { return fl; }, get N() { return N; }, get segs() { return segments; },
    steer(x) { targetNX = x; }, rain() { rainT = 520; }, startRace, get TRACKS() { return TRACKS; }, set mode(m) { mode = m; }, beginGP,
    toSeg(i, back) { player.z = Math.floor((player.z - lineZ) / trackLen) * trackLen + lineZ + (i - START) * SEG_L - (back || 0); },
    get state() { return state; },
    get player() { return player; },
    get racers() { return racers; },
    finishLap() { player.z = lineZ + player.lap * trackLen - 300; },
    give(it) { player.item = it; player.itemN = 1; },
    toSecret(dist) {
      const i = segments.findIndex((sg) => sg.secret);
      if (i < 0) return null;
      player.z = Math.floor((player.z - lineZ) / trackLen) * trackLen + lineZ + (i - START) * SEG_L - dist;
      return segments[i].secret;
    },
    get secret() { return secret && secret.kind; },
    get belly() { return belly; }, get rexIx() { return rexIx; }, save, engole() { dino.turn = true; dino.introDone = true; dino.introT = 0; eatRacer(player); }, atira: bellyShoot,
    get dino() { return dino && { mode: dino.mode, gap: Math.round(player.z - dino.z), target: dino.target && dino.target.name }; },
    dinoChase(gap) { dino.mode = "chase"; dino.z = player.z - gap; },
    toBomb() {
      const i = segments.findIndex((sg) => sg.bombs && sg.bombs.length === 1);
      player.z = Math.floor((player.z - lineZ) / trackLen) * trackLen + lineZ + (i - START) * SEG_L - 1500;
      targetNX = 0; player.x = 0;
      return i;
    },
    rexBg(ms) { rexBgShift = ms - nowMs; },
    dinoWake() { dino.mode = "wait"; dino.t = 0; },
    playerLast() { for (const k of karts) k.z = Math.max(k.z, player.z + 2500); },
    dinoRest() { dino.mode = "rest"; dino.t = 99999; dino.z = player.z - 20000; player.eatenT = 0; },
    rivalsFinish() { for (const k of karts) k.z = lineZ + LAPS * trackLen + 50; },
  };

  const lojaFx = { onBuy: () => { ensureAudio(); sfx.star(); sfx.big(); }, onUse: () => sfx.blip(), onNo: () => sfx.bump() };
  Cofre.button($("loja"), lojaFx); Cofre.button($("loja2"), lojaFx);
  applyMute();
  buildPickers();
  refreshPickers();
  goMenu();
  // o menu geral pode abrir direto na copa, na corrida livre ou no espaço
  const atalho = { "#copa": "cup", "#livre": "free", "#espaco": "space" }[location.hash];
  if (atalho) { mode = atalho; show("setup"); }
  requestAnimationFrame(loop);
})();
