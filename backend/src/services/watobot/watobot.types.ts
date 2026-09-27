export interface WatobotConfig {
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
}

/**
 * Watobot API payload template & structure.
 * Note: Configurable fields with placeholders when official documentation is pending.
 */
export interface WatobotSendMessagePayload {
  // TODO: Update field names when official API doc is connected
  phone: string;
  message: string;
  media_url?: string;
}

export interface WatobotSendMessageResponse {
  success?: boolean;
  skipped?: boolean;
  reason?: string;
  loggedIn?: boolean;
  status?: string;
  message_id?: string;
  id?: string;
  error?: string | Record<string, any>;
  message?: string;
}
