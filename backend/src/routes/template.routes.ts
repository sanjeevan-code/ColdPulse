import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { extractTemplateVariables } from '../utils/template.js';

export async function templateRoutes(fastify: FastifyInstance) {
  fastify.post(
    '/api/template/extract-variables',
    {
      schema: {
        description: 'Extract dynamic placeholder variables from template string',
        tags: ['Template'],
      },
    },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { template } = (req.body as { template?: string }) || {};
      const variables = extractTemplateVariables(template || '');
      return reply.send({
        success: true,
        data: {
          variables,
        },
      });
    }
  );
}
