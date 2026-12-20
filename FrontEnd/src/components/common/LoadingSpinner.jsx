import React from 'react';

export const LoadingSpinner = ({ label = 'Loading...' }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 gap-3">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-4 border-red-100"></div>
        <div className="absolute inset-0 rounded-full border-4 border-red-600 border-t-transparent animate-spin"></div>
      </div>
      {label && <p className="text-sm font-semibold text-slate-600 animate-pulse">{label}</p>}
    </div>
  );
};

export default LoadingSpinner;
