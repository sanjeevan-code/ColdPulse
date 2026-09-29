import { z } from 'zod';

export const previewMessageSchema = z.object({
  template: z.string().min(1, 'Template is required'),
  recipientIds: z.array(z.string()).min(1, 'At least one recipient ID is required'),
  fallbackValues: z.record(z.string()).optional(),
  recipientOverrides: z.record(z.record(z.string())).optional(),
});

export const testMessageSchema = z.object({
  phone: z.string().min(1, 'Phone number is required'),
  message: z.string().min(1, 'Test message content is required'),
});
