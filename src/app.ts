import Fastify from "fastify";
import { createSimulatedLlmClient } from "./llm/simulated-llm-client.js";
import { createInMemoryQueue } from "./queue/in-memory-queue.js";
import type { InMemoryQueue } from "./queue/in-memory-queue.js";
import { registerWebhookRoutes } from "./routes/webhook.js";
import { createMockWhatsAppSender } from "./senders/mock-whatsapp-sender.js";
import { createQueueWorker } from "./workers/queue-worker.js";
import type { QueueWorker } from "./workers/queue-worker.js";

type BuildAppOptions = {
  queue?: InMemoryQueue;
  worker?: QueueWorker;
};

export function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({
    logger: true
  });
  const queue = options.queue ?? createInMemoryQueue();
  const llmClient = createSimulatedLlmClient();
  const sender = createMockWhatsAppSender(app.log);
  const worker =
    options.worker ??
    createQueueWorker({
      queue,
      llmClient,
      sender,
      logger: app.log
    });

  app.get("/health", async () => {
    return { status: "ok" };
  });

  registerWebhookRoutes(app, { queue, worker });

  return app;
}
