import { z } from "zod";

export const webhookPayloadSchema = z.object({
  messageId: z.string().min(1),
  conversationId: z.string().min(1),
  from: z.string().min(1),
  text: z.string().min(1),
  timestamp: z.string().datetime()
});

export type WebhookPayload = z.infer<typeof webhookPayloadSchema>;

export type NegotiationJob = {
  id: string;
  receivedAt: string;
  payload: WebhookPayload;
};
