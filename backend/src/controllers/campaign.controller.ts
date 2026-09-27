import { FastifyRequest, FastifyReply } from 'fastify';
import { CampaignService } from '../services/campaign.service.js';
import { createCampaignSchema, campaignQuerySchema } from '../schemas/campaign.schema.js';

const campaignService = new CampaignService();

export class CampaignController {
  public static async createCampaign(req: FastifyRequest, reply: FastifyReply) {
    const parseResult = createCampaignSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid campaign request parameters',
          details: parseResult.error.format(),
        },
      });
    }

    try {
      const campaign = await campaignService.createCampaign(parseResult.data);
      return reply.status(201).send({
        success: true,
        data: campaign,
      });
    } catch (err: any) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'CAMPAIGN_CREATE_FAILED',
          message: err.message || 'Could not create campaign',
        },
      });
    }
  }

  public static async getCampaignHistory(req: FastifyRequest, reply: FastifyReply) {
    const query = campaignQuerySchema.parse(req.query || {});
    const result = await campaignService.getCampaignHistory(query);
    return reply.send({
      success: true,
      data: result,
    });
  }

  public static async getCampaignById(req: FastifyRequest, reply: FastifyReply) {
    const { id } = req.params as { id: string };
    try {
      const campaign = await campaignService.getCampaignDetails(id);
      return reply.send({
        success: true,
        data: campaign,
      });
    } catch (err: any) {
      return reply.status(404).send({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: err.message || 'Campaign not found',
        },
      });
    }
  }

  public static async getCampaignPreview(req: FastifyRequest, reply: FastifyReply) {
    const { id } = req.params as { id: string };
    try {
      const preview = await campaignService.getCampaignPreview(id);
      return reply.send({
        success: true,
        data: preview,
      });
    } catch (err: any) {
      return reply.status(404).send({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: err.message || 'Campaign not found',
        },
      });
    }
  }

  public static async startCampaign(req: FastifyRequest, reply: FastifyReply) {
    const { id } = req.params as { id: string };
    try {
      const result = await campaignService.startCampaign(id);
      return reply.send({
        success: true,
        data: result,
      });
    } catch (err: any) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'CAMPAIGN_START_FAILED',
          message: err.message || 'Unable to start campaign',
        },
      });
    }
  }

  public static async cancelCampaign(req: FastifyRequest, reply: FastifyReply) {
    const { id } = req.params as { id: string };
    try {
      const result = await campaignService.cancelCampaign(id);
      return reply.send({
        success: true,
        data: result,
      });
    } catch (err: any) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'CAMPAIGN_CANCEL_FAILED',
          message: err.message || 'Unable to cancel campaign',
        },
      });
    }
  }

  public static async retryFailedMessages(req: FastifyRequest, reply: FastifyReply) {
    const { id } = req.params as { id: string };
    try {
      const result = await campaignService.retryFailedMessages(id);
      return reply.send({
        success: true,
        data: result,
      });
    } catch (err: any) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'CAMPAIGN_RETRY_FAILED',
          message: err.message || 'Unable to retry failed messages',
        },
      });
    }
  }

  public static async deleteCampaign(req: FastifyRequest, reply: FastifyReply) {
    const { id } = req.params as { id: string };
    try {
      await campaignService.deleteCampaign(id);
      return reply.send({
        success: true,
        message: 'Campaign deleted successfully',
      });
    } catch (err: any) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'CAMPAIGN_DELETE_FAILED',
          message: err.message || 'Unable to delete campaign',
        },
      });
    }
  }
}
