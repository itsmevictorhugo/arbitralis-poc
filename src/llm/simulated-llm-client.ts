import type { WebhookPayload } from "../domain/webhook.js";

export type LlmResponse = {
  text: string;
};

export type LlmClient = {
  generateReply(payload: WebhookPayload): Promise<LlmResponse>;
};

type SimulatedLlmOptions = {
  minDelayMs?: number;
  maxDelayMs?: number;
  failureRate?: number;
};

const defaultOptions = {
  minDelayMs: 500,
  maxDelayMs: 3_000,
  failureRate: 0.25
};

export function createSimulatedLlmClient(
  options: SimulatedLlmOptions = {}
): LlmClient {
  const config = { ...defaultOptions, ...options };

  return {
    async generateReply(payload) {
      const delayMs = randomInteger(config.minDelayMs, config.maxDelayMs);

      await sleep(delayMs);

      if (Math.random() < config.failureRate) {
        throw new Error("Simulated LLM provider failure");
      }

      return {
        text: `Recebemos sua mensagem ${payload.messageId}. A Lexi vai conduzir a negociacao com seguranca.`
      };
    }
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomInteger(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
