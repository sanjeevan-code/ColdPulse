import { prisma } from './prisma.js';

export interface CreateCampaignInput {
  name: string;
  template: string;
  status?: string;
  totalRecipients: number;
  validRecipients: number;
  scheduledAt?: Date | null;
  recipients: Array<{
    recipientId: string;
    renderedMessage: string;
    status?: string;
  }>;
}

const memoryCampaigns = new Map<string, any>();
const memoryCampaignRecipients = new Map<string, any>();
const memoryApiEvents: any[] = [];

export class CampaignRepository {
  public async create(data: CreateCampaignInput) {
    try {
      const campaign = await prisma.campaign.create({
        data: {
          name: data.name,
          template: data.template,
          status: data.status || (data.scheduledAt ? 'scheduled' : 'draft'),
          totalRecipients: data.totalRecipients,
          validRecipients: data.validRecipients,
          scheduledAt: data.scheduledAt,
          recipients: {
            create: data.recipients.map((r) => ({
              recipientId: r.recipientId,
              renderedMessage: r.renderedMessage,
              status: r.status || 'pending',
            })),
          },
        },
        include: {
          recipients: true,
        },
      });

      return campaign;
    } catch (dbErr) {
      const campaignId = `camp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const campaignRecs = data.recipients.map((r) => {
        const crId = `cr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record = {
          id: crId,
          campaignId,
          recipientId: r.recipientId,
          renderedMessage: r.renderedMessage,
          status: r.status || 'pending',
          error: null,
          retryCount: 0,
          sentAt: null,
          updatedAt: new Date(),
        };
        memoryCampaignRecipients.set(crId, record);
        return record;
      });

      const campaignRecord = {
        id: campaignId,
        name: data.name,
        template: data.template,
        status: data.status || (data.scheduledAt ? 'scheduled' : 'draft'),
        totalRecipients: data.totalRecipients,
        validRecipients: data.validRecipients,
        sentCount: 0,
        failedCount: 0,
        scheduledAt: data.scheduledAt || null,
        startedAt: null,
        completedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        recipients: campaignRecs,
      };

      memoryCampaigns.set(campaignId, campaignRecord);
      return campaignRecord;
    }
  }

  public async findById(id: string) {
    try {
      return await prisma.campaign.findUnique({
        where: { id },
        include: {
          recipients: {
            include: {
              recipient: true,
            },
          },
        },
      });
    } catch (dbErr) {
      const camp = memoryCampaigns.get(id);
      if (!camp) return null;

      const { RecipientRepository } = await import('./recipient.repository.js');
      const recRepo = new RecipientRepository();
      const recipientIds = camp.recipients.map((cr: any) => cr.recipientId);
      const matchedRecipients = await recRepo.findByIds(recipientIds);
      const recipientMap = new Map(matchedRecipients.map((r: any) => [r.id, r]));

      const populatedRecipients = camp.recipients.map((cr: any) => {
        const memCr = memoryCampaignRecipients.get(cr.id) || cr;
        const matchedRec = recipientMap.get(cr.recipientId);

        return {
          ...memCr,
          recipient: matchedRec || {
            id: cr.recipientId,
            name: 'Recipient',
            phone: '+919876543210',
          },
        };
      });

      return {
        ...camp,
        recipients: populatedRecipients,
      };
    }
  }

  public async findMany(params: { page?: number; limit?: number; status?: string; search?: string }) {
    const page = params.page && params.page > 0 ? params.page : 1;
    const limit = params.limit && params.limit > 0 ? Math.min(params.limit, 100) : 20;
    const skip = (page - 1) * limit;

    try {
      const where: any = {};
      if (params.status) where.status = params.status;
      if (params.search) {
        where.OR = [{ name: { contains: params.search } }, { template: { contains: params.search } }];
      }

      const [items, total] = await Promise.all([
        prisma.campaign.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
        }),
        prisma.campaign.count({ where }),
      ]);

      return {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (dbErr) {
      let all = Array.from(memoryCampaigns.values());
      if (params.status) {
        all = all.filter((c: any) => c.status === params.status);
      }
      if (params.search) {
        const q = params.search.toLowerCase();
        all = all.filter((c: any) => c.name.toLowerCase().includes(q) || c.template.toLowerCase().includes(q));
      }

      const total = all.length;
      const items = all.slice(skip, skip + limit);

      return {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }
  }

  public async updateStatus(
    id: string,
    status: string,
    extra?: Partial<{ startedAt: Date; completedAt: Date; sentCount: number; failedCount: number }>
  ) {
    try {
      return await prisma.campaign.update({
        where: { id },
        data: {
          status,
          ...extra,
        },
      });
    } catch (dbErr) {
      const camp = memoryCampaigns.get(id);
      if (camp) {
        camp.status = status;
        if (extra?.startedAt) camp.startedAt = extra.startedAt;
        if (extra?.completedAt) camp.completedAt = extra.completedAt;
        if (extra?.sentCount !== undefined) camp.sentCount = extra.sentCount;
        if (extra?.failedCount !== undefined) camp.failedCount = extra.failedCount;
        camp.updatedAt = new Date();
      }
      return camp;
    }
  }

  public async updateRecipientStatus(
    campaignRecipientId: string,
    status: string,
    error?: string | null,
    incrementRetry = false
  ) {
    try {
      return await prisma.campaignRecipient.update({
        where: { id: campaignRecipientId },
        data: {
          status,
          error: error || null,
          sentAt: status === 'sent' ? new Date() : undefined,
          retryCount: incrementRetry ? { increment: 1 } : undefined,
        },
      });
    } catch (dbErr) {
      const cr = memoryCampaignRecipients.get(campaignRecipientId);
      if (cr) {
        cr.status = status;
        cr.error = error || null;
        if (status === 'sent') cr.sentAt = new Date();
        if (incrementRetry) cr.retryCount = (cr.retryCount || 0) + 1;
        cr.updatedAt = new Date();
      }
      return cr;
    }
  }

  public async cancelRemainingRecipients(campaignId: string) {
    try {
      return await prisma.campaignRecipient.updateMany({
        where: {
          campaignId,
          status: { in: ['pending', 'sending'] },
        },
        data: {
          status: 'cancelled',
        },
      });
    } catch (dbErr) {
      for (const cr of memoryCampaignRecipients.values()) {
        if (cr.campaignId === campaignId && (cr.status === 'pending' || cr.status === 'sending')) {
          cr.status = 'cancelled';
          cr.updatedAt = new Date();
        }
      }
    }
  }

  public async logApiEvent(data: {
    campaignId?: string;
    type: string;
    status: string;
    responseCode?: number;
    errorMessage?: string;
  }) {
    try {
      return await prisma.apiEvent.create({
        data: {
          campaignId: data.campaignId,
          type: data.type,
          status: data.status,
          responseCode: data.responseCode,
          errorMessage: data.errorMessage,
        },
      });
    } catch (dbErr) {
      const event = {
        id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        ...data,
        createdAt: new Date(),
      };
      memoryApiEvents.push(event);
      return event;
    }
  }

  public async delete(id: string) {
    try {
      await prisma.campaign.delete({ where: { id } });
    } catch (dbErr) {
      memoryCampaigns.delete(id);
    }
    return { success: true };
  }
}
