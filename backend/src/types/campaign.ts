export interface CampaignDTO {
  id: string;
  name: string;
  template: string;
  status: string;
  totalRecipients: number;
  validRecipients: number;
  sentCount: number;
  failedCount: number;
  scheduledAt?: Date | null;
  startedAt?: Date | null;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
