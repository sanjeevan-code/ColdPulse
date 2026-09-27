import { CampaignRepository } from '../repositories/campaign.repository.js';
import { MessageRepository } from '../repositories/message.repository.js';
import { RecipientRepository } from '../repositories/recipient.repository.js';
import { getWhatsAppProvider } from '../services/watobot/index.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { prisma } from '../repositories/prisma.js';

export class CampaignWorker {
  private campaignRepo: CampaignRepository;
  private messageRepo: MessageRepository;
  private recipientRepo: RecipientRepository;
  private cancelledCampaigns: Set<string> = new Set();
  private runningCampaigns: Set<string> = new Set();
  private schedulerIntervalId: NodeJS.Timeout | null = null;

  constructor() {
    this.campaignRepo = new CampaignRepository();
    this.messageRepo = new MessageRepository();
    this.recipientRepo = new RecipientRepository();
  }

  public startScheduler(intervalMs = 15000) {
    if (this.schedulerIntervalId) return;
    this.schedulerIntervalId = setInterval(async () => {
      try {
        await this.checkScheduledCampaigns();
      } catch (err: any) {
        logger.error({ err }, 'Error in campaign scheduler loop');
      }
    }, intervalMs);
    logger.info('Campaign scheduler started');
  }

  public stopScheduler() {
    if (this.schedulerIntervalId) {
      clearInterval(this.schedulerIntervalId);
      this.schedulerIntervalId = null;
    }
  }

  public cancelCampaign(campaignId: string) {
    this.cancelledCampaigns.add(campaignId);
  }

  public isRunning(campaignId: string): boolean {
    return this.runningCampaigns.has(campaignId);
  }

  private async checkScheduledCampaigns() {
    const now = new Date();
    try {
      const scheduled = await prisma.campaign.findMany({
        where: {
          status: 'scheduled',
          scheduledAt: { lte: now },
        },
      });

      for (const c of scheduled) {
        logger.info({ campaignId: c.id, name: c.name }, 'Triggering scheduled campaign processing');
        this.processCampaign(c.id).catch((err: any) => {
          logger.error({ err, campaignId: c.id }, 'Scheduled campaign processing failed');
        });
      }
    } catch {
      // Ignore if DB is in-memory fallback
    }
  }

  public async processCampaign(campaignId: string): Promise<void> {
    if (this.runningCampaigns.has(campaignId)) {
      logger.warn({ campaignId }, 'Campaign process already active');
      return;
    }

    this.runningCampaigns.add(campaignId);
    this.cancelledCampaigns.delete(campaignId);

    try {
      const campaign = await this.campaignRepo.findById(campaignId);
      if (!campaign) {
        logger.error({ campaignId }, 'Campaign not found for worker execution');
        return;
      }

      if (campaign.status === 'cancelled' || campaign.status === 'completed') {
        return;
      }

      await this.campaignRepo.updateStatus(campaignId, 'sending', {
        startedAt: campaign.startedAt || new Date(),
      });

      const pendingRecipients = campaign.recipients.filter(
        (r: any) => r.status === 'pending' || r.status === 'sending'
      );

      const provider = getWhatsAppProvider();

      for (const item of pendingRecipients) {
        if (this.cancelledCampaigns.has(campaignId)) {
          logger.info({ campaignId }, 'Cancellation signal detected during recipient loop');
          await this.campaignRepo.cancelRemainingRecipients(campaignId);
          await this.campaignRepo.updateStatus(campaignId, 'cancelled');
          await this.campaignRepo.logApiEvent({
            campaignId,
            type: 'campaign_cancelled',
            status: 'cancelled',
            errorMessage: 'Campaign execution cancelled by user request',
          });
          return;
        }

        await this.campaignRepo.updateRecipientStatus(item.id, 'sending');

        let attempts = 0;
        let success = false;
        let providerResult: any = null;
        const maxAttempts = 3;

        while (attempts < maxAttempts && !success) {
          attempts++;
          providerResult = await provider.sendMessage({
            phone: item.recipient.phone,
            message: item.renderedMessage,
          });

          if (providerResult.success) {
            success = true;
          } else if (providerResult.httpStatus === 401 || providerResult.httpStatus === 403) {
            logger.error(
              { campaignId, error: providerResult.error },
              'Watobot Auth Error detected! Halting campaign execution.'
            );
            await this.campaignRepo.updateRecipientStatus(
              item.id,
              'failed',
              providerResult.error?.message || 'Authentication error with provider'
            );
            await this.campaignRepo.logApiEvent({
              campaignId,
              type: 'provider_auth_error',
              status: 'failed',
              responseCode: providerResult.httpStatus,
              errorMessage: 'Invalid Provider Credentials. Stopping campaign.',
            });
            await this.campaignRepo.updateStatus(campaignId, 'failed');
            return;
          } else if (providerResult.httpStatus === 429 && attempts < maxAttempts) {
            const backoffMs = attempts * 3000;
            logger.warn({ campaignId, attempts, backoffMs }, 'Rate limited (429). Retrying after delay.');
            await new Promise((resolve) => setTimeout(resolve, backoffMs));
          } else {
            break;
          }
        }

        await this.messageRepo.create({
          campaignRecipientId: item.id,
          phone: item.recipient.phone,
          message: item.renderedMessage,
          status: success ? 'sent' : 'failed',
          providerMessageId: providerResult?.providerMessageId,
          error: providerResult?.error ? `${providerResult.error.code}: ${providerResult.error.message}` : undefined,
        });

        if (success) {
          await this.campaignRepo.updateRecipientStatus(item.id, 'sent');
          try {
            await prisma.campaign.update({
              where: { id: campaignId },
              data: { sentCount: { increment: 1 } },
            });
          } catch {
            await this.campaignRepo.updateStatus(campaignId, 'sending', {
              sentCount: (campaign.sentCount || 0) + 1,
            });
          }
        } else {
          await this.campaignRepo.updateRecipientStatus(
            item.id,
            'failed',
            providerResult?.error?.message || 'Failed to dispatch via provider'
          );
          try {
            await prisma.campaign.update({
              where: { id: campaignId },
              data: { failedCount: { increment: 1 } },
            });
          } catch {
            await this.campaignRepo.updateStatus(campaignId, 'sending', {
              failedCount: (campaign.failedCount || 0) + 1,
            });
          }
        }

        if (env.MESSAGE_DELAY_MS > 0) {
          await new Promise((resolve) => setTimeout(resolve, env.MESSAGE_DELAY_MS));
        }
      }

      const updatedCampaign = await this.campaignRepo.findById(campaignId);
      if (updatedCampaign) {
        const remainingPending = updatedCampaign.recipients.filter((r: any) => r.status === 'pending' || r.status === 'sending').length;
        if (remainingPending === 0) {
          const sentRecs = updatedCampaign.recipients.filter((r: any) => r.status === 'sent').length;
          const failedRecs = updatedCampaign.recipients.filter((r: any) => r.status === 'failed').length;
          const finalStatus = sentRecs === 0 && failedRecs > 0 ? 'failed' : 'completed';

          await this.campaignRepo.updateStatus(campaignId, finalStatus, {
            sentCount: sentRecs,
            failedCount: failedRecs,
            completedAt: new Date(),
          });
          await this.campaignRepo.logApiEvent({
            campaignId,
            type: 'campaign_completed',
            status: finalStatus,
          });
        }
      }
    } finally {
      this.runningCampaigns.delete(campaignId);
      this.cancelledCampaigns.delete(campaignId);
    }
  }

  public async retryFailedRecipients(campaignId: string): Promise<{ retriedCount: number }> {
    const campaign = await this.campaignRepo.findById(campaignId);
    if (!campaign) {
      throw new Error('Campaign not found');
    }

    const failedRecipients = campaign.recipients.filter(
      (r: any) => r.status === 'failed' && r.retryCount < env.MAX_RETRIES
    );

    if (failedRecipients.length === 0) {
      return { retriedCount: 0 };
    }

    for (const item of failedRecipients) {
      await this.campaignRepo.updateRecipientStatus(item.id, 'pending', null, true);
    }

    this.processCampaign(campaignId).catch((err: any) => {
      logger.error({ err, campaignId }, 'Error retrying failed campaign recipients');
    });

    return { retriedCount: failedRecipients.length };
  }
}
