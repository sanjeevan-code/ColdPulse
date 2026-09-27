import { env } from '../../config/env.js';
import { WhatsAppProvider } from './provider.interface.js';
import { WatobotProvider } from './watobot.client.js';
import { MockWhatsAppProvider } from './mock.provider.js';

export * from './provider.interface.js';
export * from './watobot.types.js';
export * from './watobot.errors.js';
export * from './watobot.client.js';
export * from './mock.provider.js';

export function getWhatsAppProvider(): WhatsAppProvider {
  const isMock = process.env.MOCK_WATOBOT !== undefined
    ? (process.env.MOCK_WATOBOT === 'true' || process.env.MOCK_WATOBOT === '1')
    : env.MOCK_WATOBOT;

  if (isMock) {
    return new MockWhatsAppProvider();
  }

  return new WatobotProvider({
    baseUrl: (process.env.WATOBOT_API_BASE_URL || env.WATOBOT_API_BASE_URL || 'https://api.watobot.xyz').replace(/\/$/, ''),
    apiKey: process.env.WATOBOT_API_KEY || env.WATOBOT_API_KEY || '',
    timeoutMs: env.WATOBOT_TIMEOUT_MS || 15000,
  });
}
