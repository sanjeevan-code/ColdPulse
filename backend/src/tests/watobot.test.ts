import { describe, it, expect, vi } from 'vitest';
import { MockWhatsAppProvider } from '../services/watobot/mock.provider.js';
import { WatobotProvider } from '../services/watobot/watobot.client.js';

describe('Watobot / WhatsApp Provider Abstraction', () => {
  const mockProvider = new MockWhatsAppProvider();

  it('should return mock success response for normal phone number', async () => {
    const res = await mockProvider.sendMessage({
      phone: '+919876543210',
      message: 'Watoflow test message',
    });

    expect(res.success).toBe(true);
    expect(res.status).toBe('sent');
    expect(res.providerMessageId).toContain('mock-msg');
  });

  it('should return normalized error response for simulated test failure number', async () => {
    const res = await mockProvider.sendMessage({
      phone: '+910000000000',
      message: 'Test message',
    });

    expect(res.success).toBe(false);
    expect(res.status).toBe('failed');
    expect(res.error?.code).toBe('SIMULATED_PROVIDER_ERROR');
  });

  describe('WatobotProvider Client', () => {
    it('should format payload and send x-api-key header to /api/message', async () => {
      const realProvider = new WatobotProvider({
        baseUrl: 'https://api.watobot.xyz',
        apiKey: 'test-api-key',
        timeoutMs: 5000,
      });

      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url: any, init: any) => {
        if (url.endsWith('/api/whatsapp/status')) {
          return new Response(JSON.stringify({ loggedIn: true }), { status: 200 });
        }
        if (url.endsWith('/api/message')) {
          expect(init.headers['x-api-key']).toBe('test-api-key');
          expect(init.headers['Authorization']).toBeUndefined(); // Must NOT send Bearer header for API key
          const payload = JSON.parse(init.body);
          expect(payload.to).toBe('919876543210');
          expect(payload.message).toBe('Hello from test');
          return new Response(JSON.stringify({ success: true, id: 'msg-123' }), { status: 200 });
        }
        return new Response('Not Found', { status: 404 });
      });

      const statusRes = await realProvider.checkStatus();
      expect(statusRes.isConfigured).toBe(true);
      expect(statusRes.message).toContain('active');

      const sendRes = await realProvider.sendMessage({
        phone: '+919876543210',
        message: 'Hello from test',
      });

      expect(sendRes.success).toBe(true);
      expect(sendRes.status).toBe('sent');
      expect(sendRes.providerMessageId).toBe('msg-123');

      fetchSpy.mockRestore();
    });
  });
});
