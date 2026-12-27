/* ====================================================================
   Escolinha dos Dinos — o que se ensina, e em que ordem.
   Segue o "Plano de alfabetização da Lara": mesmas semanas, mesmas
   palavras e frases, mais algumas do mundo dos joguinhos.
   Palavras separadas em sílabas por hífen (divisão da escrita).
   "@nome" = desenho feito pelo jogo (não existe um emoji bom).
   ==================================================================== */
window.Licoes = (() => {
  "use strict";
  const P = (t) => t.trim().split(/\s*;\s*/).filter(Boolean).map((q) => { const [s, f] = q.split("="); return { p: s.replace(/-/g, ""), s: s.split("-"), f }; });
  const SEM = [
    { nome: "Praia do Começo", foco: "BA, CA, DA, FA...", icone: "🏖️", cor: ["#5ec24a", "#3f9a36", "#d8f0a0"], fundo: "praia", curso: 0,
      sil: "ba be bi bo bu ca co cu da de di do du fa fe fi fo fu la le li lo lu ma me mi mo mu na ne ni no nu pa pe pi po pu ra re ri ro ru sa se si so su ta te ti to tu va ve vi vo",
      pal: P("bo-la=⚽; ca-ma=🛏️; da-do=🎲; di-no=@dino; fa-da=🧚; lu-a=🌙; ma-la=🧳; na-ve=🛸; pa-to=🦆; ra-to=🐭; sa-po=🐸; va-ca=🐮; ga-to=🐱; bo-lo=🎂; pi-pa=🪁; lo-bo=🐺; de-do=☝️; o-vo=@ovo; fo-go=🔥; su-co=🧃"),
      fra: [["O dino come bolo.", ["@dino", "🎂"], ["@dino", "🍌"], ["🐱", "🎂"]], ["A Lara pega a bola.", ["@lara", "⚽"], ["@lara", "🎲"], ["🐸", "⚽"]], ["O sapo vê a lua.", ["🐸", "🌙"], ["🐸", "🔥"], ["🐮", "🌙"]], ["O pato é da fada.", ["🦆", "🧚"], ["🐺", "🧚"], ["🦆", "🛸"]]],
      troca: [["pato", "gato", 0, "g", "pfg"], ["gato", "rato", 0, "r", "rlt"], ["bola", "bolo", 3, "o", "aoe"], ["mala", "bala", 0, "b", "bdp", "🍬"], ["rato", "pato", 0, "p", "pbt"]] },
    { nome: "Selva dos Dinos", foco: "palavras de 3 pedacinhos", icone: "🌴", cor: ["#ff8a3d", "#d9641e", "#ffe2b8"], fundo: "selva", curso: 2,
      sil: "sa pa to ma ca co ja ne la bo va lo pe te pi po ta ba na mo da ri ru gi ra fa me ni ro",
      pal: P("sa-pa-to=👞; ma-ca-co=🐒; ja-ne-la=@janela; bo-ne-ca=@boneca; ca-va-lo=🐴; pa-ne-la=🍲; to-ma-te=🍅; ba-na-na=🍌; pi-po-ca=🍿; ta-pe-te=@tapete; mo-e-da=@moeda; ja-ca-ré=🐊; gi-ra-fa=🦒; co-ru-ja=🦉; ro-bô=🤖; ca-me-lo=🐫"),
      fra: [["A boneca é da Lara.", ["@boneca", "@lara"], ["@boneca", "🐒"], ["🐴", "@lara"]], ["O macaco come banana.", ["🐒", "🍌"], ["🐒", "🍅"], ["🐴", "🍌"]], ["O jacaré pega a moeda.", ["🐊", "@moeda"], ["🐊", "👞"], ["🦒", "@moeda"]], ["A girafa come pipoca.", ["🦒", "🍿"], ["🦒", "🍌"], ["🐊", "🍿"]]],
      troca: [["pato", "rato", 0, "r", "rmt"], ["boneca", "boneco", 5, "o", "aoe", "⛄"], ["panela", "canela", 0, "c", "ctb", "🦵"], ["gato", "mato", 0, "m", "mnr", "🌿"]] },
    { nome: "Mar da Baleia", foco: "AR, OR, AS, ES, AL, EL", icone: "🐳", cor: ["#4db5ff", "#2272c4", "#d3ecff"], fundo: "mar", curso: 0,
      sil: "ar er or al el ol as es os mar sol bar por fes pas car pel tel sor tur cas cor per ver ven",
      pal: P("mar=🌊; sol=☀️; bar-co=⛵; por-ta=🚪; fes-ta=🎉; pas-ta=📁; pa-pel=📄; car-ta=✉️; sor-ve-te=🍦; pas-tel=🥟; cas-te-lo=🏰; tur-bo=@turbo; bor-bo-le-ta=🦋; por-co=🐷; a-nel=💍; ces-ta=🧺"),
      fra: [["O sol está no mar.", ["☀️", "🌊"], ["🌙", "🌊"], ["☀️", "🏰"]], ["A Lara toma sorvete.", ["@lara", "🍦"], ["@lara", "🥟"], ["🐷", "🍦"]], ["O porco foi de barco.", ["🐷", "⛵"], ["🐷", "🛸"], ["🦋", "⛵"]], ["Tem festa no castelo.", ["🎉", "🏰"], ["🎉", "⛵"], ["✉️", "🏰"]]],
      troca: [["mal", "mar", 2, "r", "rsl", "🌊"], ["pato", "pasta", -1, "", "", ""], ["porta", "corta", 0, "c", "ctm", "✂️"], ["festa", "cesta", 0, "c", "cpr"]] },
    { nome: "Nuvens do Balão", foco: "AN, EN, ON, ÃO, ÃE", icone: "🎈", cor: ["#ff8fc0", "#d63b7e", "#ffe0ee"], fundo: "nuvens", curso: 3,
      sil: "an en in on un am om ão ãe pão mão mãe lão man pon pen bom cam cão fan ven",
      pal: P("pão=🍞; mão=✋; mãe=👩; ba-lão=🎈; li-mão=🍋; man-ga=🥭; pon-te=🌉; pen-te=@pente; bom-bom=🍬; cam-po=🏞️; a-vi-ão=✈️; le-ão=🦁; vul-cão=🌋; e-le-fan-te=🐘; den-te=🦷; ton-to=😵"),
      fra: [["A mãe comeu pão.", ["👩", "🍞"], ["👩", "🍋"], ["🦁", "🍞"]], ["O balão subiu.", ["🎈", "⬆️"], ["🎈", "⬇️"], ["🐘", "⬆️"]], ["O leão viu o vulcão.", ["🦁", "🌋"], ["🦁", "✈️"], ["🐘", "🌋"]], ["O elefante foi de avião.", ["🐘", "✈️"], ["🐘", "⛵"], ["🦁", "✈️"]]],
      troca: [["pão", "mão", 0, "m", "mbt"], ["pente", "dente", 0, "d", "dbt"], ["mata", "manta", -1, "", "", ""], ["ponte", "fonte", 0, "f", "fvd", "⛲"], ["mão", "cão", 0, "c", "cgp", "🐶"]] },
    { nome: "Ninho dos Filhotes", foco: "CH, LH, NH", icone: "🐣", cor: ["#f2b632", "#c88a10", "#fff1b8"], fundo: "ninho", curso: 1,
      sil: "cha che chi cho chu lha lhe lho lhi nha nhe nho nhi ca la na co lo no",
      pal: P("chu-va=🌧️; cha-ve=🔑; bi-cho=🐛; pa-lha-ço=🤡; fo-lha=🍃; a-be-lha=🐝; ni-nho=@ninho; ba-nho=🛁; ga-li-nha=🐔; u-nha=💅; co-e-lho=🐰; cha-péu=🎩; fi-lho-te=@filhote; mon-ta-nha=⛰️; mi-lho=🌽; o-re-lha=👂"),
      fra: [["A galinha está no ninho.", ["🐔", "@ninho"], ["🐔", "🛁"], ["🐰", "@ninho"]], ["A chuva molhou a folha.", ["🌧️", "🍃"], ["🌧️", "🎩"], ["☀️", "🍃"]], ["O coelho achou a chave.", ["🐰", "🔑"], ["🐰", "🌽"], ["🐝", "🔑"]], ["O filhote toma banho.", ["@filhote", "🛁"], ["@filhote", "⛰️"], ["🤡", "🛁"]]],
      troca: [["mina", "minha", -1, "", "", ""], ["bico", "bicho", 3, "h", "hlr", "🐛", 1], ["galo", "galho", 3, "h", "hrl", "🌳", 1], ["fila", "filha", 3, "h", "hrl", "👧", 1], ["sono", "sonho", 3, "h", "hlr", "💭", 1]] },
    { nome: "Vulcão do Dragão", foco: "BR, CR, DR, FR, GR, PR, TR", icone: "🌋", cor: ["#e8553a", "#a82f22", "#ffd08a"], fundo: "vulcao", curso: 2,
      sil: "bra bre bri bro bru cra cre cri cro dra dri dro fra fre fri fru gra gri gro pra pre pri pro tra tre tri tro vro ba bi ta ti pa fu gri",
      pal: P("pra-to=🍽️; trem=🚂; li-vro=📖; co-bra=🐍; ze-bra=🦓; fru-ta=🍓; gri-lo=🦗; pre-sen-te=🎁; dra-gão=🐲; bri-ga-dei-ro=@brigadeiro; ti-gre=🐯; es-tre-la=⭐; tre-vo=🍀; prin-ce-sa=👸; bru-xa=🧙; o-bra=🏗️"),
      fra: [["A zebra come fruta.", ["🦓", "🍓"], ["🦓", "🍞"], ["🐯", "🍓"]], ["Tem brigadeiro no prato.", ["@brigadeiro", "🍽️"], ["🍓", "🍽️"], ["@brigadeiro", "🎁"]], ["O dragão leu o livro.", ["🐲", "📖"], ["🐲", "🚂"], ["🐍", "📖"]], ["O tigre abriu o presente.", ["🐯", "🎁"], ["🐯", "⭐"], ["🦗", "🎁"]]],
      troca: [["pato", "prato", 1, "r", "rlh", "🍽️", 1], ["fita", "frita", 1, "r", "rlh", "🍟", 1], ["fio", "frio", 1, "r", "rlh", "🥶", 1], ["tem", "trem", 1, "r", "rlh", "🚂", 1], ["pata", "prata", 1, "r", "rlh", "🥈", 1]] },
    { nome: "Planeta do Foguete", foco: "BL, FL, PL, RR, SS, QU, GU", icone: "🪐", cor: ["#a66cff", "#7446d6", "#e2d4ff"], fundo: "espaco", curso: 4,
      sil: "bla blo cla cle fla flu gla glo pla ple plu que qui gue gui flor",
      pal: P("flor=🌸; pla-ca=🛑; blo-co=🧱; glo-bo=🌎; car-ro=🚗; tor-re=🗼; pás-sa-ro=🐦; os-so=🦴; quei-jo=🧀; fo-gue-te=🚀; di-nos-sau-ro=@dino; pla-ne-ta=🪐; gui-tar-ra=🎸; ca-chor-ro=🐶; es-qui-lo=🐿️; ca-fé=☕"),
      fra: [["O carro foi até a torre.", ["🚗", "🗼"], ["🚗", "🌎"], ["🐦", "🗼"]], ["O dinossauro foi de foguete.", ["@dino", "🚀"], ["@dino", "🚗"], ["🐶", "🚀"]], ["O pássaro comeu queijo.", ["🐦", "🧀"], ["🐦", "🦴"], ["🐿️", "🧀"]], ["O cachorro achou o osso.", ["🐶", "🦴"], ["🐶", "🌸"], ["🐦", "🦴"]]],
      troca: [["caro", "carro", 2, "r", "rsl", "🚗", 1], ["for", "flor", 1, "l", "lrh", "🌸", 1], ["torre", "corre", 0, "c", "cbm", "🏃"], ["pano", "plano", -1, "", "", ""]] },
    { nome: "Festa da Leitura", foco: "revisão e historinhas", icone: "🎉", cor: ["#ff5dae", "#a66cff", "#fff0a8"], fundo: "festa", curso: 4, revisa: true, sil: "", pal: [], fra: [], troca: [] },
  ];
  // historinhas: uma frase por página; a primeira figura é a certa
  const HIST = [
    { t: "O bolo do dino", s: 1, p: [["O dino tem fome.", ["@dino", "🍽️"], ["@dino", "🛏️"], ["🐱", "🍽️"]], ["A Lara fez um bolo.", ["@lara", "🎂"], ["@lara", "⚽"], ["🐸", "🎂"]], ["O dino comeu o bolo.", ["@dino", "🎂"], ["@dino", "🍌"], ["@lara", "🍌"]], ["Ele ficou feliz.", ["@dino", "😄"], ["@dino", "😢"], ["@dino", "😴"]]] },
    { t: "O sol e o barco", s: 2, p: [["O sol está forte.", ["☀️", "💪"], ["🌙", "💪"], ["🌧️", "🍃"]], ["A Lara foi de barco.", ["@lara", "⛵"], ["@lara", "🏰"], ["🐷", "⛵"]], ["Ela viu a baleia no mar.", ["🐳", "🌊"], ["🐷", "🌊"], ["🐳", "🏰"]], ["A baleia deu tchau.", ["🐳", "👋"], ["🐳", "😴"], ["🦋", "👋"]]] },
    { t: "O filhote no ninho", s: 4, p: [["O ovo está no ninho.", ["@ovo", "@ninho"], ["🐰", "@ninho"], ["@ovo", "🛁"]], ["O filhote saiu do ovo.", ["@filhote", "@ovo"], ["🐔", "@ovo"], ["@filhote", "🎩"]], ["Ele achou uma folha.", ["@filhote", "🍃"], ["@filhote", "🔑"], ["🐝", "🍃"]], ["A mamãe deu um beijo no filhote.", ["😘", "@filhote"], ["😢", "@filhote"], ["😘", "🐔"]]] },
    { t: "O parque", s: 6, p: [["A Lara foi ao parque com a mamãe.", ["@lara", "👩"], ["@lara", "🐶"], ["🐿️", "👩"]], ["Ela viu um pássaro no galho.", ["🐦", "🌳"], ["🐿️", "🌳"], ["🐦", "🚗"]], ["O pássaro cantou.", ["🐦", "🎵"], ["🐦", "😴"], ["🐶", "🎵"]], ["A Lara riu.", ["@lara", "😄"], ["@lara", "😢"], ["@lara", "😴"]]] },
    { t: "A viagem do dragão", s: 6, p: [["O dragão ganhou um foguete.", ["🐲", "🚀"], ["🐲", "🚗"], ["🐯", "🚀"]], ["Ele voou para um planeta.", ["🚀", "🪐"], ["🚗", "🪐"], ["🚀", "🏰"]], ["Lá tinha queijo e brigadeiro.", ["🧀", "@brigadeiro"], ["🧀", "🍓"], ["🍌", "@brigadeiro"]], ["O dragão voltou com uma estrela.", ["🐲", "⭐"], ["🐲", "🌸"], ["🐍", "⭐"]]] },
  ];
  for (const s of SEM) { s.sil = [...new Set(s.sil.split(" ").filter(Boolean))]; s.troca = s.troca.filter((q) => q[2] >= 0); }
  const PAL = new Map(), DE = new Map(); SEM.forEach((s, i) => s.pal.forEach((w) => { if (!PAL.has(w.p)) { PAL.set(w.p, w); DE.set(w.p, i); } }));
  const VOG = "aeiouáéíóúâêôãõ", tira = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, ""), ini = (s) => { let i = 0; while (i < s.length && !VOG.includes(s[i])) i++; return s.slice(0, i); };
  // quão parecidas são duas sílabas (0 a 1): as erradas têm que dar trabalho, mas só na medida
  function parece(a, b) { let n = 0; if (ini(a) === ini(b)) n += 0.5; else if (ini(a)[0] === ini(b)[0]) n += 0.35; if (tira(a.slice(ini(a).length)) === tira(b.slice(ini(b).length))) n += 0.4; if (a.length === b.length) n += 0.1; return n; }
  const mistura = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const poolSil = (sem) => { const s = new Set(SEM[sem].sil); if (s.size < 8) for (const q of SEM) for (const x of q.sil) s.add(x); for (const w of SEM[sem].pal) for (const x of w.s) s.add(x); return [...s]; };
  // mesmo som, escrita diferente (AN e AM, ÇA e SA...): nunca aparecem como opção uma da outra
  const ouvido = (s) => tira(s.replace(/ão$/, "aum").replace(/ãe$/, "aim").replace(/^ç/, "s").replace(/^c(?=[eiéêí])/, "s").replace(/^g(?=[eiéêí])/, "j").replace(/^ss|^rr/, (q) => q[0])).replace(/m$/, "n").replace(/l$/, "u");
  function erradas(s, sem, n, fora) { const nao = new Set([s, ...(fora || [])].map(ouvido)); return mistura(poolSil(sem).filter((x) => !nao.has(ouvido(x)))).filter((x, i, a) => a.findIndex((y) => ouvido(y) === ouvido(x)) === i).map((x) => [parece(s, x) + Math.random() * 0.25, x]).sort((a, b) => b[0] - a[0]).slice(0, n).map((q) => q[1]); }
  // como o celular deve dizer uma sílaba solta (a vogal acentuada evita que ele soletre)
  function som(s) { const m = s.match(/^([^aeiouáéíóúâêôãõ]*(?:qu|gu)?)([aeiou])$/); if (!m || !m[1]) return s; return m[1] + { a: "á", e: "ê", i: "í", o: "ô", u: "ú" }[m[2]]; }
  return { SEM, HIST, PAL, DE, erradas, som, mistura, poolSil, parece, ouvido };
})();
