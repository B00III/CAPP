import React, { useState, useEffect } from 'react';
import AttendanceHistory from '../employee/AttendanceHistory';
import TeamAttendance from '../manager/TeamAttendance';
import { isManager, isAdministrator } from '../../utils/roleUtils';
import { User, Users, Building2 } from 'lucide-react';

export const AttendancePage = ({ user, navigationParams }) => {
  // Determine initial tab from navigationParams or role default
  const defaultTab = navigationParams?.initialFilters ? 'scoped' : 'scoped';
  const [activeTab, setActiveTab] = useState(defaultTab);

  useEffect(() => {
    if (navigationParams?.initialFilters) {
      setActiveTab('scoped');
    }
  }, [navigationParams]);

  // Employee role can only view personal attendance
  const isPrivilegedUser = isManager(user) || isAdministrator(user);

  if (!isPrivilegedUser) {
    return <AttendanceHistory user={user} navigationParams={navigationParams} />;
  }

  const scopedTabTitle = isAdministrator(user) ? 'Organization Attendance' : 'Team Attendance';
  const scopedTabSubtitle = isAdministrator(user)
    ? 'All organization employees biometric records'
    : 'Team member biometric attendance roster';

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Tab Header Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('my')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all duration-200 ${
            activeTab === 'my'
              ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
              : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <User size={16} />
          <span>My Attendance</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('scoped')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all duration-200 ${
            activeTab === 'scoped'
              ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
              : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
          }`}
        >
          {isAdministrator(user) ? <Building2 size={16} /> : <Users size={16} />}
          <span>{scopedTabTitle}</span>
        </button>
      </div>

      {/* Active Tab View Content */}
      <div>
        {activeTab === 'my' ? (
          <AttendanceHistory user={user} navigationParams={navigationParams} />
        ) : (
          <TeamAttendance
            user={user}
            navigationParams={navigationParams}
            title={scopedTabTitle}
            subtitle={scopedTabSubtitle}
          />
        )}
      </div>
    </div>
  );
};

export default AttendancePage;
