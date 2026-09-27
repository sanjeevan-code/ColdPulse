import { describe, it, expect, beforeEach } from 'vitest';
import { CampaignService } from '../services/campaign.service.js';
import { RecipientService } from '../services/recipient.service.js';

describe('Campaign Service & Lifecycle', () => {
  let campaignService: CampaignService;
  let recipientService: RecipientService;
  let recipientId: string;

  beforeEach(async () => {
    recipientService = new RecipientService();
    campaignService = new CampaignService();

    const imported = await recipientService.confirmImport([
      {
        rowIndex: 1,
        raw: {},
        name: 'Test Recipient',
        phone: '+919876543210',
        normalizedPhone: '+919876543210',
        customData: { course: 'Node.js Fastify' },
        valid: true,
        errors: [],
      },
    ]);
    recipientId = imported.recipients[0].id;
  });

  it('should create campaign in draft status', async () => {
    const campaign = await campaignService.createCampaign({
      name: 'September Campaign',
      template: 'Hello {{name}}, course: {{course}}',
      recipientIds: [recipientId],
    });

    expect(campaign.id).toBeDefined();
    expect(campaign.status).toBe('draft');
    expect(campaign.totalRecipients).toBe(1);
    expect(campaign.validRecipients).toBe(1);
  });

  it('should generate campaign preview report', async () => {
    const campaign = await campaignService.createCampaign({
      name: 'Preview Campaign',
      template: 'Hi {{name}}',
      recipientIds: [recipientId],
    });

    const preview = await campaignService.getCampaignPreview(campaign.id);
    expect(preview.totalRecipients).toBe(1);
    expect(preview.validRecipients).toBe(1);
    expect(preview.renderedMessages[0].renderedMessage).toBe('Hi Test Recipient');
  });

  it('should cancel active campaign execution', async () => {
    const campaign = await campaignService.createCampaign({
      name: 'Cancel Test Campaign',
      template: 'Hi {{name}}',
      recipientIds: [recipientId],
    });

    const cancelRes = await campaignService.cancelCampaign(campaign.id);
    expect(cancelRes.success).toBe(true);

    const details = await campaignService.getCampaignDetails(campaign.id);
    expect(details.status).toBe('cancelled');
  });
});
