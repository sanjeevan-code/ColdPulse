import React, { useRef, useState } from 'react';
import { VariableChip } from './VariableChip';
import { FileCode, Info, Bold, Italic, Strikethrough, Plus, Trash2, Sparkles } from 'lucide-react';
import { Button } from '../common/Button';

interface TemplateEditorProps {
  value: string;
  onChange: (val: string) => void;
  availableVariables?: string[];
}

export const TemplateEditor: React.FC<TemplateEditorProps> = ({
  value,
  onChange,
  availableVariables = ['{{name}}', '{{phone}}', '{{email}}', '{{course}}', '{{date}}'],
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [customVarName, setCustomVarName] = useState<string>('');
  const [extraVariables, setExtraVariables] = useState<string[]>([]);

  const handleInsertVariable = (variable: string) => {
    if (!textareaRef.current) {
      onChange(value + variable);
      return;
    }
    const start = textareaRef.current.selectionStart;
    const end = textareaRef.current.selectionEnd;
    const textBefore = value.substring(0, start);
    const textAfter = value.substring(end);

    const newValue = `${textBefore}${variable}${textAfter}`;
    onChange(newValue);

    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const newCursorPos = start + variable.length;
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
    const formattedVar = `{{${cleanName}}}`;
    if (!allVariables.includes(formattedVar)) {
      setExtraVariables((prev) => [...prev, formattedVar]);
    }
    handleInsertVariable(formattedVar);
    setCustomVarName('');
  };

  const handleClear = () => {
    onChange('');
  };

  const allVariables = Array.from(new Set([...availableVariables, ...extraVariables]));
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
              <p className="text-xs text-gray-500">Edit every character, add custom placeholders, and format for WhatsApp</p>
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
              className="p-1.5 text-gray-700 hover:bg-white hover:text-emerald-700 rounded-lg border border-transparent hover:border-gray-200 transition-all text-xs font-bold flex items-center gap-1"
              title="Bold selection (*text*)"
            >
              <Bold className="w-4 h-4" />
              <span className="hidden sm:inline">Bold</span>
            </button>
            <button
              type="button"
              onClick={() => handleFormatWrap('_', '_')}
              className="p-1.5 text-gray-700 hover:bg-white hover:text-emerald-700 rounded-lg border border-transparent hover:border-gray-200 transition-all text-xs italic flex items-center gap-1"
              title="Italic selection (_text_)"
            >
              <Italic className="w-4 h-4" />
              <span className="hidden sm:inline">Italic</span>
            </button>
            <button
              type="button"
              onClick={() => handleFormatWrap('~', '~')}
              className="p-1.5 text-gray-700 hover:bg-white hover:text-emerald-700 rounded-lg border border-transparent hover:border-gray-200 transition-all text-xs line-through flex items-center gap-1"
              title="Strikethrough selection (~text~)"
            >
              <Strikethrough className="w-4 h-4" />
              <span className="hidden sm:inline">Strike</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleClear}
            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors text-xs font-medium flex items-center gap-1"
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
            rows={11}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Type your WhatsApp message template here... e.g. Hello {{name}}, your {{course}} info is updated."
            className="w-full p-4 bg-gray-50/50 border border-gray-200 rounded-xl text-sm font-sans text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all leading-relaxed resize-y min-h-[220px]"
          />
        </div>

        {/* Click-to-insert Available Variables */}
        <div className="pt-2 border-t border-gray-100">
          <div className="flex items-center justify-between mb-2 text-xs font-semibold text-gray-700">
            <span className="flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-emerald-600" />
              Available Dynamic Variables (Click to insert):
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {allVariables.map((v) => (
              <VariableChip key={v} name={v} onClick={handleInsertVariable} />
            ))}
          </div>
        </div>

        {/* Add Custom Variable Form */}
        <form onSubmit={handleAddCustomVar} className="flex items-center gap-2 pt-2">
          <div className="relative flex-1">
            <span className="absolute left-3 top-2.5 text-xs text-gray-400 font-mono">{"{{"}</span>
            <input
              type="text"
              value={customVarName}
              onChange={(e) => setCustomVarName(e.target.value)}
              placeholder="custom_variable_name"
              className="w-full pl-8 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono text-gray-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
            <span className="absolute right-3 top-2.5 text-xs text-gray-400 font-mono">{"}}"}</span>
          </div>
          <Button type="submit" variant="secondary" size="sm" icon={<Plus className="w-3.5 h-3.5" />}>
            Add Variable
          </Button>
        </form>
      </div>

      <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs text-emerald-950 flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>You have full control to edit text, format words, and add any custom variables!</span>
      </div>
    </div>
  );
};
