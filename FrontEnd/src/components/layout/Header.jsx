import React, { useState, useEffect } from 'react';
import { getUserRole } from '../../utils/roleUtils';
import { Clock } from 'lucide-react';

export const Header = ({ user }) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const userName = user?.fullNameEn || 'Employee';
  const roleName = getUserRole(user);

  return (
    <header className="w-full flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-200/80 animate-in fade-in slide-in-from-top-4 duration-500">
      <div>
        <div className="text-sm font-semibold text-slate-500">Welcome back,</div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
          <span className="bg-gradient-to-r from-slate-900 via-red-600 to-red-700 bg-clip-text text-transparent">
            {userName}
          </span>
          <span className="text-xs px-3 py-1 bg-red-50 text-red-700 font-bold rounded-full border border-red-200 uppercase tracking-wider">
            {roleName}
          </span>
        </h1>
      </div>

      {/* Real-time Clock Badge */}
      <div className="flex items-center gap-3 px-4 py-2 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
          <Clock className="w-4 h-4" />
        </div>
        <div className="flex flex-col">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Current Time</span>
          <span className="text-sm font-mono font-bold text-slate-800">
            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
        </div>
      </div>
    </header>
  );
};

export default Header;
