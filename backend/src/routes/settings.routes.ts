import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { env } from '../config/env.js';
import fs from 'fs';
import path from 'path';

function updateDotEnv(updates: Record<string, string | boolean | number>) {
  try {
    const envPath = path.resolve(process.cwd(), '.env');
    if (!fs.existsSync(envPath)) return;
    let content = fs.readFileSync(envPath, 'utf8');

    for (const [key, val] of Object.entries(updates)) {
      const regex = new RegExp(`^${key}=.*$`, 'm');
      const valStr = String(val);
      if (regex.test(content)) {
        content = content.replace(regex, `${key}=${valStr}`);
      } else {
        content += `\n${key}=${valStr}`;
      }
    }

    fs.writeFileSync(envPath, content, 'utf8');
  } catch (err) {
    console.error('Failed to write to .env file:', err);
  }
}

export async function settingsRoutes(fastify: FastifyInstance) {
  fastify.get(
    '/api/settings',
    {
      schema: {
        description: 'Get system configuration settings',
        tags: ['Settings'],
      },
    },
    async (_req: FastifyRequest, reply: FastifyReply) => {
      const hasKey = Boolean(env.WATOBOT_API_KEY && env.WATOBOT_API_KEY.trim() !== '' && env.WATOBOT_API_KEY !== 'your_watobot_api_key_here');
      return reply.send({
        success: true,
        data: {
          mockWatobot: env.MOCK_WATOBOT,
          messageDelayMs: env.MESSAGE_DELAY_MS,
          maxRetries: env.MAX_RETRIES,
          maxCsvSizeMb: env.MAX_CSV_SIZE_MB,
          maxCsvRows: env.MAX_CSV_ROWS,
          watobotBaseUrl: env.WATOBOT_API_BASE_URL,
          frontendUrl: env.FRONTEND_URL,
          watobotConfigured: hasKey,
          maskedApiKey: hasKey
            ? env.WATOBOT_API_KEY.slice(0, 4) + '••••••••' + env.WATOBOT_API_KEY.slice(-4)
            : 'Not configured',
        },
      });
    }
  );

  fastify.put(
    '/api/settings',
    {
      schema: {
        description: 'Update system configuration settings (API key, mode, delay)',
        tags: ['Settings'],
      },
    },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const body = (req.body || {}) as {
        watobotApiKey?: string;
        watobotBaseUrl?: string;
        mockWatobot?: boolean;
        messageDelayMs?: number;
      };

      const dotEnvUpdates: Record<string, string | boolean | number> = {};

      if (typeof body.watobotApiKey === 'string') {
        const trimmed = body.watobotApiKey.trim();
        (env as any).WATOBOT_API_KEY = trimmed;
        process.env.WATOBOT_API_KEY = trimmed;
        dotEnvUpdates.WATOBOT_API_KEY = trimmed;
      }

      if (typeof body.watobotBaseUrl === 'string' && body.watobotBaseUrl.trim() !== '') {
        const trimmedUrl = body.watobotBaseUrl.trim();
        (env as any).WATOBOT_API_BASE_URL = trimmedUrl;
        process.env.WATOBOT_API_BASE_URL = trimmedUrl;
        dotEnvUpdates.WATOBOT_API_BASE_URL = trimmedUrl;
      }

      if (typeof body.mockWatobot === 'boolean') {
        (env as any).MOCK_WATOBOT = body.mockWatobot;
        process.env.MOCK_WATOBOT = String(body.mockWatobot);
        dotEnvUpdates.MOCK_WATOBOT = body.mockWatobot;
      }

      if (typeof body.messageDelayMs === 'number' && body.messageDelayMs >= 100) {
        (env as any).MESSAGE_DELAY_MS = body.messageDelayMs;
        dotEnvUpdates.MESSAGE_DELAY_MS = body.messageDelayMs;
      }

      if (Object.keys(dotEnvUpdates).length > 0) {
        updateDotEnv(dotEnvUpdates);
      }

      const hasKey = Boolean(env.WATOBOT_API_KEY && env.WATOBOT_API_KEY.trim() !== '' && env.WATOBOT_API_KEY !== 'your_watobot_api_key_here');

      return reply.send({
        success: true,
        data: {
          mockWatobot: env.MOCK_WATOBOT,
          messageDelayMs: env.MESSAGE_DELAY_MS,
          maxRetries: env.MAX_RETRIES,
          maxCsvSizeMb: env.MAX_CSV_SIZE_MB,
          maxCsvRows: env.MAX_CSV_ROWS,
          watobotBaseUrl: env.WATOBOT_API_BASE_URL,
          frontendUrl: env.FRONTEND_URL,
          watobotConfigured: hasKey,
          maskedApiKey: hasKey
            ? env.WATOBOT_API_KEY.slice(0, 4) + '••••••••' + env.WATOBOT_API_KEY.slice(-4)
            : 'Not configured',
        },
      });
    }
  );
}
