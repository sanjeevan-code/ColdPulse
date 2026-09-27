import { FastifyRequest, FastifyReply } from 'fastify';
import { RecipientService } from '../services/recipient.service.js';
import { confirmImportSchema, recipientQuerySchema } from '../schemas/recipient.schema.js';

const recipientService = new RecipientService();

export class RecipientsController {
  public static async importCsv(req: FastifyRequest, reply: FastifyReply) {
    const data = await req.file();
    if (!data) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'No CSV file uploaded',
        },
      });
    }

    const buffer = await data.toBuffer();
    try {
      const preview = recipientService.parseCsvPreview(buffer);
      return reply.send({
        success: true,
        data: preview,
      });
    } catch (err: any) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'CSV_PARSE_ERROR',
          message: err.message || 'Failed to parse uploaded CSV',
        },
      });
    }
  }

  public static async confirmImport(req: FastifyRequest, reply: FastifyReply) {
    const parseResult = confirmImportSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid import payload structure',
          details: parseResult.error.format(),
        },
      });
    }

    const result = await recipientService.confirmImport(parseResult.data.rows as any);
    return reply.status(201).send({
      success: true,
      data: result,
    });
  }

  public static async getRecipients(req: FastifyRequest, reply: FastifyReply) {
    const query = recipientQuerySchema.parse(req.query || {});
    const result = await recipientService.getRecipients(query);
    return reply.send({
      success: true,
      data: result,
    });
  }

  public static async deleteRecipient(req: FastifyRequest, reply: FastifyReply) {
    const { id } = req.params as { id: string };
    await recipientService.deleteRecipient(id);
    return reply.send({
      success: true,
      message: 'Recipient deleted',
    });
  }

  public static async deleteBatch(req: FastifyRequest, reply: FastifyReply) {
    const { ids } = (req.body as { ids?: string[] }) || {};
    if (!ids || !Array.isArray(ids)) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Array of recipient IDs is required',
        },
      });
    }
    const result = await recipientService.deleteRecipients(ids);
    return reply.send({
      success: true,
      data: result,
    });
  }
}
