import React, { useRef, useState, useMemo } from 'react';
import { VariableChip } from './VariableChip';
import { FileCode, Bold, Italic, Strikethrough, Plus, Trash2, Sparkles, Globe, AlertTriangle, User } from 'lucide-react';
import { Button } from '../common/Button';

interface TemplateEditorProps {
  value: string;
  onChange: (val: string) => void;
  availableVariables?: string[]; // Variables coming from CSV
  variableDefaults?: Record<string, string>; // Global/user-defined values
  onSetVariableDefault?: (varName: string, value: string) => void;
  onRemoveVariableDefault?: (varName: string) => void;
}

export const TemplateEditor: React.FC<TemplateEditorProps> = ({
  value,
  onChange,
  availableVariables = ['name', 'phone', 'email', 'course', 'date'],
  variableDefaults = {},
  onSetVariableDefault,
  onRemoveVariableDefault,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [customVarName, setCustomVarName] = useState<string>('');
  const [customVarValue, setCustomVarValue] = useState<string>('');
  const [isAddingGlobal, setIsAddingGlobal] = useState<boolean>(false);

  // Clean CSV variable list (without {{ }})
  const cleanCsvVars = useMemo(() => {
    return Array.from(
      new Set(
        availableVariables.map((v) => v.replace(/^\{\{|\}\}$/g, '').trim())
      )
    );
  }, [availableVariables]);

  // Extract variables present in the template text
  const templateVars = useMemo(() => {
    if (!value) return [];
    const regex = /\{\{\s*([a-zA-Z0-9_\-]+)\s*\}\}/g;
    const matches = new Set<string>();
    let match: RegExpExecArray | null;
    while ((match = regex.exec(value)) !== null) {
      if (match[1]) {
        matches.add(match[1].trim());
      }
    }
    return Array.from(matches);
  }, [value]);

  // Determine user-defined / global variables (in variableDefaults or explicitly created)
  const globalVarKeys = useMemo(() => {
    return Object.keys(variableDefaults);
  }, [variableDefaults]);

  // Identify missing variables in current template
  const missingTemplateVars = useMemo(() => {
    return templateVars.filter((v) => {
      const inCsv = cleanCsvVars.includes(v);
      const hasGlobal = Boolean(variableDefaults[v] && variableDefaults[v].trim() !== '');
      return !inCsv && !hasGlobal;
    });
  }, [templateVars, cleanCsvVars, variableDefaults]);

  const handleInsertVariable = (variable: string) => {
    const formattedVar = variable.startsWith('{{') ? variable : `{{${variable}}}`;
    if (!textareaRef.current) {
      onChange(value + formattedVar);
      return;
    }
    const start = textareaRef.current.selectionStart;
    const end = textareaRef.current.selectionEnd;
    const textBefore = value.substring(0, start);
    const textAfter = value.substring(end);

    const newValue = `${textBefore}${formattedVar}${textAfter}`;
    onChange(newValue);

    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const newCursorPos = start + formattedVar.length;
        textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
      }
    }, 50);
  };

  const handleFormatWrap = (prefix: string, suffix: string) => {
    if (!textareaRef.current) return;
    const start = textareaRef.current.selectionStart;
    const end = textareaRef.current.selectionEnd;
    const selectedText = value.substring(start, end) || 'text';
    const textBefore = value.substring(0, start);
    const textAfter = value.substring(end);

    const formatted = `${prefix}${selectedText}${suffix}`;
    const newValue = `${textBefore}${formatted}${textAfter}`;
    onChange(newValue);

    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const newCursorStart = start + prefix.length;
        const newCursorEnd = newCursorStart + selectedText.length;
        textareaRef.current.setSelectionRange(newCursorStart, newCursorEnd);
      }
    }, 50);
  };

  const handleAddCustomVar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customVarName.trim()) return;
    const cleanName = customVarName.trim().replace(/^\{\{|\}\}$/g, '').replace(/\s+/g, '_');
    
    // Save value if provided
    if (onSetVariableDefault && customVarValue.trim() !== '') {
      onSetVariableDefault(cleanName, customVarValue.trim());
    }

    handleInsertVariable(`{{${cleanName}}}`);
    setCustomVarName('');
    setCustomVarValue('');
    setIsAddingGlobal(false);
  };

  const handleClear = () => {
    onChange('');
  };

  const maxChars = 4096;
  const charCount = value.length;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs p-6 flex flex-col justify-between h-full space-y-4">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <FileCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">Message Template Editor</h3>
              <p className="text-xs text-gray-500">Edit text, manage dynamic CSV & custom variables, format for WhatsApp</p>
            </div>
          </div>
          <span className="text-xs font-mono font-semibold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-lg border border-gray-200">
            {charCount} / {maxChars}
          </span>
        </div>

        {/* Formatting Toolbar */}
        <div className="flex items-center justify-between p-2 bg-gray-50 rounded-xl border border-gray-200/80">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleFormatWrap('*', '*')}
              className="p-1.5 text-gray-700 hover:bg-white hover:text-emerald-700 rounded-lg border border-transparent hover:border-gray-200 transition-all text-xs font-bold flex items-center gap-1 cursor-pointer"
              title="Bold selection (*text*)"
            >
              <Bold className="w-4 h-4" />
              <span className="hidden sm:inline">Bold</span>
            </button>
            <button
              type="button"
              onClick={() => handleFormatWrap('_', '_')}
              className="p-1.5 text-gray-700 hover:bg-white hover:text-emerald-700 rounded-lg border border-transparent hover:border-gray-200 transition-all text-xs italic flex items-center gap-1 cursor-pointer"
              title="Italic selection (_text_)"
            >
              <Italic className="w-4 h-4" />
              <span className="hidden sm:inline">Italic</span>
            </button>
            <button
              type="button"
              onClick={() => handleFormatWrap('~', '~')}
              className="p-1.5 text-gray-700 hover:bg-white hover:text-emerald-700 rounded-lg border border-transparent hover:border-gray-200 transition-all text-xs line-through flex items-center gap-1 cursor-pointer"
              title="Strikethrough selection (~text~)"
            >
              <Strikethrough className="w-4 h-4" />
              <span className="hidden sm:inline">Strike</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleClear}
            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors text-xs font-medium flex items-center gap-1 cursor-pointer"
            title="Clear template text"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>

        {/* Textarea Input */}
        <div className="relative">
          <textarea
            ref={textareaRef}
            rows={10}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Type your message template here... e.g. Hi {{name}}, offer valid until {{expiry_date}} with {{discount}}% off at {{shop_name}}."
            className="w-full p-4 bg-gray-50/50 border border-gray-200 rounded-xl text-sm font-sans text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all leading-relaxed resize-y min-h-[200px]"
          />
        </div>

        {/* Warning Banner for Missing Template Variables */}
        {missingTemplateVars.length > 0 && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-2 animate-fadeIn">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Missing Variables ({missingTemplateVars.length}): Not in CSV & no global value set!
              </span>
            </div>
            <p className="text-[11px] text-amber-800">
              Provide values below to apply to all recipients without modifying your CSV:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {missingTemplateVars.map((varName) => (
                <div key={varName} className="flex items-center gap-2 bg-white p-2 rounded-lg border border-amber-200">
                  <span className="font-mono text-xs font-bold text-amber-800 shrink-0">
                    {"{{"}{varName}{"}}"}
                  </span>
                  <input
                    type="text"
                    placeholder={`Set value for ${varName}...`}
                    className="w-full p-1.5 text-xs bg-gray-50 border border-gray-200 rounded focus:bg-white focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    onChange={(e) => onSetVariableDefault?.(varName, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dynamic Variable Selection Panels */}
        <div className="pt-2 border-t border-gray-100 space-y-3">
          {/* CSV Variables */}
          <div>
            <div className="flex items-center justify-between mb-1.5 text-xs font-semibold text-gray-700">
              <span className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-emerald-600" />
                CSV / Contact Variables (Values per recipient):
              </span>
              <span className="text-[10px] text-gray-500 font-normal">Click to insert</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cleanCsvVars.map((v) => (
                <VariableChip key={v} name={v} type="csv" onClick={handleInsertVariable} />
              ))}
            </div>
          </div>

          {/* User-Defined Global Variables */}
          <div>
            <div className="flex items-center justify-between mb-1.5 text-xs font-semibold text-gray-700">
              <span className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-purple-600" />
                User-Defined / Global Variables (Same for all recipients):
              </span>
              <button
                type="button"
                onClick={() => setIsAddingGlobal(!isAddingGlobal)}
                className="text-[11px] font-semibold text-purple-700 hover:text-purple-900 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                {isAddingGlobal ? 'Cancel' : 'New Variable'}
              </button>
            </div>

            {globalVarKeys.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {globalVarKeys.map((v) => (
                  <VariableChip
                    key={v}
                    name={v}
                    type="global"
                    value={variableDefaults[v]}
                    onClick={handleInsertVariable}
                    onDelete={onRemoveVariableDefault}
                  />
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-gray-400 italic">No user-defined global variables created yet.</p>
            )}
          </div>
        </div>

        {/* Add Custom / Global Variable Form */}
        {(isAddingGlobal || globalVarKeys.length === 0) && (
          <form onSubmit={handleAddCustomVar} className="p-3 bg-purple-50/60 border border-purple-100 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-purple-900 flex items-center gap-1">
                <Plus className="w-3.5 h-3.5 text-purple-600" /> Define New Message Variable
              </span>
              <span className="text-[10px] text-purple-700">e.g. discount = 20 or expiry_date = 30 Sep 2026</span>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-2">
              <div className="relative flex-1 w-full">
                <span className="absolute left-2.5 top-2 text-xs text-purple-500 font-mono">{"{{"}</span>
                <input
                  type="text"
                  value={customVarName}
                  onChange={(e) => setCustomVarName(e.target.value)}
                  placeholder="variable_name"
                  className="w-full pl-7 pr-7 py-1.5 bg-white border border-purple-200 rounded-lg text-xs font-mono text-purple-900 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
                <span className="absolute right-2.5 top-2 text-xs text-purple-500 font-mono">{"}}"}</span>
              </div>
              <div className="flex-1 w-full">
                <input
                  type="text"
                  value={customVarValue}
                  onChange={(e) => setCustomVarValue(e.target.value)}
                  placeholder="Value for all recipients (e.g. 20%)"
                  className="w-full px-3 py-1.5 bg-white border border-purple-200 rounded-lg text-xs font-sans text-gray-900 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
              </div>
              <Button type="submit" size="sm" variant="secondary" icon={<Plus className="w-3.5 h-3.5" />}>
                Add Variable
              </Button>
            </div>
          </form>
        )}
      </div>

      <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs text-emerald-950 flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>Variables from CSV and custom user-defined values are automatically merged when sending!</span>
      </div>
    </div>
  );
};

