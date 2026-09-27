export interface SendMessageInput {
  phone: string;
  message: string;
  mediaUrl?: string;
}

export interface SendMessageResult {
  success: boolean;
  providerMessageId?: string;
  status: 'sent' | 'failed' | 'pending';
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  httpStatus?: number;
}

export interface WhatsAppProvider {
  sendMessage(input: SendMessageInput): Promise<SendMessageResult>;
  checkStatus(): Promise<{ isConfigured: boolean; message: string }>;
}
