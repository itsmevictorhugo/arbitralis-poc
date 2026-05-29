import type { FastifyInstance } from "fastify";
import type { ZodIssue } from "zod";
import type { InMemoryQueue } from "../queue/in-memory-queue.js";
import { webhookPayloadSchema } from "../domain/webhook.js";
import type { QueueWorker } from "../workers/queue-worker.js";

type WebhookRouteDependencies = {
  queue: InMemoryQueue;
  worker: QueueWorker;
};

export function registerWebhookRoutes(
  app: FastifyInstance,
  dependencies: WebhookRouteDependencies
) {
  app.post("/webhook", async (request, reply) => {
    const parsedPayload = webhookPayloadSchema.safeParse(request.body);

    if (!parsedPayload.success) {
      return reply.status(400).send({
        error: "invalid_webhook_payload",
        message: "Payload do webhook invalido.",
        fields: getInvalidFields(parsedPayload.error.issues)
      });
    }

    const payload = parsedPayload.data;
    const job = {
      id: crypto.randomUUID(),
      receivedAt: new Date().toISOString(),
      payload
    };

    dependencies.queue.enqueue(job);
    dependencies.worker.schedule();

    request.log.info(
      {
        jobId: job.id,
        messageId: payload.messageId,
        conversationId: payload.conversationId,
        queueSize: dependencies.queue.size()
      },
      "Webhook accepted and queued"
    );

    return reply.status(202).send({
      status: "accepted",
      jobId: job.id
    });
  });
}

function getInvalidFields(issues: ZodIssue[]) {
  return [...new Set(issues.map((issue) => issue.path.join(".")))].filter(
    Boolean
  );
}
