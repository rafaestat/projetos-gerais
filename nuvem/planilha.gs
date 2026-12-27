/**
 * Evolução da Lara: recebe o progresso dos joguinhos e guarda nesta planilha.
 * Este script só enxerga esta planilha, nada mais do seu Drive.
 * @OnlyCurrentDoc
 */
var SITE = 'https://rafaestat.github.io/projetos-gerais/';
var ABAS = ['Respostas', 'Lições', 'Jogos', 'Técnico'];
var VERSAO = 2;

/* Abrir o link do app: botão para ligar o celular ao progresso. */
function doGet() {
  var m = /\/s\/([\w-]+)\//.exec(ScriptApp.getService().getUrl() || '');
  var corpo = m
    ? '<h1>Progresso da Lara</h1><p>Toque no botão para este celular guardar e buscar o progresso aqui.</p><a target="_top" href="' + SITE + '#ligar=' + m[1] + '">Ligar este celular</a>'
    : '<h1>Quase lá</h1><p>Abra o link do app da Web que termina em /exec.</p>';
  return HtmlService.createHtmlOutput('<style>body{font-family:sans-serif;text-align:center;padding:40px 20px;background:#e6fbff;color:#2b1d4a}p{font-size:20px}a{display:inline-block;background:#ff5d8f;color:#fff;font-size:26px;font-weight:bold;padding:18px 34px;border-radius:99px;text-decoration:none}</style>' + corpo)
    .setTitle('Progresso da Lara').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* O jogo conversa por aqui. Dois celulares ao mesmo tempo: um espera o outro. */
function doPost(e) {
  var trava = LockService.getScriptLock(), r;
  try {
    trava.waitLock(20000);
    r = atende(JSON.parse(e.postData.contents));
  } catch (erro) {
    r = { ok: false, erro: String(erro && erro.message || erro) };
  } finally {
    try { trava.releaseLock(); } catch (x) {}
  }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function atende(p) {
  if (!p || p.app !== 'joguinhos-da-lara' || !/^[\w-]{4,40}$/.test(p.id || '')) throw new Error('pedido estranho');
  var ss = SpreadsheetApp.getActiveSpreadsheet(), g = leProgresso(ss), ctl = g.ctl, novas = 0;
  if (Array.isArray(p.eventos) && p.eventos.length) novas = guardaEventos(ss, p, ctl);
  var r = { ok: true, versao: VERSAO, rev: ctl.rev, seq: ctl.seq[p.id] || 0, tx: ctl.tx[p.id] || '' };
  var mudou = false;
  if (p.rev !== ctl.rev) { r.conflito = true; r.estado = g.estado; }           // o que está aqui é mais novo: devolve para o celular juntar
  else if (p.estado && typeof p.estado === 'object') { ctl.rev++; ctl.tx[p.id] = String(p.tx || '').slice(0, 40); r.rev = ctl.rev; r.tx = ctl.tx[p.id]; g.estado = p.estado; mudou = true; }
  ctl.aparelhos[p.id] = { nome: limpa(p.nome || 'celular'), quando: agora(ss) };
  if (mudou || novas) ctl.falta = true;                    // o resumo ficou velho
  gravaProgresso(ss, g, mudou);
  if (ctl.falta && (p.saindo || (!r.conflito && Date.now() - (ctl.resumo || 0) > 30000))) {
    try { resumo(ss, g); ctl.resumo = Date.now(); ctl.falta = false; gravaProgresso(ss, g, false); } catch (erro) { r.avisoResumo = String(erro); }
  }
  return r;
}

/* ---------- aba Progresso: uma linha por jogo, em JSON ---------- */
function aba(ss, nome, cab) {
  var s = ss.getSheetByName(nome);
  if (!s) { s = nome === 'Resumo' ? ss.insertSheet(nome, 0) : ss.insertSheet(nome); if (cab) { s.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#ffe14d'); s.setFrozenRows(1); } }
  return s;
}
function leProgresso(ss) {
  var s = aba(ss, 'Progresso', ['Chave', 'Atualizado', 'Conteúdo (não editar)']), v = s.getDataRange().getValues(), g = { estado: {}, ctl: null };
  for (var i = 1; i < v.length; i++) {
    if (!v[i][0]) continue;
    var o; try { o = JSON.parse(v[i].slice(2).join('').replace(/§/g, '')); } catch (x) { throw new Error('A linha ' + (i + 1) + ' da aba Progresso foi alterada à mão.'); }
    if (v[i][0] === 'controle') g.ctl = o; else g.estado[v[i][0]] = o;
  }
  g.ctl = g.ctl || {};
  g.ctl.rev = g.ctl.rev || 0;
  ['seq', 'tx', 'aparelhos'].forEach(function (k) { g.ctl[k] = g.ctl[k] || {}; });
  return g;
}
function gravaProgresso(ss, g, tudo) {
  var s = aba(ss, 'Progresso'), chaves = s.getRange(1, 1, Math.max(1, s.getLastRow()), 1).getValues().map(function (r) { return r[0]; }), quando = agora(ss);
  function poe(k, o) {
    var t = JSON.stringify(o), c = [], i, linha = chaves.indexOf(k) + 1;
    for (i = 0; i < t.length; i += 40000) c.push('§' + t.substr(i, 40000));   // o § impede a planilha de ler o texto como número ou fórmula
    if (c.length > 6) throw new Error('progresso grande demais');
    while (c.length < 6) c.push('');
    if (!linha) { chaves.push(k); linha = chaves.length; }
    s.getRange(linha, 1, 1, 8).setValues([[k, quando].concat(c)]);
  }
  poe('controle', g.ctl);
  if (tudo) Object.keys(g.estado).slice(0, 20).forEach(function (k) { if (/^[\w.]{3,30}$/.test(k)) poe(k, g.estado[k]); });
}

/* ---------- respostas, lições e jogos: uma linha por acontecimento ---------- */
function limpa(v) {
  if (typeof v === 'number') return isFinite(v) ? v : '';
  if (v == null) return '';
  v = String(v).slice(0, 200);
  return /^[=+\-@]/.test(v) ? ' ' + v : v;
}
function guardaEventos(ss, p, ctl) {
  var ult = ctl.seq[p.id] || 0, por = {}, maior = ult, n = 0;
  p.eventos.slice(0, 400).forEach(function (q) {
    if (!q || !(q.n > ult)) return;                       // já tinha chegado: não repete
    maior = Math.max(maior, q.n);
    if (ABAS.indexOf(q.aba) < 0 || !q.linha) return;
    (por[q.aba] = por[q.aba] || []).push(q.linha);
  });
  Object.keys(por).forEach(function (nome) {
    var s = aba(ss, nome, ['Quando', 'Aparelho']), lc = Math.max(2, s.getLastColumn()), cab = s.getRange(1, 1, 1, lc).getValues()[0].map(String), antes = cab.length;
    por[nome].forEach(function (l) { Object.keys(l).slice(0, 20).forEach(function (k) { k = k.slice(0, 40); if (cab.indexOf(k) < 0 && cab.length < 40) cab.push(k); }); });
    if (cab.length > antes) s.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#ffe14d');
    var linhas = por[nome].map(function (l) { return cab.map(function (k) { return k === 'Aparelho' ? limpa(p.nome) : limpa(l[k]); }); });
    s.getRange(s.getLastRow() + 1, 1, linhas.length, cab.length).setValues(linhas);
    n += linhas.length;
  });
  ctl.seq[p.id] = maior;
  return n;
}

/* ---------- aba Histórico: uma foto por dia, para comparar semana com semana ---------- */
function historico(ss, g, respostas) {
  var cab = ['Dia', 'Ilha aberta', 'Lições feitas', 'Estrelas', 'Palavras vistas', 'Lidas direto', 'Palavras firmes', 'Sílabas acertadas', 'Sílabas erradas', 'Respostas no dia', 'Moedas juntadas', 'Figurinhas'];
  var s = aba(ss, 'Histórico', cab), hoje = agora(ss).slice(0, 10), ler = g.estado['laraLer.v1'] || {}, it = ler.itens || {}, si = ler.sil || {}, li = ler.lic || {}, k = Object.keys;
  var conta = function (o, f) { return k(o).filter(function (x) { return f(o[x]); }).length; }, total = function (o, c) { return k(o).reduce(function (a, x) { return a + (Number(c ? o[x][c] : o[x]) || 0); }, 0); };
  var linha = [hoje, ler.aberta == null ? '' : ler.aberta, conta(li, Boolean), total(li), k(it).length, conta(it, function (q) { return q.d; }), conta(it, function (q) { return q.cx >= 3; }), total(si, 'ok'), total(si, 'er'), respostas.length && respostas[0].dia === hoje ? respostas.length : 0, (g.estado['lara.cofrinho.v1'] || {}).total || 0, conta((g.estado['lara.parque.v1'] || {}).figs || {}, Boolean)];
  var n = s.getLastRow(), v = n > 1 ? s.getRange(n, 1).getValues()[0][0] : '', ult = v instanceof Date ? Utilities.formatDate(v, ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd') : String(v);
  s.getRange(ult === hoje ? n : n + 1, 1, 1, cab.length).setValues([linha]);
}

/* ---------- aba Resumo ---------- */
function agora(ss) { return Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone() || 'America/Sao_Paulo', 'yyyy-MM-dd HH:mm'); }
function tabela(ss, nome) {
  var s = ss.getSheetByName(nome); if (!s || s.getLastRow() < 2) return [];
  var n = s.getLastRow(), i0 = Math.max(2, n - 4999), cab = s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0], tz = ss.getSpreadsheetTimeZone();
  return s.getRange(i0, 1, n - i0 + 1, cab.length).getValues().map(function (l) {
    var o = {}; cab.forEach(function (k, i) { o[k] = l[i]; });
    o.dia = o.Quando instanceof Date ? Utilities.formatDate(o.Quando, tz, 'yyyy-MM-dd') : String(o.Quando).slice(0, 10); return o;
  });
}
function agrupa(l, chave) { var m = {}, ordem = []; l.forEach(function (o) { var k = typeof chave === 'function' ? chave(o) : o[chave]; if (k === '' || k == null) return; if (!m[k]) { m[k] = []; ordem.push(k); } m[k].push(o); }); return ordem.map(function (k) { return { k: k, l: m[k] }; }); }
function soma(l, k) { return l.reduce(function (a, o) { return a + (Number(o[k]) || 0); }, 0); }
function pct(l, f) { return l.length ? Math.round(100 * l.filter(f).length / l.length) + '%' : ''; }
function meio(l, k) { var v = l.map(function (o) { return Number(o[k]) || 0; }).sort(function (a, b) { return a - b; }); return v.length ? Math.round(v[Math.floor(v.length / 2)] * 10) / 10 : ''; }
function resumo(ss, g) {
  var R = tabela(ss, 'Respostas'), L = tabela(ss, 'Lições'), J = tabela(ss, 'Jogos'), ler = g.estado['laraLer.v1'] || {}, m = [], titulos = [];
  var direto = function (o) { return o.Resultado === 'direto'; }, leu = function (o) { return o.Atividade === 'ler'; };
  function t(nome, cab) { if (m.length) m.push([]); titulos.push(m.length + 1); m.push([nome]); m.push(cab); }
  var A = Object.keys(g.ctl.aparelhos).map(function (k) { return g.ctl.aparelhos[k]; }), ultL = L[L.length - 1], a = ler.atual;
  t('Onde ela está', ['O quê', 'Valor']);
  m.push(['Atualizado em', agora(ss)]);
  m.push(['Lição aberta agora', a && a.passos ? 'Ilha ' + a.w + ', ovo ' + (a.l + 1) + ', pergunta ' + (a.i + 1) + ' de ' + a.passos.length : 'nenhuma no meio']);
  m.push(['Última lição', ultL ? ultL.Ilha + ' / ' + ultL['Lição'] + ' (' + ultL['O que houve'] + ')' : '']);
  m.push(['Maior ilha aberta', ler.aberta == null ? '' : ler.aberta]);
  m.push(['Filhotes', ler.filhotes || 0]);
  m.push(['Celulares', A.map(function (x) { return x.nome + ' (' + x.quando + ')'; }).join(', ')]);
  t('Dia a dia', ['Dia', 'Minutos lendo', 'Respostas', 'De primeira', 'Leituras diretas', 'Lições terminadas']);
  var dias = agrupa(R, 'dia').slice(-30), dia0 = m.length + 1;
  dias.forEach(function (d) { var le = d.l.filter(leu); m.push([d.k, Math.round(soma(d.l, 'Segundos') / 6) / 10, d.l.length, pct(d.l, function (o) { return !Number(o.Erros); }), pct(le, direto), L.filter(function (o) { return o.dia === d.k && o['O que houve'] === 'terminou'; }).length]); });
  t('Onde ela trava', ['Sílaba, palavra ou frase', 'Vezes', 'Com erro', '% com erro', 'Trocou por', 'Segundos (meio)']);
  agrupa(R, 'Item').map(function (q) { var e = q.l.filter(function (o) { return Number(o.Erros) > 0; }), tr = {}; e.forEach(function (o) { String(o['Trocou por']).split(', ').forEach(function (x) { x = x.trim(); if (x) tr[x] = (tr[x] || 0) + 1; }); }); return { q: q, e: e.length, tr: Object.keys(tr).sort(function (x, y) { return tr[y] - tr[x]; }).slice(0, 3).join(', ') }; })
    .filter(function (x) { return x.e > 0; }).sort(function (x, y) { return y.e - x.e || y.e / y.q.l.length - x.e / x.q.l.length; }).slice(0, 20)
    .forEach(function (x) { m.push([x.q.k, x.q.l.length, x.e, pct(x.q.l, function (o) { return Number(o.Erros) > 0; }), x.tr, meio(x.q.l, 'Segundos')]); });
  t('Por ilha', ['Ilha', 'Respostas', 'De primeira', 'Leituras diretas', 'Pediu ajuda', 'Segundos (meio)']);
  agrupa(R, 'Ilha').forEach(function (q) { m.push([q.k, q.l.length, pct(q.l, function (o) { return !Number(o.Erros); }), pct(q.l.filter(leu), direto), pct(q.l, function (o) { return Number(o.Ajudas) > 0; }), meio(q.l, 'Segundos')]); });
  t('Por atividade', ['Atividade', 'Respostas', 'De primeira', 'Pediu ajuda', 'Segundos (meio)', 'Saiu no meio']);
  agrupa(R, 'Atividade').forEach(function (q) { m.push([q.k, q.l.length, pct(q.l, function (o) { return !Number(o.Erros); }), pct(q.l, function (o) { return Number(o.Ajudas) > 0; }), meio(q.l, 'Segundos'), L.filter(function (o) { return o['O que houve'] === 'saiu' && o['Parou em'] === q.k; }).length]); });
  t('Por versão do jogo', ['Versão', 'Desde', 'Respostas', 'De primeira', 'Leituras diretas', 'Segundos (meio)']);
  agrupa(R, 'Versão').forEach(function (q) { m.push([q.k, q.l[0].dia, q.l.length, pct(q.l, function (o) { return !Number(o.Erros); }), pct(q.l.filter(leu), direto), meio(q.l, 'Segundos')]); });
  t('Onde ela desiste', ['Jogo', 'Onde', 'Vezes', 'Segundos (meio)', 'Etapa ou % do percurso', 'Última vez']);
  agrupa(J.filter(function (o) { return o['O que houve'] === 'saiu no meio'; }), function (o) { return o.Jogo + '|' + o.Onde; }).sort(function (x, y) { return y.l.length - x.l.length; }).slice(0, 12).forEach(function (q) { var u = q.l[q.l.length - 1]; m.push([u.Jogo, u.Onde, q.l.length, meio(q.l, 'Segundos'), u.Etapa || u['Percurso %'] || '', u.dia]); });
  t('Fluidez por celular', ['Jogo', 'Celular', 'Quadros por segundo', 'Engasgos por minuto', 'Minutos', 'Última vez']);
  agrupa(J.filter(function (o) { return o['O que houve'] === 'tempo' && Number(o['Quadros por segundo']) > 0; }), function (o) { return o.Jogo + '|' + o.Aparelho; }).forEach(function (q) { var u = q.l[q.l.length - 1], s = soma(q.l, 'Segundos'); m.push([u.Jogo, u.Aparelho, meio(q.l, 'Quadros por segundo'), Math.round(600 * soma(q.l, 'Engasgos') / Math.max(1, s)) / 10, Math.round(s / 60), u.dia]); });
  t('Jogos', ['Jogo', 'Minutos', 'Partidas terminadas', 'Lugar (meio)', 'Moedas (meio)', 'Última vez']);
  agrupa(J, 'Jogo').forEach(function (q) { var f = q.l.filter(function (o) { return o['O que houve'] === 'terminou'; }), lug = f.filter(function (o) { return Number(o.Lugar) > 0; }); m.push([q.k, Math.round(soma(q.l.filter(function (o) { return o['O que houve'] === 'tempo'; }), 'Segundos') / 60), f.length, meio(lug, 'Lugar'), meio(f, 'Moedas'), q.l[q.l.length - 1].dia]); });
  try { historico(ss, g, dias.length ? dias[dias.length - 1].l : []); } catch (erro) { m.push([]); m.push(['Aviso', 'Histórico não atualizou: ' + erro]); }
  var s = aba(ss, 'Resumo'), larg = 6; m = m.map(function (l) { l = l.slice(0, larg).map(limpa); while (l.length < larg) l.push(''); return l; });
  s.getRange(1, 1, Math.max(1, s.getLastRow()), larg).clear();
  s.getRange(1, 1, m.length, larg).setValues(m);
  titulos.forEach(function (n) { s.getRange(n, 1).setFontWeight('bold').setFontSize(14); s.getRange(n + 1, 1, 1, larg).setFontWeight('bold').setBackground('#ffe14d'); });
  s.getCharts().forEach(function (c) { s.removeChart(c); });
  if (dias.length > 1) {
    [['Minutos lendo por dia', 2, Charts.ChartType.COLUMN, 2], ['Leituras diretas por dia', 5, Charts.ChartType.LINE, 20]].forEach(function (c) {
      s.insertChart(s.newChart().setChartType(c[2]).addRange(s.getRange(dia0, 1, dias.length, 1)).addRange(s.getRange(dia0, c[1], dias.length, 1)).setOption('title', c[0]).setOption('legend', { position: 'none' }).setPosition(c[3], larg + 2, 0, 0).build());
    });
  }
}
