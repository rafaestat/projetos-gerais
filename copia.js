/* ====================================================================
   Guardar o progresso da Lara
   - Tudo já fica salvo neste celular (localStorage). Aqui pedimos ao
     navegador para não apagar quando faltar espaço.
   - E dá para levar uma cópia num arquivo de texto, que serve para outro
     celular ou para voltar atrás. O arquivo só tem o progresso dos jogos.
   ==================================================================== */
window.Copia = (() => {
  "use strict";
  const CHAVES = ["lara.cofrinho.v1", "corridaLara.v2", "laraHopper.v2", "asaDelta.v1", "lara.parque.v1", "laraLer.v1"];
  async function protege() { try { if (navigator.storage && navigator.storage.persist) return (await navigator.storage.persisted()) || (await navigator.storage.persist()); } catch (e) { /* o navegador decide */ } return false; }
  async function protegido() { try { return !!(navigator.storage && navigator.storage.persisted && (await navigator.storage.persisted())); } catch (e) { return false; } }
  function junta() { const d = {}; for (const k of CHAVES) { const v = localStorage.getItem(k); if (v) d[k] = JSON.parse(v); } return { tipo: "joguinhos-da-lara", versao: 1, feitoEm: new Date().toISOString(), dados: d }; }
  // devolve "enviado", "baixado" ou "cancelado"
  async function guarda() {
    const c = junta(), dia = new Date().toLocaleDateString("pt-BR").replace(/\//g, "-"), nome = "progresso-da-Lara-" + dia + ".txt", arq = new File([JSON.stringify(c)], nome, { type: "text/plain" });
    if (navigator.canShare && navigator.canShare({ files: [arq] })) try { await navigator.share({ files: [arq], title: "Progresso da Lara" }); return "enviado"; } catch (e) { if (e && e.name === "AbortError") return "cancelado"; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(arq); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return "baixado";
  }
  function le(txt) {
    let c; try { c = JSON.parse(txt); } catch (e) { throw new Error("Esse arquivo não é uma cópia do progresso."); }
    if (!c || c.tipo !== "joguinhos-da-lara" || !c.dados || typeof c.dados !== "object") throw new Error("Esse arquivo não é uma cópia do progresso."); const d = {}; for (const k of CHAVES) if (c.dados[k] && typeof c.dados[k] === "object" && !Array.isArray(c.dados[k])) d[k] = c.dados[k]; if (!Object.keys(d).length) throw new Error("A cópia está vazia."); return { quando: c.feitoEm, dados: d };
  }
  function volta(c) { const antes = {}; for (const k of CHAVES) antes[k] = localStorage.getItem(k); try { for (const k of CHAVES) { if (c.dados[k]) localStorage.setItem(k, JSON.stringify(c.dados[k])); else localStorage.removeItem(k); } } catch (e) { for (const k of CHAVES) if (antes[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, antes[k]); throw new Error("Não coube neste celular. Nada mudou."); } }
  return { CHAVES, protege, protegido, junta, guarda, le, volta };
})();
