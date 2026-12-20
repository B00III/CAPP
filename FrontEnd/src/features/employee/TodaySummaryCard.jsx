import React from 'react';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import { Clock, MapPin, CheckCircle2, AlertCircle, ShieldAlert } from 'lucide-react';

export const TodaySummaryCard = ({ user }) => {
  // Read-only mock data for current day attendance summary
  const todaySummary = {
    checkInTime: '08:52 AM',
    checkOutTime: '05:08 PM',
    workHours: '8.2 hrs',
    status: 'On Time',
    location: 'Main HQ - Gate 1',
    device: 'Biometric Scanner A1',
    shift: user?.shift || 'Morning Standard (09:00 - 17:00)',
    lateGracePeriod: '15 mins (Compliant)',
  };

  return (
    <Card
      title="Today's Biometric Attendance Log"
      subtitle={todaySummary.shift}
      action={
        <Badge
          status={todaySummary.status}
          text={`Status: ${todaySummary.status}`}
        />
      }
    >
      <div className="space-y-4">
        {/* System Informational Notice */}
        <div className="p-3 bg-red-50/60 border border-red-100 rounded-xl flex items-center gap-2.5 text-xs text-red-800">
          <ShieldAlert size={16} className="text-red-600 shrink-0" />
          <span>
            Attendance is logged exclusively via hardware biometric fingerprint scanners at gate terminals. Frontend check-in/out is disabled.
          </span>
        </div>

        {/* Informational Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">First Biometric Punch</span>
            <p className="text-xl font-extrabold text-slate-900 font-mono mt-0.5">{todaySummary.checkInTime}</p>
            <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
              <CheckCircle2 size={12} /> Verified Biometric Scan
            </p>
          </div>

          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Second Biometric Punch</span>
            <p className="text-xl font-extrabold text-slate-900 font-mono mt-0.5">{todaySummary.checkOutTime}</p>
            <p className="text-[11px] text-slate-500 font-medium mt-1">Shift completed</p>
          </div>

          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Shift Duration</span>
            <p className="text-xl font-extrabold text-slate-900 font-mono mt-0.5">{todaySummary.workHours}</p>
            <p className="text-[11px] text-slate-500 font-medium mt-1">Standard shift met</p>
          </div>

          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">Terminal Source</span>
            <p className="text-sm font-bold text-slate-800 mt-0.5">{todaySummary.device}</p>
            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
              <MapPin size={12} className="text-red-500" /> {todaySummary.location}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default TodaySummaryCard;
