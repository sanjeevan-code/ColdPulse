import { FastifyRequest, FastifyReply } from 'fastify';
import { MessageService } from '../services/message.service.js';
import { TemplateService } from '../services/template.service.js';
import { RecipientService } from '../services/recipient.service.js';
import { previewMessageSchema, testMessageSchema } from '../schemas/message.schema.js';

const messageService = new MessageService();
const templateService = new TemplateService();
const recipientService = new RecipientService();

export class MessageController {
  public static async previewMessage(req: FastifyRequest, reply: FastifyReply) {
    const parseResult = previewMessageSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid message preview payload',
          details: parseResult.error.format(),
        },
      });
    }

    const { template, recipientIds, fallbackValues, recipientOverrides } = parseResult.data;
    const recipients = await recipientService.getRecipientsByIds(recipientIds);

    const previews = templateService.previewForRecipients(template, recipients as any, fallbackValues, recipientOverrides);

    return reply.send({
      success: true,
      data: previews,
    });
  }

  public static async testMessage(req: FastifyRequest, reply: FastifyReply) {
    const parseResult = testMessageSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid test message payload',
          details: parseResult.error.format(),
        },
      });
    }

    const { phone, message } = parseResult.data;
    const result = await messageService.sendTestMessage(phone, message);

    return reply.status(result.success ? 200 : 400).send(result);
  }

  public static async getCampaignMessages(req: FastifyRequest, reply: FastifyReply) {
    const { id } = req.params as { id: string };
    const messages = await messageService.getCampaignMessages(id);
    return reply.send({
      success: true,
      data: messages,
    });
  }
}
