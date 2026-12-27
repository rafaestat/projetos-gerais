/* ====================================================================
   ASA-DELTA DA LARA — corrida só no ar, em 3D
   - Arraste o dedo: a Lara voa para lá. Moedas enchem o TURBO (botão da
     mão esquerda). Aros dão impulso; presentes dão poderes.
   - Cinco lugares, cada um com um convidado que voa na frente soltando
     moedas, uma cena grande e um portal secreto.
   - Ninguém cai nem perde: trombada só atrasa um pouquinho.
   O motor 3D está em gl.js; os lugares e bonecos, em mundo.js.
   ==================================================================== */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id), Cofre = window.Cofre, Som = window.Som, sfx = Som.sfx;
  const cv = $("mundo"), hc = $("hud"), g = hc.getContext("2d");
  const G = window.Motor3D(cv);
  if (!G) { $("sem3d").classList.remove("hidden"); $("menu").classList.add("hidden"); return; }
  const W3 = window.criaMundo(G), { CURSOS, M, MARCO, GALERA, PED, AR, S, C, clamp, ss, hs } = W3, { trs, mul } = G, TAU = Math.PI * 2;
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); guardaMoedas(); }); cv.addEventListener("webglcontextrestored", () => location.reload());
  const FONT = "'Comic Sans MS','Chalkboard SE','Trebuchet MS',system-ui,sans-serif", OUT = "#2b1d4a";
  const rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], lerp = (a, b, k) => a + (b - a) * k, seg = (v, dt) => 1 - Math.exp(-dt * v);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------------- salvo neste aparelho ---------------- */
  const KEY = "asaDelta.v1", save = { muted: false, curso: 0, nivel: 1, estrelas: {}, melhor: {}, recorde: {}, voos: 0, portais: 0, aros: 0, ouro: 0 };
  Object.assign(save, Som.ler(KEY)); for (const k of ["estrelas", "melhor", "recorde"]) if (!save[k] || typeof save[k] !== "object") save[k] = {};
  const persist = () => { save.muted = Som.mudo; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* tudo bem */ } };
  const NIVEIS = [{ n: "Passeio", e: "🕊️", v: 24 }, { n: "Fácil", e: "🐢", v: 27, sk: 1, obs: 0.5, solta: 0.09 }, { n: "Médio", e: "🐇", v: 30, sk: 1.05, obs: 0.8, solta: 0.17 }, { n: "Rápido", e: "🚀", v: 34, sk: 1.1, obs: 1.05, solta: 0.25 }];

  /* ---------------- tela ---------------- */
  let W = 1, H = 1, dpr = 1, Q = 1, lentos = 0, quadros = 0;
  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1900000 / Math.max(1, W * H))) * Q; cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr); G.tamanho(W, H);
    const d = Math.min(devicePixelRatio || 1, 2); hc.width = Math.floor(W * d); hc.height = Math.floor(H * d); g.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener("resize", resize); resize();
  function regula(ms) { if (ms > 200 || ms <= 0) return; quadros++; if (ms > 23) lentos++; if (quadros >= 90) { if (lentos > 50 && Q > 0.55) { Q = Q > 0.8 ? 0.75 : 0.55; resize(); } quadros = lentos = 0; } }

  /* ---------------- figurinhas (sprites) ---------------- */
  const pt = (casa, fn, t) => G.pinta(casa, fn, t), rad = (c, R, ...cs) => { const k = c.createRadialGradient(0, 0, 0, 0, 0, R); cs.forEach((v, i) => k.addColorStop(i / (cs.length - 1), v)); return k; };
  pt(0, (c, R) => { c.fillStyle = rad(c, R, "rgba(255,255,255,1)", "rgba(255,255,255,0.35)", "rgba(255,255,255,0.08)", "rgba(255,255,255,0)"); c.fillRect(-R, -R, R * 2, R * 2); });
  pt(1, (c, R) => { Cofre.star(c, 0, R * 0.06, R * 0.9, R * 0.4); c.fillStyle = "#fff"; c.fill(); }); pt(2, (c, R) => { Cofre.heart(c, 0, R * 0.1, R * 0.62); c.fillStyle = "#fff"; c.fill(); });
  pt(3, (c, R) => { for (const [x, y, r] of [[0, 0, 0.5], [-0.35, 0.1, 0.4], [0.35, 0.05, 0.42], [0.05, -0.35, 0.4], [0, 0.3, 0.4]]) { c.save(); c.translate(x * R, y * R); c.fillStyle = rad(c, r * R * 1.3, "rgba(255,255,255,0.75)", "rgba(255,255,255,0.5)", "rgba(255,255,255,0)"); c.fillRect(-R, -R, R * 2, R * 2); c.restore(); } });
  pt(4, (c, R) => { Cofre.star(c, 0, 0, R * 0.95, R * 0.13, 4); c.fillStyle = "#fff"; c.fill(); }); pt(5, (c, R) => { c.fillStyle = rad(c, R, "#ffffff", "#ffffff", "rgba(255,255,255,0)"); c.beginPath(); c.arc(0, 0, R * 0.9, 0, TAU); c.fill(); });
  pt(6, (c, R) => { c.strokeStyle = "#fff"; c.lineWidth = R * 0.16; c.beginPath(); c.arc(0, 0, R * 0.8, 0, TAU); c.stroke(); }); pt(7, (c, R) => { c.fillStyle = "#fff"; c.fillRect(-R * 0.7, -R * 0.5, R * 1.4, R); });
  ["coracao", "bolha", "estrela", "arco", "moeda"].forEach((id, i) => pt(8 + i, (c, R) => Cofre.drawTrail(c, id, 0, 0, R * 0.72, 1, i === 3 ? 0 : 1))); const RASTRO = { coracao: 8, bolha: 9, estrela: 10, arco: 5, moeda: 12 };
  let chap = null; function pintaChapeu() { if (chap === Cofre.hat) return; chap = Cofre.hat; pt(16, (c, R) => { if (!chap) return; c.scale(R / 2.6, R / 2.6); Cofre.drawHat(c, chap, 0.13, 0.4); }, 2); }

  let parts = [];
  function faz(casa, x, y, z, o) { if (parts.length < 420) parts.push(Object.assign({ casa, x, y, z, vx: 0, vy: 0, vz: 0, g: 0, vida: 0.7, t: 0, tam: 0.5, cres: 0, col: "#ffffff", a: 1, luz: false, giro: 0, vg: 0 }, o)); }
  function estoura(x, y, z, n, casa, cols, v, tam, o) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), b = Math.acos(rand(-1, 1)), k = v * rand(0.5, 1); faz(casa, x, y, z, Object.assign({ vx: C(a) * S(b) * k, vy: C(b) * k, vz: S(a) * S(b) * k + (o && o.junto ? -p.v * 0.8 : 0), vida: rand(0.5, 1), tam: tam * rand(0.6, 1.3), col: pick(cols), giro: rand(0, 6), vg: rand(-6, 6) }, o)); } }

  /* ---------------- partida ---------------- */
  let estado = "menu", antesPausa = "", T = 0, c = CURSOS[clamp(save.curso | 0, 0, 4)], nv = NIVEIS[clamp(save.nivel | 0, 0, 3)], tempo = 0, contaT = 0, fimT = 0, tremor = 0, clarao = 0, avisou = {}, lugar = 8, lugarPop = 0, moedaPop = 0, txts = [], banco = 0;
  const p = {}; let rivais = [], moedas = [], objs = [], marcos = [], guia = null, cena = null, bonus = null, final = null, aroN = 0, aroErr = 0, mis = {};
  const mundoX = (s, x) => c.px(s) + x, mundoY = (s, y) => c.b + c.py(s) + y, rumo = (s) => -Math.atan((c.px(s + 4) - c.px(s - 4)) / 8);
  const LX = 5.6, LY0 = -4.2, LY1 = 5;
  const moeda = (s, x, y, big) => moedas.push({ s, x: clamp(x, -LX - 0.6, LX + 0.6), y: clamp(y, LY0, LY1 + 0.6), big: !!big });
  function texto(s, o) { txts.push(Object.assign({ s, t: 0, vida: 1.5, tam: 34, col: "#ffe14d", y: 0.3 }, o)); if (txts.length > 2) txts.shift(); }

  // desenhos feitos de moedas
  const LETRA = { L: ["1000", "1000", "1000", "1000", "1111"], A: ["0110", "1001", "1111", "1001", "1001"], R: ["1110", "1001", "1110", "1010", "1001"] };
  const DES = {
    linha(s, x, y) { for (let i = 0; i < 9; i++) moeda(s + i * 3, x, y, i === 8); return 30; }, onda(s, x, y) { for (let i = 0; i < 14; i++) moeda(s + i * 3, S(i * 0.45) * 3.6, y * 0.5 + C(i * 0.45) * 1.4, i === 13); return 45; },
    circulo(s, x, y) { for (let i = 0; i < 10; i++) moeda(s, x * 0.5 + C(i * 0.628) * 1.7, y * 0.6 + S(i * 0.628) * 1.7); moeda(s, x * 0.5, y * 0.6, true); return 16; }, helice(s) { for (let i = 0; i < 20; i++) moeda(s + i * 2.4, C(i * 0.52) * 2.6, 0.5 + S(i * 0.52) * 2.4); return 52; },
    coracao(s, x, y) { for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; moeda(s, x * 0.4 + 1.9 * Math.pow(S(a), 3), y * 0.5 + (13 * C(a) - 5 * C(2 * a) - 2 * C(3 * a) - C(4 * a)) * 0.125); } return 16; }, arco(s, x, y) { for (let i = 0; i < 11; i++) moeda(s + i * 2.6, x, -3 + S((i / 10) * Math.PI) * 6.5, i === 5); return 32; },
    dupla(s, x, y) { for (let i = 0; i < 9; i++) { moeda(s + i * 3, -3.2, y * 0.5); moeda(s + i * 3, 3.2, -y * 0.3); } return 30; }, lara(s) { [..."LARA"].forEach((L, k) => LETRA[L].forEach((r, j) => [...r].forEach((b, i) => { if (b === "1") moeda(s + k * 13, (i - 1.5) * 1.15, 3 - j * 1.15); }))); return 62; },
  };
  function monta() {
    moedas = []; objs = []; marcos = c.marcos.map(([s, d, k]) => ({ s, d, k })); const L = c.L, janG = [L * 0.16, L * 0.3], sc = [L * 0.44, L * 0.8], sp = L * 0.6; let s = 95, des = [], n = 0;
    guia = { a: janG[0], b: janG[1], k: 0, on: false, prox: 0, n: 0 }; cena = { s: sc.slice(), i: 0, on: null }; bonus = null; objs.push({ k: "portal", s: sp, x: pick([-4.6, 4.6]), y: rand(-3.4, -1.8), r: 2.1 }); for (let i = 0; i < 6; i++) moeda(sp - 34 + i * 5, objs[0].x * (0.3 + i * 0.12), objs[0].y * (0.3 + i * 0.12));
    objs[0].dica = true;
    let laraEm = Math.floor(rand(3, 7));
    while (s < L - 130) {
      if (s > janG[0] - 20 && s < janG[1] + 30) { s = janG[1] + 40; continue; } const naCena = sc.find((q) => s > q - 85 && s < q + 95); if (naCena) { s = naCena + 100; continue; } if (s > sp - 45 && s < sp + 20) { s = sp + 25; continue; }
      const x = rand(-4, 4), y = rand(-2.6, 3.4); n++;
      if (n === laraEm) { objs.push({ k: "lara", s: s - 4 }); s += DES.lara(s) + 22; continue; }
      if (n % 3 === 2) { const a = rand(0, 6), q = 5; for (let i = 0; i < q; i++) objs.push({ k: "aro", s: s + i * 17, x: S(a + i * 0.62) * 3.2, y: 0.4 + C(a * 1.3 + i * 0.7) * 2, r: 2.3, i, n: q, g: n }); s += q * 17 + 18; }
      else { if (!des.length) des = shuffle(["linha", "onda", "circulo", "helice", "coracao", "arco", "dupla"]); s += DES[des.pop()](s, x, y) + 17; }
      if (n % 4 === 1) { for (const q of [-3.4, 0, 3.4]) objs.push({ k: "caixa", s: s + 4, x: q, y: rand(-1.5, 2.5), r: 1.25 }); s += 24; }
      if (n % 5 === 3) { objs.push({ k: "fofa", s: s + 2, x: rand(-3.5, 3.5), y: rand(-1.5, 2.5), r: 2 }); s += 14; }
      if (nv.obs && s > 200) { let q = nv.obs; while (q > 0) { if (Math.random() < q) { poe(s + 8); s += 20; } q--; } }
    }
    objs.push({ k: "fim", s: L }); ordena();
  }
  const ordena = () => { objs.sort((a, b) => a.s - b.s); moedas.sort((a, b) => a.s - b.s); };
  function poe(s, k) {
    k = k || pick(c.obst); const o = { k, s, x: rand(-4, 4), y: rand(-2.5, 3.5), r: 1.1, ph: rand(0, 6), hit: true }; o.x0 = o.x; o.y0 = o.y;
    if (k === "balao") { o.r = 2; o.y0 -= 2; } else if (k === "trovoada") o.r = 1.9; else if (k === "rocha") o.r = 1.4; else if (k === "helicoptero") o.r = 1.6; else if (k === "ptero") o.r = 1.3; else if (k === "meteoro") { o.r = 1.2; o.cai = 1; } else if (k === "bolaNeve") { o.r = 1.1; o.lado = pick([-1, 1]); } else if (k === "pescoco") { o.r = 1.5; o.y0 = rand(-1, 3); }
    if (k === "gaivota") for (const [a, b] of [[-1.7, 0.6], [1.7, 0.6]]) objs.push({ ...o, s: s + 1.5, dx: a, dy: b }); objs.push(o); return o;
  }

  function novoVoo(ci, ni) {
    ler = null;     guardaMoedas(); c = CURSOS[ci]; nv = NIVEIS[ni]; save.curso = ci; save.nivel = ni; pintaChapeu(); limpaChao();
    Object.assign(p, { s: 0, x: 0, y: 0, tx: 0, ty: 0.4, vx: 0, vy: 0, v: nv.v * 0.5, roll: 0, pit: 0, boost: 0, turbo: 0, en: 0, cheioT: 0, inv: 0, giro: 0, lento: 0, bolha: 0, ima: 0, estrela: 0, n: 0, ph: 0, lugar: 0, zs: 0 });
    const ordem = shuffle([1, 2, 3, 4, 5, 6, 7]); rivais = ni ? ordem.map((i, k) => ({ g: GALERA[i], s: 7 + k * 4.2, x: [-3.6, 3.6, 0, -4.6, 4.6, -1.8, 2][k], y: [1, 1.8, 2.8, -1, 0.4, -1.6, 0][k], tx: 0, ty: 0, tt: 0, v: nv.v * 0.5, sk: nv.sk + (k - 3) * 0.011, ph: rand(0, 6), roll: 0, bate: 0, lugar: 0 })) : [];
    for (const r of rivais) { r.tx = r.x; r.ty = r.y; } parts = []; txts = []; tempo = 0; tremor = clarao = 0; avisou = {}; lugar = ni ? 8 : 1; aroN = 0; mis = { moedas: 0, portal: 0, esc: 0 }; final = null; monta(); chao(-240, 330, 99);
  }
  function comeca(ci, ni) {
    Som.init(); novoVoo(ci, ni); persist(); estado = "conta"; contaT = 0; camK = 0; Som.musica(null); telas(null); texto(c.icone + " " + c.nome, { tam: 40, vida: 2, col: "#ffffff", y: 0.2 }); acorda();
  }
  let wl = null; async function acorda() { try { if ("wakeLock" in navigator && !wl) { wl = await navigator.wakeLock.request("screen"); wl.addEventListener("release", () => { wl = null; }); } } catch (e) { /* ok */ } }
  function guardaMoedas() { if (banco > 0) Cofre.add(banco); banco = 0; }

  function ganha(n, som) { p.n += n; banco += n; mis.moedas += n; moedaPop = 1; if (som !== false) sfx.coin(); if (p.turbo <= 0) { const a = p.en; p.en = Math.min(1, p.en + n / 22); if (a < 1 && p.en >= 1) { sfx.pronto(); p.cheioT = 0; } } }
  function turbo() { if (estado !== "voo" || p.en < 1 || p.turbo > 0) return; p.en = 0; p.turbo = 3; sfx.turbo(); vibra(80); tremor = 0.5; texto("TURBO!", { tam: 54, vida: 1, col: "#7fe7ff" }); mis.turbo = 1; }
  function vibra(n) { try { if (!Som.mudo && navigator.vibrate) navigator.vibrate(n); } catch (e) { /* ok */ } }
  const PODER = { ima: ["🧲 ÍMÃ!", "#ff9bc6"], bolha: ["🫧 BOLHA!", "#bdf0ff"], estrela: ["🌟 SUPER LARA!", "#ffe14d"], chuva: ["🪙 CHUVA DE MOEDAS!", "#ffd23f"], turbo: ["🚀 TURBO CHEIO!", "#7fe7ff"] };
  function poder(k) {
    k = k || pick(["ima", "bolha", "estrela", "chuva", "turbo"]); sfx.gift(); texto(PODER[k][0], { tam: 40, vida: 1.6, col: PODER[k][1] }); if (k === "ima") p.ima = 9; else if (k === "bolha") p.bolha = 1; else if (k === "estrela") p.estrela = 6; else if (k === "turbo") { p.en = 1; p.cheioT = 0; }
    else { for (let i = 0; i < 34; i++) moeda(p.s + 24 + i * 1.7, rand(-4.5, 4.5), rand(-3, 4), i % 11 === 0); ordena(); }
  }
  function tromba(o, nome) {
    if (p.inv > 0 || p.estrela > 0) { if (p.estrela > 0) { estoura(mundoX(p.s, p.x), mundoY(p.s, p.y), -p.s - 1, 14, 1, AR, 9, 0.5, { luz: true, junto: true }); sfx.pop(); ganha(2, false); } return false; }
    if (p.bolha) { p.bolha = 0; p.inv = 1.2; sfx.pop(); estoura(mundoX(p.s, p.x), mundoY(p.s, p.y) + 0.6, -p.s, 16, 9, ["#ffffff"], 7, 0.6, { junto: true }); texto("A BOLHA SALVOU!", { tam: 30, col: "#bdf0ff" }); return false; }
    p.inv = 1.8; p.giro = 0.9; p.lento = 0.8; tremor = 1; sfx.hit(); vibra(120); mis.batidas = (mis.batidas || 0) + 1; texto(nome || pick(["OPA!", "UI!", "EITA!"]), { tam: 44, vida: 0.9, col: "#ff9bc6" }); const n = Math.min(5, p.n); p.n -= n; banco = Math.max(0, banco - n); for (let i = 0; i < n; i++) moeda(p.s + 16 + i * 3, p.x + rand(-2, 2), p.y + rand(-1.5, 1.5)); ordena(); return true;
  }

  /* ---------------- voo das palavras (vem da Escolinha dos Dinos) ----------------
     Sem rivais e sem trombada: a cada sílaba aparecem três aros e ela passa
     pelo certo. Errou ou passou reto, os mesmos aros voltam lá na frente. */
  let ler = null; const Voz = window.Voz, Lic = window.Licoes, LERK = "laraLer.v1", dizL = (s) => (Som.ler(LERK).letra === "minusc" ? s : s.toUpperCase());
  function comecaLer(w) {
    const st = Som.ler(LERK), v = Lic.SEM[w], itens = st.itens || {}, base = (v.revisa ? Lic.SEM.slice(0, Math.max(1, (st.aberta | 0) + 1)).flatMap((s) => s.pal) : v.pal).filter((q) => q.s.length > 1), pal = Lic.mistura(base).sort((a, b) => ((itens[a.p] || {}).cx || 0) - ((itens[b.p] || {}).cx || 0)).slice(0, 7);
    ler = null; Som.init(); novoVoo(v.curso, 0); nv = { ...NIVEIS[0], v: 17 }; p.v = 10; objs = []; moedas = []; ler = { w, pal, i: 0, k: 0, casa: 0, err: 0, dir: 0, limpa: true, prox: 0 }; cena.i = 9; guia.a = guia.b = -1;
    voN = { tr: [], t: 0 }; estado = "conta"; contaT = 0; camK = 0; Som.musica(null); telas(null); texto("VOO DAS PALAVRAS", { tam: 38, vida: 2.2, col: "#ffffff", y: 0.2 }); acorda(); dizPalavra();
  }
  let voN = { tr: [], t: 0 }; function anotaVoo(q, s) { const w = ler.w; window.Nuvem.anota("Respostas", { Ilha: w + ". " + Lic.SEM[w].nome, "Lição": "Voo das palavras", Atividade: "voo", Item: s.toUpperCase(), Palavra: q.p.toUpperCase(), Resultado: voN.tr.length ? "com erro" : "direto", Erros: voN.tr.length, "Trocou por": voN.tr.join(", ").toUpperCase(), Ajudas: 0, Segundos: Math.round((tempo - voN.t) * 10) / 10 }); voN = { tr: [], t: tempo }; }
  const dizPalavra = () => { const q = ler && ler.pal[ler.i]; if (q) Voz.fala({ p: q.p }, { ms: 200 }, ler.k ? { s: q.s[ler.k] } : { ms: 1 }); };
  function poeGrupo(longe) {
    const q = ler.pal[ler.i]; if (!q) { objs.push({ k: "fim", s: p.s + 60 }); ler.fim = p.s + 60; return; } const certa = q.s[ler.k], ops = Lic.mistura([certa, ...Lic.erradas(certa, ler.w, 2, q.s)]), s = p.s + longe; ler.casa = (ler.casa + 3) % 6;
    const g3 = { s, certa, ops, casas: [0, 1, 2].map((i) => [32, 34, 36, 38, 48, 50][ler.casa + i]) }; ops.forEach((t, i) => { pt(g3.casas[i], (c2, R) => { const l = dizL(t); let f = R * 1.25; c2.font = "800 " + f + "px 'Trebuchet MS',Roboto,system-ui,sans-serif"; const m = c2.measureText(l).width; if (m > R * 1.72) f *= (R * 1.72) / m; c2.font = "800 " + f + "px 'Trebuchet MS',Roboto,system-ui,sans-serif"; c2.textAlign = "center"; c2.textBaseline = "middle"; c2.lineJoin = "round"; c2.lineWidth = f * 0.24; c2.strokeStyle = "#2b1d4a"; c2.strokeText(l, 0, f * 0.05); c2.fillStyle = "#ffffff"; c2.fillText(l, 0, f * 0.05); }, 2); objs.push({ k: "silaba", s, x: (i - 1) * 4.1, y: i === 1 ? 3.7 : -0.1, r: 2.05, casa: g3.casas[i], t, certa: t === certa, cor: AR[(i * 2 + ler.i) % 6] }); }); ler.g = g3; ler.passou = 0; if (ler.k === 0) for (let i = 0; i < 5; i++) moeda(s - 30 + i * 3.4, S(i * 0.8 + ler.i) * 2.6, 0.6); ordena();
  }
  function cuidaLer() {
    if (!ler) return; if (!ler.g) { if (tempo > 0.6) { poeGrupo(58); dizPalavra(); } return; } if (ler.fim || p.s < ler.g.s + 0.6 || ler.passou) return; ler.passou = 1; const q = ler.pal[ler.i], a = objs.find((o) => o.k === "silaba" && o.s === ler.g.s && Math.hypot(o.x - p.x, o.y - (p.y + 0.55)) < o.r + 0.35);
    if (a && a.certa) { anotaVoo(q, a.t); sfx.aro(ler.k); a.pego = T; ganha(2, false); estoura(mundoX(a.s, a.x), mundoY(a.s, a.y), -a.s, 16, 4, AR, 8, 0.8, { luz: true, junto: true }); ler.k++; if (ler.k >= q.s.length) { if (ler.limpa) ler.dir++; ler.i++; ler.k = 0; ler.limpa = true; ler.festa = { q, t: T }; sfx.big(); ganha(5, false); p.boost = 1.2; const prox = ler.pal[ler.i]; Voz.fala({ p: q.p }, "Muito bem!", { ms: 350 }, prox ? { p: prox.p } : { ms: 1 }); poeGrupo(82); } else { Voz.fala({ s: a.t }, { ms: 150 }, { s: q.s[ler.k] }); poeGrupo(46); } return; }
    if (a) { voN.tr.push(a.t); ler.limpa = false; ler.err++; sfx.boing(); texto("QUASE!", { tam: 40, vida: 0.9, col: "#ffffff" }); Voz.fala("Esse é o", { s: a.t }, "Procure o", { s: q.s[ler.k] }); } else Voz.fala({ s: q.s[ler.k] }); poeGrupo(50);
  }
  function fimLer() {
    window.Nuvem.anota("Lições", { Ilha: ler.w + ". " + Lic.SEM[ler.w].nome, "Lição": "Voo das palavras", "O que houve": "terminou", Erros: ler.err, "Leu direto": ler.dir, Perguntas: ler.pal.length, Segundos: Math.round(tempo) });
    const q = ler, st = Som.ler(LERK); st.voo = st.voo && typeof st.voo === "object" ? st.voo : {}; st.voo[q.w] = Math.max(st.voo[q.w] | 0, 1 + q.dir); try { localStorage.setItem(LERK, JSON.stringify(st)); } catch (e) { /* ok */ } banco += 30; guardaMoedas(); Som.musica("festa"); estado = "res"; $("resMed").textContent = "🪂"; $("resTit").textContent = "Você voou lendo!"; $("resMoe").textContent = p.n + " + 30"; $("resMis").innerHTML = q.pal.map((w) => '<div class="mis ok"><em>' + dizL(w.s.join("-")) + "</em><b>★</b></div>").join(""); $("resOuro").classList.add("hidden"); $("resProx").textContent = "📖 ESCOLINHA ▶"; $("resMenu").classList.add("hidden"); telas("res"); Cofre.syncButtons();
  }
  function hudLer() {   // figura e casinhas da palavra
    const f = ler.festa && T - ler.festa.t < 1.9 ? ler.festa : null, q = f ? f.q : ler.pal[ler.i]; if (!q) return; const deit = W > H, X0 = deit ? W * 0.82 : W / 2, y = (deit ? 96 : 118) + safeT, n = q.s.length, w = Math.min(86, (deit ? W * 0.32 : W - 40) / Math.max(3, n)), x0 = X0 - (n * w) / 2, h = 50; g.fillStyle = "rgba(43,29,74,0.62)"; g.beginPath(); g.moveTo(x0 - 14, y - 16); g.lineTo(x0 + n * w + 14, y - 16); g.lineTo(x0 + n * w + 14, y + h + 12); g.lineTo(x0 - 14, y + h + 12); g.closePath(); g.lineJoin = "round"; g.lineWidth = 16; g.strokeStyle = "rgba(43,29,74,0.62)"; g.fill();
    for (let i = 0; i < n; i++) { const on = f || i < ler.k, vez = !f && i === ler.k; g.fillStyle = on ? "#a9ec7c" : vez ? "rgba(255,225,77,0.35)" : "rgba(255,255,255,0.18)"; g.fillRect(x0 + i * w + 3, y, w - 6, h); if (vez) { g.lineWidth = 4; g.strokeStyle = "#ffe14d"; g.strokeRect(x0 + i * w + 5, y + 2, w - 10, h - 4); } if (on) { const l = dizL(q.s[i]); let t = 32; g.font = "800 " + t + "px 'Trebuchet MS',Roboto,sans-serif"; const m = g.measureText(l).width; if (m > w - 14) t *= (w - 14) / m; g.font = "800 " + t + "px 'Trebuchet MS',Roboto,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = OUT; g.fillText(l, x0 + i * w + w / 2, y + h / 2 + 1); } }
    const d = Math.min(74, H * (deit ? 0.17 : 0.1)); if (q.f[0] !== "@") { g.font = d * (f ? 1.25 : 1) + "px " + FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(q.f, X0, y + h + 24 + d / 2); }
  }

  /* ---------------- convidados e cenas ---------------- */
  const GUIA = { golfinhos: ["🐬 GOLFINHOS!", "Olha os golfinhos! Siga as moedas!"], treno: ["🎅 PAPAI NOEL!", "Olha o Papai Noel! Pega os presentes!"], mamae: ["🦕 MAMÃE PTERODÁCTILO!", "A mamãe pterodáctilo trouxe moedas!"], dragao: ["🐲 DRAGÃO AMIGO!", "O dragão está soltando aros! Passa por dentro!"], balaoDino: ["🎈 BALÃO DE DINO!", "Olha o balão de dinossauro!"] };
  function cuidaGuia(dt) {
    const q = guia, dentro = p.s > q.a && p.s < q.b && !bonus; if (dentro && !q.on) { q.on = true; q.ds = 60; texto(GUIA[c.guia][0], { tam: 38, vida: 2.2, col: "#ffffff" }); Som.fala(GUIA[c.guia][1]); if (c.guia === "treno") sfx.sino(); else if (c.guia === "golfinhos") sfx.baleia(); else sfx.magia(); }
    q.k += ((dentro ? 1 : 0) - q.k) * seg(1.6, dt); if (!q.on || q.k < 0.02) return; q.s = p.s + 30; q.x = S(tempo * 0.9) * 3.8; q.y = 0.8 + S(tempo * 1.3 + 1) * 2.4 + (1 - q.k) * 26; if (!dentro) return; q.prox -= p.v * dt;
    if (q.prox <= 0) { q.n++; const s = p.s + 27; if (c.guia === "dragao" && q.n % 2) { objs.push({ k: "aro", s, x: q.x, y: q.y - 0.2, r: 2.4, i: 0, n: 0, turbo: q.n % 6 === 1 }); q.prox = 13; } else if (c.guia === "treno" && q.n % 3 === 0) { objs.push({ k: "caixa", s, x: q.x, y: q.y - 1, r: 1.3, cai: 1, presente: 1 }); q.prox = 9; } else { moeda(s, q.x, q.y - 0.8, q.n % 7 === 0); if (c.guia === "balaoDino" || c.guia === "golfinhos") { moeda(s, q.x - 1.2, q.y - 0.8); moeda(s, q.x + 1.2, q.y - 0.8); } q.prox = 4.2; } if (q.n % 3 === 0) sfx.blip(); ordena(); }
  }
  const FOGO = [["#ff5d8f", "#ffb0cc"], ["#ffe14d", "#fff6c0"], ["#7fe7ff", "#ffffff"], ["#a66cff", "#e0c8ff"], ["#7dffb0", "#ffffff"]];
  function fogos(x, y, z, k) { const q = pick(FOGO), n = k || 34; for (let i = 0; i < n; i++) { const a = i * 2.39996, b = Math.acos(1 - (2 * (i + 0.5)) / n), v = rand(17, 20); faz(4, x, y, z, { vx: C(a) * S(b) * v, vy: C(b) * v, vz: S(a) * S(b) * v - p.v * 0.25, g: 7, vida: rand(1.2, 1.8), tam: rand(2.2, 3.6), col: q[i % 2], luz: true, freio: 1.4 }); } faz(0, x, y, z, { vida: 0.5, tam: 30, col: q[0], luz: true }); }
  function cuidaCena(dt) {
    const k = c.cena; if (!cena.on && cena.i < 2 && p.s > cena.s[cena.i] - 80 && !bonus) { const s = cena.s[cena.i]; cena.i++; cena.on = { s, t: 0, n: 0, prox: 0, lado: cena.i % 2 ? 1 : -1 }; const o = cena.on;
      if (k === "baleia") { texto("🐳 A BALEIA!", { tam: 42, vida: 2, col: "#bdf0ff" }); sfx.baleia(); sfx.splash(); for (let i = 0; i < 15; i++) moeda(s - 26 + i * 3.4, S(i * 0.5) * 2.6 * o.lado, -2 + S((i / 14) * Math.PI) * 6, i % 7 === 6); }
      else if (k === "yeti") { texto("O YETI QUER BRINCAR!", { tam: 34, vida: 2, col: "#dff4ff" }); Som.fala("Olha o Yeti!"); sfx.rugido(); }
      else if (k === "trex") { texto("🦖 CUIDADO COM O T-REX!", { tam: 34, vida: 2, col: "#ffb0a0" }); sfx.rugido(); tremor = 0.8; o.x = p.x; }
      else if (k === "arcoiris") { texto("🌈 TÚNEL DE ARCO-ÍRIS!", { tam: 36, vida: 2, col: "#ffffff" }); sfx.portal(); for (let i = 0; i < 24; i++) moeda(s + i * 2.6, C(i * 0.6) * 2.4, 0.5 + S(i * 0.6) * 2.2, i % 12 === 11); objs.push({ k: "superpoder", s: s + 66, x: 0, y: 0.5, r: 99 }); }
      else { texto("🎆 FOGOS!", { tam: 46, vida: 2, col: "#ffe14d" }); Som.fala("Olha os fogos!"); for (let q = 0; q < 4; q++) { const x = rand(-2.6, 2.6), y = rand(-1, 2.4); for (let i = 0; i < 9; i++) moeda(s - 20 + q * 24, x + C(i * 0.698) * 1.9, y + S(i * 0.698) * 1.9); moeda(s - 20 + q * 24, x, y, true); } }
      ordena(); }
    const o = cena.on; if (!o) return; o.t += dt; const d = o.s - p.s;
    if (k === "baleia") { const q = o.t / 3.6; if (!o.b && q > 0.97) { o.b = 1; sfx.splash(); molha(o.s + 14, 25 * o.lado); } if (o.t < 0.05) molha(o.s + 14, -25 * o.lado); }
    else if (k === "yeti") { o.prox -= dt; if (d < 70 && d > 12 && o.prox <= 0 && o.n < 3 + nv.v * 0) { o.n++; o.prox = 0.95; o.braco = 1; sfx.boing(); if (nv.obs) objs.push({ k: "neveY", s: o.s - 3, x: 0, y: 0, r: 1.15, hit: true, de: [7.6 * o.lado, 1.5], ate: [p.x, p.y], t: 0, dur: Math.max(0.5, (o.s - 3 - p.s) / (p.v + 20)), s1: o.s - 3 }); else moeda(o.s - 8 - o.n * 6, rand(-3, 3), rand(-1, 3), true); ordena(); } o.braco = Math.max(0, (o.braco || 0) - dt * 2); }
    else if (k === "trex") {   // ele pula do chão para dar uma mordida: sai da frente!
      if (d > 34) o.x += clamp(p.x - o.x, -1, 1) * dt * 5; else if (!o.trava) { o.trava = 1; if (nv.obs) texto(o.x > 0 ? "◀ VAI!" : "VAI! ▶", { tam: 46, vida: 0.8, col: "#ffe14d", y: 0.42 }); }
      if (d < 22 && !o.pulo) { o.pulo = 0.001; sfx.rugido(); tremor = 0.7; estoura(mundoX(o.s, o.x), mundoY(o.s, -8), -o.s, 18, 3, ["#d9a066", "#f0d8a8"], 8, 2.4); } if (o.pulo) { o.pulo += dt; if (!o.nhac && d < 1.5) { o.nhac = 1; sfx.chomp(); tremor = 0.8; if (nv.obs && Math.abs(p.x - o.x) < 2 && p.y < 3.6) { if (tromba(o, "NHAC!")) p.ty = 4; } else { texto("ESCAPOU! +10", { tam: 42, col: "#7dffb0" }); ganha(10, false); sfx.big(); mis.esc = 1; } } }
    } else if (k === "fogos") { o.prox -= dt; if (o.prox <= 0 && o.t < 6.5) { o.prox = 0.34; const l = pick([-1, 1]); fogos(mundoX(p.s + 70, l * rand(3, 26)), mundoY(p.s, rand(8, 27)), -(p.s + rand(70, 115))); if (o.n++ % 2 === 0) sfx.fogos(); } }
    if (d < -60) cena.on = null;
  }
  function molha(s, x) { for (let i = 0; i < 46; i++) { const a = rand(0, TAU), v = rand(2, 9); faz(3, mundoX(s, x), 0.5, -s, { vx: C(a) * v, vz: S(a) * v, vy: rand(8, 22), g: 22, vida: rand(1, 1.8), tam: rand(1.5, 4), col: pick(["#ffffff", "#c8f4ff"]), a: 0.9 }); } }

  function entraPortal() { bonus = { t: 0, dur: 8.5, s: p.s + 34, ph: 0 }; clarao = 1; sfx.portal(); vibra(100); mis.portal = 1; save.portais++; persist(); texto("✨ MUNDO DAS MOEDAS! ✨", { tam: 36, vida: 2.2, col: "#ffffff" }); Som.fala("Você achou o mundo das moedas!"); Som.tempo(1.3); }
  const AMB_B = { ceu: ["#4a1fb8", "#ff7ad9"], nev: "#ffd0f4", neb: [90, 330], sol: [-0.3, 0.8, 0.5], corSol: "#fff0d8", amb: ["#d0b8ff", "#c890e0"], est: 1, aur: 1, astro: { dir: [0, 0.2, -0.98], r: 0.12, halo: 2, cor: "#ffe9a0" } }, NUV_B = { a: "#d48ae8", b: "#fff4ff", y: 0, nuvem: 1 };
  function cuidaBonus(dt) {
    const b = bonus; if (!b) return; b.t += dt; if (b.t < b.dur - 1.2) while (b.s < p.s + 130) { b.ph += 0.42; b.s += 1.9; const R = 2.7 + S(b.ph * 0.21) * 0.8; for (const d of [0, Math.PI]) moedas.push({ s: b.s, x: C(b.ph + d) * R, y: 0.5 + S(b.ph + d) * R, bonus: 1, big: Math.floor(b.ph / 0.42) % 14 === 0 && !d }); }
    if (b.t > b.dur) { bonus = null; clarao = 1; moedas = moedas.filter((m) => !m.bonus); sfx.magia(); Som.tempo(1); texto("QUE RIQUEZA!", { tam: 40 }); p.inv = 1.5; objs = objs.filter((o) => o.k === "fim" || o.s > p.s + 18); }
  }

  /* ---------------- atualização ---------------- */
  const tec = { l: 0, r: 0, u: 0, d: 0 }, pad = { x: 0, y: 0, prev: [] }; let ptr = null;
  function controla(dt) {
    let x = tec.r - tec.l + pad.x, y = tec.u - tec.d - pad.y; if (x || y) { p.tx = clamp(p.tx + clamp(x, -1, 1) * 11 * dt, -LX, LX); p.ty = clamp(p.ty + clamp(y, -1, 1) * 10 * dt, LY0, LY1); }
    const ox = p.x, oy = p.y, k = seg(5.2, dt); p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; if (dt > 0) { p.vx = lerp(p.vx, (p.x - ox) / dt, seg(9, dt)); p.vy = lerp(p.vy, (p.y - oy) / dt, seg(9, dt)); }
    p.roll = lerp(p.roll, clamp(-p.vx * 0.075, -0.75, 0.75), seg(8, dt)); p.pit = lerp(p.pit, clamp(p.vy * 0.05, -0.45, 0.45), seg(8, dt));
  }
  function anda(dt) {   // velocidade e poderes
    for (const k of ["boost", "turbo", "inv", "giro", "lento", "ima", "estrela"]) p[k] = Math.max(0, p[k] - dt); if (p.en >= 1) p.cheioT += dt; let m = 1; if (p.boost > 0) m = 1.34; if (p.turbo > 0) m = 1.72; if (p.estrela > 0) m = Math.max(m, 1.25); if (bonus) m = 1.35; if (p.lento > 0) m *= 0.62; p.v += (nv.v * m - p.v) * seg(m > 1 ? 4 : 2, dt); p.s += p.v * dt; p.ph += dt * (1.6 + p.v * 0.04);
    if (p.turbo > 0 || p.estrela > 0) for (const e of [-1, 1]) if (Math.random() < dt * 40) faz(p.estrela > 0 ? 1 : 0, mundoX(p.s, p.x) + e * 1.8 * C(p.roll), mundoY(p.s, p.y) + 1.6 + e * 1.8 * S(p.roll), -p.s, { vida: 0.55, tam: p.estrela > 0 ? 0.6 : 0.95, col: AR[Math.floor(T * 14) % 6], luz: true });
    if (Cofre.trail && Math.random() < dt * 16) faz(RASTRO[Cofre.trail] || 5, mundoX(p.s, p.x) + rand(-0.3, 0.3), mundoY(p.s, p.y) - 0.4, -p.s + 0.5, { vida: 0.8, tam: 0.55, vy: -0.6, col: Cofre.trail === "arco" ? AR[Math.floor(T * 12) % 6] : "#ffffff" });
    Som.vento(clamp((p.v - 14) / 40, 0.1, 1));
  }
  function moveObj(o, dt) {
    const d = o.s - p.s, t = T + (o.ph || 0);
    switch (o.k) {
      case "gaivota": o.x = clamp(o.x0, -3, 3) + S(t * 0.9) * 2 + (o.dx || 0); o.y = o.y0 + S(t * 1.7) * 0.5 + (o.dy || 0); o.r = 0.85; break; case "pipa": o.x = o.x0 + S(t * 1.6) * 1; o.y = o.y0 + S(t * 2.3) * 0.6; break; case "balao": o.y = o.y0 + S(t * 0.8) * 0.7; o.x = o.x0; break; case "ptero": o.x = S(t * 1.1) * 4.4; o.y = o.y0 + S(t * 2) * 0.8; break;
      case "rocha": case "trovoada": o.y = o.y0 + S(t * 1.1) * 0.8; if (o.k === "trovoada" && nv === NIVEIS[3]) o.x = o.x0 + S(t * 0.9) * 1.6; break; case "helicoptero": o.y = o.y0 + S(t * 1.4) * 1.8; o.x = o.x0 + S(t * 0.7) * 1.2; break; case "drone": o.x = o.x0 * 0.6 + C(t * 1.8) * 2; o.y = o.y0 * 0.6 + S(t * 1.8) * 1.6; break; case "aviaozinho": o.s -= 6 * dt; o.x = o.x0 + S(t * 1.5) * 1.6; o.y = o.y0 + S(t * 2.2) * 0.7; break;
      case "pescoco": o.x = o.x0 + S(t * 0.9) * 1.3; o.y = o.y0 - ss(70, 40, d) * 0 - (1 - ss(75, 45, d)) * 12; break; case "meteoro": { const q = clamp(d / 62, -0.2, 1); o.y = o.y0 + q * 24; o.x = o.x0 + q * 9; if (d < 90 && Math.random() < dt * 40) faz(d % 2 < 1 ? 0 : 3, mundoX(o.s, o.x), mundoY(o.s, o.y) + 0.8, -o.s, { vida: 0.6, tam: 1.9, col: pick(["#ff8a2e", "#ffd23f", "#8a7a80"]), luz: Math.random() < 0.6 }); break; }
      case "bolaNeve": { const q = clamp(d / 55, -0.2, 1); o.x = o.x0 + o.lado * q * 20; o.y = o.y0 - q * q * 9 + S(clamp(q, 0, 1) * Math.PI) * 4; break; } case "neveY": { o.t += dt; const q = Math.min(1.25, o.t / o.dur); o.x = lerp(o.de[0], o.ate[0], q); o.y = lerp(o.de[1], o.ate[1], q) + S(Math.min(1, q) * Math.PI) * 2.4; o.s = o.s1 - o.t * 20; break; }
      case "caixa": if (o.presente) o.y = Math.max(-3.4, o.y - dt * 1.1); break; case "portal": case "aro": break;
    }
  }
  function toca(o) {   // passou pelo plano do objeto
    const d = Math.hypot(o.x - p.x, o.y - (p.y + 0.55));
    if (o.k === "aro") {
      if (d < o.r + 0.35) { save.aros++; const j = o.n && o.i > 0 && aroG === o.g ? aroN + 1 : 1; aroN = j; aroG = o.g; sfx.aro(j - 1); p.boost = Math.max(p.boost, o.turbo ? 2 : 1); o.pego = T; estoura(mundoX(o.s, o.x), mundoY(o.s, o.y), -o.s, 14, 4, o.turbo ? AR : ["#ffe14d", "#ffffff"], 8, 0.7, { luz: true, junto: true }); ganha(o.turbo ? 5 : 1, false); if (o.n && j === o.n) { texto("PERFEITO! +15", { tam: 46, col: "#7dffb0" }); sfx.big(); ganha(15, false); mis.perf = 1; } else texto(o.turbo ? "ARCO-ÍRIS!" : j > 1 ? "x" + j : "ISSO!", { tam: 32, vida: 0.7, y: 0.34 }); }
      else { aroG = -1; aroN = 0; } return true;
    }
    if (o.k === "caixa") { if (d < o.r + 0.75) { estoura(mundoX(o.s, o.x), mundoY(o.s, o.y), -o.s, 18, 7, AR, 8, 0.35, { junto: true, g: 9 }); if (o.presente) { ganha(5, false); sfx.gift(); texto("+5", { tam: 40, vida: 0.7 }); } else { poder(); for (const q of objs) if (q.k === "caixa" && q.s === o.s) q.fora = true; } return true; } return false; }
    if (o.k === "silaba") return true;
    if (o.k === "fofa") { if (d < o.r + 0.5) { sfx.fofo(); estoura(mundoX(o.s, o.x), mundoY(o.s, o.y), -o.s, 16, 3, ["#ffffff"], 6, 2, { junto: true, a: 0.8 }); ganha(3); texto("FOFINHO! +3", { tam: 30, vida: 0.9, col: "#ffffff" }); o.fora = true; } return true; }
    if (o.k === "portal") { if (d < o.r + 0.6) entraPortal(); return true; } if (o.k === "superpoder") { poder("estrela"); return true; } if (o.k === "lara") { p.ima = Math.max(p.ima, 3); texto("É O SEU NOME!", { tam: 38, vida: 2, col: "#ff9bc6" }); Som.fala("Lara!"); return true; } if (o.k === "fim") { chegou(); return true; }
    if (o.hit) { const bate = o.k === "pescoco" ? Math.abs(o.x - p.x) < 1.9 && p.y < o.y + 1.2 : d < o.r + 0.62; if (bate) { if (tromba(o)) { if (o.k === "trovoada") { sfx.trovao(); clarao = 0.6; } p.tx = clamp(p.tx + Math.sign(p.x - o.x || 1) * 1.5, -LX, LX); } else o.fora = true; } else if (d < o.r + 1.7 && !avisou.raspou) { avisou.raspou = 1; texto("PASSOU PERTINHO!", { tam: 28, vida: 1, col: "#ffffff" }); setTimeout(() => { avisou.raspou = 0; }, 4000); } return true; }
    return true;
  }
  let aroG = -1;
  function cuidaCoisas(dt) {
    const s0 = p.s - p.v * dt, mb = !!bonus; for (const o of objs) { if (o.s < p.s - 14 || o.s > p.s + 340) continue; moveObj(o, dt); if (mb && o.k !== "fim") { if (o.s < p.s) o.feito = 1; continue; } if (!o.feito && o.s <= p.s + 0.3) { o.feito = 1; toca(o); } } objs = objs.filter((o) => !o.fora && o.s > p.s - 12);
    const im = p.ima > 0 ? 7 : mb ? 2 : 1.25; for (const m of moedas) {
      if (m.s > p.s + 40) continue; if (mb && !m.bonus) continue; const dx = p.x - m.x, dy = p.y + 0.5 - m.y, ds = p.s - m.s; if (m.puxa || (p.ima > 0 && ds > -16 && Math.hypot(dx, dy) < im)) { m.puxa = 1; const k = seg(9, dt); m.x += dx * k; m.y += dy * k; m.s += Math.max(0, (p.s + 0.5 - m.s) * k); }
      if (m.s > s0 - 1.1 && m.s < p.s + 1 && Math.hypot(p.x - m.x, p.y + 0.5 - m.y) < 1.25) { m.fora = true; ganha(m.big ? 5 : 1, !m.big); if (m.big) sfx.big(); for (let i = 0; i < (m.big ? 8 : 3); i++) faz(4, mundoX(p.s, m.x), mundoY(p.s, m.y), -p.s - 0.6, { vx: rand(-4, 4), vy: rand(-3, 5), vz: -p.v * 0.8, vida: 0.4, tam: rand(0.35, 0.7), col: "#fff0a0", luz: true }); }
    } moedas = moedas.filter((m) => !m.fora && m.s > p.s - 10);
  }
  function cuidaRivais(dt) {
    for (const r of rivais) {
      r.tt -= dt; r.bate = Math.max(0, r.bate - dt); if (r.tt <= 0) { r.tt = rand(1.4, 3.2); r.tx = rand(-LX, LX); r.ty = rand(LY0 + 1, LY1 - 0.5); } const alvo = nv.v * r.sk * (1 + 0.05 * S(tempo * 0.5 + r.ph)) * (r.bate > 0 ? 0.75 : 1) + clamp((p.s - r.s) * 0.05, -nv.v * 0.13, nv.v * nv.solta); r.v += (alvo - r.v) * seg(1.5, dt); r.s += r.v * dt;
      const ox = r.x; r.x += (r.tx - r.x) * seg(1.4, dt); r.y += (r.ty - r.y) * seg(1.2, dt); r.roll = lerp(r.roll, clamp(-(r.x - ox) / Math.max(dt, 0.001) * 0.09, -0.6, 0.6), seg(6, dt));
      if (!bonus && Math.abs(r.s - p.s) < 1.7 && Math.hypot(r.x - p.x, r.y - p.y) < 1.7 && r.bate <= 0) { const d = Math.sign(r.x - p.x) || 1; r.tx = clamp(r.x + d * 3.5, -LX, LX); r.tt = 1; r.bate = 0.9; p.tx = clamp(p.tx - d * 1.2, -LX, LX); sfx.boing(); tremor = 0.3; if (p.estrela > 0 || p.turbo > 0) { r.v *= 0.6; texto("SAI DA FRENTE!", { tam: 28, vida: 0.8, col: "#ffffff" }); } }
    }
    let l = 1; for (const r of rivais) if (r.lugar ? true : r.s > p.s) l++; if (l !== lugar) { if (l < lugar) { sfx.pass(); lugarPop = 1; if (l === 1 && tempo > 4) texto("1º LUGAR!", { tam: 46, col: "#ffd23f" }); } lugar = l; }
    for (const r of rivais) if (!r.lugar && r.s >= c.L) r.lugar = 1 + rivais.filter((q) => q.lugar).length + (p.lugar ? 1 : 0);
  }
  function chegou() {
    if (p.lugar) return; if (ler) { p.lugar = 1; estado = "fim"; fimT = 0; Som.musica(null); Som.vento(0.2); sfx.win(); clarao = 0.5; texto("VOCÊ VOOU LENDO!", { tam: 44, vida: 3, col: "#ffd23f", y: 0.22 }); setTimeout(() => Voz.fala("Parabéns! Você voou lendo!"), 500); return; } p.bolha = 0; p.lugar = nv.sk ? 1 + rivais.filter((r) => r.lugar || r.s > p.s).length : 1; estado = "fim"; fimT = 0; Som.musica(null); Som.vento(0.2); sfx.win(); vibra(200); clarao = 0.5; save.voos++;
    const i = CURSOS.indexOf(c), e0 = save.estrelas[c.id] | 0; let e = 0; if (p.lugar <= 3) e |= 1; if (mis.moedas >= 150) e |= 2; if (mis.portal) e |= 4; save.estrelas[c.id] = e0 | e; if (nv.sk && (!save.melhor[c.id] || p.lugar < save.melhor[c.id])) save.melhor[c.id] = p.lugar; const rec = p.n > (save.recorde[c.id] | 0); if (rec) save.recorde[c.id] = p.n;
    const premio = [0, 60, 40, 25][p.lugar] || 15; banco += premio; let asaOuro = false; if (CURSOS.every((q) => save.melhor[q.id] === 1) && Cofre.dar("ouro")) { asaOuro = true; save.ouro = 1; Cofre.usar("wing", "ouro"); } guardaMoedas(); persist(); window.Nuvem.partida({ Onde: c.nome, "Nível": nv.n, Lugar: nv.sk ? p.lugar : 0, Moedas: p.n, Segundos: Math.round(tempo), Batidas: mis.batidas || 0, "Portal": mis.portal ? "sim" : "não" }); final = { e, e0, premio, rec, asaOuro, i };
    texto(nv.sk ? (p.lugar === 1 ? "🏆 1º LUGAR! 🏆" : p.lugar + "º LUGAR!") : "QUE VOO LINDO!", { tam: 48, vida: 3, col: "#ffd23f", y: 0.22 }); Som.fala(p.lugar === 1 && nv.sk ? "Primeiro lugar! Parabéns, Lara!" : "Muito bem, Lara!");
  }
  let camK = 0;
  function atualiza(dt) {
    T += dt; for (const q of txts) q.t += dt; txts = txts.filter((q) => q.t < q.vida); tremor = Math.max(0, tremor - dt * 1.8); clarao = Math.max(0, clarao - dt * 1.7); moedaPop = Math.max(0, moedaPop - dt * 5); lugarPop = Math.max(0, lugarPop - dt * 2.5);
    for (const q of parts) { q.t += dt; q.vy -= q.g * dt; if (q.freio) { const f = Math.exp(-dt * q.freio); q.vx *= f; q.vy *= f; q.vz *= f; } q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.giro += q.vg * dt; } parts = parts.filter((q) => q.t < q.vida);
    if (estado === "menu") { p.ph = T * 2; p.x = S(T * 0.7) * 0.25; p.y = S(T * 1.1) * 0.2; p.roll = -C(T * 0.7) * 0.1; p.pit = 0; p.s += dt * 9; if (p.s > c.L - 300) p.s = 0; chao(p.s - 330, p.s + 60, 1); return; }
    if (estado === "conta") { const a = Math.floor(contaT); contaT += dt; camK = ss(0.4, 2.6, contaT); p.ph += dt * 2; for (const r of rivais) { r.roll = S(T * 2 + r.ph) * 0.08; } if (Math.floor(contaT) !== a && contaT < 4) { sfx.conta(contaT >= 3); if (contaT >= 3) { estado = "voo"; texto("VOA!", { tam: 80, vida: 0.9, col: "#7dffb0" }); Som.musica(c.song); p.boost = 1; for (const r of rivais) r.v = nv.v * 0.7; } } controla(dt); return; }
    if (estado === "voo") {
      tempo += dt; controla(dt); anda(dt); cuidaBonus(dt); cuidaGuia(dt); cuidaCena(dt); cuidaCoisas(dt); cuidaLer(); cuidaRivais(dt); if (!ler && p.s > c.L * 0.84 && !avisou.reta && !bonus) { avisou.reta = 1; texto("ESTÁ CHEGANDO!", { tam: 40, col: "#ffffff" }); Som.tempo(1.18); }
    } else if (estado === "fim") {
      const antes = fimT; fimT += dt; p.tx = p.ty = 0; controla(dt); p.v += (nv.v * 0.55 - p.v) * seg(1.2, dt); p.s += p.v * dt; p.ph += dt * 2; cuidaRivais(dt); if (Math.floor(antes / 0.4) !== Math.floor(fimT / 0.4) && fimT < 5) { fogos(mundoX(p.s, rand(-16, 16)), mundoY(p.s, rand(2, 13)), -(p.s - rand(8, 30)), 26); if (Math.random() < 0.6) sfx.fogos(); } if (Math.random() < dt * 40) faz(7, mundoX(p.s, rand(-6, 6)), mundoY(p.s, 7), -p.s + rand(-5, 5), { vy: -3, vz: -p.v, vx: rand(-1, 1), vida: 2.4, tam: 0.35, col: pick(AR), giro: rand(0, 6), vg: rand(-8, 8) }); if (fimT > 4.6) resultado();
    } else if (estado === "res") { fimT += dt; p.s += p.v * dt; p.ph += dt * 2; p.x = S(T) * 0.3; }
    chao(p.s - (estado === "fim" || estado === "res" ? 300 : 70), p.s + 385, 1);
  }

  /* ---------------- chão: monta na frente, joga fora o que passou ---------------- */
  const chaos = new Map(), mk = new Map();
  function limpaChao() { for (const v of chaos.values()) G.solta(v); chaos.clear(); }
  function chao(a, b, n) { const i0 = Math.floor(a / PED), i1 = Math.floor(b / PED); for (const k of chaos.keys()) if (k < i0 - 1 || k > i1 + 1) { G.solta(chaos.get(k)); chaos.delete(k); } const lista = []; for (let i = i0; i <= i1; i++) if (!chaos.has(i)) lista.push(i); lista.sort((x, y) => Math.abs(x * PED - p.s) - Math.abs(y * PED - p.s)); for (const i of lista.slice(0, n)) chaos.set(i, W3.pedaco(c, i)); }

  /* ---------------- desenho do mundo ---------------- */
  function piloto(gal, asaO, x, y, z, yaw, pit, roll, ph, esc, tinta, detalhe) {
    const B = trs(x, y + S(ph * 1.3) * 0.05, z, yaw, pit, roll, esc || 1); G.malha(gal.corpo, B, tinta); G.malha(gal.pernas, mul(B, trs(0, -0.44, 0, 0, 0.35 + S(ph * 1.7) * 0.22 - pit * 0.5, S(ph) * 0.1)), tinta); const fl = S(ph * 3.2) * asaO.dob; for (const e of [1, -1]) G.malha(asaO.m, mul(B, trs(0, 1.62, 0, 0, -0.34, e * fl, e, 1, 1)), tinta);
    if (detalhe) { const h = [B[4] * 0.62 + B[12], B[5] * 0.62 + B[13], B[6] * 0.62 + B[14]], o = G.olho, dx = o[0] - h[0], dy = o[1] - h[1], dz = o[2] - h[2], l = Math.hypot(dx, dy, dz) || 1; if (chap) G.spr(16, h[0] + dx / l * 0.34, h[1] + dy / l * 0.34, h[2] + dz / l * 0.34, 2.2, 2.2, "#ffffff", 1, roll, 2); if (asaO.brilho && Math.random() < 0.3) faz(4, x + rand(-1.8, 1.8), y + 1.7, z + rand(-0.6, 0.4), { vida: 0.5, tam: 0.6, col: "#fff6c0", luz: true }); }
  }
  function sombra(s, x) { const X = mundoX(s, x), h = bonus ? -99 : W3.alt(c, X, s); if (h > -90) G.malha(M.sombra, trs(X, Math.max(h, c.agua ? c.agua.y : h) + 0.45, -s, rumo(s), 0, 0, 1.2), null, 0.2); }
  function desObj(o) {
    const d = o.s - p.s; if (d > 330 || d < -12) return; const x = mundoX(o.s, o.x || 0), y = mundoY(o.s, o.y || 0), z = -o.s, yw = rumo(o.s), t = T + (o.ph || 0);
    switch (o.k) {
      case "aro": { const q = o.pego ? T - o.pego : 0; if (q > 0.35) return; G.malha(o.turbo ? M.aroTurbo : o.pego ? M.aroV : M.aro, trs(x, y, z, yw, 0, T * 0.8, 1 + q * 2), null, 1 - q * 2.8); break; }
      case "silaba": { const q = o.pego ? T - o.pego : 0; if (q > 0.4) return; G.malha(M.aroV, trs(x, y, z, yw, 0, 0, 0.92 + q * 2), [...G.cor(o.cor), 1], 1 - q * 2.4); if (d > -1) G.spr(o.casa, x, y, z + 0.1, 3.5, 3.5, "#ffffff", Math.min(1, (330 - d) / 60), 0, 2); break; }
      case "portal": G.malha(M.portal, trs(x, y, z, yw, 0, T * 1.4, 1 + S(T * 4) * 0.04)); G.spr(0, x, y, z, 6.5, 6.5, AR[Math.floor(T * 6) % 6], -0.8); G.spr(4, x, y, z, 4 + S(T * 7), 4, "#ffffff", -0.9, T); if (d < 150 && Math.random() < 0.3) faz(1, x + rand(-2, 2), y + rand(-2, 2), z + 1, { vz: 9, vida: 0.9, tam: 0.6, col: pick(AR), luz: true }); break;
      case "caixa": G.malha(M.caixa, trs(x, y + S(t * 3) * 0.15, z, T * 1.6 + o.x)); G.spr(0, x, y, z + 0.8, 4, 4, "#ffe9a0", -0.35); break; case "fofa": G.malha(M.nuvem, trs(x, y, z, 0, 0, 0, 1.35 + S(t * 2) * 0.05)); break; case "fim": G.malha(M.trave, trs(mundoX(o.s, 0), mundoY(o.s, 0), z, yw)); break;
      case "gaivota": case "ptero": { const pte = o.k === "ptero", B = trs(x, y, z, yw + Math.PI, 0, 0, pte ? 1.15 : 1), a = S(T * (pte ? 7 : 11) + o.ph + (o.dx || 0)) * 0.55; G.malha(pte ? M.pteroC : M.aveC, B); for (const e of [1, -1]) G.malha(pte ? M.pteroA : M.aveA, mul(B, trs(0, 0, 0, 0, 0, e * a, e, 1, 1))); break; }
      case "helicoptero": { const B = trs(x, y, z, yw, 0, S(t) * 0.1, 1.1); G.malha(M.helicoptero, B); G.malha(M.helice, mul(B, trs(0, 0, 0, T * 22))); break; } case "meteoro": G.malha(M.meteoro, trs(x, y, z, T * 3, T * 2, 0, 1.1)); if (d < 60 && d > 0) G.spr(6, mundoX(o.s, o.x0), mundoY(o.s, o.y0), z, 3 + S(T * 14) * 0.4, 3, "#ff5b4d", 0.8); break;
      case "bolaNeve": case "neveY": G.malha(M.bolaNeve, trs(x, y, z, T * 4, T * 5, 0, 1)); break; case "trovoada": G.malha(M.trovoada, trs(x, y, z, 0, 0, S(t * 3) * 0.05, 1.3)); if (hs(Math.floor(T * 5), o.s) > 0.85) G.spr(0, x, y, z + 1.5, 9, 9, "#fff6b0", -0.7); break; case "pescoco": G.malha(M.pescoco, trs(x, y - 0.4, z, 0, 0, S(t * 0.9) * 0.05, 1.15)); break;
      case "aviaozinho": G.malha(M.aviaozinho, trs(x, y, z, yw + Math.PI, S(t * 2.2) * 0.2, S(t * 1.5) * 0.4, 1.2)); break; case "drone": G.malha(M.drone, trs(x, y, z, T, 0, 0, 1.1)); break; case "balao": G.malha(M.balao, trs(x, y, z, T * 0.3 + (o.ph || 0), 0, 0, 1)); break; case "pipa": G.malha(M.pipa, trs(x, y, z, 0, 0.1, S(t * 2) * 0.35, 1.25)); break; case "rocha": G.malha(M.rocha, trs(x, y, z, t * 0.4, 0, 0, 1.1)); break;
    }
  }
  function desGuia() {
    const q = guia; if (!q || !q.on || q.k < 0.02 || bonus) return; const x = mundoX(q.s, q.x), y = mundoY(q.s, q.y), z = -q.s, yw = rumo(q.s), rl = -C(tempo * 0.9) * 0.3;
    if (c.guia === "treno") { G.malha(M.treno, trs(x, y, z, yw, 0.06, rl * 0.6, 1.1)); for (let i = 0; i < 4; i++) G.malha(M.rena, trs(x + (i % 2 ? 1 : -1), y + 0.2 + S(T * 6 + i) * 0.25, z - 5.2 - Math.floor(i / 2) * 3, yw, S(T * 6 + i) * 0.12, 0, 1.1)); if (Math.random() < 0.7) faz(4, x + rand(-1, 1), y - 0.5, z + 3, { vida: 0.9, tam: 0.9, col: pick(["#ffe14d", "#ffffff"]), luz: true, vy: -1 }); }
    else if (c.guia === "dragao" || c.guia === "mamae") { const dr = c.guia === "dragao", B = trs(x, y, z, yw, -S(tempo * 1.3) * 0.1, rl, dr ? 1.15 : 1.2), a = S(T * 5) * 0.45; G.malha(dr ? M.dragaoC : M.mamae, B); for (const e of [1, -1]) G.malha(dr ? M.dragaoA : M.mamaeA, mul(B, trs(0, 0, 0, 0, 0, e * a, e, 1, 1))); }
    else if (c.guia === "golfinhos") for (let i = -1; i <= 1; i++) { const f = T * 3 + i * 0.9; G.malha(M.golfinho, trs(x + i * 2.6, y - 1 + S(f) * 1.6, z - Math.abs(i) * 2, yw, C(f) * 0.6, 0, 1.25)); if (Math.random() < 0.4) faz(3, x + i * 2.6, y - 1.5, z + 2, { vida: 0.7, tam: 0.8, col: "#c8f4ff", vy: -3, a: 0.8 }); }
    else G.malha(M.balaoDino, trs(x, y + 2.5, z - 8, yw + S(T * 0.8) * 0.3, 0, S(T) * 0.08, 1.15));
  }
  function desCena() {
    const o = cena && cena.on; if (!o || bonus) return; const k = c.cena, z = -o.s, yw = rumo(o.s);
    if (k === "baleia") { const q = clamp(o.t / 3.6, 0, 1), x = (q * 2 - 1) * 25 * o.lado, y = S(q * Math.PI) * (c.b + 13) - 5; if (q < 1) { G.malha(M.baleia, trs(mundoX(o.s + 14, x), y, z - 14, -Math.PI / 2 * o.lado, (0.5 - q) * 2.1, 0, 1.35)); if (Math.random() < 0.8) faz(3, mundoX(o.s + 14, x) + rand(-2, 2), y - 2, z - 14, { vy: -4, g: 9, vida: 1, tam: 1.6, col: "#d8f8ff", a: 0.8 }); } }
    else if (k === "yeti") { const x = mundoX(o.s, 8.2 * o.lado), y = mundoY(o.s, 0); G.malha(M.bolaNeve, trs(x, y - 12, z - 2, 0, 0, 0, 5, 8.4, 5), [0.5, 0.72, 0.95, 0.75]); G.malha(M.yeti, trs(x, y + 0.4 + Math.abs(S(T * 5)) * 0.6, z, yw - 0.5 * o.lado, 0, S(T * 6) * 0.08 + (o.braco || 0) * -0.35 * o.lado, 1.35)); }
    else if (k === "trex") { const q = o.pulo ? clamp(o.pulo / 0.95, 0, 1.8) : 0, y = lerp(-20, 0.6, S(Math.min(1.8, q) / 1.8 * Math.PI)), x = mundoX(o.s + 2.5, o.x), B = trs(x, mundoY(o.s, y) - 2.2, z - 2.5, yw, o.pulo ? 0.15 - q * 0.2 : 0, S(T * 9) * 0.06, 1.35); G.malha(M.trex, B); const a = o.nhac ? 0.02 + Math.abs(S(T * 16)) * 0.12 : 0.75; G.malha(M.trexB, mul(B, trs(0, 1.75, 0.5, 0, a, 0))); if (!o.nhac && o.s - p.s < 75) { const r = 3.4 + S(T * 12) * 0.4; G.spr(6, mundoX(o.s, o.x), mundoY(o.s, 0.5), z + 1, r, r, "#ff5b4d", 0.9); } }
    else if (k === "arcoiris") for (let i = 0; i < 5; i++) G.malha(M.arco, trs(mundoX(o.s + i * 15, 0), mundoY(o.s + i * 15, -13), z - i * 15, yw, 0, S(T * 2 + i) * 0.03, 0.62), null, 0.8);
  }
  const DEMO = { x: 0, y: 0 }, camE = [0, 0, 0], camA = [0, 0, 0];
  function camera(dt) {
    const retrato = H > W; let e, a, fov = retrato ? 1.24 : 0.92, roll = 0; const px = mundoX(p.s, p.x), py = mundoY(p.s, p.y), pz = -p.s;
    if (estado === "menu") { const an = 0.35 + S(T * 0.35) * 0.55, R = retrato ? 7 : 5.6; e = [px + S(an) * R, py + 0.7 + S(T * 0.5) * 0.3, pz - C(an) * R]; const dir = [C(an), -S(an) * 0]; a = [px - (retrato ? 0 : 1.6) * C(an), py + (retrato ? -0.25 : 0.4), pz + 0 * dir[0]]; fov = retrato ? 0.95 : 0.8; }
    else {
      const s = p.s, at = estado === "fim" || estado === "res" ? ss(0.3, 2.4, fimT) : 0, tr = [mundoX(s - 9.4, p.x * 0.72), mundoY(s - 9.4, p.y * (ler ? 0.4 : 0.68)) + (ler ? 5 : 1.5), -(s - 9.4)], ta = [mundoX(s + 15, p.x * 0.88), mundoY(s + 15, p.y * 0.84) + 0.9, -(s + 15)]; e = tr; a = ta; roll = p.roll * 0.22;
      if (estado === "conta" && camK < 1) { const an = lerp(2.7, 0, camK), R = lerp(5.2, 9.4, camK); e = [px + S(an) * R, lerp(py + 0.6, tr[1], camK), pz + C(an) * R]; a = [lerp(px, ta[0], camK * camK), lerp(py + 0.5, ta[1], camK), lerp(pz, ta[2], camK * camK * camK)]; }
      if (at) { const an = at * (2.5 + S(T * 0.4) * 0.35), R = lerp(9.4, retrato ? 7 : 6, at); e = [px + S(an) * R, lerp(tr[1], py + 0.9, at), pz + C(an) * R]; a = [lerp(ta[0], px, at), lerp(ta[1], py + (retrato ? -0.8 : 0.3), at), lerp(ta[2], pz, at)]; roll *= 1 - at; }
      const vv = clamp((p.v / nv.v - 1) / 0.7, 0, 1); fv = lerp(fv, vv, seg(4, dt)); fov += fv * 0.24; if (tremor > 0) { const k = tremor * tremor * 0.35; e = [e[0] + rand(-k, k), e[1] + rand(-k, k), e[2]]; }
    }
    const hh = c.h && !bonus ? W3.alt(c, e[0], -e[2]) + 1.5 : -99; if (e[1] < hh) e[1] = hh; G.camera(e, a, fov, roll);
  }
  let fv = 0;
  function render(dt) {
    camera(dt || 0.016); const amb = bonus ? AMB_B : c.amb, volta = estado === "menu" || estado === "conta" || estado === "fim" || estado === "res"; const viraSol = estado === "menu" ? 1 : estado === "conta" ? 1 - camK : estado === "fim" || estado === "res" ? ss(0.3, 2.4, fimT) : 0; G.comeca(viraSol ? { ...amb, sol: [amb.sol[0], amb.sol[1], lerp(amb.sol[2], -amb.sol[2], viraSol)] } : amb, T);
    if (!bonus) for (const m of chaos.values()) G.malha(m);
    for (const q of marcos) { const d = q.s - p.s; if (d > 400 || d < -90 || bonus) continue; if (!mk.has(q.k)) mk.set(q.k, MARCO[q.k]()); const x = mundoX(q.s, q.d); if (q.k === "roda") { G.malha(mk.get(q.k), trs(x, 21, -q.s, 0, 0, T * 0.25, 1.15)); } else if (q.k === "brachio") G.malha(mk.get(q.k), trs(x, Math.max(0, W3.alt(c, x, q.s)) - 0.3, -q.s, Math.PI + S(q.s) * 0.6, 0, S(T * 0.9 + q.s) * 0.02, 1.25)); else { G.malha(mk.get(q.k), trs(x, -1, -q.s, S(q.s) * 0.3, 0, 0, 1)); if (q.k === "vulcao" && Math.random() < 0.35) faz(3, x + rand(-6, 6), 58, -q.s, { vy: 9, vx: 3, vida: 3, tam: 13, col: pick(["#8a6a70", "#ffb06a", "#6e5a68"]), a: 0.55 }); } }
    const A = bonus ? NUV_B : c.agua; if (A) { const o = G.olho; G.agua(A, o[0], o[2], T); if (volta) G.agua(A, o[0], o[2] + 420, T); }
    if (estado !== "menu") { for (const o of objs) { if (o.s > p.s + 330) break; if (!bonus || o.k === "fim") desObj(o); } desCena(); desGuia(); for (const r of rivais) { const d = r.s - p.s; if (d < (volta ? -12 : -2.2) || d > 200 || bonus) continue; const z = rumo(r.s); piloto(r.g, W3.asa("", r.g), mundoX(r.s, r.x), mundoY(r.s, r.y), -r.s, z, 0, r.roll, T * 2 + r.ph, 1); if (d < 60) sombra(r.s, r.x); }
      const rot = T * 0.45; let n = 0; for (const m of moedas) { if (m.s > p.s + 190) continue; if (m.s < p.s - 2) continue; if (!!bonus !== !!m.bonus && !(bonus == null && !m.bonus)) continue; if (n++ > 150) break; G.malha(M.moeda, trs(mundoX(m.s, m.x), mundoY(m.s, m.y) + S(T * 3 + m.s) * 0.08, -m.s, (T * 3.4 + m.s * 0.2), 0, 0, m.big ? 1.9 : 1.05)); if (m.big) G.spr(0, mundoX(m.s, m.x), mundoY(m.s, m.y), -m.s, 4.2, 4.2, "#ffe06a", -0.5, rot); } }
    // a Lara
    const x = mundoX(p.s, p.x), y = mundoY(p.s, p.y), z = -p.s; if (!(p.inv > 0 && p.giro <= 0 && Math.floor(T * 12) % 2 && estado === "voo")) piloto(GALERA[0], W3.asa(Cofre.wing), x, y, z, rumo(p.s) - p.roll * 0.35, p.pit, p.roll + (p.giro > 0 ? (p.giro / 0.9) * TAU : 0), p.ph, 1, p.estrela > 0 ? [...G.cor(AR[Math.floor(T * 9) % 6]), 0.4] : null, true); if (estado !== "menu") sombra(p.s, p.x);
    if (p.estrela > 0) G.spr(0, x, y + 0.5, z - 0.5, 7, 7, AR[Math.floor(T * 9) % 6], -0.6); if (p.turbo > 0) G.spr(0, x, y + 0.6, z - 1.5, 6, 6, "#7fe7ff", -0.6); if (p.ima > 0 && estado === "voo") G.spr(6, x, y + 0.5, z, 4 + (T * 5 % 4), 4 + (T * 5 % 4), "#ff9bc6", 0.5 * (1 - (T * 5 % 4) / 4)); if (p.bolha) { G.spr(6, x, y + 0.6, z, 4.7, 4.7, "#dff8ff", 0.4); G.malha(M.bolha, trs(x, y + 0.6, z), null, 0.16); G.spr(5, x - 1, y + 2, z + 0.5, 0.7, 0.4, "#ffffff", 0.8, 0.7); }
    if (c.neve && !bonus) { const o = G.olho; for (let i = 0; i < 90; i++) { const a = hs(i, 1), b = hs(i, 2), q = hs(i, 3); const zz = ((q * 60 + p.s * 1) % 60 + 60) % 60, yy = ((b * 30 - T * (3 + a * 3)) % 30 + 30) % 30; G.spr(5, o[0] + (a - 0.5) * 44 + S(T + i) * 0.8, o[1] - 13 + yy, o[2] - 58 + zz * 1, 0.2, 0.2, "#ffffff", 0.85); } }
    const cz = G.olho[2]; for (const q of parts) { if (!volta && q.z > cz - 3.5) continue; const k = 1 - q.t / q.vida; G.spr(q.casa, q.x, q.y, q.z, q.tam * (0.4 + 0.6 * Math.min(1, k * 1.6)) * (1 + q.t * (q.casa === 3 ? 1.2 : 0)), q.tam * (0.4 + 0.6 * Math.min(1, k * 1.6)) * (1 + q.t * (q.casa === 3 ? 1.2 : 0)), q.col, (q.luz ? -1 : 1) * q.a * Math.min(1, k * 2), q.giro); }
    G.termina(); hud();
  }

  /* ---------------- painel (2D) ---------------- */
  function escreve(t, x, y, tam, cor, al) { g.font = "bold " + Math.round(tam) + "px " + FONT; g.textAlign = al || "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = tam * 0.2; g.strokeStyle = OUT; g.strokeText(t, x, y); g.fillStyle = cor; g.fillText(t, x, y); }
  function pilula(x, y, w, h, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x + h / 2, y); g.arc(x + w - h / 2, y + h / 2, h / 2, -Math.PI / 2, Math.PI / 2); g.arc(x + h / 2, y + h / 2, h / 2, Math.PI / 2, -Math.PI / 2); g.fill(); }
  const prog = () => (ler ? clamp((ler.i + ler.k / 4) / ler.pal.length, 0, 1) : clamp(p.s / c.L, 0, 1));
  let safeT = 0; const bt = $("turbo"), btA = $("turboAro"); let btK = "";
  function hud() {
    g.clearRect(0, 0, W, H); const top = 12 + safeT, joga = estado === "voo" || estado === "conta" || estado === "fim";
    if (clarao > 0) { g.fillStyle = "rgba(255,255,255," + Math.min(1, clarao).toFixed(2) + ")"; g.fillRect(0, 0, W, H); }
    if (estado === "voo" && (fv > 0.12 || bonus)) { g.save(); g.translate(W / 2, H * 0.44); g.fillStyle = "rgba(255,255,255," + (0.1 + fv * 0.3).toFixed(2) + ")"; const R = Math.hypot(W, H) / 2; for (let i = 0; i < 26; i++) { const a = hs(i, Math.floor(T * 18)) * TAU, r0 = R * (0.55 + hs(i, Math.floor(T * 18) + 9) * 0.3), w = 0.008 + hs(i, 4) * 0.012; g.beginPath(); g.moveTo(C(a) * r0, S(a) * r0); g.lineTo(C(a - w) * R * 1.1, S(a - w) * R * 1.1); g.lineTo(C(a + w) * R * 1.1, S(a + w) * R * 1.1); g.fill(); } g.restore(); }
    if (joga) {
      if (nv.sk) { const l = p.lugar || lugar; escreve(l + "º", 16, top + 26, 50 * (1 + lugarPop * 0.35), l === 1 ? "#ffd23f" : l <= 3 ? "#ffffff" : "#c8d4ff", "left"); }
      const cx = W / 2, cw = 116; pilula(cx - cw / 2, top + 2, cw, 42, "rgba(43,29,74,0.62)"); Cofre.drawCoin(g, cx - cw / 2 + 23, top + 23, 17 * (1 + moedaPop * 0.25), T * 0.8); g.font = "bold 26px " + FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffe14d"; g.fillText(p.n, cx + 18, top + 24);
      const bx = 22, bw = W - 44, by = top + 64; pilula(bx, by, bw, 8, "rgba(43,29,74,0.55)"); pilula(bx, by, Math.max(8, bw * prog()), 8, "#ffd23f"); g.textAlign = "center"; g.font = "18px " + FONT; g.fillStyle = "#fff"; g.fillText("🏁", bx + bw, by + 3); for (const r of rivais) { g.globalAlpha = 0.85; g.font = "15px " + FONT; g.fillText(r.g.e, bx + bw * clamp(r.s / c.L, 0, 1), by + 4); } g.globalAlpha = 1; g.save(); g.translate(bx + bw * prog(), by + 3); g.scale(11, 11); Cofre.laraHead(g); g.restore();
      const pw = [["🧲", p.ima / 9], ["🌟", p.estrela / 6], ["🫧", p.bolha ? 1 : 0]].filter((q) => q[1] > 0); pw.forEach(([e, k], i) => { const y = by + 22 + i * 34; pilula(14, y, 88, 28, "rgba(43,29,74,0.6)"); g.font = "18px " + FONT; g.textAlign = "left"; g.fillStyle = "#fff"; g.fillText(e, 20, y + 15); pilula(46, y + 10, 48, 8, "rgba(255,255,255,0.25)"); pilula(46, y + 10, Math.max(8, 48 * k), 8, "#7dffb0"); });
      if (estado === "conta") { const k = 3 - Math.floor(contaT), f = contaT % 1; if (contaT < 3) escreve(k, W / 2, H * 0.42, Math.min(W, H) * (0.42 - f * 0.12), ["#7dffb0", "#ffe14d", "#ff9bc6"][k - 1] || "#fff"); if (save.voos < 3 || contaT < 1) { const dx = S(T * 2.6) * W * 0.16; g.font = "46px " + FONT; g.textAlign = "center"; g.fillText("👆", W / 2 + dx, H * 0.78); escreve("Arraste o dedo para voar!", W / 2, H * 0.71, Math.min(26, W * 0.062), "#ffffff"); } }
      if (estado === "voo" && p.en >= 1 && p.cheioT > 2.5 && p.turbo <= 0) { const r = bt.getBoundingClientRect(); escreve("APERTE!", r.left + r.width / 2, r.top - 18 - Math.abs(S(T * 5)) * 8, 24, "#7fe7ff"); }
      if (bonus) { const q = 1 - bonus.t / bonus.dur; pilula(W * 0.2, by + 24, W * 0.6, 12, "rgba(43,29,74,0.5)"); pilula(W * 0.2, by + 24, Math.max(12, W * 0.6 * q), 12, AR[Math.floor(T * 8) % 6]); }
    }
    if (ler && estado === "voo") hudLer();
    for (const q of txts) { const k = 0.6 + 0.4 * Math.min(1, q.t / 0.12); let t = Math.min(q.tam, q.tam * W / 430); g.font = "bold " + Math.round(t) + "px " + FONT; const w = g.measureText(q.s).width + t * 0.3; if (w > W * 0.94) t *= (W * 0.94) / w; g.save(); g.globalAlpha = Math.min(1, (q.vida - q.t) / 0.3); g.translate(W / 2, H * q.y - q.t * 12 + txts.slice(0, txts.indexOf(q)).filter((o) => Math.abs(o.y - q.y) < 0.09).length * t * 1.25); g.scale(k, k); g.rotate(S(T * 8 + q.tam) * 0.03); escreve(q.s, 0, 0, t, q.col); g.restore(); }
    const cheio = p.en >= 1 && p.turbo <= 0, e = (p.turbo > 0 ? p.turbo / 3 : p.en).toFixed(2) + (cheio ? "c" : ""); if (e !== btK) { btK = e; btA.style.setProperty("--p", (p.turbo > 0 ? p.turbo / 3 : p.en) * 360 + "deg"); bt.classList.toggle("cheio", cheio); }
  }

  /* ---------------- telas ---------------- */
  function telas(q) { for (const k of ["menu", "res", "pausa"]) $(k).classList.toggle("hidden", k !== q); const j = q === null; bt.classList.toggle("hidden", !j || !!ler); $("ouve").classList.toggle("hidden", !j || !ler); $("pausaBt").classList.toggle("hidden", !j); }
  function estrelas(e) { return [1, 2, 4].map((k) => '<b class="' + (e & k ? "on" : "") + '">★</b>').join(""); }
  function montaMenu() {
    const b = $("cursos"); b.textContent = ""; CURSOS.forEach((q, i) => { const o = document.createElement("button"); o.className = "curso" + (q === c ? " sel" : ""); o.style.background = "linear-gradient(170deg," + q.cor[0] + "," + q.cor[1] + ")"; o.innerHTML = '<span class="e">' + q.icone + '</span><span class="st">' + estrelas(save.estrelas[q.id] | 0) + "</span>" + (save.melhor[q.id] === 1 ? "<i>🏆</i>" : ""); o.setAttribute("aria-label", q.nome); o.addEventListener("click", () => { if (c === q) return; sfx.blip(); novoVoo(i, NIVEIS.indexOf(nv)); persist(); p.s = 0; estado = "menu"; chao(-330, 60, 99); montaMenu(); }); b.append(o); });
    $("cursoNome").textContent = c.icone + " " + c.nome; const n = $("niveis"); n.textContent = ""; NIVEIS.forEach((q, i) => { const o = document.createElement("button"); o.className = "nivel" + (q === nv ? " sel" : ""); o.textContent = q.e + " " + q.n; o.addEventListener("click", () => { nv = q; save.nivel = i; persist(); sfx.blip(); montaMenu(); }); n.append(o); });
    $("som").textContent = Som.mudo ? "🔇" : "🔊";
  }
  function vaiMenu() { guardaMoedas(); estado = "menu"; Som.vento(0); Som.tempo(1); novoVoo(CURSOS.indexOf(c), NIVEIS.indexOf(nv)); estado = "menu"; chao(-330, 60, 99); telas("menu"); montaMenu(); Cofre.syncButtons(); Som.musica("menu"); }
  function resultado() {
    if (ler) { fimLer(); return; }
    estado = "res"; const f = final, m = nv.sk ? ["", "🥇", "🥈", "🥉"][p.lugar] || "🎈" : "🕊️"; Som.musica("festa"); $("resMed").textContent = m; $("resTit").textContent = nv.sk ? (p.lugar === 1 ? "Você ganhou!" : p.lugar <= 3 ? p.lugar + "º lugar!" : "Você chegou!") : "Que voo lindo!";
    $("resMoe").textContent = p.n + " + " + f.premio + (f.rec ? "  recorde!" : ""); const M3 = [["🏅", nv.sk ? "Chegar no pódio" : "Completar o voo", 1], ["🪙", "Pegar 150 moedas", 2], ["✨", "Achar o portal secreto", 4]]; $("resMis").innerHTML = M3.map(([e, t, k]) => '<div class="mis' + (f.e & k ? " ok" : "") + '"><span>' + e + "</span><em>" + t + '</em><b>★</b></div>').join("");
    $("resOuro").classList.toggle("hidden", !f.asaOuro); const pr = (f.i + 1) % 5; $("resProx").textContent = CURSOS[pr].icone + " PRÓXIMA ▶"; telas("res"); Cofre.syncButtons(); if (f.asaOuro) { sfx.portal(); Som.fala("Uau! Você ganhou a asa de ouro!"); }
  }
  function pausa() { if (!["voo", "conta", "fim"].includes(estado)) return; antesPausa = estado; estado = "pausa"; Som.pausa(true); telas("pausa"); }
  function continua() { if (estado !== "pausa") return; estado = antesPausa; Som.pausa(false); telas(null); }
  $("jogar").addEventListener("click", () => comeca(CURSOS.indexOf(c), NIVEIS.indexOf(nv))); $("ouve").addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); if (estado === "voo" || estado === "conta") dizPalavra(); }); $("resProx").addEventListener("click", () => ler ? (location.href = "../ler/") : comeca((final.i + 1) % 5, NIVEIS.indexOf(nv))); $("resDeNovo").addEventListener("click", () => ler ? comecaLer(ler.w) : comeca(final.i, NIVEIS.indexOf(nv))); $("resMenu").addEventListener("click", vaiMenu); $("pausaBt").addEventListener("click", pausa); $("volta").addEventListener("click", continua); $("sai").addEventListener("click", () => { window.Nuvem.saiu(); if (ler) { guardaMoedas(); location.href = "../ler/"; } else vaiMenu(); });
  $("som").addEventListener("click", () => { Som.mudar(!Som.mudo); save.muted = Som.mudo; montaMenu(); }); bt.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); if (p.en < 1 && p.turbo <= 0) sfx.bump(); turbo(); });
  const loja = { onBuy: () => { sfx.portal(); sfx.big(); }, onUse: () => sfx.blip(), onNo: () => sfx.bump(), onClose: () => pintaChapeu() }; Cofre.button($("loja"), loja); Cofre.button($("loja2"), loja);

  /* ---------------- dedo, teclado e controle ---------------- */
  function mira(e) { const x = (e.clientX / W) * 2 - 1, y = 1 - (e.clientY / H) * 2; p.tx = clamp(x * LX * 1.35, -LX, LX); p.ty = clamp((y + 0.42) * 6.6, LY0, LY1); }
  hc.addEventListener("pointerdown", (e) => { if (ptr === null) { ptr = e.pointerId; if (estado === "voo" || estado === "conta") mira(e); } try { hc.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } }); hc.addEventListener("pointermove", (e) => { if (e.pointerId === ptr && (estado === "voo" || estado === "conta")) mira(e); }); for (const k of ["pointerup", "pointercancel"]) hc.addEventListener(k, (e) => { if (e.pointerId === ptr) ptr = null; }); document.addEventListener("contextmenu", (e) => e.preventDefault()); hc.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
  const TK = { ArrowLeft: "l", a: "l", ArrowRight: "r", d: "r", ArrowUp: "u", w: "u", ArrowDown: "d", s: "d" };
  addEventListener("keydown", (e) => { if (Cofre.open) { if (e.key === "Escape") Cofre.closeShop(); return; } Som.init(); if (TK[e.key]) { tec[TK[e.key]] = 1; e.preventDefault(); } else if (e.key === " " || e.key === "x") { if (estado === "voo") { turbo(); e.preventDefault(); } } else if (e.key === "Enter" && estado === "menu" && e.target === document.body) $("jogar").click(); else if (e.key === "Escape" || e.key === "p") { if (estado === "pausa") continua(); else pausa(); } }); addEventListener("keyup", (e) => { if (TK[e.key]) tec[TK[e.key]] = 0; });
  function controle() { const L = navigator.getGamepads ? navigator.getGamepads() : []; let q = null; for (const x of L) if (x && x.connected) { q = x; break; } if (!q) { pad.x = pad.y = 0; return; } const b = (i) => !!(q.buttons[i] && q.buttons[i].pressed), z = (v) => (Math.abs(v || 0) > 0.2 ? v : 0), n = (i) => b(i) && !pad.prev[i]; pad.x = z(q.axes[0]) + b(15) - b(14); pad.y = z(q.axes[1]) + b(13) - b(12); if (n(0) || n(2) || n(4) || n(5) || n(6) || n(7)) { Som.init(); if (estado === "voo") turbo(); else if (n(0) && estado === "menu" && !Cofre.open) $("jogar").click(); else if (n(0) && estado === "res") $("resProx").click(); else if (n(0) && estado === "pausa") continua(); } if (n(9)) { if (estado === "pausa") continua(); else if (estado === "menu") $("jogar").click(); else pausa(); } pad.prev = q.buttons.map((x) => x.pressed); }
  document.addEventListener("visibilitychange", () => { if (document.hidden) { guardaMoedas(); pausa(); } });
  addEventListener("pagehide", guardaMoedas);
  document.addEventListener("pointerdown", () => { if (estado === "menu" && !Som.musicOn) Som.musica("menu"); });

  window.Nuvem.configura({ onde: () => (["voo", "conta", "pausa"].includes(estado) ? { Onde: ler ? "Voo das palavras " + ler.w : c.nome, "Nível": nv.n, Moedas: p.n, Segundos: Math.round(tempo), "Percurso %": Math.round(prog() * 100), Batidas: mis.batidas || 0 } : null) });
  let ult = 0, solto = true;
  function laco(t) { const ms = t - ult, dt = Math.min(0.05, ms / 1000) || 0.016; if (ult && estado === "voo") regula(ms); ult = t; if (solto) try { controle(); if (estado !== "pausa" && !Cofre.open) { atualiza(dt); render(dt); } } catch (e) { if (window.console) console.error(e); } requestAnimationFrame(laco); }
  safeT = parseFloat(getComputedStyle($("safe")).paddingTop) || 0; vaiMenu(); { const m = /^#ler-([0-7])$/.exec(location.hash); if (m) comecaLer(+m[1]); } requestAnimationFrame(laco);
  window.__voo = { p, save, CURSOS, get estado() { return estado; }, get rivais() { return rivais; }, get moedas() { return moedas; }, get objs() { return objs; }, get cena() { return cena; }, get guia() { return guia; }, get bonus() { return bonus; }, get lugar() { return lugar; }, get mis() { return mis; }, get final() { return final; }, get ler() { return ler; }, comecaLer, comeca, atualiza, render, turbo, poder, solta(v) { solto = v; }, entraPortal, vaiMenu, gl: G.gl, pula(s) { p.s = s; objs = objs.filter((o) => o.s > s); moedas = moedas.filter((o) => o.s > s); for (const r of rivais) r.s = s + rand(-20, 20); chao(s - 70, s + 385, 99); } };
})();
