import React from 'react';
import { useCampaign } from '../../context/CampaignContext';
import { ProgressBar } from '../common/ProgressBar';
import { StatusBadge } from '../common/StatusBadge';
import { Button } from '../common/Button';
import { CheckCircle2, XCircle, Clock, RefreshCw, Send, ArrowRight, StopCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const CampaignProgressView: React.FC = () => {
  const navigate = useNavigate();
  const {
    activeCampaign,
    sendingProgress,
    sendingLog,
    isSendingActive,
    resetCampaignState,
    stopMockCampaign,
    retryFailedMessages,
  } = useCampaign();

  if (!activeCampaign) {
    return null;
  }

  const isCompleted = activeCampaign.status === 'completed';
  const isFailed = activeCampaign.status === 'failed';
  const isCancelled = activeCampaign.status === 'cancelled';
  const isFinished = isCompleted || isFailed || isCancelled;

  return (
    <div className="space-y-6">
      {/* Campaign Header & Status */}
      <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-900">{activeCampaign.name}</h2>
            <StatusBadge status={activeCampaign.status as any} />
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Initiated on {activeCampaign.createdAt} • Fastify Backend Worker • Mode: {activeCampaign.mode === 'immediate' ? 'Immediate Send' : 'Scheduled'}
          </p>
        </div>

        <div className="flex gap-2">
          {isSendingActive && (
            <Button
              variant="danger"
              size="sm"
              icon={<StopCircle className="w-4 h-4" />}
              onClick={stopMockCampaign}
            >
              Cancel Campaign
            </Button>
          )}

          {isFailed && (
            <Button
              variant="outline"
              size="sm"
              icon={<RefreshCw className="w-4 h-4" />}
              onClick={retryFailedMessages}
            >
              Retry Failed Messages
            </Button>
          )}

          {isFinished && (
            <>
              <Button variant="outline" size="sm" onClick={() => navigate('/history')}>
                View History Report
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={<ArrowRight className="w-4 h-4" />}
                onClick={() => {
                  resetCampaignState();
                  navigate('/compose');
                }}
              >
                Create New Campaign
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Main Progress Bar Card */}
      <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs space-y-3">
        <div className="flex justify-between items-center text-sm font-semibold text-gray-900">
          <span className="flex items-center gap-2">
            <Send className="w-4 h-4 text-emerald-600" />
            Backend Sending Progress
          </span>
          <span className="font-mono text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
            {activeCampaign.sent + activeCampaign.failed} / {activeCampaign.validRecipients || activeCampaign.totalRecipients} messages ({sendingProgress}%)
          </span>
        </div>
        <ProgressBar progress={sendingProgress} color="emerald" showPercent={true} />
      </div>

      {/* Production Key Warning Alert if 0 Sent */}
      {isFinished && activeCampaign.sent === 0 && activeCampaign.failed > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900 text-xs">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-sm text-amber-950 block">Production Watobot API Key Required</span>
              <p className="mt-0.5 text-amber-800 leading-relaxed">
                Production mode is active, but your Watobot API Key is not set or valid. To send real WhatsApp messages, enter your API Key in Settings. To test simulated sending without an API key, switch to <strong>Mock Mode</strong>.
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/settings')}>
            Configure Settings
          </Button>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Send className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">{activeCampaign.totalRecipients}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Sent Successfully</p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">{activeCampaign.sent}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Pending</p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">{activeCampaign.pending}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs flex items-center gap-4">
          <div className="p-3 bg-red-50 text-red-600 rounded-xl">
            <XCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Failed</p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">{activeCampaign.failed}</p>
          </div>
        </div>
      </div>

      {/* Live Activity Feed */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-gray-900">Live Backend Execution Feed</h3>
            <p className="text-xs text-gray-500">Real-time status updates streamed from Fastify database worker</p>
          </div>
          {isSendingActive && (
            <span className="inline-flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full font-medium border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping" />
              Polling Fastify (1.5s)
            </span>
          )}
        </div>

        <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto pr-1">
          {sendingLog.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-400">Waiting for backend worker to emit messages...</div>
          ) : (
            sendingLog.map((log) => (
              <div key={log.id} className="py-3 flex items-center justify-between text-sm hover:bg-gray-50/60 px-2 rounded-lg transition-colors">
                <div className="flex items-center gap-3">
                  {log.status === 'sent' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                  <span className="font-semibold text-gray-900">{log.name}</span>
                  <span className="text-xs text-gray-500 font-mono">({log.phone})</span>
                </div>
                <div className="flex items-center gap-3">
                  {log.error && (
                    <span className="text-xs text-red-500 font-sans" title={log.error}>
                      {log.error}
                    </span>
                  )}
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-md ${
                      log.status === 'sent' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {log.status === 'sent' ? 'Sent' : 'Failed'}
                  </span>
                  <span className="text-xs text-gray-400 font-mono">{log.timestamp}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
