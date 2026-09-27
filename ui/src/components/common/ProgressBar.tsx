import React from 'react';

interface ProgressBarProps {
  progress: number; // 0 to 100
  label?: string;
  showPercent?: boolean;
  subtext?: string;
  color?: 'emerald' | 'blue' | 'amber';
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  label,
  showPercent = true,
  subtext,
  color = 'emerald',
}) => {
  const clamped = Math.min(100, Math.max(0, progress));
  
  let bgFill = 'bg-emerald-600';
  if (color === 'blue') bgFill = 'bg-blue-600';
  if (color === 'amber') bgFill = 'bg-amber-500';

  return (
    <div className="w-full">
      {(label || showPercent) && (
        <div className="flex justify-between items-center mb-1.5 text-xs font-medium text-gray-700">
          <span>{label}</span>
          {showPercent && <span className="font-semibold text-gray-900">{clamped}%</span>}
        </div>
      )}
      <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden border border-gray-200/60">
        <div
          className={`h-full transition-all duration-300 rounded-full ${bgFill}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {subtext && <div className="mt-1.5 text-xs text-gray-500">{subtext}</div>}
    </div>
  );
};
