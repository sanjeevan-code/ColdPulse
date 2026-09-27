import React, { useState, useEffect } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { StatusBadge } from '../components/common/StatusBadge';
import type { StatusType } from '../components/common/StatusBadge';
import { Button } from '../components/common/Button';
import { SearchInput } from '../components/common/SearchInput';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import type { Campaign } from '../types';
import { Eye, Copy, Trash2, RefreshCw } from 'lucide-react';
import { apiService } from '../services/api';

export const HistoryPage: React.FC = () => {
  const { history, isLoadingHistory, fetchHistory, deleteCampaignFromHistory, duplicateCampaignInHistory, addToast } = useCampaign();

  const [search, setSearch] = useState<string>('');
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [campaignDetails, setCampaignDetails] = useState<any>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState<boolean>(false);
  const [campaignToDelete, setCampaignToDelete] = useState<string | null>(null);

  useEffect(() => {
    fetchHistory(search);
  }, [search, fetchHistory]);

  const handleViewDetails = async (c: Campaign) => {
    setSelectedCampaign(c);
    setIsLoadingDetails(true);
    try {
      const details = await apiService.getCampaign(c.id);
      setCampaignDetails(details);
    } catch (err: any) {
      addToast('error', err.message || 'Failed to load details');
    } finally {
      setIsLoadingDetails(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Campaign History</h1>
          <p className="text-sm text-gray-500 mt-1">Review prior WhatsApp dispatches, statistics, and audit reports from SQLite database.</p>
        </div>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search campaign history..."
          className="w-full sm:w-72"
        />
      </div>

      {/* History Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
        {isLoadingHistory ? (
          <div className="p-12 text-center text-gray-500 flex flex-col items-center gap-3">
            <RefreshCw className="w-6 h-6 text-emerald-600 animate-spin" />
            <p className="text-sm font-medium">Loading campaign history from Fastify backend...</p>
          </div>
        ) : history.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No campaign history recorded in backend database.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  <th className="p-4">Campaign</th>
                  <th className="p-4">Created</th>
                  <th className="p-4 text-center">Recipients</th>
                  <th className="p-4 text-center">Sent</th>
                  <th className="p-4 text-center">Failed</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {history.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="p-4 font-bold text-gray-900">{c.name}</td>
                    <td className="p-4 text-xs text-gray-500 whitespace-nowrap">{c.createdAt}</td>
                    <td className="p-4 text-center font-mono font-medium text-gray-700">{c.totalRecipients}</td>
                    <td className="p-4 text-center font-mono font-semibold text-emerald-600">{c.sent}</td>
                    <td className="p-4 text-center font-mono font-semibold text-red-600">{c.failed}</td>
                    <td className="p-4 whitespace-nowrap">
                      <StatusBadge status={c.status as StatusType} />
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleViewDetails(c)}
                          className="p-1.5 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => duplicateCampaignInHistory(c.id)}
                          className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Duplicate Campaign"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setCampaignToDelete(c.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Campaign"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedCampaign && (
        <Modal
          isOpen={!!selectedCampaign}
          onClose={() => {
            setSelectedCampaign(null);
            setCampaignDetails(null);
          }}
          title={`Campaign Audit: ${selectedCampaign.name}`}
          subtitle={`Created on ${selectedCampaign.createdAt}`}
          maxWidth="md"
        >
          <div className="space-y-4">
            {isLoadingDetails ? (
              <div className="p-8 text-center text-gray-500 flex flex-col items-center gap-2">
                <RefreshCw className="w-5 h-5 text-emerald-600 animate-spin" />
                <p className="text-xs">Fetching audit metrics from server...</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                    <span className="text-xs text-gray-500 block">Total Recipients</span>
                    <span className="text-lg font-bold text-gray-900">{campaignDetails?.total ?? selectedCampaign.totalRecipients}</span>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                    <span className="text-xs text-emerald-700 block">Successfully Sent</span>
                    <span className="text-lg font-bold text-emerald-900">{campaignDetails?.sent ?? selectedCampaign.sent}</span>
                  </div>
                  <div className="p-3 bg-red-50 rounded-xl border border-red-200">
                    <span className="text-xs text-red-700 block">Failed Messages</span>
                    <span className="text-lg font-bold text-red-900">{campaignDetails?.failed ?? selectedCampaign.failed}</span>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                    <span className="text-xs text-gray-500 block">Status</span>
                    <StatusBadge status={(campaignDetails?.status || selectedCampaign.status) as StatusType} />
                  </div>
                </div>

                <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-xs text-gray-600 space-y-1">
                  <p><strong>Campaign ID:</strong> <code className="font-mono text-emerald-800">{selectedCampaign.id}</code></p>
                  <p><strong>Started At:</strong> {campaignDetails?.startedAt ? new Date(campaignDetails.startedAt).toLocaleString() : 'N/A'}</p>
                  <p><strong>Completed At:</strong> {campaignDetails?.completedAt ? new Date(campaignDetails.completedAt).toLocaleString() : 'In progress/Draft'}</p>
                </div>
              </>
            )}

            <div className="flex justify-end pt-3 border-t border-gray-100">
              <Button variant="outline" onClick={() => { setSelectedCampaign(null); setCampaignDetails(null); }}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!campaignToDelete}
        onClose={() => setCampaignToDelete(null)}
        onConfirm={async () => {
          if (campaignToDelete) {
            await deleteCampaignFromHistory(campaignToDelete);
            setCampaignToDelete(null);
          }
        }}
        title="Delete Campaign Record"
        message="Are you sure you want to remove this campaign record from backend database history?"
        confirmLabel="Delete"
        variant="danger"
      />
    </div>
  );
};
