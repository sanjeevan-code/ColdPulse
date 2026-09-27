import React from 'react';

export type StatusType = 'ready' | 'invalid' | 'sent' | 'failed' | 'draft' | 'scheduled' | 'sending' | 'completed' | 'connected' | 'disconnected';

interface StatusBadgeProps {
  status: StatusType;
  label?: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label, size = 'md' }) => {
  let styles = 'bg-gray-100 text-gray-700 border-gray-200';
  let dotStyle = 'bg-gray-400';
  let text = label || status;

  switch (status) {
    case 'ready':
    case 'connected':
    case 'completed':
      styles = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      dotStyle = 'bg-emerald-500';
      break;
    case 'sent':
      styles = 'bg-blue-50 text-blue-700 border-blue-200';
      dotStyle = 'bg-blue-500';
      break;
    case 'invalid':
    case 'failed':
    case 'disconnected':
      styles = 'bg-red-50 text-red-700 border-red-200';
      dotStyle = 'bg-red-500';
      break;
    case 'sending':
      styles = 'bg-emerald-50 text-emerald-800 border-emerald-300 animate-pulse';
      dotStyle = 'bg-emerald-600 animate-ping';
      break;
    case 'scheduled':
      styles = 'bg-amber-50 text-amber-800 border-amber-200';
      dotStyle = 'bg-amber-500';
      break;
    case 'draft':
      styles = 'bg-gray-100 text-gray-600 border-gray-200';
      dotStyle = 'bg-gray-400';
      break;
  }

  const padding = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-flex items-center gap-1.5 font-medium border rounded-full capitalize ${padding} ${styles}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotStyle}`} />
      <span>{text}</span>
    </span>
  );
};
