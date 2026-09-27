import { WhatsAppProvider, SendMessageInput, SendMessageResult } from './provider.interface.js';
import { logger } from '../../utils/logger.js';

export class MockWhatsAppProvider implements WhatsAppProvider {
  public async checkStatus(): Promise<{ isConfigured: boolean; message: string }> {
    return {
      isConfigured: true,
      message: 'Mock WhatsApp provider active (MOCK_WATOBOT=true)',
    };
  }

  public async sendMessage(input: SendMessageInput): Promise<SendMessageResult> {
    logger.info({ phone: input.phone }, '[MOCK PROVIDER] Simulating WhatsApp message dispatch');

    // Simulate small latency (50ms)
    await new Promise((resolve) => setTimeout(resolve, 50));

    // Support trigger for testing simulated failure
    if (input.phone.includes('0000000000') || input.message.includes('[TEST_FAIL]')) {
      return {
        success: false,
        status: 'failed',
        error: {
          code: 'SIMULATED_PROVIDER_ERROR',
          message: 'Simulated recipient failure for test phone number',
        },
        httpStatus: 400,
      };
    }

    const mockId = `mock-msg-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    return {
      success: true,
      status: 'sent',
      providerMessageId: mockId,
      httpStatus: 200,
    };
  }
}
