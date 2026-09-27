import { buildApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { CampaignWorker } from './jobs/campaign.worker.js';

const app = buildApp();
const worker = new CampaignWorker();

async function startServer() {
  try {
    const address = await app.listen({
      port: env.PORT,
      host: '0.0.0.0',
    });

    // Start background campaign scheduler
    worker.startScheduler(15000);

    logger.info(`🚀 ColdPulse Backend running at ${address}`);
    logger.info(`📚 Swagger Documentation available at ${address}/documentation`);
    logger.info(`🤖 WhatsApp Provider Mode: ${env.MOCK_WATOBOT ? 'MOCK MODE' : 'PRODUCTION (Watobot API)'}`);
  } catch (err) {
    logger.error({ err }, 'Failed to start server');
    process.exit(1);
  }
}

// Graceful shutdown
const shutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  worker.stopScheduler();
  await app.close();
  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
