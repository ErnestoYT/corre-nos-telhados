# Corre nos Telhados

Parkour em terceira pessoa para navegador. O cliente usa TypeScript e Babylon.js. O mesmo processo Node serve os arquivos do jogo e o Socket.IO. As salas expiram após 30 minutos sem atividade e ficam na memória do processo. Histórias, recordes e configurações ficam no navegador.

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
