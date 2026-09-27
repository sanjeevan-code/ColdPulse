import { FastifyInstance } from 'fastify';
import { getWhatsAppProvider } from '../services/watobot/index.js';
import { env } from '../config/env.js';

export async function healthRoutes(fastify: FastifyInstance) {
  fastify.get(
    '/health',
    {
      schema: {
        description: 'Health check endpoint',
        tags: ['Health'],
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string' },
              service: { type: 'string' },
              timestamp: { type: 'string' },
            },
          },
        },
      },
    },
    async (_req, reply) => {
      return reply.send({
        status: 'ok',
        service: 'coldpulse-backend',
        timestamp: new Date().toISOString(),
      });
    }
  );

  fastify.get(
    '/health/provider',
    {
      schema: {
        description: 'Check WhatsApp provider configuration readiness',
        tags: ['Health'],
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string' },
              provider: {
                type: 'object',
                properties: {
                  isConfigured: { type: 'boolean' },
                  mockMode: { type: 'boolean' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
    async (_req, reply) => {
      const provider = getWhatsAppProvider();
      const statusInfo = await provider.checkStatus();

      return reply.send({
        status: statusInfo.isConfigured ? 'ok' : 'degraded',
        provider: {
          isConfigured: statusInfo.isConfigured,
          mockMode: env.MOCK_WATOBOT,
          message: statusInfo.message,
        },
      });
    }
  );
}
