import React from 'react';
import MultiSelectDropdown from './MultiSelectDropdown';
import Input from './Input';
import { Filter, Calendar, RotateCcw } from 'lucide-react';
import { MOCK_DEPARTMENTS, MOCK_SHIFTS, MOCK_USERS } from '../../services/providers/mock/mockAttendanceData';

export const DashboardFilterBar = ({
  filters,
  onFilterChange,
  onResetFilters,
  showDeviceFilter = false,
  showEmployeeFilter = true,
  className = '',
}) => {
  const employeeOptions = MOCK_USERS.map((u) => ({
    id: u.employeeId,
    label: u.fullNameEn,
    sublabel: `${u.department} • ${u.employeeId}`,
  }));

  const devicesList = [
    { id: 'Biometric Scanner A1', name: 'Biometric Scanner A1 (Gate 1)' },
    { id: 'Biometric Scanner A2', name: 'Biometric Scanner A2 (Gate 2)' },
    { id: 'Face ID Terminal B', name: 'Face ID Terminal B (Executive)' },
    { id: 'RFID Reader L1', name: 'RFID Reader L1 (Logistics)' },
  ];

  return (
    <div className={`p-4 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-4 ${className}`}>
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <Filter size={18} className="text-red-600" />
          <span>Attendance Analytics Filters</span>
        </div>

        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-red-600 transition-colors"
          >
            <RotateCcw size={13} />
            <span>Reset Filters</span>
          </button>
        )}
      </div>

      {/* Primary Filters Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Time Span Preset */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Time Span
          </label>
          <select
            value={filters.timeSpan || 'THIS_MONTH'}
            onChange={(e) => onFilterChange({ ...filters, timeSpan: e.target.value })}
            className="w-full py-2.5 px-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
          >
            <option value="TODAY">Today</option>
            <option value="THIS_WEEK">This Week</option>
            <option value="THIS_MONTH">This Month</option>
            <option value="CUSTOM">Custom Date Range</option>
          </select>
        </div>

        {/* Employee Multi-Select Selector */}
        {showEmployeeFilter && (
          <div>
            <MultiSelectDropdown
              label="Employees (Multi-Select)"
              options={employeeOptions}
              selectedValues={filters.selectedEmployees || []}
              onChange={(newValues) => onFilterChange({ ...filters, selectedEmployees: newValues })}
            />
          </div>
        )}

        {/* Department Filter */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Department
          </label>
          <select
            value={filters.department || 'ALL'}
            onChange={(e) => onFilterChange({ ...filters, department: e.target.value })}
            className="w-full py-2.5 px-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
          >
            <option value="ALL">All Departments</option>
            {MOCK_DEPARTMENTS.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Shift Filter */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Shift Rule
          </label>
          <select
            value={filters.shift || 'ALL'}
            onChange={(e) => onFilterChange({ ...filters, shift: e.target.value })}
            className="w-full py-2.5 px-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
          >
            <option value="ALL">All Shifts</option>
            {MOCK_SHIFTS.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name} ({s.startTime} - {s.endTime})
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Attendance Status
          </label>
          <select
            value={filters.status || 'ALL'}
            onChange={(e) => onFilterChange({ ...filters, status: e.target.value })}
            className="w-full py-2.5 px-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
          >
            <option value="ALL">All Statuses</option>
            <option value="On Time">On Time</option>
            <option value="Late">Late</option>
            <option value="Overtime">Overtime</option>
            <option value="On Leave">On Leave / Absent</option>
          </select>
        </div>

        {/* Device Filter (Administrator only) */}
        {showDeviceFilter && (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Biometric Terminal
            </label>
            <select
              value={filters.device || 'ALL'}
              onChange={(e) => onFilterChange({ ...filters, device: e.target.value })}
              className="w-full py-2.5 px-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
            >
              <option value="ALL">All Biometric Devices</option>
              {devicesList.map((dev) => (
                <option key={dev.id} value={dev.id}>
                  {dev.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Custom Date Range Pickers if CUSTOM selected */}
        {filters.timeSpan === 'CUSTOM' && (
          <>
            <div>
              <Input
                label="Start Date"
                type="date"
                value={filters.startDate || ''}
                onChange={(e) => onFilterChange({ ...filters, startDate: e.target.value })}
              />
            </div>
            <div>
              <Input
                label="End Date"
                type="date"
                value={filters.endDate || ''}
                onChange={(e) => onFilterChange({ ...filters, endDate: e.target.value })}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DashboardFilterBar;
