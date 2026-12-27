# 🗺️ Roadmap — Corrida da Lara (Kart Arco-Íris)

**Objetivo:** um kart no estilo Mario Kart que seja *muito divertido* para a Lara
(3–5 anos) e gostoso para o resto da família, no celular Android e sem instalar nada.

**Regras de produto (não negociáveis)**
1. Dá para jogar só arrastando o dedo — o kart acelera sozinho.
2. Nunca pune demais: bater gira o kart e tira 2 moedas, mas ninguém "perde vidas".
3. O modo 🐢 Fácil tem que dar para ganhar; o 🚀 Rápido é para os adultos.
4. Funciona offline e roda liso em celular simples.

---

## ✅ Sprint 1 — "Cara de Mario Kart" (entregue)

| Item | Status |
|---|---|
| Caixas de item ❓ com roleta: 🍄 turbo (x1 ou x3), 🍌 banana, 🐚 concha teleguiada, 🌟 estrela, ⚡ raio | ✅ |
| Itens por posição (quem está atrás ganha itens melhores, igual ao Mario Kart) | ✅ |
| 8 corredores com 10 personagens para escolher, e a cor do kart | ✅ |
| Mini-turbo automático nas curvas (faíscas azul → laranja → rosa) | ✅ |
| Largada turbo (tocar na tela quando aparece o "2") | ✅ |
| Moedas (até 10, cada uma deixa o kart mais rápido) | ✅ |
| Rampas com manobra no ar + turbo ao pousar | ✅ |
| Pista com morros (sobe e desce de verdade) | ✅ |
| 4 pistas: 🌻 Campo Florido, 🏖️ Praia do Sol, 🍭 Reino dos Doces, 🌈 Estrada Arco-Íris | ✅ |
| Copa com 4 corridas, pontos e troféu 🏆🥈🥉 salvo no celular | ✅ |
| 3 velocidades: 🐢 Fácil, 🐇 Médio, 🚀 Rápido | ✅ |
| Música diferente por pista + música acelera na última volta | ✅ |
| Placar estilo Mario Kart: posição grande, fila de carinhas, volta, moedas | ✅ |
| Pausa (e pausa sozinho se o celular sair do jogo) | ✅ |
| Funciona com o celular em pé ou deitado | ✅ |
| Correção: batidas aconteciam com karts que nem apareciam na tela | ✅ |

**Como foi validado:** Copa inteira jogada automaticamente (celular em pé e deitado),
mais 60 s de corrida "de verdade" com um jogador-robô: sem erros, ~60 FPS.

---

## ✅ Sprint 1.1 — Pedidos do 1º teste com a Lara (entregue)

| Pedido | Status |
|---|---|
| Botão de item do lado **esquerdo** (ela solta os itens com a mão esquerda, celular apoiado na barriga) | ✅ |
| Festa especial no **1º, 2º e 3º lugar**: pódio com os karts, coroa 👑, fogos de artifício, purpurina, balões, título arco-íris, música de festa, vibração e uma voz dizendo "Parabéns, Lara!" | ✅ |
| A mesma festa ao ganhar troféu na Copa | ✅ |

## ✅ Sprint 1.2 — Atalhos secretos + Modo Espaço (entregue)

**Atalhos secretos (modo tradicional)** — um em cada pista, no meio da volta:

| Pista | Atalho | Dicas para achar |
|---|---|---|
| 🌻 Campo Florido | 🚀 Foguete secreto: sobe ao espaço, vê a Terra, a Lua, o Sol e os planetas | placa amarela com seta 👉 + trilha de estrelinhas ✨ saindo da pista |
| 🏖️ Praia do Sol | 🌊 Túnel do fundo do mar: peixes, baleia, polvo, algas, bolhas | idem |
| 🍭 Reino dos Doces | 🌈 Escorregador nas nuvens: arco-íris, pássaros, borboletas, unicórnio | idem |
| 🌈 Estrada Arco-Íris | 🚀 Foguete secreto | idem |

Ao passar pela placa toca um sininho e aparece "Siga as estrelinhas!". A entrada fica
fora da pista; quem entra volta **bem mais na frente** (é um atalho de verdade),
caindo do céu com turbo. Os rivais nunca usam os atalhos.

**🚀 Modo Espaço (Viagem Espacial)** — módulo separado, o tradicional continua igual:
- 4 corridas, uma em cada planeta: 🌍 Terra → 🌕 Lua → 🔴 Marte → 🪐 Saturno.
- Entre as corridas, viagem pelo espaço com o Sol ao fundo, estrelas na velocidade
  da luz, o planeta de onde saiu ficando pequeno e o próximo crescendo.
- Cada planeta tem sua gravidade: na Lua os pulos nas rampas são enormes e lentos.
- Na Lua dá para ver a Terra no céu; em Saturno, o planeta gigante com anéis.
- Troféu próprio: "Campeã do Espaço", guardado na estante da tela inicial.

## ✅ Sprint 1.3 — Dinossauro, bombas, festas e bichinhos de costas (entregue)

| Pedido | Como ficou |
|---|---|
| **Fase do dinossauro** | Nova pista 🦖 **Vale dos Dinossauros** (selva, vulcão, ovos, ossos). Na Corrida Livre e como **corrida final da Copa** (a Copa agora tem 5 corridas). |
| Dino corre atrás de quem fica para trás e come | Depois de ~12 s o T-Rex ruge e persegue **o último colocado**. Se alcança: "NHAC!", o kart some ~2 s na barriga (os outros passam = perde posições) e volta com "Ufa!". Depois o dino descansa um pouco. |
| Ela tem que fugir | Quando o dino vem atrás da Lara: bordas da tela ficam vermelhas, aparece "🦖 CORRE!", passos pesados que tremem a tela. Dá para escapar com turbos, mini-turbo e cogumelos; com a 🌟 estrela o dino é que foge. Fácil: o dino é mais lento. |
| **Bombas** em alguns trechos | 3 trechos com bombas 💣 (pavio aceso) na pista do dino. Bateu: BUM! 💥, o kart voa girando e perde 2 moedas. Os rivais tentam desviar. |
| **Festa grande no 1º lugar** | Mais fogos, arco-íris gigante atrás do pódio, anel de brilhos girando em volta dela, mais confete e balões. |
| Pódio 2º/3º | A festa de antes (pódio, fogos, voz). |
| **Mini festinha fora do pódio** | ~4 s com os 3 primeiros no pódio e "vamos de novo! 💪"; passa sozinha ou com um toque. |
| **Bichinhos olhando para trás** | Agora são vistos **de costas**: cabecinha com orelhas de cada um (maria-chiquinha da Lara, orelhas do gato, chifre e crina do unicórnio...). O rosto aparece no adesivo do kart e na festa, quando viram para a câmera. |

## ✅ Sprint 1.4 — T-Rex gigante e assustador (entregue)

Pedido da Lara: um dinossauro **bem grande e assustador**, igual ao do jogo da TV.

- **T-Rex desenhado (não é mais emoji)**: cabeçona com olhos vermelhos brilhando,
  sobrancelha brava, espinhos, bocarra com dentes enormes e bracinhos com garras.
- **Entrada**: quando acorda, a cabeça gigante sobe na tela rugindo ("O T-REX ACORDOU!"),
  a tela escurece e treme, com rugido mais grave.
- **Perseguição**: a cabeça aparece logo atrás do kart da Lara, de boca aberta batendo
  os dentes e crescendo conforme chega perto (o kart continua visível na frente).
- **Mordida**: a boca do T-Rex fecha na tela toda.
- **No fundo**: enquanto não está correndo, o T-Rex gigante passeia atrás dos morros
  (silhueta com olho vermelho).

## ✅ Sprint 1.5 — T-Rex de bloquinhos (estilo Jurassic Hopper)

Referência da Lara: o jogo **Jurassic Hopper: Crossy World** (gráfico de bloquinhos,
dinossauros que perseguem e destroem o cenário). Sem copiar o jogo, só o estilo:

- T-Rex redesenhado **de bloquinhos 3D**: cabeça quadrada, dentes quadrados, olhos
  vermelhos quadrados brilhando, espinhos e bracinhos de bloco.
- No fundo, o T-Rex de bloquinhos **anda de lado** (pernas e rabo mexendo, boca abrindo).
- Na perseguição e na entrada, **bloquinhos de árvore e de chão voam** (ele destrói tudo).

## ✅ Sprint 1.6 — Moedas, voo e viagem ao espaço (entregue em 23/12/2026)

| Pedido | Como ficou |
|---|---|
| Corrida mais emocionante e desafiante | Voo de asa-delta, vácuo, obstáculos que atravessam, 3 missões com estrelas por pista, pista nova (Caverna do Tesouro) |
| Melhorar os gráficos | Cenário todo desenhado (`cenario.js`), karts novos, névoa, luz, montanhas com profundidade, câmera que inclina e afasta |
| "Minha filha adora moeda" | ~250 moedas por volta, chuva de moedas, ímã, cofrinho e lojinha divididos entre os dois jogos |
| Viagem ao espaço (jogo do dinossauro) | Virou uma fase jogável de ida e de volta |
| Ovos de dinossauro | 4 ninhos por fase; os filhotes seguem a Lara |
| O filhote defende o dinossauro grande | Entra na frente dos tiros, dá cabeçada, fica tonto e vira amigo |

**Como foi validado:** um robô jogou corridas inteiras nas 10 pistas, as 4 fases do Hopper e as duas viagens, sem erros.
Falta o teste que importa: a Lara jogando.

## ✅ Sprint 1.7 — Dentro da barriga do dinossauro (entregue em 26/12/2026)

- O T-Rex caça a Lara mesmo quando ela está ganhando (2 a 3 engolidas por corrida no teste do robô).
- Arma na mão esquerda: tocar ou segurar atira. Barriga: 12, 16 ou 20 tiros, conforme a velocidade.
- Cada dino morto dá lugar ao da próxima cor (8 cores, coleção salva).

## ✅ Sprint 1.8 — Barriga e cores no Lara Hopper (entregue em 26/12/2026)

- O gigante sempre engole a Lara quando cai para 40% da vida; é de dentro que ela acaba com ele.
- Barriga: 10 a 19 tiros conforme a fase, mais se ela for engolida cedo.
- 8 cores de gigante, coleção própria deste jogo; o filhote amigo guarda a cor da mamãe.

## ✅ Sprint 1.9 — Menu único e Asa-Delta em 3D (entregue em 26/12/2026)

- O link principal virou o menu; a corrida de kart foi para `corrida/` (o progresso salvo continua valendo).
- Jogo novo de asa-delta: 5 lugares, 4 velocidades, 7 rivais, portal secreto, 7 asas.
- Presente do dia, álbum de 24 figurinhas, surpresas do menu e botão 🏠 em todos os jogos.
- Falta: a Lara jogar num celular de verdade (fluidez do 3D, som e se ela entende o turbo sozinha).

## ✅ Sprint 1.10 — Escolinha dos Dinos (entregue em 27/12/2026)

- Jogo de leitura alinhado ao plano de férias, voo das palavras, área dos pais e cópia do progresso.
- Falta: ouvir a voz do celular dela nas sílabas soltas (se soar errado, gravar a da família) e o Patelli dizer a letra.

## ✅ Sprint 1.11 — Progresso no Google Drive (código entregue em 27/12/2026)

- Junta o progresso entre celulares, funciona sem internet e registra respostas, lições e partidas.
- Estatísticas para decidir melhorias: versão do jogo, desistências, fluidez, erros técnicos e histórico por dia.
- Testado com uma planilha simulada. Falta: publicar o script na planilha de verdade e ligar o primeiro celular.

## ✅ Sprint 1.12 — Tempo de joguinho (entregue em 27/12/2026)

- 15 minutos seguidos, 45 por dia, 2 horas de descanso, minutos ganhos com palavrinhas e ajustes na área dos pais.
- Falta: ver com a Lara se ela entende o tanque e se o fim no meio da corrida incomoda.

## 🔜 Sprint 2 — "Teste com a Lara" (próxima)

A Sprint 2 depende do **teste com a Lara**. Antes de programar mais, o ideal é ela
jogar umas 3–4 vezes. O que observar:

- [ ] Ela entende sozinha o botão de item? (se não: usar o item automaticamente no Fácil)
- [ ] O Fácil está fácil demais ou difícil demais? Ela ganha?
- [ ] Ela se frustra quando escorrega na banana?
- [ ] Prefere o celular em pé ou deitado?
- [ ] Qual pista ela mais gosta? (vira modelo para as próximas)
- [ ] A Copa (4 corridas, ~8 min) é longa demais? (opção: Copa de 2 pistas / 2 voltas)

Ideias candidatas, a priorizar depois do teste:

- **Modo "Bebê" / assistência**: kart nunca sai da pista e itens usados sozinhos.
- **Narração com voz** ("Vai, Lara!", "Última volta!") usando a voz do celular.
- **Tela de pódio** com os 3 primeiros em cima do pódio, pulando.
- **Mais itens**: 💣 bomba, 🍌🍌🍌 tripla, 👻 fantasminha que rouba item.
- **Vibração** no celular ao bater e ao pegar turbo.

## 🗓️ Backlog (futuro)

- 2ª Copa com 4 pistas novas (❄️ Montanha de Neve, 🌋 Vulcão, 🌊 Fundo do Mar, 🏰 Castelo).
- Álbum de figurinhas: destravar personagens e karts ganhando copas.
- Contra o relógio com "fantasma" do melhor tempo.
- 2 jogadores na mesma tela (tablet), dividida ao meio.
- Ícone de app em PNG (alguns Androids não mostram ícone SVG).

---

## 🚀 Como publicar

O GitHub Pages publica a partir do branch `claude/android-car-game-kids-lMFB9`
(veja `.github/workflows/deploy-pages.yml`). Para a nova versão ir ao ar,
basta juntar (merge) este trabalho nesse branch.
