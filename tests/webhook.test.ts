import { describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app.js";
import { createInMemoryQueue } from "../src/queue/in-memory-queue.js";
import type { QueueWorker } from "../src/workers/queue-worker.js";

const validPayload = {
  messageId: "wamid-123",
  conversationId: "case-456",
  from: "+5511999999999",
  text: "Quero negociar minha divida",
  timestamp: "2026-05-29T16:00:00.000Z"
};

describe("webhook endpoint", () => {
  it("accepts a valid payload without processing it synchronously", async () => {
    const queue = createInMemoryQueue();
    const worker: QueueWorker = {
      schedule: vi.fn(),
      processNext: vi.fn()
    };
    const app = buildApp({ queue, worker });

    const startedAt = Date.now();
    const response = await app.inject({
      method: "POST",
      url: "/webhook",
      payload: validPayload
    });
    const elapsedMs = Date.now() - startedAt;

    expect(response.statusCode).toBe(202);
    expect(response.json()).toMatchObject({
      status: "accepted",
      jobId: expect.any(String)
    });
    expect(elapsedMs).toBeLessThan(100);
    expect(queue.size()).toBe(1);
    expect(worker.schedule).toHaveBeenCalledOnce();
  });

  it("rejects invalid payloads", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/webhook",
      payload: {
        messageId: "",
        text: "Mensagem sem dados obrigatorios"
      }
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: "invalid_webhook_payload",
      message: "Payload do webhook invalido.",
      fields: ["messageId", "conversationId", "from", "timestamp"]
    });
  });

  it("does not echo invalid sensitive values in validation responses", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/webhook",
      payload: {
        messageId: "wamid-123",
        conversationId: "case-456",
        from: "+5511999999999",
        text: "",
        timestamp: "not-a-date"
      }
    });

    const body = response.json();

    expect(response.statusCode).toBe(400);
    expect(body).toEqual({
      error: "invalid_webhook_payload",
      message: "Payload do webhook invalido.",
      fields: ["text", "timestamp"]
    });
    expect(JSON.stringify(body)).not.toContain("+5511999999999");
    expect(JSON.stringify(body)).not.toContain("not-a-date");
  });
});
