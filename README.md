# Corre nos Telhados

Parkour em terceira pessoa para navegador. O cliente usa TypeScript e Babylon.js. O mesmo processo Node serve os arquivos do jogo e o Socket.IO. As salas expiram após 30 minutos sem atividade e ficam na memória do processo. O progresso da história, os recordes e as configurações ficam no navegador.

Na campanha da Rádio Maré, pegue o rádio da marquise, religue o repetidor e coloque a transmissão no ar. O navegador salva o último checkpoint, inclusive se você sair antes de usar um equipamento ou de escolher a frequência final.

## Rodar localmente

```sh
npm ci
npm run build
npm test
npm start
```

Abra http://127.0.0.1:3000. Use duas janelas com perfis distintos para testar o convite e a corrida. Você também pode definir `PORT` antes de iniciar o servidor.

## Publicar no Render Free

1. Autorize este repositório no GitHub pela opção **New → Blueprint** no painel Render.
2. Confira o serviço **corre-nos-telhados** com plano **Free** e implante o Blueprint. O arquivo `render.yaml` fixa os comandos e usa `/saude` para a verificação.
3. Abra o endereço HTTPS informado pelo Render e valide um convite em dois navegadores. O Socket.IO usa a mesma origem da página. O plano Free pode suspender o serviço após 15 minutos sem tráfego de entrada e as salas deixam de existir quando o processo reinicia.

Documentação do Render [plano Free](https://render.com/docs/free) e [WebSocket](https://render.com/docs/websocket).

## Controles

- Teclado e mouse. WASD ou setas, Espaço para pular, R para reaparecer. Clique no cenário para capturar o mouse e use Esc para liberá-lo.
- Toque. Analógico à esquerda, arraste à direita para virar e use o botão Pular com outro dedo.

## Testes de navegador

O teste de entrada e movimento usa o build padrão e dois contextos Chromium. Para repetir depois do deploy, defina `GAME_URL` com o endereço HTTPS do Render.

```sh
node checks/public.mjs
```

As verificações de corrida e campanha leem posição e estado por uma interface de diagnóstico exclusiva do build de teste. Elas continuam dirigindo pelos controles do jogo.

```sh
VITE_GAME_CHECKS=1 npx vite build --outDir dist-check
GAME_DIST=checks PORT=3303 npm start
# Em outro terminal
node checks/race.mjs
node checks/story.mjs
STORY_ROUTE=safe node checks/story.mjs
```

Use `CHROMIUM_PATH` se o Chromium estiver instalado em outro caminho.

## Final e pistas extras

Depois de sintonizar a Rádio Maré, a corrida final sobe o morro em dez saltos com curvas e passarelas estreitas. A final guarda checkpoints no aparelho e concede medalhas por tempo. As pistas Encontro no Morro e Passarelas da Enseada também estão disponíveis no treino e nas salas. Uma sala mantém o placar de vitórias durante as revanches.

As texturas fotográficas de [telhas de barro](https://polyhaven.com/a/clay_roof_tiles), [concreto gasto](https://polyhaven.com/a/concrete_floor_worn_001) e [madeira](https://polyhaven.com/a/roof_planks) são do Poly Haven, sob CC0. Os modelos do cenário e os sons de passos e aterrissagens foram feitos para o jogo.

Para reproduzir a verificação do capítulo final e gerar cinco imagens consecutivas, sirva o build de diagnóstico e rode `CORRE_SHOTS=/caminho/para/capturas node checks/finale.mjs`. Use `CORRE_RESUME=1 node checks/finale.mjs` para testar retomar a final depois de recarregar.

## Corta-Chapa

O puzzle 2D independente abre em `/corta-chapa/`. São 30 pedidos de oficina com cortes horizontais e verticais, peças a extrair, dica para o próximo corte, desfazer e meta de cortes. Progresso, recordes e cortes do pedido atual são guardados no navegador. Os arquivos estáticos de `public/corta-chapa/` também podem ser abertos offline a partir de `index.html`.

```sh
node --test test/corta-chapa.test.mjs
node checks/corta-chapa.mjs
```

O Corta-Chapa é o jogo principal em [GitHub Pages](https://ernestoyt.github.io/corre-nos-telhados/). No build do servidor Node, a raiz abre o Corta-Chapa e o Corre nos Telhados fica em `/telhados/`. Convites antigos na raiz com `?sala=` redirecionam para os telhados e mantêm o código.
