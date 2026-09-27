import { FastifyInstance } from 'fastify';
import { CampaignController } from '../controllers/campaign.controller.js';

export async function campaignRoutes(fastify: FastifyInstance) {
  fastify.post(
    '/api/campaigns',
    {
      schema: {
        description: 'Create a new campaign (draft or scheduled)',
        tags: ['Campaigns'],
      },
    },
    CampaignController.createCampaign
  );

  fastify.get(
    '/api/campaigns',
    {
      schema: {
        description: 'Get campaign history with pagination and search',
        tags: ['Campaigns'],
      },
    },
    CampaignController.getCampaignHistory
  );

  fastify.get(
    '/api/campaigns/:id',
    {
      schema: {
        description: 'Get campaign details and real-time status',
        tags: ['Campaigns'],
      },
    },
    CampaignController.getCampaignById
  );

  fastify.get(
    '/api/campaigns/:id/preview',
    {
      schema: {
        description: 'Get rendered message previews and validation report for campaign',
        tags: ['Campaigns'],
      },
    },
    CampaignController.getCampaignPreview
  );

  fastify.post(
    '/api/campaigns/:id/start',
    {
      schema: {
        description: 'Start sending campaign messages via worker',
        tags: ['Campaigns'],
      },
    },
    CampaignController.startCampaign
  );

  fastify.post(
    '/api/campaigns/:id/cancel',
    {
      schema: {
        description: 'Cancel an active campaign execution',
        tags: ['Campaigns'],
      },
    },
    CampaignController.cancelCampaign
  );

  fastify.post(
    '/api/campaigns/:id/retry-failed',
    {
      schema: {
        description: 'Retry sending failed messages in a campaign (max 3 retries)',
        tags: ['Campaigns'],
      },
    },
    CampaignController.retryFailedMessages
  );

  fastify.delete(
    '/api/campaigns/:id',
    {
      schema: {
        description: 'Delete campaign record from history',
        tags: ['Campaigns'],
      },
    },
    CampaignController.deleteCampaign
  );
}
