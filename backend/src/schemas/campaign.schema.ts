import { z } from 'zod';

export const createCampaignSchema = z.object({
  name: z.string().min(1, 'Campaign name is required'),
  template: z.string().min(1, 'Template text is required'),
  recipientIds: z.array(z.string()).min(1, 'At least one recipient must be selected'),
  scheduledAt: z.string().datetime({ offset: true }).optional().nullable().or(z.string().optional().nullable()),
  fallbackValues: z.record(z.string()).optional(),
  recipientOverrides: z.record(z.record(z.string())).optional(),
});

export const campaignQuerySchema = z.object({
  page: z.coerce.number().optional().default(1),
  limit: z.coerce.number().optional().default(20),
  search: z.string().optional(),
  status: z.string().optional(),
});
