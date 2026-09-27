import { getWhatsAppProvider } from './watobot/index.js';
import { validateAndNormalizePhone } from '../utils/phone.js';
import { MessageRepository } from '../repositories/message.repository.js';
import { logger } from '../utils/logger.js';

export class MessageService {
  private messageRepo: MessageRepository;

  constructor() {
    this.messageRepo = new MessageRepository();
  }

  public async sendTestMessage(inputPhone: string, messageText: string) {
    const phoneVal = validateAndNormalizePhone(inputPhone);

    if (!phoneVal.valid || !phoneVal.normalizedPhone) {
      return {
        success: false,
        status: 'failed',
        error: {
          code: 'VALIDATION_ERROR',
          message: phoneVal.error || 'Invalid phone number format. Expected format: +919876543210',
        },
      };
    }

    const provider = getWhatsAppProvider();

    try {
      const result = await provider.sendMessage({
        phone: phoneVal.normalizedPhone,
        message: messageText,
      });

      await this.messageRepo.create({
        phone: phoneVal.normalizedPhone,
        message: messageText,
        status: result.status,
        providerMessageId: result.providerMessageId,
        error: result.error ? `${result.error.code}: ${result.error.message}` : undefined,
      });

      if (result.success) {
        return {
          success: true,
          status: result.status,
          providerMessageId: result.providerMessageId,
        };
      } else {
        return {
          success: false,
          status: 'failed',
          error: {
            code: result.error?.code || 'PROVIDER_ERROR',
            message: result.error?.message || 'Failed to dispatch message via WhatsApp provider',
          },
        };
      }
    } catch (err: any) {
      logger.error({ err }, 'Unexpected error in sendTestMessage');
      return {
        success: false,
        status: 'failed',
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected internal error occurred while sending message',
        },
      };
    }
  }

  public async getCampaignMessages(campaignId: string) {
    const records = await this.messageRepo.findByCampaignId(campaignId);
    return records.map((m: any) => ({
      id: m.id,
      campaignRecipientId: m.campaignRecipientId,
      recipient: m.campaignRecipient?.recipient
        ? {
            id: m.campaignRecipient.recipient.id,
            name: m.campaignRecipient.recipient.name,
            phone: m.campaignRecipient.recipient.phone,
          }
        : null,
      phone: m.phone,
      renderedMessage: m.message,
      status: m.status,
      providerMessageId: m.providerMessageId,
      error: m.error,
      sentAt: m.sentAt,
      createdAt: m.createdAt,
    }));
  }
}
