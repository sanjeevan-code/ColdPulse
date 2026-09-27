import React, { useMemo } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { TemplateEditor } from '../components/compose/TemplateEditor';
import { MessagePreview } from '../components/compose/MessagePreview';
import { Button } from '../components/common/Button';
import { ArrowRight, Save, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const ComposePage: React.FC = () => {
  const navigate = useNavigate();
  const { template, setTemplate, recipients, addToast } = useCampaign();

  // Extract all dynamic variables from current recipient list (customData + standard fields)
  const availableVariables = useMemo(() => {
    const defaultVars = new Set(['{{name}}', '{{phone}}', '{{email}}', '{{course}}', '{{date}}']);
    recipients.forEach((r) => {
      if (r.customData && typeof r.customData === 'object') {
        Object.keys(r.customData).forEach((key) => {
          defaultVars.add(`{{${key}}}`);
        });
      }
    });
    return Array.from(defaultVars);
  }, [recipients]);

  const handleSaveDraft = () => {
    addToast('success', 'Message template draft saved successfully.');
  };

  const PRESETS = [
    {
      label: '🎓 Student Notification',
      content: `Hello {{name}},\n\nYour {{course}} information has been updated.\n\nDate: {{date}}\n\nThank you.`,
    },
    {
      label: '💼 Cold Sales Outreach',
      content: `Hi {{name}},\n\nI saw your interest in {{course}}. Would you be available for a 5-minute call on {{date}}?\n\nBest regards,`,
    },
    {
      label: '📢 Event Invitation',
      content: `Hey {{name}}! 👋\n\nDon't miss our live session on {{course}} happening on {{date}}.\n\nReply YES to reserve your seat!`,
    },
    {
      label: '💳 Payment / Renewal Alert',
      content: `Dear {{name}},\n\nThis is a quick reminder regarding your {{course}} renewal scheduled for {{date}}.\n\nThank you.`,
    },
    {
      label: '✏️ Blank Canvas',
      content: ``,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Compose Message</h1>
          <p className="text-sm text-gray-500 mt-1">Design, edit, and format message templates with live server-side preview.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" icon={<Save className="w-4 h-4" />} onClick={handleSaveDraft}>
            Save Draft
          </Button>
          <Button
            icon={<ArrowRight className="w-4 h-4" />}
            onClick={() => navigate('/preview')}
          >
            Preview & Validate Campaign
          </Button>
        </div>
      </div>

      {/* Quick Template Presets Bar */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-2xs">
        <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-gray-700">
          <Sparkles className="w-4 h-4 text-emerald-600" />
          <span>Quick Template Presets (Click to load):</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => setTemplate(preset.content)}
              className="px-3 py-1.5 bg-gray-50 hover:bg-emerald-50 text-gray-700 hover:text-emerald-800 border border-gray-200 hover:border-emerald-300 rounded-xl text-xs font-medium transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <TemplateEditor
          value={template}
          onChange={setTemplate}
          availableVariables={availableVariables}
        />
        <MessagePreview template={template} recipients={recipients} />
      </div>
    </div>
  );
};
