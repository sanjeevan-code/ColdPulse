import { FastifyInstance } from 'fastify';
import { RecipientsController } from '../controllers/recipients.controller.js';

export async function recipientsRoutes(fastify: FastifyInstance) {
  fastify.post(
    '/api/recipients/import',
    {
      schema: {
        description: 'Upload CSV file containing recipients',
        tags: ['Recipients'],
      },
    },
    RecipientsController.importCsv
  );

  fastify.post(
    '/api/recipients/confirm-import',
    {
      schema: {
        description: 'Confirm and save validated recipients from CSV preview',
        tags: ['Recipients'],
      },
    },
    RecipientsController.confirmImport
  );

  fastify.get(
    '/api/recipients',
    {
      schema: {
        description: 'List saved recipients with pagination and search',
        tags: ['Recipients'],
      },
    },
    RecipientsController.getRecipients
  );

  fastify.delete(
    '/api/recipients/:id',
    {
      schema: {
        description: 'Delete a single recipient by ID',
        tags: ['Recipients'],
      },
    },
    RecipientsController.deleteRecipient
  );

  fastify.delete(
    '/api/recipients',
    {
      schema: {
        description: 'Delete multiple recipients by array of IDs',
        tags: ['Recipients'],
      },
    },
    RecipientsController.deleteBatch
  );
}
