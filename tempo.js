/* ====================================================================
   Tempo de joguinho da Lara
   - Um tanque de minutos: enche até 15, esvazia enquanto um jogo está na
     tela e enche de novo 2 horas depois. Nunca passa de 45 no dia.
   - A Escolinha não gasta tempo, e cada resposta certa vale minutos,
     que só entram no tanque quando ela termina a lição (sem passar de 15
     nem do limite do dia). As palavrinhas dão no máximo 5
     minutos entre um descanso e outro. Perdeu a lição: não ganha nada e fica um tempo
     sem poder ganhar.
   - O menu mostra quanto falta; nos jogos há um reloginho na beirada.
   Os pais mudam tudo em ler/#pais. O tempo é dividido entre os celulares
   ligados à planilha (regras em nuvem.js).
   ==================================================================== */
window.Tempo = (() => {
  "use strict";
  const K = "lara.tempo.v1", PADRAO = { liga: 1, vez: 15, dia: 45, pausa: 120, acerto: 1, vidas: 3, castigo: 10, extra: 5 }, DESCANSO = 600e3;   // mesmo na hora de encher, espera 10 min desde a última brincadeira
  const pg = /\/(corrida|hopper|voo|ler)\//.exec(location.pathname), JOGO = pg && pg[1] !== "ler" ? pg[1] : "", z = (n) => String(n).padStart(2, "0"), chave = (d) => d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
  // sempre lê do aparelho antes de mexer: outra aba ou outro celular pode ter gastado tempo
  function le() {
    let s; try { s = JSON.parse(localStorage.getItem(K) || "{}") || {}; } catch (e) { s = {}; } s.cfg = { ...PADRAO, ...s.cfg }; if (!s.dias || typeof s.dias !== "object") s.dias = {}; const max = s.cfg.vez * 60, a = Date.now(), k = chave(new Date());
    s.hoje = { u: 0, g: 0, x: 0, ...s.dias[k] }; s.volta = Math.min(+s.volta || 0, a + s.cfg.pausa * 60e3); s.ult = Math.min(+s.ult || 0, a); s.cast = Math.min(+s.cast || 0, a + s.cfg.castigo * 60e3);
    if (!s.volta || typeof s.t !== "number" || (a >= s.volta && a - s.ult >= DESCANSO)) { s.t = max; s.volta = 0; s.vazio = 0; s.gc = 0; } s.gc = +s.gc || 0; s.resta = Math.max(0, s.cfg.extra * 60 - s.gc);   // gc = ganho com palavrinhas desde o último descanso
    s.t = Math.max(0, Math.min(max, s.t)); s.max = max; s.doDia = Math.max(0, s.cfg.dia * 60 + s.hoje.x - s.hoje.u); s.tem = Math.min(s.t, s.doDia); s.quando = Math.max(s.volta, s.ult + DESCANSO); return s;
  }
  function grava(s) { s.dias[chave(new Date())] = s.hoje; try { localStorage.setItem(K, JSON.stringify({ v: 1, cfg: s.cfg, dias: s.dias, t: s.t, volta: s.volta, ult: s.ult, vazio: s.vazio, cast: s.cast, gc: s.gc })); } catch (e) { /* sem espaço: segue contando na próxima */ } }
  function gasta(seg) { const s = le(); s.hoje.u += seg; s.t = Math.max(0, s.t - seg); s.ult = Date.now(); if (!s.vazio) s.volta = s.ult + s.cfg.pausa * 60e3; if (!s.t) s.vazio = 1; grava(s); return le(); }
  // devolve quantos minutos entraram de verdade
  function ganha(certas) { const s = le(), n = Math.min(s.cfg.acerto * 60 * certas, s.max - s.t, s.doDia - s.t, s.resta); if (!s.cfg.liga || s.cast > Date.now() || !(n > 0)) return 0; s.t += n; s.gc += n; s.hoje.g += n; grava(s); return n / 60; }
  // castigo() = até quando ela está sem ganhar tempo (0 = pode ganhar)
  function castiga() { const s = le(); s.cast = Date.now() + s.cfg.castigo * 60e3; grava(s); }
  function castigo() { const c = le().cast; return c > Date.now() ? c : 0; }
  function libera() { const s = le(); s.hoje.x += Math.max(0, s.max - s.doDia); s.t = s.max; if (!s.volta) s.volta = Date.now() + s.cfg.pausa * 60e3; grava(s); }
  function configura(o) { const s = le(); Object.assign(s.cfg, o); grava(s); }
  const estado = () => { const s = le(); return { liga: !!s.cfg.liga, cfg: s.cfg, tem: s.cfg.liga ? s.tem : Infinity, tanque: s.t, max: s.max, doDia: s.doDia, usado: s.hoje.u, ganho: s.hoje.g, total: s.cfg.dia * 60 + s.hoje.x, quando: s.quando, dias: s.dias, resta: s.resta, cheio: s.max - s.t < 1 || s.doDia - s.t < 1 || s.resta < 1 }; }, acabou = () => { const e = estado(); return e.liga && e.tem <= 0; };
  const min = (s) => Math.ceil(s / 60 - 0.01), minutos = (n) => n + (n === 1 ? " minuto" : " minutos"), relogio = (t) => { const d = new Date(t); return d.getHours() + "h" + z(d.getMinutes()); };
  function mudo() { try { return !!(JSON.parse(localStorage.getItem({ corrida: "corridaLara.v2", hopper: "laraHopper.v2", voo: "asaDelta.v1" }[JOGO] || "asaDelta.v1") || "{}") || {}).muted; } catch (e) { return false; } }
  function diz(t) { if (mudo() || !window.speechSynthesis) return; try { const u = new SpeechSynthesisUtterance(t); u.lang = "pt-BR"; u.pitch = 1.15; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* sem voz */ } }

  const F = '"Comic Sans MS","Chalkboard SE","Trebuchet MS",system-ui,sans-serif';
  const css = document.createElement("style"); css.textContent = `
  #tpRel{position:fixed;left:0;top:27%;z-index:40;pointer-events:none;width:46px;padding:5px 5px 6px 3px;background:rgba(43,29,74,.72);border:3px solid #fff;border-left:none;border-radius:0 16px 16px 0;color:#fff;font:bold 20px/1 ${F};text-align:center;display:flex;flex-direction:column;align-items:center;gap:4px}
  #tpRel i{display:block;width:24px;height:44px;border:3px solid #fff;border-radius:8px;overflow:hidden;position:relative;background:rgba(0,0,0,.25)}#tpRel i b{position:absolute;left:0;right:0;bottom:0;background:#7dffb0}#tpRel small{font-size:11px;display:block}
  #tpRel.dir{left:auto;right:0;border:3px solid #fff;border-right:none;border-radius:16px 0 0 16px;padding:5px 3px 6px 5px}#tpRel.pouco{background:#ff3d77}#tpRel.pouco i b{background:#ffe14d}
  #tpAv{position:fixed;left:50%;top:36%;transform:translate(-50%,-50%);z-index:41;pointer-events:none;background:#ffe14d;color:#2b1d4a;border:4px solid #fff;border-radius:22px;padding:10px 18px;font:bold 22px/1.15 ${F};text-align:center;box-shadow:0 6px 0 rgba(43,29,74,.35);width:max-content;max-width:78vw}
  .tpTela{position:fixed;inset:0;z-index:90;overflow-y:auto;background:linear-gradient(170deg,#2b1d6a,#5b3aa8 65%,#a45fc0);color:#fff;font-family:${F};text-align:center;display:flex}
  .tpTela *{box-sizing:border-box}.tpTela .cx{margin:auto;width:100%;max-width:420px;padding:18px 18px 22px;display:flex;flex-direction:column;align-items:center;gap:14px}
  .tpTela h2{font-size:clamp(25px,7.6vw,36px);line-height:1.08;margin:0}.tpTela p{font-size:19px;line-height:1.3;font-weight:bold;margin:0}
  .tpRoda{width:min(46vw,28vh,190px);aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none}.tpRoda span{width:80%;height:80%;border-radius:50%;background:#2b1d4a;display:flex;align-items:center;justify-content:center;font-size:clamp(44px,15vw,74px)}
  .tpDia{width:100%;background:rgba(43,29,74,.5);border-radius:20px;padding:12px 14px}.tpDia p{font-size:16px;margin-bottom:8px}.tpBarra{display:flex;gap:5px}.tpBarra i{flex:1;height:22px;border-radius:7px;background:rgba(255,255,255,.22);overflow:hidden}.tpBarra i b{display:block;height:100%;background:#7dffb0;margin-left:auto}
  .tpTela button{font:bold 21px/1.15 ${F};border:none;border-radius:26px;padding:14px 22px;width:100%;color:#fff;background:#ff5d8f;box-shadow:0 6px 0 #c93a68;cursor:pointer}.tpTela button small{display:block;font-size:15px;margin-top:3px}.tpTela button.leve{background:rgba(255,255,255,.2);box-shadow:none;font-size:18px}
  @media (max-height:520px){#tpRel{top:34%}.tpTela .cx{max-width:620px;gap:8px;padding:10px 18px}.tpRoda{width:24vh}.tpRoda span{font-size:9vh}}`; document.head.append(css);
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };

  /* ---------------- tela do tempo (menu) ---------------- */
  let tela = null;
  function painel(aoFechar, raiz) {
    if (tela) return; const T = el("div", "tpTela"), c = el("div", "cx"), r = el("div", "tpRoda"), rs = el("span"), h = el("h2"), p = el("p"), d = el("div", "tpDia"), dp = el("p"), db = el("div", "tpBarra"), b1 = el("button"), b2 = el("button", "leve"); T.setAttribute("role", "dialog"); T.setAttribute("aria-label", "Tempo de joguinho"); r.append(rs); d.append(dp, db); c.append(r, h, p, d, b1, b2); T.append(c); document.body.append(T); tela = T;
    let antes = null, rel = 0; const fecha = () => { clearInterval(rel); T.remove(); tela = null; if (aoFechar) aoFechar(); }; b2.addEventListener("click", fecha); b1.addEventListener("click", () => { location.href = (raiz || "") + "ler/"; });
    function pinta() {
      const e = estado(), modo = !e.liga || e.tem > 0 ? "tem" : e.doDia > 0 ? "espera" : "fim", falta = Math.max(0, e.quando - Date.now()), k = modo === "tem" ? e.tem / e.max : modo === "espera" ? 1 - Math.min(1, falta / (e.cfg.pausa * 60e3)) : 0;
      r.style.background = "conic-gradient(" + (modo === "tem" ? "#7dffb0" : "#ffe14d") + " " + k * 360 + "deg, rgba(255,255,255,.22) 0)"; rs.textContent = modo === "tem" ? "🦖" : modo === "espera" ? "😴" : "🌙"; const h1 = Math.floor(min(falta / 1000) / 60), m1 = min(falta / 1000) % 60;
      h.textContent = modo === "tem" ? "Dá para jogar " + minutos(min(e.tem)) + "!" : modo === "espera" ? "O dino foi descansar" : "Por hoje acabou!"; p.textContent = modo === "tem" ? "O tanque enche até " + e.cfg.vez + " minutos." : modo === "espera" ? "Ele acorda às " + relogio(e.quando) + ". Falta " + (h1 ? h1 + " h" + (m1 ? " e " + m1 + " min" : "") : m1 + " min") + "." : "Amanhã tem mais joguinho. A Escolinha continua aberta!";
      dp.textContent = "Hoje: jogou " + Math.floor(e.usado / 60) + " de " + Math.round(e.total / 60) + " min"; const n = Math.max(1, Math.round(e.total / 300)); if (db.children.length !== n) { db.textContent = ""; for (let i = 0; i < n; i++) { const q = el("i"); q.append(el("b")); db.append(q); } } [...db.children].forEach((q, i) => { const u = Math.min(1, Math.max(0, (e.usado - (i * e.total) / n) / (e.total / n))); q.firstChild.style.width = (1 - u) * 100 + "%"; });
      const da = e.liga && e.cfg.acerto > 0 && !e.cheio; b1.style.display = da || modo !== "tem" ? "" : "none"; b1.innerHTML = da ? "📖 Fazer palavrinhas<small>" + (castigo() ? "perdeu a lição: só ganha tempo às " + relogio(castigo()) : "termine a lição: cada certa dá +" + e.cfg.acerto + " min, até " + min(e.resta)) + "</small>" : "📖 Ir para a Escolinha"; b2.textContent = modo === "tem" ? "JOGAR ▶" : "Voltar"; b2.className = modo === "tem" ? (b1.style.display ? "" : "leve") : "leve";
      if (antes !== modo) { diz(modo === "tem" ? (antes ? "Oba! O dino acordou! Já pode jogar!" : "Dá para jogar " + minutos(min(e.tem)) + "!") : modo === "espera" ? castigo() || e.cheio ? "O dino foi descansar." : "O dino foi descansar. Quer fazer umas palavrinhas para ganhar mais tempo?" : "Por hoje acabou! Amanhã tem mais joguinho."); antes = modo; }
    }
    pinta(); rel = setInterval(pinta, 1000);
  }

  /* ---------------- dentro dos jogos: conta, avisa e encerra ---------------- */
  let fim = false;
  if (JOGO) {
    const vai = () => location.replace("../#tempo");
    if (acabou()) { fim = true; vai(); }
    else {
      let rel = null, av = null, ant = performance.now(), ultTem = estado().tem; const barra = el("b"), num = el("span");
      const mostra = (e) => { if (!e.liga) { if (rel) { rel.remove(); rel = null; } return; } if (!rel) { rel = el("div"); rel.id = "tpRel"; if (JOGO === "corrida") rel.className = "dir"; const i = el("i"); i.append(barra); rel.append(i, num, el("small", "", "min")); rel.setAttribute("aria-label", "Tempo de joguinho"); document.body.append(rel); } barra.style.height = Math.min(100, (e.tem / e.max) * 100) + "%"; num.textContent = min(e.tem); rel.classList.toggle("pouco", e.tem <= 120); };
      const avisa = (t) => { if (av) av.remove(); av = el("div", "", t); av.id = "tpAv"; av.setAttribute("role", "status"); document.body.append(av); const q = av; setTimeout(() => q.remove(), 4500); diz(t.replace(/[^\p{L}\p{N}\s!.,]/gu, "")); };
      const encerra = () => {
        if (fim) return; fim = true; dispatchEvent(new Event("tempo-acabou")); if (window.Nuvem) window.Nuvem.saiu(); const T = el("div", "tpTela"), c = el("div", "cx"), r = el("div", "tpRoda"); r.style.background = "rgba(255,255,255,.22)"; r.append(el("span", "", "😴")); c.append(r, el("h2", "", "Acabou o tempinho!"), el("p", "", "O dino foi descansar. Suas moedas estão guardadas.")); T.append(c); document.body.append(T); for (const k of ["pointerdown", "touchstart", "click", "keydown"]) addEventListener(k, (e) => { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }, { capture: true, passive: false }); diz("Acabou o tempinho! O dino foi descansar."); setTimeout(vai, 3800);
      };
      const passa = () => {
        const n = performance.now(), d = Math.min(5, (n - ant) / 1000); ant = n; if (document.hidden || fim) return; let e = estado(); if (!e.liga) { gasta(d); mostra(e); return; } if (e.tem > 0) { gasta(d); e = estado(); } mostra(e);
        if (e.tem <= 0) encerra(); else if (ultTem > 120 && e.tem <= 120) avisa("⏳ Faltam 2 minutinhos!"); else if (ultTem > 30 && e.tem <= 30) avisa("⏳ Está acabando! Pode ir terminando!"); ultTem = e.tem;
      };
      mostra(estado()); setInterval(passa, 1000); document.addEventListener("visibilitychange", () => { ant = performance.now(); }); addEventListener("pageshow", (e) => { if (e.persisted) { if (fim || acabou()) vai(); else ant = performance.now(); } });
    }
  }
  return { estado, acabou, gasta, ganha, castiga, castigo, libera, configura, painel, min, minutos, relogio, chave, get fim() { return fim; } };
})();
