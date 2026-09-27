import { FastifyInstance } from 'fastify';
import { MessageController } from '../controllers/message.controller.js';

export async function messageRoutes(fastify: FastifyInstance) {
  fastify.post(
    '/api/messages/preview',
    {
      schema: {
        description: 'Preview rendered messages without sending',
        tags: ['Messages'],
      },
    },
    MessageController.previewMessage
  );

  fastify.post(
    '/api/messages/test',
    {
      schema: {
        description: 'Send a single test message via WhatsApp provider',
        tags: ['Messages'],
      },
    },
    MessageController.testMessage
  );

  fastify.get(
    '/api/campaigns/:id/messages',
    {
      schema: {
        description: 'Get list of sent and failed messages for a specific campaign',
        tags: ['Messages'],
      },
    },
    MessageController.getCampaignMessages
  );
}
