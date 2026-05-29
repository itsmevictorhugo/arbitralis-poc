# Arbitralis Lexi - PoC de webhook nao-bloqueante

Esta PoC simula um fluxo de recebimento de mensagens da Lexi, agente de negociacao por IA da Arbitralis via WhatsApp.

This is a challenge by [Coodesh](https://coodesh.com/).

O problema atacado aqui e simples: o webhook nao pode ficar preso esperando uma API de LLM lenta. Se isso acontece, a Meta pode encerrar a conexao por timeout e a mensagem se perde no meio de uma negociacao sensivel.

Nesta versao, o webhook responde rapidamente com `202 Accepted`, coloca o trabalho em uma fila em memoria e deixa um worker processar a chamada ao LLM simulado depois.

## Stack

- Node.js
- TypeScript
- Fastify
- Zod
- Vitest

## Como rodar

Instale as dependencias:

```bash
npm install
```

Rode em modo desenvolvimento:

```bash
npm run dev
```

Por padrao a API sobe em:

```text
http://localhost:3000
```

Tambem e possivel configurar `PORT` e `HOST` por variaveis de ambiente.

## Como testar

```bash
npm test
```

Para validar TypeScript:

```bash
npm run build
```

## Endpoints

### GET /health

Retorna o status basico da API.

```bash
curl http://localhost:3000/health
```

Resposta esperada:

```json
{
  "status": "ok"
}
```

### POST /webhook

Recebe uma mensagem simulada do WhatsApp, valida o payload e enfileira o processamento.

Exemplo:

```bash
curl -X POST http://localhost:3000/webhook ^
  -H "Content-Type: application/json" ^
  -d "{\"messageId\":\"wamid-123\",\"conversationId\":\"case-456\",\"from\":\"+5511999999999\",\"text\":\"Quero negociar minha divida\",\"timestamp\":\"2026-05-29T16:00:00.000Z\"}"
```

Resposta esperada:

```json
{
  "status": "accepted",
  "jobId": "uuid-do-job"
}
```

O importante: essa resposta volta antes do LLM terminar. O processamento segue em background.

Payloads invalidos retornam `400 Bad Request` com os campos que precisam de ajuste, sem devolver os valores enviados:

```json
{
  "error": "invalid_webhook_payload",
  "message": "Payload do webhook invalido.",
  "fields": ["timestamp"]
}
```

## Validando no Postman

Com a API rodando, crie uma requisicao `GET` para:

```text
http://localhost:3000/health
```

O retorno esperado e:

```json
{
  "status": "ok"
}
```

Depois crie uma requisicao `POST` para:

```text
http://localhost:3000/webhook
```

No Postman, use:

- `Body`
- `raw`
- `JSON`

Payload valido:

```json
{
  "messageId": "wamid-123",
  "conversationId": "case-456",
  "from": "+5511999999999",
  "text": "Quero negociar minha divida",
  "timestamp": "2026-05-29T16:00:00.000Z"
}
```

Resposta esperada:

```json
{
  "status": "accepted",
  "jobId": "uuid-do-job"
}
```

Para validar erro, envie um payload incompleto:

```json
{
  "messageId": "",
  "text": "Mensagem sem dados obrigatorios"
}
```

Resposta esperada:

```json
{
  "error": "invalid_webhook_payload",
  "message": "Payload do webhook invalido.",
  "fields": ["messageId", "conversationId", "from", "timestamp"]
}
```

`GET /webhook` retorna `404`, e isso e esperado: o webhook desta PoC so aceita `POST`.

## Como o fluxo funciona

1. `POST /webhook` recebe o payload.
2. O payload e validado com Zod.
3. A API cria um job com `jobId`.
4. O job entra em uma fila em memoria.
5. A resposta HTTP volta imediatamente com `202 Accepted`.
6. Um worker consome a fila.
7. O worker chama um LLM simulado, que pode demorar ou falhar.
8. Em caso de sucesso, um mock registra o envio da resposta final ao usuario.
9. Em caso de falha, o erro e logado sem derrubar o webhook.

## Cuidados com dados sensiveis

Como o contexto envolve dividas e conflitos, os logs evitam registrar PII e conteudo sensivel em texto claro.

Os logs usam identificadores operacionais como:

- `jobId`
- `messageId`
- `conversationId`
- tamanho da resposta

Eles nao registram:

- telefone do usuario (`from`)
- texto original da mensagem (`text`)
- corpo completo da resposta final

## Decisoes tecnicas

Usei Fastify por ser leve, simples e adequado para webhooks.

Usei uma fila em memoria porque a proposta e uma PoC. Ela demonstra o desacoplamento sem trazer Redis, banco, broker ou infraestrutura extra.

O LLM externo foi simulado com atraso variavel e taxa de falha ocasional. Nos testes, o comportamento e injetado de forma deterministica para evitar teste instavel.

O mock de WhatsApp apenas registra que uma resposta seria enviada. Em producao, esse ponto seria trocado por um client real da API da Meta.

## O que ficou fora

Esta PoC nao inclui:

- persistencia em banco;
- retries com backoff;
- dead-letter queue;
- autenticacao/validacao de assinatura do webhook da Meta;
- idempotencia contra mensagens duplicadas;
- metricas e tracing;
- deploy;
- integracao real com LLM ou WhatsApp.

Esses pontos seriam os proximos passos antes de levar o desenho para producao.

## Licenca

Este projeto foi criado exclusivamente como PoC para avaliacao tecnica.

## Estrutura principal

```text
src/
  app.ts
  server.ts
  domain/webhook.ts
  queue/in-memory-queue.ts
  routes/webhook.ts
  llm/simulated-llm-client.ts
  senders/mock-whatsapp-sender.ts
  workers/queue-worker.ts
tests/
  health.test.ts
  webhook.test.ts
  queue-worker.test.ts
  simulated-llm-client.test.ts
```
