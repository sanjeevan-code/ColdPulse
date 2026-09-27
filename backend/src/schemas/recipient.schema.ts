import { z } from 'zod';

export const recipientRowSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  phone: z.string().min(1, 'Phone number is required'),
  email: z.string().optional(),
  customData: z.record(z.any()).optional(),
  valid: z.boolean().default(true),
  normalizedPhone: z.string().optional(),
});

export const confirmImportSchema = z.object({
  rows: z.array(recipientRowSchema).min(1, 'At least one recipient row is required'),
});

export const recipientQuerySchema = z.object({
  page: z.coerce.number().optional().default(1),
  limit: z.coerce.number().optional().default(20),
  search: z.string().optional(),
  status: z.string().optional(),
});
