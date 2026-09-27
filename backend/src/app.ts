import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import multipart from '@fastify/multipart';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';

import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { healthRoutes } from './routes/health.routes.js';
import { recipientsRoutes } from './routes/recipients.routes.js';
import { templateRoutes } from './routes/template.routes.js';
import { campaignRoutes } from './routes/campaign.routes.js';
import { messageRoutes } from './routes/message.routes.js';
import { settingsRoutes } from './routes/settings.routes.js';

export function buildApp() {
  const app = Fastify({
    loggerInstance: logger,
    disableRequestLogging: false,
  });

  // Security headers with Helmet
  app.register(helmet, {
    contentSecurityPolicy: env.NODE_ENV === 'production',
  });

  // CORS configuration
  app.register(cors, {
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);

      if (env.NODE_ENV === 'development') {
        return cb(null, true);
      }

      if (origin === env.FRONTEND_URL) {
        return cb(null, true);
      }

      return cb(new Error('CORS policy violation'), false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  // Rate Limiting
  app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  // Multipart CSV Upload limits
  app.register(multipart, {
    limits: {
      fileSize: env.MAX_CSV_SIZE_MB * 1024 * 1024,
      files: 1,
    },
  });

  // OpenAPI / Swagger Documentation
  app.register(swagger, {
    openapi: {
      info: {
        title: 'ColdPulse Backend API',
        description: 'WhatsApp Campaign Management Engine API Documentation',
        version: '1.0.0',
      },
      tags: [
        { name: 'Health', description: 'System and Provider health checks' },
        { name: 'Recipients', description: 'CSV import and recipient management' },
        { name: 'Template', description: 'Message template parsing and dynamic variables' },
        { name: 'Campaigns', description: 'Campaign lifecycle management and worker dispatch' },
        { name: 'Messages', description: 'Message preview, test sending, and execution audit log' },
        { name: 'Settings', description: 'Backend configuration status' },
      ],
    },
  });

  app.register(swaggerUi, {
    routePrefix: '/documentation',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
    },
  });

  // Global Error Handler
  app.setErrorHandler((error: any, _request, reply) => {
    logger.error({ err: error }, 'Unhandled application error');

    const statusCode = error.statusCode || 500;
    const message = error.message || 'Internal Server Error';

    reply.status(statusCode).send({
      success: false,
      error: {
        code: error.code || 'INTERNAL_SERVER_ERROR',
        message: message,
        details: error.details || undefined,
      },
    });
  });

  // Register API Routes
  app.register(healthRoutes);
  app.register(recipientsRoutes);
  app.register(templateRoutes);
  app.register(campaignRoutes);
  app.register(messageRoutes);
  app.register(settingsRoutes);

  return app;
}
