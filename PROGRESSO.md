# Registro de trabalho

- Primeira revisão recuperável. Cenário, pista do Cinema, segunda pista, campanha, toque e fluxo de salas integrados. Build de produção inicial.
- Segunda rodada. Redução do pacote 3D, materiais agrupados, fotos do álbum e cena de projeção. Passo fixo validado a 30 e 60 FPS simulados, com emenda, parede, borda e salto em fila. Dois Chromium entraram na mesma sala por convite, passaram pela contagem e alteraram gráficos em partida. O primeiro teste de chegada por temporização de teclas não foi conclusivo.
- Próximo teste. Concluir corrida e campanha pelo navegador, observando os pontos de pouso, e repetir a partida após a publicação.
- Terceira rodada. Campanha concluída pelas duas rotas com controles do navegador. Fechar e reabrir Chromium recuperou o checkpoint e a escolha de gráficos. Testes também passaram com GPU omitida. O teste de protocolo concluiu duas chegadas, verificou o mesmo resultado e reiniciou a sala.
- Quarta rodada. Em Chromium, dois perfis independentes abriram o convite e terminaram a corrida com os mesmos tempos. Validados toques simultâneos em emulação, queda isolada, troca de gráficos na corrida e desconexão. O trecho entre a caixa azul e a cabine levou cerca de 2,95 s pelo atalho e 4,28 s pela rota segura nas execuções de teste. A segunda pista passou na simulação física.
- O teste de fumaça do build de produção confirmou o salto dos dois adversários em WebSocket local. O deploy no Render precisa ser iniciado na conta do usuário. Depois, executar `checks/public.mjs` no endereço público.
- Quinta rodada. A revanche foi disputada até a chegada pelos dois perfis. No salto do checkpoint central, com vários prédios visíveis, o Chromium/SwiftShader em qualidade Baixo mediu 9 FPS em janela ultrawide 2560 × 1080 (render interno 1241 × 523) e 29 FPS em emulação móvel 800 × 380 (render interno 640 × 304). Uma amostra de aproximadamente 1,35 s por formato. As metas de 60 FPS no Ryzen/Vega e 30 FPS estáveis em Android físico continuam sem verificação.
- O build de produção passou nos seis testes automatizados. O servidor comprime os recursos no primeiro acesso e usa cache longo em arquivos com nome versionado.

## Atualização Rádio Maré

- Campanha reescrita em três capítulos com ações para pegar o rádio, ligar o repetidor e religar a torre. O final exige sintonizar a frequência certa.
- O salvamento guarda o checkpoint e a ação pendente. O trecho da central foi testado fechando e reabrindo a página antes de sintonizar. Os checkpoints em andamento da edição anterior continuam válidos. Quem já terminou a missão antiga pode começar a campanha da Rádio Maré.
- Bairro atualizado com coberturas de telha e madeira, sacadas, janelas, iluminação de rua e silhueta dos morros. Personagens receberam novos modelos de membros e som de passos.
- As duas rotas da campanha foram concluídas em Chromium. O teste de física e de protocolo passou com seis casos.
- Dois clientes Chromium concluíram a corrida e a revanche locais após a mudança do cenário. Também foram verificados queda, desconexão e ajuste dos gráficos em corrida.
- As malhas estáticas agora agrupam as cores no próprio vértice. Em Baixo, postes, carros e alguns detalhes distantes ficam fora da renderização. Na amostra curta em Chromium/SwiftShader, o salto central foi de 5 para 7 FPS em ultrawide e de 14 para 20 FPS no celular emulado entre o primeiro e o último build da atualização. A comparação com os 9 e 29 FPS da edição anterior ainda mostra regressão em software. Metas em hardware físico seguem sem verificação.

## Expansão Encontro no Morro

- O capítulo final inclui dez saltos com deslocamentos laterais, cinco checkpoints e medalhas por tempo. A Enseada é uma quarta pista independente, com passarelas à beira da água.
- Personagens com braços e pernas articulados, texturas fotográficas CC0 e passos e aterrissagens sintetizados de acordo com madeira, metal, jardim e alvenaria. O placar da sala conta vitórias nas revanches.
- A sequência visual de cinco quadros mostrou que o anel do checkpoint podia competir com a leitura do pouso próximo. A seta no piso agora identifica a próxima plataforma. As cinco capturas foram refeitas na mesma corrida após o ajuste.
- Build e sete testes automatizados passaram. As duas pistas novas foram concluídas na simulação de física e a corrida final foi concluída no navegador.

## Corta-Chapa

- Novo jogo 2D em `/corta-chapa/`, independente do parkour. Quinze quebra-cabeças de corte, toque, teclado, dica, desfazer, meta ótima por pedido e partidas locais retomáveis.
- Validados os quinze pedidos com o solucionador e com os botões no Chromium, incluindo toque em viewport de celular, corte inválido, desfazer, fase desbloqueada e retomada depois de recarregar no meio de um pedido.
- Nenhum pagamento integrado. O projeto está pronto para distribuição estática e offline.

## Oficina de reaproveitamento

- A campanha cresceu para 30 pedidos. Qualquer fase pode ser escolhida pelo catálogo, agrupado por etapa, sem perder recordes anteriores.
- Quinze novos pedidos pedem que um retalho verde saia inteiro. A bancada separa material para o pedido, para reuso e sobra em unidades de área. A meta de cortes vem do solucionador.
- Contra o relógio é opcional e guarda o melhor tempo no aparelho. O pedido continua jogável após o tempo acabar. As 30 fases têm solução checada e foram jogadas no Chromium.
