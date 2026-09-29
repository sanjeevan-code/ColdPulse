import React, { useMemo } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { TemplateEditor } from '../components/compose/TemplateEditor';
import { MessagePreview } from '../components/compose/MessagePreview';
import { Button } from '../components/common/Button';
import { ArrowRight, Save, Sparkles, SlidersHorizontal, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const ComposePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    template,
    setTemplate,
    recipients,
    variableDefaults,
    setVariableDefault,
    removeVariableDefault,
    addToast,
  } = useCampaign();

  // Dynamic extraction of all available CSV columns & variables
  const availableVariables = useMemo(() => {
    const defaultVars = new Set(['name', 'phone', 'email', 'course', 'date']);
    recipients.forEach((r) => {
      if (r.customData && typeof r.customData === 'object') {
        Object.keys(r.customData).forEach((key) => {
          defaultVars.add(key);
        });
      }
    });
    return Array.from(defaultVars);
  }, [recipients]);

  // Extract variables used inside current template string e.g. {{course}} -> "course"
  const usedTemplateVariables = useMemo(() => {
    if (!template) return [];
    const regex = /\{\{\s*([a-zA-Z0-9_\-]+)\s*\}\}/g;
    const vars = new Set<string>();
    let match: RegExpExecArray | null;
    while ((match = regex.exec(template)) !== null) {
      if (match[1]) {
        vars.add(match[1].trim());
      }
    }
    return Array.from(vars);
  }, [template]);

  const handleSaveDraft = () => {
    addToast('success', 'Message template draft saved successfully.');
  };

  const PRESETS = [
    {
      label: '🛍️ Special Offer (CSV + User Variables)',
      content: `Hi {{name}},\n\nWe are happy to offer you {{discount}}% off at {{shop_name}}.\n\nThis offer is valid until {{expiry_date}}.\n\nThank you.`,
    },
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
          <p className="text-sm text-gray-500 mt-1">Design, edit, and format message templates with flexible dynamic & custom variable support.</p>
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
          variableDefaults={variableDefaults}
          onSetVariableDefault={setVariableDefault}
          onRemoveVariableDefault={removeVariableDefault}
        />
        <MessagePreview template={template} recipients={recipients} />
      </div>

      {/* Variable Management & Coverage Audit Panel */}
      {usedTemplateVariables.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Variable Resolution & Fallback Values</h3>
                <p className="text-xs text-gray-500">
                  Manage values for CSV variables and user-defined global variables used in your template.
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              {usedTemplateVariables.length} Template Variables Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {usedTemplateVariables.map((varName) => {
              // Check if recipients have this key in base fields or customData
              const recipientsWithVar = recipients.filter((r) => {
                if (varName === 'name' && r.name) return true;
                if (varName === 'phone' && r.phone) return true;
                if (varName === 'email' && r.email) return true;
                if (varName === 'course' && r.course) return true;
                if (varName === 'date' && r.date) return true;
                return r.customData && r.customData[varName] !== undefined && String(r.customData[varName]).trim() !== '';
              }).length;

              const isFromCsv = recipientsWithVar > 0;
              const isMissingInSome = recipients.length > 0 && recipientsWithVar < recipients.length;
              const globalVal = variableDefaults[varName] || '';

              return (
                <div
                  key={varName}
                  className={`p-4 rounded-xl border transition-all ${
                    !isFromCsv && !globalVal
                      ? 'bg-amber-50/70 border-amber-300'
                      : isMissingInSome && !globalVal
                      ? 'bg-amber-50/40 border-amber-200'
                      : 'bg-gray-50/60 border-gray-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                      {"{{"}{varName}{"}}"}
                    </span>
                    <span className="text-[10px] font-medium text-gray-500">
                      {recipients.length === 0
                        ? 'No CSV recipients'
                        : isFromCsv
                        ? `${recipientsWithVar}/${recipients.length} in CSV`
                        : 'User-Defined Global'}
                    </span>
                  </div>

                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    {isFromCsv ? 'Default Fallback (if CSV row is empty):' : 'Global Value (for all recipients):'}
                  </label>

                  <input
                    type="text"
                    value={globalVal}
                    onChange={(e) => setVariableDefault(varName, e.target.value)}
                    placeholder={
                      isFromCsv
                        ? `Default fallback for {{${varName}}}...`
                        : `Enter value for {{${varName}}} (e.g. 20)`
                    }
                    className="w-full p-2 text-xs bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none font-sans"
                  />

                  {!isFromCsv && !globalVal ? (
                    <p className="text-[10px] font-semibold text-amber-700 mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 text-amber-600" />
                      Missing! Enter a value above for your campaign.
                    </p>
                  ) : isMissingInSome ? (
                    <p className="text-[10px] text-amber-700 mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 text-amber-600" />
                      Missing in {recipients.length - recipientsWithVar} CSV row(s).
                      {globalVal ? ` Fallback: "${globalVal}"` : ' Add default value!'}
                    </p>
                  ) : (
                    <p className="text-[10px] text-emerald-600 mt-1.5 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      {isFromCsv ? 'Covered by CSV' : `Global Value: "${globalVal}"`}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

