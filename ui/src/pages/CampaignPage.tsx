import React, { useState } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { CampaignProgressView } from '../components/campaign/CampaignProgress';
import { Send, Clock, ArrowLeft, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const CampaignPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    recipients,
    campaignName,
    setCampaignName,
    sendingMode,
    setSendingMode,
    scheduledDate,
    setScheduledDate,
    scheduledTime,
    setScheduledTime,
    timezone,
    setTimezone,
    delaySeconds,
    setDelaySeconds,
    activeCampaign,
    startMockCampaign,
  } = useCampaign();

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState<boolean>(false);
  const [isLaunching, setIsLaunching] = useState<boolean>(false);

  const validCount = recipients.filter((r) => r.status === 'ready' || r.status === 'active').length;

  // If a campaign is actively running or completed, render the dynamic Sending Progress Dashboard!
  if (activeCampaign) {
    return <CampaignProgressView />;
  }

  const handleStartCampaignConfirm = async () => {
    setIsConfirmModalOpen(false);
    setIsLaunching(true);
    try {
      await startMockCampaign();
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Campaign Configuration</h1>
          <p className="text-sm text-gray-500 mt-1">Configure dispatch parameters, scheduling, and message thottles for Fastify backend.</p>
        </div>
        <Button variant="ghost" icon={<ArrowLeft className="w-4 h-4" />} onClick={() => navigate('/preview')}>
          Back to Preview
        </Button>
      </div>

      {/* Main Configuration Card */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs p-6 space-y-6">
        {/* Campaign Name */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
            Campaign Name
          </label>
          <input
            type="text"
            value={campaignName}
            onChange={(e) => setCampaignName(e.target.value)}
            placeholder="e.g. September Student Notification"
            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-colors"
          />
        </div>

        {/* Recipients Summary */}
        <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Send className="w-5 h-5 text-emerald-600" />
            <div>
              <p className="text-sm font-bold text-emerald-950">{validCount} Valid Recipients Selected</p>
              <p className="text-xs text-emerald-700">Validated against WhatsApp formatting specifications</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/recipients')}>
            Edit Recipients
          </Button>
        </div>

        {/* Sending Mode Options */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
            Sending Mode
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label
              className={`p-4 rounded-xl border-2 cursor-pointer flex items-start gap-3 transition-all ${
                sendingMode === 'immediate'
                  ? 'border-emerald-600 bg-emerald-50/40 shadow-2xs'
                  : 'border-gray-200 bg-white hover:bg-gray-50'
              }`}
            >
              <input
                type="radio"
                name="sendingMode"
                checked={sendingMode === 'immediate'}
                onChange={() => setSendingMode('immediate')}
                className="mt-1 text-emerald-600 focus:ring-emerald-500"
              />
              <div>
                <span className="text-sm font-bold text-gray-900 block">Send Immediately</span>
                <span className="text-xs text-gray-500 block mt-0.5">
                  Begin streaming messages through Fastify Campaign Worker directly.
                </span>
              </div>
            </label>

            <label
              className={`p-4 rounded-xl border-2 cursor-pointer flex items-start gap-3 transition-all ${
                sendingMode === 'scheduled'
                  ? 'border-emerald-600 bg-emerald-50/40 shadow-2xs'
                  : 'border-gray-200 bg-white hover:bg-gray-50'
              }`}
            >
              <input
                type="radio"
                name="sendingMode"
                checked={sendingMode === 'scheduled'}
                onChange={() => setSendingMode('scheduled')}
                className="mt-1 text-emerald-600 focus:ring-emerald-500"
              />
              <div>
                <span className="text-sm font-bold text-gray-900 block">Schedule for Later</span>
                <span className="text-xs text-gray-500 block mt-0.5">
                  Pick a future date and time for backend worker dispatch.
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Schedule Inputs */}
        {sendingMode === 'scheduled' && (
          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Date</label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-gray-900 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Time</label>
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-gray-900 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Timezone</label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-gray-900 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Asia/Calcutta (GMT+5:30)">Asia/Calcutta (GMT+5:30)</option>
                <option value="UTC (GMT+0:00)">UTC (GMT+0:00)</option>
                <option value="America/New_York (EST)">America/New_York (EST)</option>
              </select>
            </div>
          </div>
        )}

        {/* Delay Control */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
            Sending Throttling Controls
          </label>
          <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl border border-gray-200">
            <Clock className="w-5 h-5 text-gray-400" />
            <div className="flex-1">
              <span className="text-xs font-semibold text-gray-900 block">Delay Between Messages</span>
              <span className="text-[11px] text-gray-500 block">Helps avoid WhatsApp anti-spam rate limiting.</span>
            </div>
            <select
              value={delaySeconds}
              onChange={(e) => setDelaySeconds(Number(e.target.value))}
              className="p-2 bg-white border border-gray-300 rounded-lg text-xs font-bold text-emerald-800"
            >
              <option value={1}>1 second</option>
              <option value={3}>3 seconds</option>
              <option value={5}>5 seconds</option>
              <option value={10}>10 seconds</option>
            </select>
          </div>
        </div>

        {/* Production Banner */}
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3 text-emerald-900 text-xs">
          <ShieldAlert className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-semibold">Production Dispatch Engine:</span> Connected to Fastify Backend API at <code className="bg-white px-1.5 py-0.5 rounded border text-emerald-800">http://localhost:4000</code>. Message queue will process dispatches with Watobot API integration.
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between items-center pt-4 border-t border-gray-100">
          <Button variant="outline" onClick={() => navigate('/preview')}>
            Back
          </Button>
          <Button size="lg" icon={<Send className="w-4 h-4" />} onClick={() => setIsConfirmModalOpen(true)} isLoading={isLaunching}>
            Start Campaign
          </Button>
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmDialog
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirm={handleStartCampaignConfirm}
        title="Start Campaign via Backend?"
        message={`You are about to launch a campaign with ${validCount} recipients on the Fastify backend engine. Would you like to proceed?`}
        confirmLabel="Start Campaign Now"
        variant="primary"
      />
    </div>
  );
};
