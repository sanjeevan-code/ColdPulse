import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  FRONTEND_URL: z.string().default('http://localhost:5173'),

  WATOBOT_API_BASE_URL: z.string().default('https://api.watobot.xyz'),
  WATOBOT_API_KEY: z.string().default(''),
  WATOBOT_TIMEOUT_MS: z.coerce.number().default(5000),
  MOCK_WATOBOT: z
    .preprocess((val) => {
      if (typeof val === 'boolean') return val;
      if (typeof val === 'string') return val.toLowerCase() === 'true' || val === '1';
      return false;
    }, z.boolean())
    .default(false),

  DATABASE_URL: z.string().default('file:./dev.db'),

  MESSAGE_DELAY_MS: z.coerce.number().default(5000),
  MAX_RETRIES: z.coerce.number().default(3),

  MAX_CSV_SIZE_MB: z.coerce.number().default(10),
  MAX_CSV_ROWS: z.coerce.number().default(5000),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error('❌ Invalid environment configuration:', _env.error.format());
  throw new Error('Invalid environment variables');
}

export const env = _env.data;
