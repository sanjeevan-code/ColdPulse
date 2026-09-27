import React from 'react';
import { StatCard } from '../components/common/StatCard';
import { ProgressBar } from '../components/common/ProgressBar';
import { StatusBadge } from '../components/common/StatusBadge';
import { Button } from '../components/common/Button';
import { useCampaign } from '../context/CampaignContext';
import {
  Users,
  CheckCircle2,
  Send,
  AlertTriangle,
  Sparkles,
  Wifi,
  ArrowRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    recipients,
    activeCampaign,
    isConnected,
    accountNumber,
    history,
  } = useCampaign();

  const validCount = recipients.filter((r) => r.status === 'ready' || r.status === 'active').length;

  const totalSent = history.reduce((acc, c) => acc + (c.sent || 0), 0) + (activeCampaign ? activeCampaign.sent : 0);
  const totalFailed = history.reduce((acc, c) => acc + (c.failed || 0), 0) + (activeCampaign ? activeCampaign.failed : 0);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Connected to local Fastify backend & SQLite database.</p>
        </div>
        <div>
          <Button icon={<Sparkles className="w-4 h-4" />} onClick={() => navigate('/compose')}>
            New Campaign
          </Button>
        </div>
      </div>

      {/* Top Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Recipients"
          value={recipients.length.toLocaleString()}
          subtitle="Total in Fastify database"
          icon={<Users className="w-5 h-5" />}
        />
        <StatCard
          title="Ready to Send"
          value={validCount.toLocaleString()}
          subtitle="Validated phone numbers"
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          title="Total Sent"
          value={totalSent.toLocaleString()}
          subtitle="Processed via backend worker"
          icon={<Send className="w-5 h-5 text-blue-600" />}
        />
        <StatCard
          title="Failed Messages"
          value={totalFailed.toLocaleString()}
          subtitle="Formatting or network error"
          icon={<AlertTriangle className="w-5 h-5 text-red-600" />}
        />
      </div>

      {/* Main Grid: Active Campaign & Connection Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Campaign Card */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs space-y-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Active Campaign</span>
                <h3 className="text-lg font-bold text-gray-900 mt-1">
                  {activeCampaign ? activeCampaign.name : 'No campaign currently active'}
                </h3>
              </div>
              <StatusBadge status={activeCampaign ? (activeCampaign.status as any) : 'draft'} />
            </div>

            {activeCampaign ? (
              <div className="mt-6 p-4 bg-gray-50/80 rounded-xl border border-gray-200/60 space-y-3">
                <ProgressBar
                  progress={
                    activeCampaign.totalRecipients > 0
                      ? Math.round(((activeCampaign.sent + activeCampaign.failed) / activeCampaign.totalRecipients) * 100)
                      : 0
                  }
                  label="Campaign Progress"
                  showPercent={true}
                />
                <div className="flex justify-between items-center text-xs text-gray-600 pt-1">
                  <span>
                    <strong>{activeCampaign.sent}</strong> / {activeCampaign.totalRecipients} delivered
                  </span>
                  <span className="text-emerald-700 font-medium">Status: {activeCampaign.status}</span>
                </div>
              </div>
            ) : (
              <div className="mt-6 p-6 bg-gray-50/60 rounded-xl border border-dashed border-gray-200 text-center text-xs text-gray-500">
                Create a template and compose a message to launch a WhatsApp campaign.
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-gray-100">
            <span className="text-xs text-gray-500">Fastify Backend API: http://localhost:4000</span>
            <Button
              variant="outline"
              size="sm"
              icon={<ArrowRight className="w-4 h-4" />}
              onClick={() => navigate('/campaign')}
            >
              Manage Campaign
            </Button>
          </div>
        </div>

        {/* WhatsApp Connection Card */}
        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-2xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">WhatsApp Provider</span>
              <Wifi className={`w-5 h-5 ${isConnected ? 'text-emerald-600' : 'text-gray-400'}`} />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200/60">
                <span className="text-xs text-gray-500">Gateway Status</span>
                <StatusBadge status={isConnected ? 'connected' : 'disconnected'} />
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200/60">
                <span className="text-xs text-gray-500">Mode</span>
                <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  MOCK_WATOBOT=true
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200/60">
                <span className="text-xs text-gray-500">Account Phone</span>
                <span className="text-xs font-mono font-semibold text-gray-900">{accountNumber}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button variant="secondary" size="sm" className="w-full" onClick={() => navigate('/settings')}>
              View Settings
            </Button>
          </div>
        </div>
      </div>

      {/* Recent Campaign Activity */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-bold text-gray-900">Recent Campaigns</h3>
            <p className="text-xs text-gray-500">Audit trail of campaign dispatches recorded in backend</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/history')}>
            View All History
          </Button>
        </div>

        <div className="divide-y divide-gray-100">
          {history.length === 0 ? (
            <div className="py-6 text-center text-xs text-gray-400">No campaigns found.</div>
          ) : (
            history.slice(0, 5).map((c) => (
              <div key={c.id} className="py-3.5 flex items-center justify-between hover:bg-gray-50/50 px-2 rounded-xl transition-colors">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                    <Send className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{c.name}</p>
                    <p className="text-xs text-gray-500">{c.totalRecipients} recipients • {c.sent} sent • {c.failed} failed</p>
                  </div>
                </div>
                <StatusBadge status={c.status as any} />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
