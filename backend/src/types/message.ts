export interface MessageDTO {
  id: string;
  campaignRecipientId?: string | null;
  phone: string;
  message: string;
  status: string;
  providerMessageId?: string | null;
  error?: string | null;
  sentAt?: Date | null;
  createdAt: Date;
}
