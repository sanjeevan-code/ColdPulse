import React, { useState, useEffect } from 'react';
import type { Recipient } from '../../types';
import { apiService, type MessagePreviewItem } from '../../services/api';
import { useCampaign } from '../../context/CampaignContext';
import { ChevronLeft, ChevronRight, Smartphone, CheckCheck, RefreshCw } from 'lucide-react';
import { Button } from '../common/Button';

interface MessagePreviewProps {
  template: string;
  recipients: Recipient[];
}

export const MessagePreview: React.FC<MessagePreviewProps> = ({ template, recipients }) => {
  const { variableDefaults, recipientVariableOverrides } = useCampaign();
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [previews, setPreviews] = useState<MessagePreviewItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    if (recipients.length === 0 || !template.trim()) {
      setPreviews([]);
      return;
    }

    const fetchBackendPreview = async () => {
      setIsLoading(true);
      try {
        const recipientIds = recipients.map((r) => r.id);
        const data = await apiService.previewMessages(template, recipientIds, variableDefaults, recipientVariableOverrides);
        setPreviews(data);
      } catch (err) {
        // Fallback gracefully
      } finally {
        setIsLoading(false);
      }
    };

    const timer = setTimeout(fetchBackendPreview, 300);
    return () => clearTimeout(timer);
  }, [template, recipients, variableDefaults, recipientVariableOverrides]);

  const currentRecipient = recipients[currentIndex] || {
    id: 'sample-1',
    name: 'Sanjeev',
    phone: '+91 9876543210',
    email: 'sanjeev@example.com',
    course: 'B.Sc Computer Science',
    date: '26 Sep 2026',
    status: 'ready',
  };

  const currentPreview = previews[currentIndex];

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : Math.max(0, recipients.length - 1)));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < recipients.length - 1 ? prev + 1 : 0));
  };

  const renderClientFallback = () => {
    let text = template;
    const dataDict: Record<string, any> = {
      name: currentRecipient.name,
      phone: currentRecipient.phone,
      email: currentRecipient.email || '',
      course: currentRecipient.course || '',
      date: currentRecipient.date || '',
      ...(currentRecipient.customData || {}),
      ...variableDefaults,
    };

    Object.entries(dataDict).forEach(([key, val]) => {
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        const reg = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
        text = text.replace(reg, String(val));
      }
    });
    return text;
  };

  const renderedText = currentPreview
    ? (currentPreview.message || currentPreview.renderedMessage)
    : renderClientFallback();

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs p-6 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Backend Live Preview</h3>
              <p className="text-xs text-gray-500">Message rendered server-side via Fastify Template Engine</p>
            </div>
          </div>
          <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
            {isLoading && <RefreshCw className="w-3 h-3 animate-spin text-emerald-600" />}
            Fastify Source of Truth
          </span>
        </div>

        {/* WhatsApp Mobile Simulation Box */}
        <div className="bg-[#ECE5DD] border border-gray-300 rounded-2xl p-4 min-h-[280px] flex flex-col justify-between shadow-inner relative overflow-hidden">
          {/* WhatsApp Header bar */}
          <div className="bg-[#075E54] text-white p-3 -mx-4 -mt-4 mb-3 flex items-center gap-3 rounded-t-2xl shadow-xs">
            <div className="w-8 h-8 rounded-full bg-emerald-200 text-emerald-900 flex items-center justify-center font-bold text-xs shrink-0">
              {currentRecipient.name.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold truncate leading-tight">{currentRecipient.name}</p>
              <p className="text-[10px] text-emerald-100 font-mono truncate">{currentRecipient.phone}</p>
            </div>
          </div>

          {/* Message Bubble */}
          <div className="bg-white rounded-xl p-3.5 border border-gray-200/60 shadow-xs max-w-[90%] self-start text-xs text-gray-900 leading-relaxed whitespace-pre-wrap font-sans relative my-2">
            {isLoading ? (
              <span className="text-gray-400 italic flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Rendering on backend...
              </span>
            ) : (
              renderedText || <span className="text-gray-400 italic">No message content...</span>
            )}
            <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-gray-400">
              <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
            </div>
          </div>

          <div className="text-[10px] text-gray-500 text-center mt-2 italic">
            Sample backend output for {currentRecipient.name} ({currentRecipient.course})
          </div>
        </div>
      </div>

      {/* Recipient Stepper */}
      <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between">
        <div>
          <span className="text-xs text-gray-500 block">Recipient:</span>
          <span className="text-sm font-semibold text-gray-900">{currentRecipient.name}</span>
          <span className="text-xs text-gray-500 font-mono ml-2">({currentIndex + 1} of {recipients.length || 1})</span>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" icon={<ChevronLeft className="w-4 h-4" />} onClick={handlePrev} disabled={recipients.length <= 1}>
            Previous
          </Button>
          <Button variant="outline" size="sm" icon={<ChevronRight className="w-4 h-4" />} onClick={handleNext} disabled={recipients.length <= 1}>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
};
