import type { Recipient, Campaign } from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000').replace(/\/$/, '');

export interface ApiErrorDetail {
  code?: string;
  message: string;
  status?: number;
  details?: any;
}

export class ApiError extends Error {
  public code: string;
  public status: number;
  public details?: any;

  constructor(message: string, status = 500, code = 'API_ERROR', details?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    const isJson = res.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await res.json() : null;

    if (!res.ok || (data && data.success === false)) {
      const errorMessage =
        data?.error?.message ||
        data?.message ||
        `Request failed with status ${res.status}`;
      const errorCode = data?.error?.code || `HTTP_${res.status}`;
      
      throw new ApiError(errorMessage, res.status, errorCode, data?.error?.details);
    }

    return data;
  } catch (err: any) {
    if (err instanceof ApiError) {
      throw err;
    }
    throw new ApiError(
      err.message || 'Network error: Failed to connect to server',
      0,
      'NETWORK_ERROR'
    );
  }
}

export interface CsvRowPreview {
  name: string;
  phone: string;
  email?: string;
  customData?: Record<string, any>;
  valid: boolean;
  normalizedPhone?: string;
  phoneError?: string;
  missingVariables?: string[];
  rowNumber: number;
}

export interface CsvImportResult {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  errors?: string[];
  headers?: string[];
  rows: CsvRowPreview[];
}

export interface MessagePreviewItem {
  campaignRecipientId?: string;
  recipientId: string;
  name: string;
  phone: string;
  message?: string;
  renderedMessage?: string;
  valid?: boolean;
  phoneError?: string;
  missingVariables?: string[];
}

export interface SettingsData {
  mockWatobot: boolean;
  messageDelayMs: number;
  maxRetries: number;
  maxCsvSizeMb: number;
  maxCsvRows: number;
  watobotBaseUrl: string;
  frontendUrl: string;
  watobotConfigured: boolean;
  maskedApiKey: string;
}

export interface HealthProviderData {
  status: string;
  provider: {
    isConfigured: boolean;
    mockMode: boolean;
    message: string;
  };
}

export interface CampaignMessageItem {
  id: string;
  campaignRecipientId?: string;
  phone: string;
  message: string;
  status: 'sent' | 'failed';
  providerMessageId?: string;
  error?: string;
  sentAt?: string;
}

export const apiService = {
  // Recipients
  async getRecipients(params?: { page?: number; limit?: number; search?: string; status?: string }): Promise<{
    items: Recipient[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    if (params?.search) query.append('search', params.search);
    if (params?.status) query.append('status', params.status);

    const queryString = query.toString();
    const endpoint = `/api/recipients${queryString ? `?${queryString}` : ''}`;
    
    const response = await request<{ success: boolean; data: any }>(endpoint);
    const data = response.data;
    
    const mappedItems: Recipient[] = (data.items || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      email: r.email || '',
      course: r.customData?.course || 'General Contact',
      date: r.customData?.date || new Date(r.createdAt).toLocaleDateString(),
      status: r.status === 'active' ? 'ready' : (r.status as any),
      customData: r.customData || {},
    }));

    return {
      items: mappedItems,
      total: data.total || 0,
      page: data.page || 1,
      limit: data.limit || 20,
      totalPages: data.totalPages || 1,
    };
  },

  async importRecipients(file: File): Promise<CsvImportResult> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await request<{ success: boolean; data: any }>('/api/recipients/import', {
      method: 'POST',
      body: formData,
    });

    const rawData = response.data || {};
    const rawRows: any[] = rawData.rows || [];

    const allErrors: string[] = [];
    const mappedRows: CsvRowPreview[] = rawRows.map((r: any, idx: number) => {
      const rowErrs: string[] = r.errors || [];
      rowErrs.forEach((e: string) => allErrors.push(`Row ${r.rowIndex || idx + 1}: ${e}`));
      return {
        rowNumber: r.rowIndex || idx + 1,
        name: r.name || 'Recipient',
        phone: r.phone || '',
        normalizedPhone: r.normalizedPhone,
        email: r.email,
        customData: r.customData || {},
        valid: Boolean(r.valid),
        phoneError: rowErrs[0],
        errors: rowErrs,
      };
    });

    return {
      totalRows: rawData.total ?? rawData.totalRows ?? mappedRows.length,
      validRows: rawData.valid ?? rawData.validRows ?? mappedRows.filter((r) => r.valid).length,
      invalidRows: rawData.invalid ?? rawData.invalidRows ?? mappedRows.filter((r) => !r.valid).length,
      errors: allErrors,
      rows: mappedRows,
    };
  },

  async confirmImport(rows: CsvRowPreview[]): Promise<{ importedCount: number; recipients: Recipient[] }> {
    const response = await request<{ success: boolean; data: { importedCount: number; recipients: any[] } }>(
      '/api/recipients/confirm-import',
      {
        method: 'POST',
        body: JSON.stringify({ rows }),
      }
    );
    
    const recipients: Recipient[] = (response.data.recipients || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      email: r.email || '',
      course: r.customData?.course || 'General Contact',
      date: r.customData?.date || new Date(r.createdAt || Date.now()).toLocaleDateString(),
      status: r.status === 'active' ? 'ready' : (r.status as any),
      customData: r.customData || {},
    }));

    return {
      importedCount: response.data.importedCount,
      recipients,
    };
  },

  async deleteRecipient(id: string): Promise<void> {
    await request(`/api/recipients/${id}`, {
      method: 'DELETE',
    });
  },

  async deleteRecipients(ids: string[]): Promise<void> {
    await request('/api/recipients', {
      method: 'DELETE',
      body: JSON.stringify({ ids }),
    });
  },

  // Messages & Preview
  async previewMessages(
    template: string,
    recipientIds: string[],
    fallbackValues?: Record<string, string>,
    recipientOverrides?: Record<string, Record<string, string>>
  ): Promise<MessagePreviewItem[]> {
    const response = await request<{ success: boolean; data: MessagePreviewItem[] }>('/api/messages/preview', {
      method: 'POST',
      body: JSON.stringify({ template, recipientIds, fallbackValues, recipientOverrides }),
    });
    return response.data;
  },

  async sendTestMessage(phone: string, message: string): Promise<{ success: boolean; messageId?: string; provider?: string; error?: string }> {
    const response = await request<{ success: boolean; data?: any; messageId?: string; provider?: string; error?: string }>(
      '/api/messages/test',
      {
        method: 'POST',
        body: JSON.stringify({ phone, message }),
      }
    );
    return {
      success: response.success,
      messageId: response.messageId || response.data?.messageId,
      provider: response.provider || response.data?.provider,
      error: response.error,
    };
  },

  // Campaigns
  async createCampaign(payload: {
    name: string;
    template: string;
    recipientIds: string[];
    scheduledAt?: string | null;
    fallbackValues?: Record<string, string>;
    recipientOverrides?: Record<string, Record<string, string>>;
  }): Promise<Campaign> {
    const response = await request<{ success: boolean; data: any }>('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const c = response.data;
    return {
      id: c.id,
      name: c.name,
      createdAt: new Date(c.createdAt || Date.now()).toLocaleDateString(),
      totalRecipients: c.totalRecipients || 0,
      validRecipients: c.validRecipients || 0,
      invalidRecipients: (c.totalRecipients || 0) - (c.validRecipients || 0),
      sent: c.sentCount || 0,
      failed: c.failedCount || 0,
      pending: (c.validRecipients || 0) - (c.sentCount || 0) - (c.failedCount || 0),
      status: c.status,
      mode: c.scheduledAt ? 'scheduled' : 'immediate',
      scheduledDate: c.scheduledAt ? new Date(c.scheduledAt).toISOString().split('T')[0] : undefined,
      scheduledTime: c.scheduledAt ? new Date(c.scheduledAt).toTimeString().slice(0, 5) : undefined,
    };
  },

  async getCampaigns(params?: { page?: number; limit?: number; search?: string; status?: string }): Promise<{
    items: Campaign[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    if (params?.search) query.append('search', params.search);
    if (params?.status) query.append('status', params.status);

    const queryString = query.toString();
    const endpoint = `/api/campaigns${queryString ? `?${queryString}` : ''}`;
    const response = await request<{ success: boolean; data: any }>(endpoint);
    const data = response.data;

    const items: Campaign[] = (data.items || []).map((c: any) => ({
      id: c.id,
      name: c.name,
      createdAt: new Date(c.createdAt || Date.now()).toLocaleDateString(),
      totalRecipients: c.totalRecipients || 0,
      validRecipients: c.validRecipients || 0,
      invalidRecipients: (c.totalRecipients || 0) - (c.validRecipients || 0),
      sent: c.sentCount || 0,
      failed: c.failedCount || 0,
      pending: Math.max(0, (c.validRecipients || 0) - (c.sentCount || 0) - (c.failedCount || 0)),
      status: c.status,
      mode: c.scheduledAt ? 'scheduled' : 'immediate',
      scheduledDate: c.scheduledAt ? new Date(c.scheduledAt).toISOString().split('T')[0] : undefined,
      scheduledTime: c.scheduledAt ? new Date(c.scheduledAt).toTimeString().slice(0, 5) : undefined,
    }));

    return {
      items,
      total: data.total || 0,
      page: data.page || 1,
      limit: data.limit || 20,
      totalPages: data.totalPages || 1,
    };
  },

  async getCampaign(id: string): Promise<{
    id: string;
    name: string;
    template: string;
    status: string;
    total: number;
    sent: number;
    failed: number;
    pending: number;
    progress: number;
    scheduledAt?: string;
    startedAt?: string;
    completedAt?: string;
    createdAt?: string;
  }> {
    const response = await request<{ success: boolean; data: any }>(`/api/campaigns/${id}`);
    return response.data;
  },

  async getCampaignPreview(id: string): Promise<any> {
    const response = await request<{ success: boolean; data: any }>(`/api/campaigns/${id}/preview`);
    return response.data;
  },

  async startCampaign(id: string): Promise<{ success: boolean; campaignId: string; status: string; message: string }> {
    const response = await request<{ success: boolean; data: any }>(`/api/campaigns/${id}/start`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    return response.data;
  },

  async cancelCampaign(id: string): Promise<{ success: boolean; campaignId: string; message: string }> {
    const response = await request<{ success: boolean; data: any }>(`/api/campaigns/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    return response.data;
  },

  async retryFailedCampaign(id: string): Promise<{ retriedCount: number }> {
    const response = await request<{ success: boolean; data: any }>(`/api/campaigns/${id}/retry-failed`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    return response.data;
  },

  async getCampaignMessages(id: string): Promise<CampaignMessageItem[]> {
    const response = await request<{ success: boolean; data: CampaignMessageItem[] }>(`/api/campaigns/${id}/messages`);
    return response.data || [];
  },

  async deleteCampaign(id: string): Promise<void> {
    await request(`/api/campaigns/${id}`, {
      method: 'DELETE',
    });
  },

  // Settings & Health
  async getSettings(): Promise<SettingsData> {
    const response = await request<{ success: boolean; data: SettingsData }>('/api/settings');
    return response.data;
  },

  async updateSettings(payload: { watobotApiKey?: string; watobotBaseUrl?: string; mockWatobot?: boolean; messageDelayMs?: number }): Promise<SettingsData> {
    const response = await request<{ success: boolean; data: SettingsData }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return response.data;
  },

  async getHealthProvider(): Promise<HealthProviderData> {
    return await request<HealthProviderData>('/health/provider');
  },
};
