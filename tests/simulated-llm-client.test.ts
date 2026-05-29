import { describe, expect, it } from "vitest";
import { createSimulatedLlmClient } from "../src/llm/simulated-llm-client.js";

const payload = {
  messageId: "wamid-123",
  conversationId: "case-456",
  from: "+5511999999999",
  text: "Quero negociar minha divida",
  timestamp: "2026-05-29T16:00:00.000Z"
};

describe("simulated LLM client", () => {
  it("returns a reply after the configured delay", async () => {
    const llmClient = createSimulatedLlmClient({
      minDelayMs: 0,
      maxDelayMs: 0,
      failureRate: 0
    });

    await expect(llmClient.generateReply(payload)).resolves.toEqual({
      text: "Recebemos sua mensagem wamid-123. A Lexi vai conduzir a negociacao com seguranca."
    });
  });

  it("can simulate provider failures deterministically", async () => {
    const llmClient = createSimulatedLlmClient({
      minDelayMs: 0,
      maxDelayMs: 0,
      failureRate: 1
    });

    await expect(llmClient.generateReply(payload)).rejects.toThrow(
      "Simulated LLM provider failure"
    );
  });

  it("does not expose PII through the generated response", async () => {
    const llmClient = createSimulatedLlmClient({
      minDelayMs: 0,
      maxDelayMs: 0,
      failureRate: 0
    });

    const response = await llmClient.generateReply(payload);

    expect(response.text).not.toContain(payload.from);
    expect(response.text).not.toContain(payload.text);
  });
});
