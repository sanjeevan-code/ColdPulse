import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { UploadCloud, FileText, CheckCircle2, AlertCircle, XCircle } from 'lucide-react';
import { useCampaign } from '../../context/CampaignContext';
import type { CsvImportResult } from '../../services/api';

interface FileUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FileUploadModal: React.FC<FileUploadModalProps> = ({ isOpen, onClose }) => {
  const { importCSVFile, confirmImportRows, addToast } = useCampaign();
  const [step, setStep] = useState<'upload' | 'summary'>('upload');
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [fileName, setFileName] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [importResult, setImportResult] = useState<CsvImportResult | null>(null);

  const processFile = async (file: File) => {
    setIsProcessing(true);
    setFileName(file.name);
    try {
      const result = await importCSVFile(file);
      setImportResult(result);
      setStep('summary');
    } catch (err: any) {
      // Error handles in context toast
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUseSampleCSV = async () => {
    const sampleContent = `Name,Phone Number,Email Address,Course,Date
Sanjeev Kumar,+91 98765 43210,sanjeev@example.com,B.Sc Computer Science,26 Sep 2026
Anita Sharma,+91 98123 45678,anita@example.com,BCA,26 Sep 2026
Rahul Verma,+91 97111 22233,rahul@example.com,B.Tech IT,26 Sep 2026
Pooja Patel,12345,invalid-email,B.Sc IT,26 Sep 2026
Vikram Singh,+91 99887 76655,vikram@example.com,MCA,26 Sep 2026`;

    const blob = new Blob([sampleContent], { type: 'text/csv' });
    const file = new File([blob], 'sample_students_2026.csv', { type: 'text/csv' });
    await processFile(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleConfirmImport = async () => {
    if (!importResult || importResult.rows.length === 0) return;
    setIsProcessing(true);
    try {
      await confirmImportRows(importResult.rows);
      handleReset();
      onClose();
    } catch (err: any) {
      addToast('error', err.message || 'Import failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setStep('upload');
    setFileName('');
    setImportResult(null);
  };

  const handleModalClose = () => {
    handleReset();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleModalClose}
      title="Import Recipients CSV"
      subtitle={step === 'upload' ? 'Upload a CSV file to validate contacts on backend.' : 'Review CSV validation result from Fastify backend.'}
      maxWidth="lg"
    >
      {step === 'upload' ? (
        <div className="space-y-5">
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-8 text-center transition-colors ${
              dragActive ? 'border-emerald-500 bg-emerald-50/50' : 'border-gray-300 bg-gray-50/50 hover:bg-gray-50'
            }`}
          >
            <div className="flex flex-col items-center">
              <div className="p-3 bg-white rounded-2xl border border-gray-200 shadow-2xs mb-3 text-emerald-600">
                <UploadCloud className="w-8 h-8" />
              </div>
              <p className="text-sm font-semibold text-gray-900">Drop CSV here or click to browse</p>
              <p className="text-xs text-gray-500 mt-1">Supported formats: CSV files up to 10MB</p>
              <div className="mt-4">
                <label className="cursor-pointer inline-flex items-center px-4 py-2 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-700 shadow-2xs hover:bg-gray-50">
                  {isProcessing ? 'Uploading CSV...' : 'Choose CSV File'}
                  <input
                    type="file"
                    accept=".csv"
                    className="hidden"
                    disabled={isProcessing}
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        processFile(e.target.files[0]);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-xs text-gray-600 leading-relaxed">
            <span className="font-semibold text-gray-900">Backend Validation Rule:</span> CSV will be parsed and validated by Fastify backend using <code className="bg-white px-1.5 py-0.5 rounded border text-emerald-700">libphonenumber-js</code>. Numbers with international/E.164 formats (e.g. <code className="bg-white px-1.5 py-0.5 rounded border text-emerald-700">+919876543210</code>) are automatically normalized.
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
            <Button variant="outline" onClick={handleModalClose}>
              Cancel
            </Button>
            <Button onClick={handleUseSampleCSV} isLoading={isProcessing}>
              Use Sample CSV
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* File summary header */}
          <div className="flex items-center justify-between p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-emerald-600" />
              <div>
                <p className="text-sm font-semibold text-emerald-950">{fileName}</p>
                <p className="text-xs text-emerald-700">Backend validation report generated</p>
              </div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>

          {/* Verification Metrics Grid */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-center">
              <span className="text-xs text-gray-500 block">Total Rows</span>
              <span className="text-xl font-bold text-gray-900">{importResult?.totalRows || 0}</span>
            </div>
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
              <span className="text-xs text-emerald-700 block">Valid Rows</span>
              <span className="text-xl font-bold text-emerald-900">{importResult?.validRows || 0}</span>
            </div>
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-center">
              <span className="text-xs text-red-700 block">Invalid Rows</span>
              <span className="text-xl font-bold text-red-900">{importResult?.invalidRows || 0}</span>
            </div>
          </div>

          {/* Validation Errors Box */}
          {Boolean(importResult?.errors && importResult.errors.length > 0) && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
              <p className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                Validation Warnings ({(importResult?.errors || []).length}):
              </p>
              <ul className="text-xs text-amber-800 list-disc list-inside space-y-0.5 max-h-24 overflow-y-auto">
                {(importResult?.errors || []).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Parsed Rows Preview Table */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">Recipient Rows Preview</h4>
            <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
                  <tr>
                    <th className="p-2.5">Row</th>
                    <th className="p-2.5">Name</th>
                    <th className="p-2.5">Phone</th>
                    <th className="p-2.5">Email</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-sans">
                  {(importResult?.rows || []).map((row, idx) => (
                    <tr key={idx} className={row.valid ? 'hover:bg-gray-50' : 'bg-red-50/40'}>
                      <td className="p-2.5 text-gray-400">{row.rowNumber}</td>
                      <td className="p-2.5 font-medium text-gray-900">{row.name}</td>
                      <td className="p-2.5 font-mono text-gray-700">{row.normalizedPhone || row.phone}</td>
                      <td className="p-2.5 text-gray-600">{row.email || '-'}</td>
                      <td className="p-2.5">
                        {row.valid ? (
                          <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-medium">
                            Valid
                          </span>
                        ) : (
                          <span className="text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200 font-medium inline-flex items-center gap-1">
                            <XCircle className="w-3 h-3" />
                            {row.phoneError || 'Invalid'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-between items-center pt-3 border-t border-gray-100">
            <Button variant="ghost" onClick={() => setStep('upload')}>
              Back to Upload
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleModalClose}>
                Cancel
              </Button>
              <Button onClick={handleConfirmImport} isLoading={isProcessing}>
                Confirm & Save {importResult?.validRows} Valid Recipients
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};
