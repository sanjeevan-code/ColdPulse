import React from 'react';
import { Globe, User, AlertTriangle, X } from 'lucide-react';

export interface VariableChipProps {
  name: string;
  type?: 'csv' | 'global' | 'missing';
  value?: string;
  onClick: (name: string) => void;
  onDelete?: (name: string) => void;
}

export const VariableChip: React.FC<VariableChipProps> = ({
  name,
  type = 'csv',
  value,
  onClick,
  onDelete,
}) => {
  const formattedName = name.startsWith('{{') ? name : `{{${name}}}`;

  const styles = {
    csv: {
      bg: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200 hover:border-emerald-300',
      icon: <User className="w-3 h-3 text-emerald-600" />,
      label: 'CSV',
    },
    global: {
      bg: 'bg-purple-50 hover:bg-purple-100 text-purple-900 border-purple-200 hover:border-purple-300',
      icon: <Globe className="w-3 h-3 text-purple-600" />,
      label: 'Global',
    },
    missing: {
      bg: 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300 hover:border-amber-400',
      icon: <AlertTriangle className="w-3 h-3 text-amber-600 animate-pulse" />,
      label: 'Missing',
    },
  }[type];

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono font-medium border transition-all shadow-2xs group ${styles.bg}`}
    >
      <button
        type="button"
        onClick={() => onClick(formattedName)}
        className="inline-flex items-center gap-1.5 cursor-pointer focus:outline-none"
        title={`Click to insert ${formattedName} into message`}
      >
        {styles.icon}
        <span className="font-semibold">{formattedName}</span>
        {value !== undefined && value !== '' && (
          <span className="text-[10px] font-sans px-1.5 py-0.5 rounded bg-white/80 border border-purple-200 text-purple-800 font-medium truncate max-w-[120px]">
            = "{value}"
          </span>
        )}
      </button>

      {onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(name);
          }}
          className="text-gray-400 hover:text-red-600 p-0.5 rounded hover:bg-white/60 transition-colors cursor-pointer"
          title={`Remove variable ${formattedName}`}
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};

