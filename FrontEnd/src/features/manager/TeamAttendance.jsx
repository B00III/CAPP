import React, { useState, useEffect } from 'react';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import DashboardFilterBar from '../../components/common/DashboardFilterBar';
import { attendanceService } from '../../services/attendanceService';
import { useNotification } from '../../contexts/NotificationContext';
import { Search, Download, Users, CheckCircle2, Clock, AlertCircle, Mail } from 'lucide-react';
import { isAdministrator } from '../../utils/roleUtils';

export const TeamAttendance = ({
  user,
  navigationParams,
  title = 'Attendance Roster',
  subtitle = 'Real-time biometric attendance records',
}) => {
  const [teamRecords, setTeamRecords] = useState([]);
  const [filteredRecords, setFilteredRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { showSuccess } = useNotification();

  // Full Dashboard Filter Bar state initialized from drill-down parameters if available
  const [filters, setFilters] = useState({
    timeSpan: navigationParams?.initialFilters?.timeSpan || 'THIS_MONTH',
    selectedEmployees: navigationParams?.initialFilters?.selectedEmployees || [],
    department: navigationParams?.initialFilters?.department || 'ALL',
    shift: navigationParams?.initialFilters?.shift || 'ALL',
    status: navigationParams?.initialFilters?.status || 'ALL',
    device: navigationParams?.initialFilters?.device || 'ALL',
    startDate: navigationParams?.initialFilters?.startDate || '',
    endDate: navigationParams?.initialFilters?.endDate || '',
  });

  useEffect(() => {
    if (navigationParams?.initialFilters) {
      setFilters((prev) => ({
        ...prev,
        ...navigationParams.initialFilters,
      }));
    }
  }, [navigationParams]);

  useEffect(() => {
    const fetchTeamAttendance = async () => {
      setIsLoading(true);
      try {
        const data = await attendanceService.getAllAttendanceRecords();
        setTeamRecords(data);
      } catch (err) {
        console.error('Failed to load attendance roster:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTeamAttendance();
  }, [user]);

  // Apply comprehensive filter bar selections + search query
  useEffect(() => {
    let result = [...teamRecords];

    // Filter by Search Term (Name / ID / Dept)
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (r) =>
          r.employeeName.toLowerCase().includes(term) ||
          r.employeeId.toLowerCase().includes(term) ||
          r.department.toLowerCase().includes(term)
      );
    }

    // Filter by Employee Multi-Select
    if (filters.selectedEmployees && filters.selectedEmployees.length > 0) {
      result = result.filter((r) => filters.selectedEmployees.includes(r.employeeId));
    }

    // Filter by Department
    if (filters.department !== 'ALL') {
      result = result.filter((r) => r.department === filters.department);
    }

    // Filter by Status
    if (filters.status !== 'ALL') {
      result = result.filter((r) => r.status.toLowerCase() === filters.status.toLowerCase());
    }

    // Filter by Device (Admin role)
    if (filters.device && filters.device !== 'ALL') {
      result = result.filter((r) => r.device === filters.device);
    }

    setFilteredRecords(result);
  }, [searchTerm, filters, teamRecords]);

  const handleExportCSV = () => {
    if (!filteredRecords || filteredRecords.length === 0) return;
    const headers = ['Employee ID', 'Employee Name', 'Department', 'Date', 'Check In', 'Check Out', 'Device', 'Status'];
    const csvRows = [
      headers.join(','),
      ...filteredRecords.map((r) =>
        [
          `"${r.employeeId}"`,
          `"${r.employeeName}"`,
          `"${r.department}"`,
          `"${r.date}"`,
          `"${r.checkInTime || 'N/A'}"`,
          `"${r.checkOutTime || 'In Progress'}"`,
          `"${r.device || 'N/A'}"`,
          `"${r.status}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance_roster_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showSuccess('Attendance roster exported as CSV!');
  };

  const handleNotifyLate = () => {
    showSuccess('Reminder notifications sent to late employees!');
  };

  const columns = [
    {
      header: 'Employee',
      accessor: 'employeeName',
      render: (r) => (
        <div>
          <p className="font-bold text-slate-900">{r.employeeName}</p>
          <p className="text-xs text-slate-400 font-mono">{r.employeeId}</p>
        </div>
      ),
    },
    { header: 'Department', accessor: 'department' },
    { header: 'Biometric Scan 1', accessor: 'checkInTime', render: (r) => r.checkInTime || '--:--' },
    { header: 'Biometric Scan 2', accessor: 'checkOutTime', render: (r) => r.checkOutTime || 'In Session' },
    { header: 'Terminal Source', accessor: 'device', render: (r) => <span className="text-xs font-mono text-slate-600">{r.device || 'Gate 1 Scanner'}</span> },
    { header: 'Work Hours', accessor: 'workHours' },
    {
      header: 'Biometric Status',
      accessor: 'status',
      render: (r) => <Badge status={r.status} />,
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="md" icon={Mail} onClick={handleNotifyLate}>
            Notify Late Employees
          </Button>
          <Button variant="primary" size="md" icon={Download} onClick={handleExportCSV}>
            Export CSV
          </Button>
        </div>
      </div>

      {/* Roster Metric Counter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
            <Users size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Filtered Workforce</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">{filteredRecords.length} Staff</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-100 text-red-800 flex items-center justify-center font-bold">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Present Today</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">
              {filteredRecords.filter((r) => r.status === 'On Time' || r.status === 'Late' || r.status === 'Overtime').length} Staff
            </h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <Clock size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Late Arrivals</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">
              {filteredRecords.filter((r) => r.status === 'Late').length} Staff
            </h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-700 flex items-center justify-center font-bold">
            <AlertCircle size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Absent / On Leave</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">
              {filteredRecords.filter((r) => r.status === 'On Leave').length} Staff
            </h4>
          </div>
        </div>
      </div>

      {/* Comprehensive Dashboard Filter Bar Integration */}
      <DashboardFilterBar
        filters={filters}
        onFilterChange={setFilters}
        onResetFilters={() =>
          setFilters({
            timeSpan: 'THIS_MONTH',
            selectedEmployees: [],
            department: 'ALL',
            shift: 'ALL',
            status: 'ALL',
            device: 'ALL',
            startDate: '',
            endDate: '',
          })
        }
        showEmployeeFilter={true}
        showDeviceFilter={isAdministrator(user)}
      />

      {/* Roster Search Input */}
      <Card accent={false} className="p-4">
        <Input
          placeholder="Search roster by employee name, ID, or department..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          icon={Search}
        />
      </Card>

      {/* Live Roster Data Table */}
      <Card title="Biometric Attendance Roster Data" subtitle={`Displaying ${filteredRecords.length} record(s)`}>
        <Table columns={columns} data={filteredRecords} isLoading={isLoading} />
      </Card>
    </div>
  );
};

export default TeamAttendance;
