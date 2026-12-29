/* ====================================================================
   Progresso na nuvem: a planilha da família no Google Drive
   - Cada celular continua jogando sozinho, com ou sem internet. Quando
     dá, manda o que mudou e recebe o que veio dos outros.
   - Dois celulares diferentes: junta em três vias (o que era / o que tem
     aqui / o que tem lá). Moeda soma, recorde fica o maior, lição feita
     não volta atrás.
   - Também anota respostas, lições e partidas para as estatísticas.
   O endereço da planilha fica só no celular (o código é público). Quem
   recebe do outro lado é nuvem/planilha.gs.
   ==================================================================== */
window.Nuvem = (() => {
  "use strict";
  const K = "lara.nuvem.v1", F = "lara.nuvem.fila", MAXF = 3000, VERSAO = "v15";   // suba a versão a cada melhoria: é ela que separa o antes do depois nas estatísticas
  const le = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, igual = (a, b) => ordenado(a) === ordenado(b), copia = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
  function ordenado(o) { return o && typeof o === "object" && !Array.isArray(o) ? "{" + Object.keys(o).sort().map((k) => k + ":" + ordenado(o[k])).join() + "}" : JSON.stringify(o) + ""; }
  /* regras: soma, maior, menor (0 = ainda não tem), bits, tempo (data maior), meu (não sai deste celular), ult (quem mexeu por último) */
  const R = {
    "lara.cofrinho.v1": { coins: "soma", total: "soma" },
    "corridaLara.v2": { muted: "meu", trophies: { "*": "menor" }, stars: { "*": "bits" }, dinos: "bits" },
    "laraHopper.v2": { muted: "meu", album: { "*": "soma" }, wins: "soma", cores: "bits", amigoCor: { "*": "ult" }, corIx: "ult" },
    "asaDelta.v1": { muted: "meu", estrelas: { "*": "bits" }, melhor: { "*": "menor" }, voos: "soma", portais: "soma", aros: "soma", curso: "ult", nivel: "ult" },
    "lara.parque.v1": { dia: "data", ganhoDia: "data", baloes: "soma", sol: "soma", presentes: "soma" },
    "laraLer.v1": { muted: "meu", itens: { "*": "item" }, sil: { "*": { ok: "soma", er: "soma" } }, dias: { "*": "soma" }, filhotes: "soma", atual: "licao" },
    "lara.tempo.v1": { cfg: { "*": "ult" }, dias: { "*": { "*": "soma" } }, t: "soma", volta: "maior", ult: "maior", vazio: "maior", cast: "maior", gc: "soma" },
  }, CHAVES = Object.keys(R), SO_ULT = { char: 1, color: 1, cc: 1 };
  const obj = (o) => o && typeof o === "object" && !Array.isArray(o), dt = (s) => { const m = String(s || "").split("-").map(Number); return m.length === 3 ? m[0] * 10000 + m[1] * 100 + m[2] : 0; };
  function junta(r, b, l, v, nome) {   // b = era, l = aqui, v = lá
    if (r === "meu") return l === undefined ? v : l; if (v === undefined) return l; if (l === undefined) return v; if (igual(l, v)) return l; const tem = b !== undefined; if (tem && igual(l, b)) return v; if (tem && igual(v, b)) return l;
    if (r === "item" && obj(l) && obj(v)) { const s = (k) => soma(tem ? b[k] : undefined, l[k], v[k]), n = (l.t || 0) >= (v.t || 0) ? l : v; return { n: s("n"), cx: n.cx, d: n.d, aj: s("aj"), er: s("er"), t: n.t }; }
    if (r === "licao") return !l || !v ? (tem ? l || null : l || v) : (l.t || 0) >= (v.t || 0) ? l : v;
    if (obj(l) && obj(v)) { const o = {}; for (const k of new Set([...Object.keys(v), ...Object.keys(l)])) o[k] = junta(obj(r) ? r[k] || r["*"] : undefined, obj(b) ? b[k] : undefined, l[k], v[k], k); return o; }
    if (typeof l === "number" && typeof v === "number" && !SO_ULT[nome]) { if (r === "soma") return soma(b, l, v); if (r === "menor") return l && v ? Math.min(l, v) : l || v; if (r === "bits") return l | v; if (r !== "ult") return Math.max(l, v); }
    if (r === "data") return dt(l) >= dt(v) ? l : v; return tem ? l : v;
  }
  // sem histórico em comum não dá para saber o que já foi contado: fica o maior, para nunca contar duas vezes
  function soma(b, l, v) { l = +l || 0; v = +v || 0; return b === undefined ? Math.max(l, v) : Math.max(0, v + l - (+b || 0)); }
  const estado = () => { const o = {}; for (const k of CHAVES) { const v = le(k); if (obj(v)) o[k] = v; } return o; }, semMeu = (e) => { const o = copia(e); for (const k in o) delete o[k].muted; return o; };

  /* ---------------- ligação ---------------- */
  let m = le(K) || {}; const grava = () => { try { localStorage.setItem(K, JSON.stringify(m)); return true; } catch (e) { return false; } };
  if (!m.id) { m.id = "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); const u = navigator.userAgent, a = /Android[^;]*;\s*([^;)]+?)(?:\sBuild|\)|;)/.exec(u); m.nome = (a && a[1] !== "K" ? a[1] : /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) ? "iPad" : /Android/.test(u) ? "Android" : "Computador") + " " + m.id.slice(-3).toUpperCase(); m.seq = 0; m.rev = -1; grava(); }
  const ID = /^[\w-]{20,200}$/, acha = (t) => { t = String(t || "").trim(); const q = /\/s\/([\w-]+)/.exec(t) || /#ligar=([\w-]+)/.exec(t); return q ? q[1] : ID.test(t) ? t : ""; };
  function liga(t) { const i = acha(t); if (!ID.test(i)) return false; m = le(K) || m; if (m.onde !== i) { m.onde = i; m.rev = -1; delete m.base; delete m.pend; delete m.quando; } delete m.erro; return grava(); }
  function desliga() { m = le(K) || m; for (const k of ["onde", "base", "pend", "quando", "erro"]) delete m[k]; m.rev = -1; grava(); }

  /* ---------------- estatísticas: fila neste celular até conseguir mandar ---------------- */
  const z = (n) => String(n).padStart(2, "0"), hora = () => { const d = new Date(); return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + " " + z(d.getHours()) + ":" + z(d.getMinutes()) + ":" + z(d.getSeconds()); };
  function anota(aba, linha) { try { m = le(K) || m; m.seq = (m.seq | 0) + 1; const f = le(F) || []; f.push({ n: m.seq, aba, linha: { Quando: hora(), ...linha, "Versão": VERSAO } }); if (f.length > MAXF) f.splice(0, f.length - MAXF); localStorage.setItem(F, JSON.stringify(f)); grava(); } catch (e) { /* sem espaço: o jogo continua */ } }

  /* ---------------- sincronizar ---------------- */
  let indo = null, aoMudar = null, pode = () => true;
  async function manda(p, saindo) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 30000); try { const r = await fetch("https://script.google.com/macros/s/" + m.onde + "/exec", { method: "POST", body: JSON.stringify(p), credentials: "omit", redirect: "follow", keepalive: !!saindo, signal: c.signal }), t2 = await r.text(); let o; try { o = JSON.parse(t2); } catch (e) { throw new Error("A planilha respondeu de um jeito inesperado. Confira se a implantação está com acesso para “Qualquer pessoa”."); } if (!o.ok) throw new Error("A planilha avisou: " + o.erro); return o; } catch (e) { throw e.name === "AbortError" || e instanceof TypeError ? new Error("Sem conexão com a planilha. Tento de novo depois.") : e; } finally { clearTimeout(t); }
  }
  async function roda(saindo) {
    let mudou = false; for (let volta = 0; volta < 8; volta++) {
      m = le(K) || m; if (!m.onde) return { ligado: false }; const aqui = semMeu(estado()), novo = !m.base || !igual(aqui, m.base), f = (le(F) || []).slice(0, saindo ? 60 : 300), tx = m.id + "." + Date.now().toString(36) + volta; if (novo) m.pend = [...(m.pend || []).slice(-2), { tx, estado: aqui }]; grava();
      const r = await manda({ app: "joguinhos-da-lara", v: 1, id: m.id, nome: m.nome, rev: m.rev, tx, estado: novo ? aqui : null, eventos: f, saindo: !!saindo }, saindo); m = le(K) || m;
      const fila = (le(F) || []).filter((q) => q.n > r.seq); localStorage.setItem(F, JSON.stringify(fila));
      const meu = (m.pend || []).find((q) => q.tx === r.tx); if (meu) { m.base = meu.estado; if (!r.conflito) m.rev = r.rev; }   // o último envio chegou, mesmo que a resposta tenha se perdido
      if (!r.conflito) { delete m.pend; delete m.erro; m.quando = Date.now(); grava(); if (fila.length && !saindo) continue; return { ligado: true, mudou }; }
      if (saindo || !pode()) { grava(); return { ligado: true, mudou, depois: true }; }
      // daqui até o fim do bloco nada espera: ou troca tudo ou nada
      const la = {}; for (const k of CHAVES) if (obj(r.estado && r.estado[k])) la[k] = r.estado[k]; const cheio = estado(), antes = {}; try { for (const k of CHAVES) { const v = junta(R[k], m.base && m.base[k], cheio[k], la[k]); if (v === undefined || igual(v, cheio[k])) continue; antes[k] = localStorage.getItem(k); localStorage.setItem(k, JSON.stringify(v)); mudou = true; } m.base = la; m.rev = r.rev; delete m.pend; if (!grava()) throw new Error("cheio"); } catch (e) { for (const k in antes) if (antes[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, antes[k]); throw new Error("Falta espaço neste celular para juntar o progresso."); }
      if (Object.keys(antes).length && aoMudar) aoMudar();
    } return { ligado: true, mudou };
  }
  function sincroniza(saindo) { if (!m.onde) return Promise.resolve({ ligado: false }); if (!indo) indo = roda(saindo).catch((e) => { m = le(K) || m; m.erro = e.message; grava(); return { ligado: true, erro: e.message }; }).finally(() => { indo = null; }); return indo; }

  /* tempo de cada jogo, inclusive quando ela sai no meio */
  const pg = /\/(corrida|hopper|voo|ler)\//.exec(location.pathname), JOGO = pg ? { corrida: "Corrida", hopper: "Dinossauro", voo: "Asa-delta", ler: "Escolinha" }[pg[1]] : "Menu"; let vis = document.hidden ? 0 : Date.now(), seg = 0;
  // fluidez: quadros por segundo e engasgos (quadro com mais de um décimo de segundo)
  let qn = 0, qt = 0, eng = 0, qu = 0; requestAnimationFrame(function conta(t) { const d = t - qu; qu = t; if (d > 0 && d < 1000 && !document.hidden) { qn++; qt += d; if (d > 100) eng++; } requestAnimationFrame(conta); });
  function fecha() { if (vis) seg += (Date.now() - vis) / 1000; vis = 0; if (pg && seg >= 5) anota("Jogos", { Jogo: JOGO, "O que houve": "tempo", Segundos: Math.round(seg), "Quadros por segundo": qt > 1000 ? Math.round((qn / qt) * 1000) : "", Engasgos: eng, Tela: innerWidth + "x" + innerHeight }); seg = qn = qt = eng = 0; }
  // desistência: cada jogo conta em que ponto ela estava
  let onde = null, disse = false; function saiu() { let o = null; try { o = onde && onde(); } catch (e) { /* o jogo ainda não começou */ } if (o && !disse) { disse = true; setTimeout(() => { disse = false; }, 800); anota("Jogos", { Jogo: JOGO, "O que houve": window.Tempo && window.Tempo.fim ? "acabou o tempo" : "saiu no meio", ...o }); } } addEventListener("pagehide", () => { if (!(window.Tempo && window.Tempo.fim)) saiu(); });   // fim do tempo já foi anotado
  // erro de programa: anota uma vez cada, no máximo cinco por visita
  const vistos = new Set(); function erro(t, l) { t = String(t || "").slice(0, 160); if (!t || vistos.has(t) || vistos.size >= 5) return; vistos.add(t); anota("Técnico", { Jogo: JOGO, Erro: t, Lugar: String(l || "").slice(-60), Navegador: navigator.userAgent.slice(0, 120) }); } addEventListener("error", (e) => erro(e.message, (e.filename || "").split("/").slice(-2).join("/") + ":" + e.lineno)); addEventListener("unhandledrejection", (e) => erro(e.reason && e.reason.message || e.reason, "promessa"));
  document.addEventListener("visibilitychange", () => { if (document.hidden) { fecha(); if (m.onde && navigator.onLine !== false) sincroniza(true); } else vis = Date.now(); }); addEventListener("pagehide", fecha);
  addEventListener("online", () => { if (pode()) sincroniza(); });
  return { anota, partida: (o) => anota("Jogos", { Jogo: JOGO, "O que houve": "terminou", ...o }), sincroniza, liga, desliga, acha, junta, R, link: () => new URL(pg ? "../" : "./", location.href).href.split("#")[0] + "#ligar=" + m.onde, get ligado() { return !!m.onde; }, get info() { m = le(K) || m; return { nome: m.nome, quando: m.quando, erro: m.erro, fila: (le(F) || []).length }; }, configura(o) { if (o.aoMudar) aoMudar = o.aoMudar; if (o.pode) pode = o.pode; if (o.onde) onde = o.onde; }, saiu, VERSAO };
})();
