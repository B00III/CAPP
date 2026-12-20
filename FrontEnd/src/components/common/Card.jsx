import React from 'react';

/**
 * Reusable Card component matching CapstoneSysClient's glassmorphism and accent borders
 */
export const Card = ({
  children,
  title,
  subtitle,
  action,
  accent = true,
  className = '',
  headerClassName = '',
  bodyClassName = '',
}) => {
  return (
    <div className={`bg-white/95 backdrop-blur-xl rounded-3xl shadow-xl border border-white/20 overflow-hidden relative transition-all duration-300 hover:shadow-2xl ${className}`}>
      {/* Red accent top bar matching Capstone design */}
      {accent && (
        <div className="h-1.5 bg-gradient-to-r from-red-500 via-red-600 to-red-700 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer"></div>
        </div>
      )}

      {(title || subtitle || action) && (
        <div className={`p-6 pb-4 border-b border-slate-100 flex items-center justify-between gap-4 ${headerClassName}`}>
          <div>
            {title && <h3 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h3>}
            {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}

      <div className={`p-6 ${bodyClassName}`}>{children}</div>
    </div>
  );
};

export default Card;
