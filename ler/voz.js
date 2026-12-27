/* ====================================================================
   A voz da escolinha: primeiro a gravação da família (se houver), senão
   a voz em português do próprio celular. As gravações ficam só neste
   aparelho (IndexedDB).
   ==================================================================== */
window.Voz = (() => {
  "use strict";
  const som = window.Licoes.som, tem = new Set(); let db = null, voz = null, vez = 0, tocando = null;
  const abre = () => new Promise((ok) => { try { const r = indexedDB.open("laraVoz", 1); r.onupgradeneeded = () => r.result.createObjectStore("v"); r.onsuccess = () => { db = r.result; ok(db); }; r.onerror = () => ok(null); } catch (e) { ok(null); } });
  const pede = (modo, fn) => new Promise((ok, no) => { if (!db) return ok(null); const t = db.transaction("v", modo), r = fn(t.objectStore("v")); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); });
  const pronto = abre().then(() => pede("readonly", (s) => s.getAllKeys())).then((k) => { (k || []).forEach((q) => tem.add(q)); }).catch(() => {});
  function escolhe() { try { const l = speechSynthesis.getVoices().filter((v) => /^pt/i.test(v.lang)); voz = l.find((v) => /pt.?BR/i.test(v.lang) && v.localService) || l.find((v) => /pt.?BR/i.test(v.lang)) || l[0] || null; } catch (e) { voz = null; } } if (window.speechSynthesis) { escolhe(); try { speechSynthesis.addEventListener("voiceschanged", escolhe); } catch (e) { /* ok */ } }
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  function diz(txt, vel) { return new Promise((ok) => { if (!window.speechSynthesis) return ok(); let feito = false; const fim = () => { if (!feito) { feito = true; ok(); } }; try { const u = new SpeechSynthesisUtterance(txt); u.lang = "pt-BR"; if (voz) u.voice = voz; u.rate = vel || 0.9; u.pitch = 1.15; u.onend = u.onerror = fim; speechSynthesis.speak(u); setTimeout(fim, 900 + txt.length * 130); } catch (e) { fim(); } }); }
  async function toca(k) { let b = null; try { b = await pede("readonly", (s) => s.get(k)); } catch (e) { /* cai na voz do celular */ } if (!b) return false; return new Promise((ok) => { const u = URL.createObjectURL(b), a = new Audio(u); tocando = a; const fim = (v) => { URL.revokeObjectURL(u); ok(v); }; a.onended = () => fim(true); a.onpause = () => fim(true); a.onerror = () => fim(false); a.play().catch(() => fim(false)); setTimeout(() => fim(true), 5000); }); }
  function cala() { vez++; try { speechSynthesis.cancel(); } catch (e) { /* ok */ } if (tocando) { tocando.pause(); tocando = null; } }
  /* partes: texto normal, {s: sílaba}, {p: palavra}, {ms: pausa}, {f: função}. Uma fala nova cala a anterior. */
  async function fala(...partes) {
    cala(); const eu = vez; await pronto;
    for (const q of partes) { if (eu !== vez) return false; if (typeof q === "string") { if (!window.Som.mudo) await diz(q); } else if (q.ms) await espera(q.ms); else if (q.f) q.f(); else if (!window.Som.mudo) { const k = q.s ? "s:" + q.s : "p:" + q.p; if (!(tem.has(k) && (await toca(k)))) await diz(q.s ? som(q.s) : q.p, q.s ? 0.75 : 0.8); } else await espera(260); }
    return eu === vez;
  }
  /* gravação */
  let rec = null;
  async function grava(k) { const m = await navigator.mediaDevices.getUserMedia({ audio: true }), r = new MediaRecorder(m), p = []; rec = r; r.ondataavailable = (e) => p.push(e.data); return new Promise((ok, no) => { const t = setTimeout(() => { if (r.state === "recording") r.stop(); }, 4000); r.onstop = async () => { clearTimeout(t); m.getTracks().forEach((q) => q.stop()); rec = null; const b = new Blob(p, { type: r.mimeType }); if (b.size < 200) return no(new Error("vazio")); try { await pede("readwrite", (s) => s.put(b, k)); tem.add(k); ok(); } catch (e) { no(e); } }; r.start(); }); }
  const paraGravar = () => { if (rec && rec.state === "recording") rec.stop(); };
  async function apaga(k) { await pede("readwrite", (s) => s.delete(k)); tem.delete(k); }
  return { fala, cala, grava, paraGravar, apaga, tem, pronto, get gravando() { return !!rec; }, get temVoz() { return !!voz; }, podeGravar: !!(navigator.mediaDevices && window.MediaRecorder && window.indexedDB) };
})();
