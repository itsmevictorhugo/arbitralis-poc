import type { AppLogger } from "../observability/logger.js";

export type OutboundMessage = {
  conversationId: string;
  messageId: string;
  text: string;
};

export type WhatsAppSender = {
  send(message: OutboundMessage): Promise<void>;
};

export function createMockWhatsAppSender(
  logger: AppLogger
): WhatsAppSender {
  return {
    async send(message) {
      logger.info(
        {
          conversationId: message.conversationId,
          sourceMessageId: message.messageId,
          responseLength: message.text.length
        },
        "Mock WhatsApp response dispatched"
      );
    }
  };
}
