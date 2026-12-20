import React from 'react';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { Clock, MapPin, Radio, ShieldCheck, Calendar, UserCheck } from 'lucide-react';

export const AttendanceDetailsModal = ({ isOpen, onClose, record }) => {
  if (!record) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Attendance Record Details"
      maxWidth="max-w-xl"
      footer={
        <Button variant="secondary" size="md" onClick={onClose}>
          Close Details
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Record Summary Header */}
        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Date</span>
            <p className="text-lg font-extrabold text-slate-900 mt-0.5">{record.date}</p>
          </div>
          <Badge status={record.status} size="lg" />
        </div>

        {/* Granular Timestamps Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-100">
            <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold uppercase tracking-wider">
              <Clock size={16} />
              <span>Check-In Time</span>
            </div>
            <p className="text-2xl font-black text-slate-900 font-mono mt-1">
              {record.checkInTime || 'N/A'}
            </p>
          </div>

          <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-100">
            <div className="flex items-center gap-2 text-blue-700 text-xs font-bold uppercase tracking-wider">
              <Clock size={16} />
              <span>Check-Out Time</span>
            </div>
            <p className="text-2xl font-black text-slate-900 font-mono mt-1">
              {record.checkOutTime || 'In Progress'}
            </p>
          </div>
        </div>

        {/* Technical Metadata */}
        <div className="space-y-3 p-4 bg-white rounded-2xl border border-slate-200 text-sm">
          <div className="flex items-center justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500 flex items-center gap-2 font-medium">
              <MapPin size={16} className="text-red-500" /> Location
            </span>
            <span className="font-bold text-slate-800">{record.location}</span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500 flex items-center gap-2 font-medium">
              <Radio size={16} className="text-indigo-500" /> Device/Biometric ID
            </span>
            <span className="font-mono font-semibold text-slate-800">{record.device}</span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500 flex items-center gap-2 font-medium">
              <Calendar size={16} className="text-amber-500" /> Duration Logged
            </span>
            <span className="font-bold text-slate-800">{record.workHours}</span>
          </div>

          <div className="flex items-center justify-between py-2">
            <span className="text-slate-500 flex items-center gap-2 font-medium">
              <ShieldCheck size={16} className="text-emerald-500" /> Verification Status
            </span>
            <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md text-xs border border-emerald-200">
              Verified & Audit Compliant
            </span>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default AttendanceDetailsModal;
