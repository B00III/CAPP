import React from 'react';
import { STATUS_COLORS, ATTENDANCE_STATUS } from '../../utils/statusConstants';

/**
 * Status Badge Component for Attendance logs & User statuses
 */
export const Badge = ({ status, text, size = 'md', className = '' }) => {
  const statusKey = status || text || ATTENDANCE_STATUS.ON_TIME;
  const colorScheme = STATUS_COLORS[statusKey] || {
    bg: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-500',
  };

  const sizes = {
    sm: 'px-2.5 py-0.5 text-xs',
    md: 'px-3 py-1 text-xs font-semibold',
    lg: 'px-4 py-1.5 text-sm font-bold',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 border rounded-full ${colorScheme.bg} ${sizes[size]} ${className}`}>
      <span className={`w-2 h-2 rounded-full ${colorScheme.dot} animate-pulse`}></span>
      <span>{text || statusKey}</span>
    </span>
  );
};

export default Badge;
