# 🎠 Joguinhos da Lara

Link único: https://rafaestat.github.io/projetos-gerais/ — o menu abre todos os joguinhos.

| No menu | O que é | Pasta |
|---|---|---|
| 📖 Escolinha dos Dinos | sílabas, palavras e frases | [`ler/`](ler/) |
| 🪂 Asa-Delta | corrida só no ar, em 3D, em 5 lugares | [`voo/`](voo/) |
| 🏎️ Corrida | kart: copa, corrida livre e espaço | [`corrida/`](corrida/) |
| 🦖 Dinossauro | Lara Hopper, caçada no labirinto | [`hopper/`](hopper/) |
| 🚀 Foguete | a viagem ao espaço do Hopper, direto | `hopper/#viagem` |
| 🪐 Kart Espacial | a copa dos planetas, direto | `corrida/#espaco` |
| ❓ Surpresa | sorteia um joguinho | |

O menu (`index.html` e `menu.js`) também tem o **presente do dia**, o **álbum de 28 figurinhas** (ganhas jogando
qualquer jogo), a lojinha, balões para estourar, um dinossaurinho escondido e enfeites em datas especiais.
Compartilhados: `cofre.js` (moedas, lojinha, desenhos) e `som.js` (som do menu e da asa-delta; o mudo vale para todos).

## 📖 Escolinha dos Dinos (`ler/`)

- Segue o plano de alfabetização da família: 8 ilhas (semanas 0 a 7), com as mesmas palavras e frases. Lista em `ler/licoes.js`.
- Cada ilha tem 6 ovos: Sílabas, Montar, Ler, Mágica (troca uma letra), Frases e Desafio (as 10 palavras do plano). Com
  **7 de 10 lidas direto**, abre a ilha seguinte. O 🪂 é o **voo das palavras** (`voo/#ler-N`).
- Uma chance por pergunta, sem dicas: na hora de ler, o jogo não fala a palavra antes da resposta. Errou, perdeu aquela, ouve qual era e segue. Com 3 erros perde a lição e começa do zero.
- **Progresso:** salvo no aparelho a cada resposta (`localStorage`, chave `laraLer.v1`); volta na mesma pergunta.
  `copia.js` pede ao navegador para não apagar e gera um arquivo com o progresso de todos os joguinhos.
- **Para os pais** (`ler/#pais`): palavras lidas direto por semana, o que vale treinar, liberar ilhas, letra bastão ou
  minúscula, cópia do progresso e gravação da voz da família (fica só no aparelho, em IndexedDB).

## ⏳ Tempo de joguinho (`tempo.js`)

- Um tanque de **15 minutos** esvazia enquanto um jogo está na tela e enche de novo **2 horas** depois. Máximo de **45 minutos por dia**.
- A Escolinha não gasta tempo. Cada resposta certa vale **+1 minuto**, cada erro tira um, e eles só entram no tanque se ela terminar a lição. Perdeu a lição: não ganha nada e fica 10 minutos sem ganhar tempo. As palavrinhas dão no máximo **5 minutos** até o próximo descanso, e tudo sem passar de 15 nem dos 45 do dia.
- Avisa quando faltam 2 minutos e 30 segundos; no fim guarda as moedas e volta para o menu, com a hora em que libera.
- **Para os pais** (`ler/#pais`): mudar os quatro números, liberar mais uma vez, desligar o limite e ver os minutos por dia.
- Chave `lara.tempo.v1`; entre celulares ligados à planilha o tempo é um só. Não entra na cópia em arquivo, para uma cópia antiga não zerar o tempo.

## ☁️ Progresso no Google Drive (`nuvem.js` e `nuvem/`)

- Opcional. Cada celular joga sozinho e, com internet, conversa com uma planilha da família: manda o que mudou e recebe o
  que veio dos outros. Moeda soma, recorde fica o maior, lição feita não volta atrás.
- `nuvem/planilha.gs` é o script colado na planilha (só enxerga ela). Passo a passo em [`nuvem/`](nuvem/).
- **O link do app (`/exec`) é a chave** e não pode entrar neste repositório, que é público. Fica só nos celulares.
- Abas: **Resumo** (onde ela está, onde trava, onde desiste, fluidez, comparação por versão), **Histórico** (uma linha por
  dia), **Respostas**, **Lições**, **Jogos**, **Técnico** (erros) e **Progresso** (o estado em JSON, não editar).
- A cada melhoria, suba `VERSAO` em `nuvem.js`: é o que separa o antes do depois. Colunas novas são criadas sozinhas quando o jogo manda.

## 🪂 Asa-Delta (`voo/`)

- **Arraste o dedo** e a Lara voa para lá. Moedas enchem o **TURBO** (botão da mão esquerda).
- **Lugares:** Praia do Rio, Montanha de Neve, Vale dos Dinossauros, Reino das Nuvens e Cidade das Luzes. Cada um tem um
  convidado que solta moedas (golfinhos, Papai Noel, mamãe pterodáctilo, dragão, balão de dino) e uma cena grande
  (baleia, Yeti, T-Rex que pula, túnel de arco-íris, fogos).
- **Portal secreto** em cada corrida leva ao Mundo das Moedas. **Presentes** dão ímã, bolha, estrela, turbo ou chuva de moedas.
- 🕊️ Passeio (sem rivais nem obstáculos), 🐢 Fácil, 🐇 Médio e 🚀 Rápido. Trombada só atrasa: ninguém perde.
- Vencer as cinco corridas dá a **asa de ouro**. As outras asas estão na lojinha.
- `gl.js` é o motor 3D (WebGL, sem bibliotecas), `mundo.js` os lugares e bonecos, `game.js` a partida.

# 🏎️ Corrida da Lara — Kart Arco-Íris (na pasta [`corrida/`](corrida/))

Uma corrida de kart no estilo **Mario Kart**, colorida e fácil, feita especialmente para a
**Lara** (e outras crianças a partir de uns 3–5 anos) jogar no celular Android.

## Como se joga

- **Arraste o dedo** na tela para dirigir — o kart acelera sozinho.
- Passe nas **caixas ❓** para ganhar um item e toque no **botão redondo** para usar:
  🍄 turbo · 🍌 banana · 🐚 concha teleguiada · 🌟 estrela invencível · ⚡ raio que encolhe todo mundo.
- Fique nas **curvas** para carregar o **mini-turbo** (faíscas azul → laranja → rosa).
- Pegue **moedas** (até 10) para ficar mais rápida, pule nas **rampas** e passe nos **turbos 🔥**.
- **Largada turbo:** toque na tela quando aparecer o número **2**.
- **Copa:** 4 pistas seguidas, com pontos e troféu. **Corrida livre:** escolha a pista.
- **Atalhos secretos:** em cada pista tem uma placa com seta e uma trilha de estrelinhas ✨ que leva a um
  lugar secreto (🚀 foguete ao espaço, 🌊 túnel no fundo do mar ou 🌈 escorregador nas nuvens).
- **🚀 Modo Espaço:** uma corrida em cada planeta (Terra, Lua, Marte e Saturno), viajando pelo espaço entre eles.
- **🦖 Vale dos Dinossauros:** o T-Rex persegue quem está em último e come quem ele alcançar. Fuja dele e
  cuidado com as bombas 💣!
- **🪙 Moedas e cofrinho:** moedas em cobrinha, coração e escrevendo LARA na pista, uma **chuva de moedas** por
  corrida e o ímã 🧲. Tudo cai no cofrinho (`cofre.js`), o mesmo do jogo do dinossauro, e vira chapéu e rastro na
  **Lojinha**. Fica salvo só no aparelho e não envolve dinheiro de verdade.
- **🪂 Voo de asa-delta** por cima de um abismo em cada pista, com moedas no ar.
- **💨 Vácuo:** fique colada atrás de um rival até o anel fechar e ganhe um turbo.
- **🐑 Obstáculos** atravessam a pista (feno, caranguejo, rosquinha, disco voador, filhote de dino...).
- **🦖 Dentro da barriga** (Vale dos Dinossauros): o T-Rex engole a Lara, e ela atira com o canhãozinho da mão
  esquerda até a barriga explodir. O dino morre e vem outro de outra cor: verde, azul, vermelho, amarelo, roxo, rosa,
  laranja e arco-íris. A coleção fica salva; completou as 8, ganha 200 moedas. Uma caçada é atrás dela, a seguinte
  atrás de um rival. Se ninguém atirar, a personagem atira sozinha depois de uns segundos.
- **⭐ Três missões por pista:** pódio, juntar moedas e uma só daquela pista. As estrelas ficam salvas.
- **🪙 Caverna do Tesouro:** pista nova na Corrida Livre.
- 3 velocidades: 🐢 Fácil, 🐇 Médio e 🚀 Rápido. 10 personagens e 9 cores de kart.

No computador: setas ← → para dirigir, espaço para usar item, P para pausar.

## 🦖 Lara Hopper — Caçada no Labirinto (na pasta [`hopper/`](hopper/))

Jogo de desenho animado inspirado no *Jurassic Hopper 2*: a Lara (a mesma da corrida, de maria-chiquinha
com lacinhos rosa) anda pulando por um labirinto de árvores atirando estrelinhas nos dinossauros.
Lá no alto dorme o **T-Rex gigante**, o chefão.
Link: https://rafaestat.github.io/projetos-gerais/hopper/

- **Toque onde a Lara deve ir:** ela acha o caminho e vai sozinha. **Segurar e arrastar** também anda
  (um joystick aparece embaixo do dedo).
- **Atirar:** tocar em cima do dino, ou o **botão 💥 TIRO** (segurando, atira sem parar). A mira é automática.
- **Cada dino tem seu jeito:** o raptor corre em arrancadas; o T-Rex bebê persegue; o triceratops cisca o chão
  e dá cabeçada (se bate na parede fica tonto); o estegossauro dorme até alguém chegar perto;
  o pterodáctilo marca o chão com um círculo vermelho e mergulha.
- **Ovos de dinossauro:** 4 ninhos por fase. O ovo racha, nasce o filhotinho e ele entra na fila atrás da Lara,
  jogando coraçõezinhos nos dinos. Achou os quatro: +20 moedas.
- **O filhote defende o gigante:** quando ela chega perto do chefão, o ovo do ninho dele racha e o filhote entra na
  frente dos tiros e dá cabeçada. Ele nunca se machuca: fica tonto uns segundos (hora de acertar o gigante) e, no
  fim, vira amigo e acompanha a Lara nas outras fases.
- **🚀 Viagem ao espaço jogável** (`hopper/viagem.js`): arraste o dedo para pilotar; o foguete atira sozinho. Nuvens,
  Lua, asteroides, hipervelocidade e o Rex Astronauta. Também dá para ir direto pela tela inicial.
- **Baús** escondidos valem 25 moedas.
- **Recompensas:** ovos surpresa 🥚 (super tiro 🌈, bolha 🛡️, ímã de moedas 🧲),
  combo ao derrotar dinos em sequência, nota de 1 a 3 estrelas e um álbum dos dinos derrotados.
- No fim do labirinto, o **T-Rex gigante** acorda com o único rugido do jogo e aparece a barra de vida.
  Ele também bate o pé e derruba pedras (o alvo vermelho avisa antes). 
- **Dentro da barriga** (`hopper/barriga.js`): com 40% da vida (ou se alcançar a Lara antes) o gigante **engole ela**. Ela aparece
  por dentro, com a arma na **mão esquerda**: tocar ou segurar atira até a barriga explodir. Ninguém fica preso: parada por
  7 segundos, ela atira sozinha.
- **Um dinossauro de cada cor:** cada gigante derrotado dá lugar ao da próxima cor (8 cores, coleção salva; completou, +200 moedas).
  Os bichinhos do labirinto também vêm em cores sorteadas.
- Dino que encosta só empurra a Lara ("Ai!").
- **Controle de PlayStation (Bluetooth):** direcional ou analógico anda; X, quadrado, R1/R2 ou L1/L2 atiram;
  X ou Options começa. Vibra no rugido e nas batidas.
- No computador: setas/WASD andam, espaço atira.
