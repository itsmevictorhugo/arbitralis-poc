import type { LlmClient } from "../llm/simulated-llm-client.js";
import type { AppLogger } from "../observability/logger.js";
import type { InMemoryQueue } from "../queue/in-memory-queue.js";
import type { WhatsAppSender } from "../senders/mock-whatsapp-sender.js";

export type QueueWorker = {
  schedule(): void;
  processNext(): Promise<void>;
};

type QueueWorkerDependencies = {
  queue: InMemoryQueue;
  llmClient: LlmClient;
  sender: WhatsAppSender;
  logger: AppLogger;
};

export function createQueueWorker(
  dependencies: QueueWorkerDependencies
): QueueWorker {
  let scheduled = false;
  let processing = false;

  async function processNext() {
    if (processing) {
      return;
    }

    processing = true;

    try {
      const job = dependencies.queue.dequeue();

      if (!job) {
        return;
      }

      dependencies.logger.info(
        {
          jobId: job.id,
          messageId: job.payload.messageId,
          conversationId: job.payload.conversationId
        },
        "Negotiation job processing started"
      );

      const llmResponse = await dependencies.llmClient.generateReply(job.payload);

      await dependencies.sender.send({
        conversationId: job.payload.conversationId,
        messageId: job.payload.messageId,
        text: llmResponse.text
      });

      dependencies.logger.info(
        {
          jobId: job.id,
          messageId: job.payload.messageId,
          conversationId: job.payload.conversationId
        },
        "Negotiation job processed"
      );
    } catch (error) {
      dependencies.logger.error(
        {
          error,
          queueSize: dependencies.queue.size()
        },
        "Negotiation job failed"
      );
    } finally {
      processing = false;

      if (dependencies.queue.size() > 0) {
        schedule();
      }
    }
  }

  function schedule() {
    if (scheduled) {
      return;
    }

    scheduled = true;

    setImmediate(() => {
      scheduled = false;
      void processNext();
    });
  }

  return {
    schedule,
    processNext
  };
}
