import React, { useState, useEffect } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { SearchInput } from '../components/common/SearchInput';
import { StatusBadge } from '../components/common/StatusBadge';
import type { StatusType } from '../components/common/StatusBadge';
import { Button } from '../components/common/Button';
import { FileUploadModal } from '../components/recipients/FileUploadModal';
import { EmptyState } from '../components/common/EmptyState';
import { UploadCloud, Trash2, Download, Filter, AlertCircle, RefreshCw } from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export const RecipientsPage: React.FC = () => {
  const { recipients, isLoadingRecipients, fetchRecipients, deleteRecipient, deleteRecipients, addToast } = useCampaign();

  const [search, setSearch] = useState<string>('');
  const [filter, setFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [isUploadOpen, setIsUploadOpen] = useState<boolean>(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [singleToDelete, setSingleToDelete] = useState<string | null>(null);

  useEffect(() => {
    fetchRecipients(search, filter === 'all' ? undefined : filter);
  }, [search, filter, fetchRecipients]);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(recipients.map((r) => r.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleExport = () => {
    const headers = ['Name', 'Phone', 'Email', 'Course', 'Date', 'Status'];
    const rows = recipients.map((r) => [r.name, r.phone, r.email, r.course, r.date, r.status]);
    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `watoflow_recipients_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast('success', `Exported ${recipients.length} recipients to CSV.`);
  };

  const confirmBatchDelete = async () => {
    await deleteRecipients(selectedIds);
    setSelectedIds([]);
    setIsDeleteModalOpen(false);
  };

  const confirmSingleDelete = async () => {
    if (singleToDelete) {
      await deleteRecipient(singleToDelete);
      setSelectedIds(selectedIds.filter((id) => id !== singleToDelete));
      setSingleToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Recipients</h1>
          <p className="text-sm text-gray-500 mt-1">Import and manage contacts from SQLite database via Fastify API.</p>
        </div>
        <div className="flex gap-2">
          {selectedIds.length > 0 && (
            <Button
              variant="danger"
              icon={<Trash2 className="w-4 h-4" />}
              onClick={() => setIsDeleteModalOpen(true)}
            >
              Delete Selected ({selectedIds.length})
            </Button>
          )}
          <Button variant="outline" icon={<Download className="w-4 h-4" />} onClick={handleExport}>
            Export CSV
          </Button>
          <Button icon={<UploadCloud className="w-4 h-4" />} onClick={() => setIsUploadOpen(true)}>
            Upload CSV
          </Button>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search recipients by name, phone, email, or course..."
          className="w-full sm:w-80"
        />

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          <Filter className="w-4 h-4 text-gray-400 shrink-0 mr-1" />
          {['all', 'ready', 'active', 'invalid', 'sent', 'failed'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all shrink-0 ${
                filter === f
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Recipients Data Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
        {isLoadingRecipients ? (
          <div className="p-12 text-center text-gray-500 flex flex-col items-center gap-3">
            <RefreshCw className="w-6 h-6 text-emerald-600 animate-spin" />
            <p className="text-sm font-medium">Loading recipients from Fastify backend...</p>
          </div>
        ) : recipients.length === 0 ? (
          <EmptyState
            title="No recipients found"
            description={
              search
                ? `No recipient matching "${search}" was found in backend database.`
                : 'Upload a CSV file to import recipients into your backend library.'
            }
            actionLabel="Upload CSV"
            onAction={() => setIsUploadOpen(true)}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  <th className="p-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        recipients.length > 0 &&
                        selectedIds.length === recipients.length
                      }
                      onChange={handleSelectAll}
                      className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                  </th>
                  <th className="p-4">Name</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Course</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {recipients.map((r) => {
                  const isSelected = selectedIds.includes(r.id);
                  return (
                    <tr
                      key={r.id}
                      className={`hover:bg-gray-50/60 transition-colors ${
                        isSelected ? 'bg-emerald-50/30' : ''
                      }`}
                    >
                      <td className="p-4 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectOne(r.id)}
                          className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                        />
                      </td>
                      <td className="p-4 font-semibold text-gray-900">{r.name}</td>
                      <td className="p-4 font-mono text-gray-700 text-xs">{r.phone}</td>
                      <td className="p-4 text-gray-600 text-xs">{r.email || '-'}</td>
                      <td className="p-4 text-gray-800 font-medium text-xs">{r.course}</td>
                      <td className="p-4 text-gray-500 text-xs whitespace-nowrap">{r.date}</td>
                      <td className="p-4">
                        <StatusBadge status={r.status as StatusType} />
                        {r.errorMessage && (
                          <span
                            className="ml-2 text-xs text-red-500 inline-flex items-center"
                            title={r.errorMessage}
                          >
                            <AlertCircle className="w-3.5 h-3.5 inline mr-0.5" />
                            {r.errorMessage}
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => setSingleToDelete(r.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete recipient"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="p-4 bg-gray-50/60 border-t border-gray-200 text-xs text-gray-500 flex justify-between items-center">
          <span>Showing {recipients.length} recipients from backend source of truth</span>
          <span>{recipients.filter((r) => r.status === 'ready' || r.status === 'active').length} valid phone numbers ready for WhatsApp</span>
        </div>
      </div>

      {/* CSV Upload Modal */}
      <FileUploadModal isOpen={isUploadOpen} onClose={() => setIsUploadOpen(false)} />

      {/* Confirm Batch Delete Modal */}
      <ConfirmDialog
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmBatchDelete}
        title="Delete Selected Recipients"
        message={`Are you sure you want to delete ${selectedIds.length} selected recipients? This action will remove them from the database.`}
        confirmLabel="Delete Recipients"
        variant="danger"
      />

      {/* Confirm Single Delete Modal */}
      <ConfirmDialog
        isOpen={!!singleToDelete}
        onClose={() => setSingleToDelete(null)}
        onConfirm={confirmSingleDelete}
        title="Delete Recipient"
        message="Are you sure you want to remove this contact from your database?"
        confirmLabel="Delete"
        variant="danger"
      />
    </div>
  );
};
