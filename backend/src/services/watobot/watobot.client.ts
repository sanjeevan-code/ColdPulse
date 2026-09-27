import { WhatsAppProvider, SendMessageInput, SendMessageResult } from './provider.interface.js';
import { WatobotConfig, WatobotSendMessageResponse } from './watobot.types.js';
import { WatobotApiError } from './watobot.errors.js';
import { logger } from '../../utils/logger.js';

export class WatobotProvider implements WhatsAppProvider {
  private baseUrl: string;
  private apiKey: string;
  private timeoutMs: number;

  constructor(config: WatobotConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.apiKey = config.apiKey;
    this.timeoutMs = config.timeoutMs;
  }

  public async checkStatus(): Promise<{ isConfigured: boolean; message: string }> {
    if (!this.apiKey || this.apiKey.trim() === '' || this.apiKey === 'your_watobot_api_key_here') {
      return {
        isConfigured: false,
        message: 'WATOBOT_API_KEY is not configured in environment',
      };
    }
    if (!this.baseUrl) {
      return {
        isConfigured: false,
        message: 'WATOBOT_API_BASE_URL is not configured',
      };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      // Ping Watobot's whatsapp status endpoint using x-api-key
      const response = await fetch(`${this.baseUrl}/api/whatsapp/status`, {
        method: 'GET',
        headers: {
          'x-api-key': this.apiKey,
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      logger.info({ url: `${this.baseUrl}/api/whatsapp/status`, apiKeyPrefix: this.apiKey.slice(0, 6), status: response.status }, 'Watobot checkStatus response');

      if (response.status === 401 || response.status === 403) {
        return {
          isConfigured: false,
          message: 'Invalid Watobot API Key (Authentication failed)',
        };
      }

      if (response.ok) {
        const body = (await response.json().catch(() => ({}))) as WatobotSendMessageResponse;
        if (body.loggedIn === false) {
          return {
            isConfigured: true,
            message: 'Watobot API connected, but WhatsApp device is not linked yet in Watobot dashboard',
          };
        }
        return {
          isConfigured: true,
          message: 'Watobot API connected and WhatsApp session is active',
        };
      }

      return {
        isConfigured: true,
        message: `Watobot API reachable (HTTP ${response.status})`,
      };
    } catch (err: any) {
      logger.warn({ err: err.message }, 'Failed to reach Watobot API live status check');
      return {
        isConfigured: true,
        message: 'Watobot API configured (live status check pending/unreachable)',
      };
    }
  }

  public async sendMessage(input: SendMessageInput): Promise<SendMessageResult> {
    if (!this.apiKey || this.apiKey.trim() === '' || this.apiKey === 'your_watobot_api_key_here') {
      return {
        success: false,
        status: 'failed',
        error: {
          code: 'UNCONFIGURED_PROVIDER',
          message: 'Watobot API Key is missing or placeholder. Please enter your valid Watobot API Key in Settings.',
        },
      };
    }

    // Determine target endpoint candidates (mudbot standard is /api/message)
    const endpointsToTry: string[] = [];
    if (this.baseUrl.includes('/api/message') || this.baseUrl.includes('/send')) {
      endpointsToTry.push(this.baseUrl);
    } else {
      endpointsToTry.push(`${this.baseUrl}/api/message`);
      endpointsToTry.push(`${this.baseUrl}/api/v1/send-message`);
      endpointsToTry.push(`${this.baseUrl}/api/send-message`);
      endpointsToTry.push(`${this.baseUrl}/api/send`);
    }

    const cleanPhone = input.phone.replace(/[^0-9+]/g, '');
    const cleanPhoneDigits = cleanPhone.replace(/^\+/, '');
    const targetRecipient = input.phone.endsWith('@g.us') ? input.phone : cleanPhoneDigits;

    // Payload formatted to match mudbot API specifications
    const payload = {
      to: targetRecipient,
      message: input.message,
      media: input.mediaUrl || undefined,
    };

    let lastError: any = null;

    for (const sendEndpoint of endpointsToTry) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        logger.info({ endpoint: sendEndpoint, recipient: targetRecipient }, 'Dispatching message to Watobot API');

        // Note: Do NOT send Authorization: Bearer <API_KEY> because mudbot treats Bearer headers
        // exclusively as user session JWTs. API keys MUST be passed via x-api-key header.
        const response = await fetch(sendEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey,
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        const status = response.status;
        let bodyText = '';
        try {
          bodyText = await response.text();
        } catch {
          bodyText = '';
        }

        let parsedBody: WatobotSendMessageResponse = {};
        if (bodyText) {
          try {
            parsedBody = JSON.parse(bodyText);
          } catch {
            parsedBody = { message: bodyText };
          }
        }

        if (!response.ok) {
          // If 404, try next endpoint candidate if available
          if (status === 404 && endpointsToTry.indexOf(sendEndpoint) < endpointsToTry.length - 1) {
            lastError = new WatobotApiError(`Endpoint ${sendEndpoint} not found (404)`, status, 'ENDPOINT_NOT_FOUND', parsedBody);
            continue;
          }

          let errorCode = 'PROVIDER_ERROR';
          if (status === 401 || status === 403) errorCode = 'AUTH_ERROR';
          if (status === 409) errorCode = 'WHATSAPP_NOT_CONNECTED';
          if (status === 429) errorCode = 'RATE_LIMIT_EXCEEDED';
          if (status === 400) errorCode = 'INVALID_REQUEST';

          const errorMessage =
            parsedBody.error?.toString() ||
            parsedBody.message ||
            `Watobot HTTP error ${status}`;

          throw new WatobotApiError(
            errorMessage,
            status,
            errorCode,
            parsedBody
          );
        }

        // Handle duplicate message skip response from mudbot (returns 200 with { success: false, skipped: true })
        if (parsedBody.skipped) {
          return {
            success: true,
            status: 'sent',
            providerMessageId: `watobot-skipped-${Date.now()}`,
            httpStatus: status,
          };
        }

        const providerMessageId = parsedBody.message_id || parsedBody.id || `watobot-${Date.now()}`;

        return {
          success: true,
          status: 'sent',
          providerMessageId,
          httpStatus: status,
        };
      } catch (err: any) {
        clearTimeout(timeoutId);
        lastError = err;

        if (err.name === 'AbortError') {
          return {
            success: false,
            status: 'failed',
            error: {
              code: 'TIMEOUT',
              message: `Watobot API request timed out after ${this.timeoutMs}ms`,
            },
          };
        }

        if (err instanceof WatobotApiError && err.statusCode !== 404) {
          return {
            success: false,
            status: 'failed',
            error: {
              code: err.errorCode,
              message: err.message,
              details: err.details,
            },
            httpStatus: err.statusCode,
          };
        }
      }
    }

    return {
      success: false,
      status: 'failed',
      error: {
        code: lastError?.errorCode || 'NETWORK_ERROR',
        message: lastError?.message || 'Network failure connecting to Watobot API',
      },
      httpStatus: lastError?.statusCode || 500,
    };
  }
}
