import React, { useState, useEffect } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import type { StatusType } from '../components/common/StatusBadge';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { SearchInput } from '../components/common/SearchInput';
import { Users, CheckCircle2, AlertCircle, Send, ArrowRight, Smartphone, Filter, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiService, type MessagePreviewItem } from '../services/api';

export const PreviewPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    recipients,
    template,
    campaignName,
    variableDefaults,
    recipientVariableOverrides,
    addToast,
  } = useCampaign();

  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [isTestModalOpen, setIsTestModalOpen] = useState<boolean>(false);
  const [testPhone, setTestPhone] = useState<string>('+91 98765 43210');
  const [isSendingTest, setIsSendingTest] = useState<boolean>(false);

  const [backendPreviews, setBackendPreviews] = useState<MessagePreviewItem[]>([]);
  const [isLoadingPreviews, setIsLoadingPreviews] = useState<boolean>(false);

  useEffect(() => {
    if (recipients.length === 0 || !template) return;

    const fetchPreviews = async () => {
      setIsLoadingPreviews(true);
      try {
        const recipientIds = recipients.map((r) => r.id);
        const data = await apiService.previewMessages(template, recipientIds, variableDefaults, recipientVariableOverrides);
        setBackendPreviews(data);
      } catch (err: any) {
        addToast('error', err.message || 'Failed to generate message previews from backend.');
      } finally {
        setIsLoadingPreviews(false);
      }
    };

    fetchPreviews();
  }, [recipients, template, variableDefaults, recipientVariableOverrides, addToast]);

  const totalCount = recipients.length;
  const validCount = recipients.filter((r) => r.status === 'ready' || r.status === 'active').length;
  const invalidCount = recipients.filter((r) => r.status === 'invalid').length;

  const previewMap = new Map(backendPreviews.map((p) => [p.recipientId, p]));

  const filtered = recipients.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(search.toLowerCase()) || r.phone.includes(search);
    if (!matchesSearch) return false;
    if (filter === 'all') return true;
    return r.status === filter;
  });

  const handleSendTestMessage = async () => {
    setIsSendingTest(true);
    try {
      const sampleMsg = backendPreviews.length > 0
        ? (backendPreviews[0].message || backendPreviews[0].renderedMessage || template)
        : template;
      const res = await apiService.sendTestMessage(testPhone, sampleMsg);
      setIsTestModalOpen(false);
      if (res.success) {
        addToast('success', `Mock test message dispatched to ${testPhone}! ID: ${res.messageId || 'mock-id'}`);
      } else {
        addToast('error', res.error || 'Test message failed');
      }
    } catch (err: any) {
      addToast('error', err.message || 'Failed to send test message via Fastify API.');
    } finally {
      setIsSendingTest(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            Backend Source of Truth
          </span>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight mt-1.5">Review & Preview Campaign</h1>
          <p className="text-sm text-gray-500">
            Campaign: <span className="font-semibold text-gray-900">{campaignName}</span>
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" icon={<Smartphone className="w-4 h-4" />} onClick={() => setIsTestModalOpen(true)}>
            Send Test Message
          </Button>
          <Button
            icon={<ArrowRight className="w-4 h-4" />}
            onClick={() => navigate('/campaign')}
          >
            Continue to Campaign
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Recipients" value={totalCount} icon={<Users className="w-5 h-5" />} />
        <StatCard
          title="Valid"
          value={validCount}
          subtitle="Ready for WhatsApp"
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          title="Invalid"
          value={invalidCount}
          subtitle="Skipped automatically"
          icon={<AlertCircle className="w-5 h-5 text-red-600" />}
        />
        <StatCard
          title="Estimated Messages"
          value={validCount}
          subtitle="1 message per recipient"
          icon={<Send className="w-5 h-5 text-blue-600" />}
        />
      </div>

      {/* Main Merged Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-4 bg-gray-50/50">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search verified recipient messages..."
            className="w-full sm:w-80"
          />

          <div className="flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-gray-400 mr-1" />
            {['all', 'ready', 'active', 'invalid'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${
                  filter === f
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          {isLoadingPreviews ? (
            <div className="p-12 text-center text-gray-500 flex flex-col items-center gap-3">
              <RefreshCw className="w-6 h-6 text-emerald-600 animate-spin" />
              <p className="text-sm font-medium">Generating message previews from Fastify backend...</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  <th className="p-4">Recipient</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Personalized Message (Fastify Rendered)</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filtered.map((r) => {
                  const prev = previewMap.get(r.id);
                  let clientFallback = template;
                  const dataDict: Record<string, any> = {
                    name: r.name,
                    phone: r.phone,
                    email: r.email || '',
                    course: r.course || '',
                    date: r.date || '',
                    ...(r.customData || {}),
                    ...variableDefaults,
                  };
                  Object.entries(dataDict).forEach(([key, val]) => {
                    if (val !== undefined && val !== null && String(val).trim() !== '') {
                      const reg = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
                      clientFallback = clientFallback.replace(reg, String(val));
                    }
                  });

                  const renderedText = prev
                    ? (prev.message || prev.renderedMessage)
                    : clientFallback;

                  return (
                    <tr key={r.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="p-4 font-semibold text-gray-900 whitespace-nowrap">{r.name}</td>
                      <td className="p-4 font-mono text-gray-700 text-xs whitespace-nowrap">{r.phone}</td>
                      <td className="p-4 text-gray-800 text-xs max-w-md">
                        <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-200/60 font-sans whitespace-pre-wrap">
                          {renderedText}
                        </div>
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <StatusBadge status={r.status as StatusType} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Test Message Modal */}
      <Modal
        isOpen={isTestModalOpen}
        onClose={() => setIsTestModalOpen(false)}
        title="Send Test Verification Message"
        subtitle="Send a single test message to verify template formatting on WhatsApp."
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Target Phone Number</label>
            <input
              type="text"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
              className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-mono focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200 text-xs text-emerald-800">
            <span className="font-semibold">Test Message Dispatch:</span> Sends a single verification message via Fastify Gateway API.
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
            <Button variant="outline" onClick={() => setIsTestModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSendTestMessage} isLoading={isSendingTest}>
              Send Test Message
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
