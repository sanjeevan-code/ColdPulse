import { prisma } from './prisma.js';

export interface CreateMessageRecordInput {
  campaignRecipientId?: string;
  phone: string;
  message: string;
  status: string;
  providerMessageId?: string;
  error?: string;
}

const memoryMessages: any[] = [];

export class MessageRepository {
  public async create(data: CreateMessageRecordInput) {
    try {
      return await prisma.message.create({
        data: {
          campaignRecipientId: data.campaignRecipientId,
          phone: data.phone,
          message: data.message,
          status: data.status,
          providerMessageId: data.providerMessageId,
          error: data.error,
          sentAt: data.status === 'sent' ? new Date() : null,
        },
      });
    } catch (dbErr) {
      const record = {
        id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        campaignRecipientId: data.campaignRecipientId || null,
        phone: data.phone,
        message: data.message,
        status: data.status,
        providerMessageId: data.providerMessageId || null,
        error: data.error || null,
        sentAt: data.status === 'sent' ? new Date() : null,
        createdAt: new Date(),
      };
      memoryMessages.push(record);
      return record;
    }
  }

  public async findByCampaignId(campaignId: string) {
    try {
      return await prisma.message.findMany({
        where: {
          campaignRecipient: {
            campaignId,
          },
        },
        include: {
          campaignRecipient: {
            include: {
              recipient: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (dbErr) {
      return memoryMessages.filter((m) => m.campaignRecipientId && m.campaignRecipientId.includes(campaignId));
    }
  }
}
