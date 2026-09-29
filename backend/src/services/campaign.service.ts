import { CampaignRepository } from '../repositories/campaign.repository.js';
import { RecipientRepository } from '../repositories/recipient.repository.js';
import { renderTemplate, extractTemplateVariables } from '../utils/template.js';
import { validateAndNormalizePhone } from '../utils/phone.js';
import { CampaignWorker } from '../jobs/campaign.worker.js';

export interface CreateCampaignParams {
  name: string;
  template: string;
  recipientIds: string[];
  scheduledAt?: string | Date | null;
  fallbackValues?: Record<string, string>;
  recipientOverrides?: Record<string, Record<string, string>>;
}

export class CampaignService {
  private campaignRepo: CampaignRepository;
  private recipientRepo: RecipientRepository;
  public worker: CampaignWorker;

  constructor(workerInstance?: CampaignWorker) {
    this.campaignRepo = new CampaignRepository();
    this.recipientRepo = new RecipientRepository();
    this.worker = workerInstance || new CampaignWorker();
  }

  public async createCampaign(params: CreateCampaignParams) {
    if (!params.name || params.name.trim() === '') {
      throw new Error('Campaign name is required');
    }
    if (!params.template || params.template.trim() === '') {
      throw new Error('Template is required');
    }
    if (!params.recipientIds || params.recipientIds.length === 0) {
      throw new Error('At least one recipient must be selected');
    }

    const recipients = await this.recipientRepo.findByIds(params.recipientIds);
    if (recipients.length === 0) {
      throw new Error('No valid recipients found for the provided IDs');
    }

    const renderedRecipients: Array<{ recipientId: string; renderedMessage: string; status: string }> = [];

    for (const rec of recipients) {
      const overrides = params.recipientOverrides?.[rec.id] || {};
      const customDataObj = typeof rec.customData === 'string' ? JSON.parse(rec.customData) : (rec.customData || {});

      const dataDict: Record<string, any> = {
        name: rec.name,
        phone: rec.phone,
        email: rec.email || '',
        ...customDataObj,
        ...overrides,
      };

      const renderResult = renderTemplate(params.template, dataDict, params.fallbackValues);

      renderedRecipients.push({
        recipientId: rec.id,
        renderedMessage: renderResult.rendered,
        status: 'pending',
      });
    }

    const scheduledDate = params.scheduledAt ? new Date(params.scheduledAt) : null;
    const initialStatus = scheduledDate && scheduledDate > new Date() ? 'scheduled' : 'draft';

    const campaign = await this.campaignRepo.create({
      name: params.name.trim(),
      template: params.template,
      status: initialStatus,
      totalRecipients: recipients.length,
      validRecipients: recipients.length,
      scheduledAt: scheduledDate,
      recipients: renderedRecipients,
    });

    return campaign;
  }

  public async getCampaignPreview(campaignId: string) {
    const campaign = await this.campaignRepo.findById(campaignId);
    if (!campaign) {
      throw new Error('Campaign not found');
    }

    const requiredVariables = extractTemplateVariables(campaign.template);

    const renderedMessages = campaign.recipients.map((cr: any) => {
      const rec = cr.recipient;
      const customDataObj = typeof rec.customData === 'string' ? JSON.parse(rec.customData) : (rec.customData || {});

      const dataDict = {
        name: rec.name,
        phone: rec.phone,
        email: rec.email || '',
        ...customDataObj,
      };

      const renderResult = renderTemplate(campaign.template, dataDict);
      const phoneVal = validateAndNormalizePhone(rec.phone);

      return {
        campaignRecipientId: cr.id,
        recipientId: rec.id,
        name: rec.name,
        phone: rec.phone,
        renderedMessage: cr.renderedMessage || renderResult.rendered,
        missingVariables: renderResult.missingVariables,
        phoneValid: phoneVal.valid,
        phoneError: phoneVal.error,
        valid: phoneVal.valid && (cr.renderedMessage ? true : renderResult.missingVariables.length === 0),
      };
    });

    const validCount = renderedMessages.filter((m: any) => m.valid).length;
    const invalidCount = renderedMessages.length - validCount;

    return {
      campaignId: campaign.id,
      name: campaign.name,
      template: campaign.template,
      requiredVariables,
      totalRecipients: campaign.totalRecipients,
      validRecipients: validCount,
      invalidRecipients: invalidCount,
      renderedMessages,
    };
  }

  public async startCampaign(campaignId: string) {
    const campaign = await this.campaignRepo.findById(campaignId);
    if (!campaign) {
      throw new Error('Campaign not found');
    }

    if (this.worker.isRunning(campaignId) || campaign.status === 'sending') {
      throw new Error('Campaign is already running or being processed');
    }

    if (campaign.status === 'completed') {
      throw new Error('Campaign has already completed');
    }

    this.worker.processCampaign(campaignId).catch(() => {});

    return {
      success: true,
      message: 'Campaign processing started',
      campaignId,
      status: 'sending',
    };
  }

  public async getCampaignDetails(campaignId: string) {
    const campaign = await this.campaignRepo.findById(campaignId);
    if (!campaign) {
      throw new Error('Campaign not found');
    }

    const total = campaign.recipients.length || campaign.totalRecipients || 0;
    const sent = campaign.recipients.filter((r: any) => r.status === 'sent').length;
    const failed = campaign.recipients.filter((r: any) => r.status === 'failed').length;
    const pending = campaign.recipients.filter((r: any) => r.status === 'pending' || r.status === 'sending').length;

    const progress = total > 0 ? Math.round(((sent + failed) / total) * 100) : 0;

    return {
      id: campaign.id,
      name: campaign.name,
      template: campaign.template,
      status: campaign.status,
      total,
      sent,
      failed,
      pending,
      progress,
      scheduledAt: campaign.scheduledAt,
      startedAt: campaign.startedAt,
      completedAt: campaign.completedAt,
      createdAt: campaign.createdAt,
      updatedAt: campaign.updatedAt,
    };
  }

  public async cancelCampaign(campaignId: string) {
    const campaign = await this.campaignRepo.findById(campaignId);
    if (!campaign) {
      throw new Error('Campaign not found');
    }

    this.worker.cancelCampaign(campaignId);
    await this.campaignRepo.cancelRemainingRecipients(campaignId);
    await this.campaignRepo.updateStatus(campaignId, 'cancelled');

    return {
      success: true,
      message: 'Campaign cancelled successfully',
      campaignId,
    };
  }

  public async getCampaignHistory(params: { page?: number; limit?: number; status?: string; search?: string }) {
    const result = await this.campaignRepo.findMany(params);
    const mappedItems = result.items.map((c: any) => {
      const total = c.totalRecipients || 0;
      const progress = total > 0 ? Math.round(((c.sentCount + c.failedCount) / total) * 100) : 0;
      return {
        ...c,
        progress,
      };
    });

    return {
      ...result,
      items: mappedItems,
    };
  }

  public async retryFailedMessages(campaignId: string) {
    return this.worker.retryFailedRecipients(campaignId);
  }

  public async deleteCampaign(campaignId: string) {
    return this.campaignRepo.delete(campaignId);
  }
}
