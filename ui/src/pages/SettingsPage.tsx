import React, { useState, useEffect } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { Button } from '../components/common/Button';
import { StatusBadge } from '../components/common/StatusBadge';
import { Wifi, Key, Bell, Globe, Save, RefreshCw, Eye, EyeOff } from 'lucide-react';
import { apiService, type SettingsData, type HealthProviderData } from '../services/api';

export const SettingsPage: React.FC = () => {
  const { timezone, setTimezone, addToast } = useCampaign();

  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [health, setHealth] = useState<HealthProviderData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Form State
  const [apiKeyInput, setApiKeyInput] = useState<string>('');
  const [baseUrlInput, setBaseUrlInput] = useState<string>('https://api.watobot.xyz');
  const [showApiKey, setShowApiKey] = useState<boolean>(false);
  const [mockModeInput, setMockModeInput] = useState<boolean>(true);
  const [messageDelayInput, setMessageDelayInput] = useState<number>(1000);

  const [notificationEmail, setNotificationEmail] = useState<string>('admin@example.com');
  const [notifyOnFailure, setNotifyOnFailure] = useState<boolean>(true);

  const loadSettingsData = async () => {
    setIsLoading(true);
    try {
      const s = await apiService.getSettings();
      setSettings(s);
      setMockModeInput(s.mockWatobot);
      setMessageDelayInput(s.messageDelayMs);
      if (s.watobotBaseUrl) setBaseUrlInput(s.watobotBaseUrl);

      const h = await apiService.getHealthProvider();
      setHealth(h);
    } catch (err: any) {
      addToast('error', err.message || 'Failed to load backend settings');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSettingsData();
  }, []);

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      const payload: { watobotApiKey?: string; watobotBaseUrl?: string; mockWatobot?: boolean; messageDelayMs?: number } = {
        mockWatobot: mockModeInput,
        messageDelayMs: Number(messageDelayInput),
      };

      if (apiKeyInput.trim()) {
        payload.watobotApiKey = apiKeyInput.trim();
      }
      if (baseUrlInput.trim()) {
        payload.watobotBaseUrl = baseUrlInput.trim();
      }

      const updated = await apiService.updateSettings(payload);
      setSettings(updated);
      setApiKeyInput('');
      if (updated.watobotBaseUrl) setBaseUrlInput(updated.watobotBaseUrl);

      const h = await apiService.getHealthProvider();
      setHealth(h);

      addToast('success', 'Watobot API credentials & server settings saved successfully!');
    } catch (err: any) {
      addToast('error', err.message || 'Failed to update backend settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">System Settings</h1>
          <p className="text-sm text-gray-500 mt-1">Configure your Watobot API credentials, gateway mode, and system parameters.</p>
        </div>
        <Button variant="outline" size="sm" icon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />} onClick={loadSettingsData}>
          Refresh Status
        </Button>
      </div>

      {/* Backend & Gateway Status */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
            <Wifi className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">Fastify Backend & WhatsApp Gateway</h3>
            <p className="text-xs text-gray-500">Live API server and provider readiness report</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200/60 flex items-center justify-between">
            <div>
              <span className="text-xs text-gray-500 block">Gateway Status</span>
              <div className="mt-1">
                <StatusBadge status={health?.provider.isConfigured ? 'connected' : 'disconnected'} />
              </div>
            </div>
            <span className={`text-xs font-mono font-medium px-2 py-1 rounded border ${
              health?.provider.mockMode
                ? 'text-amber-800 bg-amber-50 border-amber-200'
                : 'text-emerald-800 bg-emerald-50 border-emerald-200'
            }`}>
              {health?.provider.mockMode ? 'MOCK MODE ENABLED' : 'PRODUCTION MODE'}
            </span>
          </div>

          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200/60 flex items-center justify-between">
            <div>
              <span className="text-xs text-gray-500 block">Fastify Server URL</span>
              <span className="text-sm font-mono font-bold text-gray-900 mt-1 block">
                {import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000'}
              </span>
            </div>
            <Button variant="secondary" size="sm" onClick={loadSettingsData}>
              Test Connection
            </Button>
          </div>
        </div>
      </div>

      {/* Editable API Credentials */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">Watobot API Key & Provider Settings</h3>
            <p className="text-xs text-gray-500">Enter your own custom Watobot API Key below</p>
          </div>
        </div>

        <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-700">API Key Status</span>
            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${
              settings?.watobotConfigured
                ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                : 'text-amber-700 bg-amber-50 border-amber-200'
            }`}>
              {settings?.watobotConfigured ? '✅ Key Configured' : '⚠️ Key Not Set'}
            </span>
          </div>

          {/* Current Key Masked Display */}
          <div className="text-xs text-gray-600 flex items-center gap-2">
            <span>Current Active Key:</span>
            <code className="font-mono bg-white px-2 py-0.5 rounded border border-gray-200 text-gray-800 font-bold">
              {settings?.maskedApiKey || 'Not set'}
            </code>
          </div>

          {/* Editable API Base URL */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Watobot API Base URL / Custom Endpoint:
            </label>
            <input
              type="text"
              value={baseUrlInput}
              onChange={(e) => setBaseUrlInput(e.target.value)}
              placeholder="e.g. https://api.watobot.xyz or https://your-domain.com"
              className="w-full p-3 bg-white border border-gray-300 rounded-xl font-mono text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
            />
            <p className="text-[11px] text-gray-500 mt-1">
              Supports standard Watobot domains as well as custom gateway endpoints.
            </p>
          </div>

          {/* Editable API Key Input */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Enter New Watobot API Key:
            </label>
            <div className="relative flex items-center">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="Paste your Watobot API Key here..."
                className="w-full p-3 pr-10 bg-white border border-gray-300 rounded-xl font-mono text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-3 text-gray-400 hover:text-gray-600 transition-colors"
                title={showApiKey ? 'Hide Key' : 'Show Key'}
              >
                {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-gray-500 mt-1">
              Your API key will be safely saved into your backend <code className="text-emerald-700">.env</code> file.
            </p>
          </div>

          {/* Mode Switch: Mock vs Real */}
          <div className="pt-2 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-gray-900 block">WhatsApp Provider Mode</span>
              <span className="text-xs text-gray-500 block">
                Choose whether to use simulated mock sending or real Watobot dispatch.
              </span>
            </div>
            <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-gray-200">
              <button
                type="button"
                onClick={() => setMockModeInput(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  mockModeInput
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Mock Mode (Safe Test)
              </button>
              <button
                type="button"
                onClick={() => setMockModeInput(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  !mockModeInput
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Real Watobot API
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Throttling & Delay Settings */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs p-6 space-y-4">
        <h3 className="text-base font-bold text-gray-900">Backend Dispatch Speed & Limits</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Delay Between Messages (milliseconds)
            </label>
            <input
              type="number"
              min={100}
              step={500}
              value={messageDelayInput}
              onChange={(e) => setMessageDelayInput(Number(e.target.value))}
              className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-emerald-500"
            />
            <span className="text-[11px] text-gray-500 mt-1 block">
              e.g. 1000 = 1 second delay between each sent WhatsApp message.
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-gray-500 block text-[10px]">Max Retries</span>
              <span className="text-sm font-bold text-gray-900">{settings?.maxRetries ?? 3}</span>
            </div>
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-gray-500 block text-[10px]">Max CSV Size</span>
              <span className="text-sm font-bold text-gray-900">{settings?.maxCsvSizeMb ?? 10} MB</span>
            </div>
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-gray-500 block text-[10px]">Max CSV Rows</span>
              <span className="text-sm font-bold text-gray-900">{settings?.maxCsvRows ?? 5000}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">Notification Settings</h3>
            <p className="text-xs text-gray-500">Alert triggers for failed message dispatches</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">Email for Failed Messages</label>
            <input
              type="email"
              value={notificationEmail}
              onChange={(e) => setNotificationEmail(e.target.value)}
              className="w-full sm:w-96 p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={notifyOnFailure}
              onChange={(e) => setNotifyOnFailure(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300"
            />
            <span className="text-sm font-medium text-gray-800">Notify administrator on campaign failure</span>
          </label>
        </div>
      </div>

      {/* General Settings */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gray-100 text-gray-700 rounded-xl">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">General Configuration</h3>
            <p className="text-xs text-gray-500">Default application timezone and localization</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">Default Timezone</label>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full sm:w-96 p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-900 focus:bg-white focus:ring-2 focus:ring-emerald-500"
          >
            <option value="Asia/Calcutta (GMT+5:30)">Asia/Calcutta (GMT+5:30)</option>
            <option value="UTC (GMT+0:00)">UTC (GMT+0:00)</option>
            <option value="America/New_York (EST)">America/New_York (EST)</option>
          </select>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end pt-2">
        <Button
          icon={isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          onClick={handleSaveSettings}
          disabled={isSaving}
        >
          {isSaving ? 'Saving Settings...' : 'Save Settings'}
        </Button>
      </div>
    </div>
  );
};
