export interface Recipient {
  id: string;
  name: string;
  phone: string;
  email: string;
  course: string;
  date: string;
  status: 'ready' | 'invalid' | 'sent' | 'failed' | 'active';
  errorMessage?: string;
  customData?: Record<string, any>;
}

export interface Campaign {
  id: string;
  name: string;
  createdAt: string;
  totalRecipients: number;
  validRecipients: number;
  invalidRecipients: number;
  sent: number;
  failed: number;
  pending: number;
  status: 'draft' | 'scheduled' | 'sending' | 'completed' | 'failed' | 'cancelled';
  scheduledDate?: string;
  scheduledTime?: string;
  timezone?: string;
  delaySeconds?: number;
  mode?: 'immediate' | 'scheduled';
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  type: 'csv_uploaded' | 'template_created' | 'campaign_started' | 'message_sent' | 'message_failed';
  description: string;
  status?: 'success' | 'warning' | 'error' | 'info';
  details?: string;
}

export interface ColumnMapping {
  csvColumn: string;
  targetField: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}
