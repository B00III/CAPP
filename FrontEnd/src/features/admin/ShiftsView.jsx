import React, { useState, useEffect } from 'react';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ShiftModal from './ShiftModal';
import { MOCK_SHIFTS } from '../../services/providers/mock/mockAttendanceData';
import { useNotification } from '../../contexts/NotificationContext';
import { CalendarCheck, Plus, Search, Edit, Trash2, Clock, ShieldCheck } from 'lucide-react';

export const ShiftsView = () => {
  const [shifts, setShifts] = useState(MOCK_SHIFTS);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedShift, setSelectedShift] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { showSuccess } = useNotification();

  const handleSaveShift = (formData) => {
    if (selectedShift) {
      setShifts((prev) => prev.map((s) => (s.id === selectedShift.id ? { ...s, ...formData } : s)));
      showSuccess(`Shift '${formData.name}' updated successfully!`);
    } else {
      const newShift = { id: Date.now(), ...formData };
      setShifts((prev) => [newShift, ...prev]);
      showSuccess(`New shift rule '${formData.name}' created successfully!`);
    }
  };

  const handleDeleteShift = (id, name) => {
    if (window.confirm(`Are you sure you want to delete shift rule '${name}'?`)) {
      setShifts((prev) => prev.filter((s) => s.id !== id));
      showSuccess(`Shift rule '${name}' deleted.`);
    }
  };

  const handleOpenAdd = () => {
    setSelectedShift(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (shift) => {
    setSelectedShift(shift);
    setIsModalOpen(true);
  };

  const filteredShifts = shifts.filter((s) => s.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const columns = [
    {
      header: 'Shift Name',
      accessor: 'name',
      render: (r) => <span className="font-bold text-slate-900">{r.name}</span>,
    },
    {
      header: 'Shift Hours',
      accessor: 'startTime',
      render: (r) => (
        <span className="font-mono text-sm font-semibold text-slate-800">
          {r.startTime} – {r.endTime}
        </span>
      ),
    },
    {
      header: 'Punctuality Grace Period',
      accessor: 'gracePeriodMinutes',
      render: (r) => (
        <span className="px-2.5 py-1 bg-amber-50 text-amber-700 font-bold rounded-full border border-amber-200 text-xs">
          {r.gracePeriodMinutes} Mins
        </span>
      ),
    },
    {
      header: 'Schedule Type',
      accessor: 'isFlexible',
      render: (r) => (
        <Badge
          status={r.isFlexible ? 'On Leave' : 'Checked In'}
          text={r.isFlexible ? 'Flexible Hours' : 'Fixed Standard'}
        />
      ),
    },
    {
      header: 'Actions',
      accessor: 'id',
      render: (r) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" icon={Edit} onClick={() => handleOpenEdit(r)}>
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-600 hover:bg-red-50"
            icon={Trash2}
            onClick={() => handleDeleteShift(r.id, r.name)}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Shift Schedule Management</h2>
          <p className="text-sm text-slate-500">Configure corporate work shifts, grace periods, and schedule types</p>
        </div>

        <Button variant="primary" size="md" icon={Plus} onClick={handleOpenAdd}>
          Create New Shift Rule
        </Button>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
            <CalendarCheck size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Shift Rules</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">{shifts.length} Schedules</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Clock size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Standard Grace Period</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">15 Minutes</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <ShieldCheck size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Policy Enforcement</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">Active & Enforced</h4>
          </div>
        </div>
      </div>

      {/* Search Input */}
      <Card accent={false} className="p-4">
        <Input
          placeholder="Search shift rule by name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          icon={Search}
        />
      </Card>

      {/* Shifts Table */}
      <Card title="Corporate Shift Rules" subtitle={`Displaying ${filteredShifts.length} shift schedule(s)`}>
        <Table columns={columns} data={filteredShifts} />
      </Card>

      {/* Add / Edit Shift Modal */}
      <ShiftModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveShift}
        shift={selectedShift}
      />
    </div>
  );
};

export default ShiftsView;
