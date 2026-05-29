import { describe, expect, it, vi } from "vitest";
import { createInMemoryQueue } from "../src/queue/in-memory-queue.js";
import { createQueueWorker } from "../src/workers/queue-worker.js";
import type { NegotiationJob } from "../src/domain/webhook.js";
import type { LlmClient } from "../src/llm/simulated-llm-client.js";
import type { WhatsAppSender } from "../src/senders/mock-whatsapp-sender.js";

const job: NegotiationJob = {
  id: "job-123",
  receivedAt: "2026-05-29T16:00:00.000Z",
  payload: {
    messageId: "wamid-123",
    conversationId: "case-456",
    from: "+5511999999999",
    text: "Quero negociar minha divida",
    timestamp: "2026-05-29T16:00:00.000Z"
  }
};

const logger = {
  info: vi.fn(),
  error: vi.fn()
};

describe("queue worker", () => {
  it("processes a queued job and dispatches a mock WhatsApp response", async () => {
    const queue = createInMemoryQueue();
    const llmClient: LlmClient = {
      generateReply: vi.fn().mockResolvedValue({ text: "Resposta da Lexi" })
    };
    const sender: WhatsAppSender = {
      send: vi.fn().mockResolvedValue(undefined)
    };
    const worker = createQueueWorker({
      queue,
      llmClient,
      sender,
      logger
    });

    queue.enqueue(job);

    await worker.processNext();

    expect(llmClient.generateReply).toHaveBeenCalledWith(job.payload);
    expect(sender.send).toHaveBeenCalledWith({
      conversationId: "case-456",
      messageId: "wamid-123",
      text: "Resposta da Lexi"
    });
    expect(queue.size()).toBe(0);
  });

  it("logs LLM failures without sending a response", async () => {
    const queue = createInMemoryQueue();
    const llmClient: LlmClient = {
      generateReply: vi.fn().mockRejectedValue(new Error("LLM indisponivel"))
    };
    const sender: WhatsAppSender = {
      send: vi.fn().mockResolvedValue(undefined)
    };
    const worker = createQueueWorker({
      queue,
      llmClient,
      sender,
      logger
    });

    queue.enqueue(job);

    await worker.processNext();

    expect(sender.send).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ queueSize: 0 }),
      "Negotiation job failed"
    );
  });
});
