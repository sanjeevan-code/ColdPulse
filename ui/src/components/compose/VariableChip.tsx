import React from 'react';
import { Tag } from 'lucide-react';

interface VariableChipProps {
  name: string;
  onClick: (name: string) => void;
}

export const VariableChip: React.FC<VariableChipProps> = ({ name, onClick }) => {
  return (
    <button
      type="button"
      onClick={() => onClick(name)}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 transition-colors shadow-2xs group cursor-pointer"
      title={`Click to insert ${name}`}
    >
      <Tag className="w-3 h-3 text-emerald-600 group-hover:scale-110 transition-transform" />
      <span>{name}</span>
    </button>
  );
};
