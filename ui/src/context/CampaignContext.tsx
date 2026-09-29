import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Recipient, Campaign, ToastMessage } from '../types';
import { apiService, type CsvRowPreview, type CsvImportResult, type SettingsData } from '../services/api';

interface CampaignContextType {
  recipients: Recipient[];
  isLoadingRecipients: boolean;
  template: string;
  campaignName: string;
  sendingMode: 'immediate' | 'scheduled';
  scheduledDate: string;
  scheduledTime: string;
  timezone: string;
  delaySeconds: number;
  activeCampaign: Campaign | null;
  history: Campaign[];
  isLoadingHistory: boolean;
  toasts: ToastMessage[];

  // Dynamic Sending Progress State
  sendingProgress: number; // 0 to 100
  sendingLog: { id: string; name: string; phone: string; status: 'sent' | 'failed'; timestamp: string; error?: string }[];
  isSendingActive: boolean;

  // Variable Defaults & Overrides
  variableDefaults: Record<string, string>;
  recipientVariableOverrides: Record<string, Record<string, string>>;
  setVariableDefault: (varName: string, value: string) => void;
  removeVariableDefault: (varName: string) => void;
  setRecipientVariableOverride: (recipientId: string, varName: string, value: string) => void;
  clearVariableDefaults: () => void;

  // Settings & Health
  settings: SettingsData | null;
  isConnected: boolean;
  accountNumber: string;

  // Actions
  addToast: (type: ToastMessage['type'], message: string) => void;
  removeToast: (id: string) => void;
  fetchRecipients: (search?: string, status?: string) => Promise<void>;
  importCSVFile: (file: File) => Promise<CsvImportResult>;
  confirmImportRows: (rows: CsvRowPreview[]) => Promise<number>;
  deleteRecipient: (id: string) => Promise<void>;
  deleteRecipients: (ids: string[]) => Promise<void>;
  setTemplate: (template: string) => void;
  setCampaignName: (name: string) => void;
  setSendingMode: (mode: 'immediate' | 'scheduled') => void;
  setScheduledDate: (date: string) => void;
  setScheduledTime: (time: string) => void;
  setTimezone: (tz: string) => void;
  setDelaySeconds: (delay: number) => void;
  
  // Campaign Lifecycle
  startMockCampaign: () => Promise<void>;
  stopMockCampaign: () => Promise<void>;
  retryFailedMessages: () => Promise<void>;
  resetCampaignState: () => void;
  fetchHistory: (search?: string, status?: string) => Promise<void>;
  deleteCampaignFromHistory: (id: string) => Promise<void>;
  duplicateCampaignInHistory: (id: string) => Promise<void>;
  fetchSettings: () => Promise<void>;
  testWhatsAppConnection: () => Promise<void>;
}

const DEFAULT_TEMPLATE = `Hello {{name}},\n\nYour {{course}} information has been updated.\n\nDate: {{date}}\n\nThank you.`;

const CampaignContext = createContext<CampaignContextType | undefined>(undefined);

export const CampaignProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [isLoadingRecipients, setIsLoadingRecipients] = useState<boolean>(true);

  const [template, setTemplate] = useState<string>(DEFAULT_TEMPLATE);
  const [campaignName, setCampaignName] = useState<string>('September Student Notification');
  const [sendingMode, setSendingMode] = useState<'immediate' | 'scheduled'>('immediate');
  const [scheduledDate, setScheduledDate] = useState<string>('2026-10-01');
  const [scheduledTime, setScheduledTime] = useState<string>('10:00');
  const [timezone, setTimezone] = useState<string>('Asia/Calcutta (GMT+5:30)');
  const [delaySeconds, setDelaySeconds] = useState<number>(1);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [history, setHistory] = useState<Campaign[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);

  // Connection & settings
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [accountNumber] = useState<string>('+91 98765 43210');

  // Active Sending Execution State
  const [activeCampaign, setActiveCampaign] = useState<Campaign | null>(null);
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(null);
  const [sendingProgress, setSendingProgress] = useState<number>(0);
  const [sendingLog, setSendingLog] = useState<{ id: string; name: string; phone: string; status: 'sent' | 'failed'; timestamp: string; error?: string }[]>([]);
  const [isSendingActive, setIsSendingActive] = useState<boolean>(false);

  // Variable Fallbacks & Recipient Overrides
  const [variableDefaults, setVariableDefaults] = useState<Record<string, string>>({});
  const [recipientVariableOverrides, setRecipientVariableOverrides] = useState<Record<string, Record<string, string>>>({});

  const setVariableDefault = useCallback((varName: string, value: string) => {
    const cleanVar = varName.replace(/^\{\{|\}\}$/g, '').trim();
    setVariableDefaults((prev) => ({ ...prev, [cleanVar]: value }));
  }, []);

  const removeVariableDefault = useCallback((varName: string) => {
    const cleanVar = varName.replace(/^\{\{|\}\}$/g, '').trim();
    setVariableDefaults((prev) => {
      const copy = { ...prev };
      delete copy[cleanVar];
      return copy;
    });
  }, []);

  const setRecipientVariableOverride = useCallback((recipientId: string, varName: string, value: string) => {
    const cleanVar = varName.replace(/^\{\{|\}\}$/g, '').trim();
    setRecipientVariableOverrides((prev) => ({
      ...prev,
      [recipientId]: {
        ...(prev[recipientId] || {}),
        [cleanVar]: value,
      },
    }));
  }, []);

  const clearVariableDefaults = useCallback(() => {
    setVariableDefaults({});
    setRecipientVariableOverrides({});
  }, []);

  // Toast Helper
  const addToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Fetch recipients from backend
  const fetchRecipients = useCallback(async (search?: string, status?: string) => {
    setIsLoadingRecipients(true);
    try {
      const res = await apiService.getRecipients({ limit: 100, search, status });
      setRecipients(res.items);
    } catch (err: any) {
      addToast('error', err.message || 'Failed to load recipients from server.');
    } finally {
      setIsLoadingRecipients(false);
    }
  }, [addToast]);

  // Fetch campaign history from backend
  const fetchHistory = useCallback(async (search?: string, status?: string) => {
    setIsLoadingHistory(true);
    try {
      const res = await apiService.getCampaigns({ limit: 50, search, status });
      setHistory(res.items);
    } catch (err: any) {
      addToast('error', err.message || 'Failed to load campaign history.');
    } finally {
      setIsLoadingHistory(false);
    }
  }, [addToast]);

  // Fetch backend settings & health
  const fetchSettings = useCallback(async () => {
    try {
      const s = await apiService.getSettings();
      setSettings(s);
      const h = await apiService.getHealthProvider();
      setIsConnected(h.provider.isConfigured);
    } catch (err: any) {
      // Ignore if server unreachable
    }
  }, []);

  const testWhatsAppConnection = async () => {
    addToast('info', 'Testing connection to Fastify backend...');
    try {
      const h = await apiService.getHealthProvider();
      if (h.provider.isConfigured) {
        addToast('success', `Fastify backend connected! Mode: ${h.provider.mockMode ? 'Mock Simulation' : 'Production Active'}`);
      } else {
        addToast('warning', `Fastify backend status: ${h.provider.message}`);
      }
    } catch (err: any) {
      addToast('error', err.message || 'Backend connection failed.');
    }
  };

  // Initial load
  useEffect(() => {
    fetchRecipients();
    fetchHistory();
    fetchSettings();
  }, [fetchRecipients, fetchHistory, fetchSettings]);

  // CSV Operations
  const importCSVFile = async (file: File): Promise<CsvImportResult> => {
    try {
      const result = await apiService.importRecipients(file);
      return result;
    } catch (err: any) {
      addToast('error', err.message || 'CSV processing failed.');
      throw err;
    }
  };

  const confirmImportRows = async (rows: CsvRowPreview[]): Promise<number> => {
    try {
      const result = await apiService.confirmImport(rows);
      await fetchRecipients();
      addToast('success', `${result.importedCount} recipients saved to backend database.`);
      return result.importedCount;
    } catch (err: any) {
      addToast('error', err.message || 'Failed to confirm CSV import.');
      throw err;
    }
  };

  const deleteRecipient = async (id: string) => {
    try {
      await apiService.deleteRecipient(id);
      setRecipients((prev) => prev.filter((r) => r.id !== id));
      addToast('info', 'Recipient deleted.');
    } catch (err: any) {
      addToast('error', err.message || 'Failed to delete recipient.');
    }
  };

  const deleteRecipients = async (ids: string[]) => {
    try {
      await apiService.deleteRecipients(ids);
      setRecipients((prev) => prev.filter((r) => !ids.includes(r.id)));
      addToast('info', `${ids.length} recipients deleted.`);
    } catch (err: any) {
      addToast('error', err.message || 'Failed to delete recipients.');
    }
  };

  // Campaign History Actions
  const deleteCampaignFromHistory = async (id: string) => {
    try {
      await apiService.deleteCampaign(id);
      setHistory((prev) => prev.filter((c) => c.id !== id));
      addToast('info', 'Campaign record deleted.');
    } catch (err: any) {
      addToast('error', err.message || 'Failed to delete campaign record.');
    }
  };

  const duplicateCampaignInHistory = async (id: string) => {
    const target = history.find((c) => c.id === id);
    if (!target) return;
    try {
      const recipientIds = recipients.map((r) => r.id);
      const newCampaign = await apiService.createCampaign({
        name: `${target.name} (Copy)`,
        template,
        recipientIds,
      });
      setHistory((prev) => [newCampaign, ...prev]);
      addToast('success', `Campaign duplicated as "${newCampaign.name}".`);
    } catch (err: any) {
      addToast('error', err.message || 'Failed to duplicate campaign.');
    }
  };

  // Campaign Start & Polling Lifecycle
  const startMockCampaign = async () => {
    if (recipients.length === 0) {
      addToast('error', 'No recipients available. Please upload a CSV first.');
      return;
    }

    try {
      let scheduledAt: string | null = null;
      if (sendingMode === 'scheduled') {
        scheduledAt = new Date(`${scheduledDate}T${scheduledTime}:00`).toISOString();
      }

      const validRecipientIds = recipients.filter((r) => r.status === 'ready' || r.status === 'active').map((r) => r.id);
      const targetIds = validRecipientIds.length > 0 ? validRecipientIds : recipients.map((r) => r.id);

      addToast('info', 'Creating campaign in backend...');
      const created = await apiService.createCampaign({
        name: campaignName || 'WhatsApp Campaign',
        template,
        recipientIds: targetIds,
        scheduledAt,
        fallbackValues: variableDefaults,
        recipientOverrides: recipientVariableOverrides,
      });

      addToast('info', 'Starting campaign dispatch via Fastify backend...');
      await apiService.startCampaign(created.id);

      setActiveCampaignId(created.id);
      setActiveCampaign(created);
      setIsSendingActive(true);
      setSendingProgress(0);
      setSendingLog([]);
      addToast('success', `Campaign "${created.name}" launched successfully!`);
    } catch (err: any) {
      addToast('error', err.message || 'Failed to launch campaign.');
    }
  };

  const stopMockCampaign = async () => {
    if (!activeCampaignId) return;
    try {
      await apiService.cancelCampaign(activeCampaignId);
      setIsSendingActive(false);
      addToast('warning', 'Campaign cancellation request sent.');
    } catch (err: any) {
      addToast('error', err.message || 'Failed to cancel campaign.');
    }
  };

  const retryFailedMessages = async () => {
    if (!activeCampaignId) return;
    try {
      const res = await apiService.retryFailedCampaign(activeCampaignId);
      addToast('info', `Retrying ${res.retriedCount} failed messages...`);
      setIsSendingActive(true);
    } catch (err: any) {
      addToast('error', err.message || 'Failed to retry failed messages.');
    }
  };

  const resetCampaignState = () => {
    setActiveCampaign(null);
    setActiveCampaignId(null);
    setSendingProgress(0);
    setSendingLog([]);
    setIsSendingActive(false);
  };

  // Real-time Campaign Status Polling Loop (GET /api/campaigns/:id every 1.5s)
  useEffect(() => {
    if (!activeCampaignId || !isSendingActive) return;

    const pollInterval = setInterval(async () => {
      try {
        const details = await apiService.getCampaign(activeCampaignId);
        const messages = await apiService.getCampaignMessages(activeCampaignId);

        setSendingProgress(details.progress || 0);

        setActiveCampaign((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            status: details.status as any,
            sent: details.sent,
            failed: details.failed,
            pending: details.pending,
            totalRecipients: details.total,
            validRecipients: details.total,
          };
        });

        // Map messages into live delivery log feed
        const mappedLogs = messages.map((m) => ({
          id: m.id,
          name: m.phone,
          phone: m.phone,
          status: m.status as 'sent' | 'failed',
          timestamp: m.sentAt ? new Date(m.sentAt).toLocaleTimeString() : new Date().toLocaleTimeString(),
          error: m.error || undefined,
        }));
        setSendingLog(mappedLogs);

        // Check terminal statuses
        if (['completed', 'failed', 'cancelled'].includes(details.status)) {
          setIsSendingActive(false);
          fetchHistory();
          if (details.status === 'completed') {
            addToast('success', `Campaign completed successfully! (${details.sent} sent, ${details.failed} failed)`);
          } else if (details.status === 'failed') {
            addToast('error', `Campaign execution finished with failures.`);
          } else if (details.status === 'cancelled') {
            addToast('warning', 'Campaign cancelled.');
          }
        }
      } catch (err) {
        // Continue polling
      }
    }, 1500);

    return () => clearInterval(pollInterval);
  }, [activeCampaignId, isSendingActive, addToast, fetchHistory]);

  return (
    <CampaignContext.Provider
      value={{
        recipients,
        isLoadingRecipients,
        template,
        campaignName,
        sendingMode,
        scheduledDate,
        scheduledTime,
        timezone,
        delaySeconds,
        activeCampaign,
        history,
        isLoadingHistory,
        toasts,
        sendingProgress,
        sendingLog,
        isSendingActive,
        variableDefaults,
        recipientVariableOverrides,
        setVariableDefault,
        removeVariableDefault,
        setRecipientVariableOverride,
        clearVariableDefaults,
        settings,
        isConnected,
        accountNumber,
        addToast,
        removeToast,
        fetchRecipients,
        importCSVFile,
        confirmImportRows,
        deleteRecipient,
        deleteRecipients,
        setTemplate,
        setCampaignName,
        setSendingMode,
        setScheduledDate,
        setScheduledTime,
        setTimezone,
        setDelaySeconds,
        startMockCampaign,
        stopMockCampaign,
        retryFailedMessages,
        resetCampaignState,
        fetchHistory,
        deleteCampaignFromHistory,
        duplicateCampaignInHistory,
        fetchSettings,
        testWhatsAppConnection,
      }}
    >
      {children}
    </CampaignContext.Provider>
  );
};

export const useCampaign = () => {
  const ctx = useContext(CampaignContext);
  if (!ctx) {
    throw new Error('useCampaign must be used within a CampaignProvider');
  }
  return ctx;
};
