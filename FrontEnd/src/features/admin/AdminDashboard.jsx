import React, { useState, useEffect } from 'react';
import DashboardFilterBar from '../../components/common/DashboardFilterBar';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { useNotification } from '../../contexts/NotificationContext';
import { attendanceService } from '../../services/attendanceService';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Shield, Users, Building, CalendarCheck, Radio, FileSearch, Settings, Plus, CheckCircle2, AlertTriangle, ArrowRight, TrendingUp } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

export const AdminDashboard = ({ onNavigate }) => {
  const { showSuccess } = useNotification();
  const [records, setRecords] = useState([]);
  const [filteredRecords, setFilteredRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Admin Filter Bar State
  const [filters, setFilters] = useState({
    timeSpan: 'THIS_MONTH',
    selectedEmployees: [],
    department: 'ALL',
    shift: 'ALL',
    status: 'ALL',
    device: 'ALL',
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const data = await attendanceService.getAllAttendanceRecords();
        setRecords(data);
      } catch (err) {
        console.error('Failed to load admin dashboard records:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  // Filter evaluation
  useEffect(() => {
    let result = [...records];

    if (filters.selectedEmployees && filters.selectedEmployees.length > 0) {
      result = result.filter((r) => filters.selectedEmployees.includes(r.employeeId));
    }

    if (filters.department !== 'ALL') {
      result = result.filter((r) => r.department === filters.department);
    }

    if (filters.status !== 'ALL') {
      result = result.filter((r) => r.status.toLowerCase() === filters.status.toLowerCase());
    }

    if (filters.device !== 'ALL') {
      result = result.filter((r) => r.device === filters.device);
    }

    setFilteredRecords(result);
  }, [filters, records]);

  // Drill-down navigation handler
  const handleDrillDown = (destinationPage, extraFilters = {}) => {
    if (onNavigate) {
      onNavigate(destinationPage, {
        initialFilters: { ...filters, ...extraFilters },
      });
    }
  };

  const auditLogs = [
    { id: 1, timestamp: '2026-07-27 08:52:10', user: 'System Auto-Sync', action: 'Biometric Gate 1 Sync', category: 'Device', status: 'Success' },
    { id: 2, timestamp: '2026-07-27 08:30:00', user: 'David Chen (Admin)', action: 'Updated Morning Shift Grace Period to 15m', category: 'Policy', status: 'Updated' },
    { id: 3, timestamp: '2026-07-27 07:45:12', user: 'David Chen (Admin)', action: 'Added Employee EMP-1004 (Michael Brown)', category: 'User Management', status: 'Created' },
    { id: 4, timestamp: '2026-07-26 18:00:00', user: 'System Health Check', action: 'Biometric Terminal B Heartbeat', category: 'Device', status: 'Success' },
  ];

  const auditColumns = [
    { header: 'Timestamp', accessor: 'timestamp', render: (r) => <span className="font-mono text-xs text-slate-500">{r.timestamp}</span> },
    { header: 'Initiated By', accessor: 'user', render: (r) => <span className="font-bold text-slate-800">{r.user}</span> },
    { header: 'Action Description', accessor: 'action' },
    { header: 'Category', accessor: 'category', render: (r) => <span className="px-2.5 py-0.5 bg-slate-100 text-slate-700 font-semibold rounded-md text-xs">{r.category}</span> },
    { header: 'Status', accessor: 'status', render: (r) => <Badge status={r.status === 'Success' ? 'On Time' : 'Checked In'} text={r.status} /> },
  ];

  const employeeAttendanceColumns = [
    {
      header: 'Employee Name & ID',
      accessor: 'employeeName',
      render: (r) => (
        <div>
          <p className="font-bold text-slate-900">{r.employeeName}</p>
          <p className="text-xs text-slate-400 font-mono">{r.employeeId}</p>
        </div>
      ),
    },
    { header: 'Department', accessor: 'department' },
    { header: 'Check In (Scan 1)', accessor: 'checkInTime', render: (r) => r.checkInTime || '--:--' },
    { header: 'Check Out (Scan 2)', accessor: 'checkOutTime', render: (r) => r.checkOutTime || 'In Session' },
    { header: 'Terminal Source', accessor: 'device', render: (r) => <span className="text-xs font-mono text-slate-600">{r.device || 'Gate 1 Scanner'}</span> },
    { header: 'Work Hours', accessor: 'workHours' },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => <Badge status={r.status} />,
    },
  ];

  // DYNAMIC ANALYTICS CALCULATIONS: Filter-reactive datasets for Doughnut & Bar charts

  // 1. Doughnut Chart Data (Dynamic shift outcome breakdown of filtered records)
  const adminOnTimeCount = filteredRecords.filter((r) => r.status === 'On Time').length;
  const adminLateCount = filteredRecords.filter((r) => r.status === 'Late').length;
  const adminOvertimeCount = filteredRecords.filter((r) => r.status === 'Overtime').length;
  const adminLeaveCount = filteredRecords.filter((r) => r.status === 'On Leave').length;

  const employeeAttendanceDistributionData = {
    labels: ['On Time', 'Late', 'Overtime', 'On Leave / Absent'],
    datasets: [
      {
        data: [adminOnTimeCount, adminLateCount, adminOvertimeCount, adminLeaveCount],
        backgroundColor: ['#dc2626', '#991b1b', '#f87171', '#fee2e2'],
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ],
  };

  // 2. Bar Chart Data (Dynamic: shows selected employee comparison if employees selected, else department breakdown)
  let adminBarLabels = ['Software Eng', 'Human Resources', 'Operations', 'Quality Assurance'];
  let adminOnTimeBarData = [0, 0, 0, 0];
  let adminLateBarData = [0, 0, 0, 0];

  if (filters.selectedEmployees && filters.selectedEmployees.length > 0) {
    // Show specific employee attendance comparison for selected employees
    adminBarLabels = filters.selectedEmployees.map((empId) => {
      const match = records.find((r) => r.employeeId === empId);
      return match ? match.employeeName : empId;
    });

    adminOnTimeBarData = filters.selectedEmployees.map((empId) => {
      return records.filter((r) => r.employeeId === empId && (r.status === 'On Time' || r.status === 'Overtime')).length;
    });

    adminLateBarData = filters.selectedEmployees.map((empId) => {
      return records.filter((r) => r.employeeId === empId && r.status === 'Late').length;
    });
  } else if (filters.department !== 'ALL') {
    adminBarLabels = [`${filters.department} On-Time`, `${filters.department} Late`, `${filters.department} Overtime`, `${filters.department} Leave`];
    adminOnTimeBarData = [adminOnTimeCount, 0, adminOvertimeCount, 0];
    adminLateBarData = [0, adminLateCount, 0, adminLeaveCount];
  } else {
    const depts = ['Software Engineering', 'Human Resources', 'Operations & Logistics', 'Quality Assurance'];
    adminBarLabels = ['Software Eng', 'Human Resources', 'Operations', 'Quality Assurance'];
    adminOnTimeBarData = depts.map((d) => filteredRecords.filter((r) => r.department === d && (r.status === 'On Time' || r.status === 'Overtime')).length);
    adminLateBarData = depts.map((d) => filteredRecords.filter((r) => r.department === d && r.status === 'Late').length);
  }

  const orgAttendanceChartData = {
    labels: adminBarLabels,
    datasets: [
      {
        label: 'On-Time / Overtime Punches',
        data: adminOnTimeBarData,
        backgroundColor: '#dc2626', // Red-600
        borderRadius: 8,
      },
      {
        label: 'Late Incident Punches',
        data: adminLateBarData,
        backgroundColor: '#991b1b', // Red-800
        borderRadius: 8,
      },
    ],
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Administrator (HR) System Control Panel</h2>
          <p className="text-sm text-slate-500">Central management, organization employee attendance analytics, and workforce records</p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="primary" size="md" icon={Plus} onClick={() => onNavigate && onNavigate('employees')}>
            Add New Employee
          </Button>
        </div>
      </div>

      {/* Shared Filter Bar with Device Filter enabled */}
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
        showDeviceFilter={true}
      />

      {/* System & Workforce Metric Cards (Drill-down Enabled) */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div
          onClick={() => handleDrillDown('employees')}
          className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover:border-red-300 hover:shadow-md cursor-pointer transition-all group"
        >
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
            <Users size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Filtered Workforce</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5 group-hover:text-red-600 transition-colors">
              {filteredRecords.length} Staff
            </h4>
          </div>
        </div>

        <div
          onClick={() => handleDrillDown('team-attendance', { status: 'On Time' })}
          className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover:border-red-300 hover:shadow-md cursor-pointer transition-all group"
        >
          <div className="w-12 h-12 rounded-xl bg-red-100 text-red-800 flex items-center justify-center font-bold">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">On-Time Attendance</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5 group-hover:text-red-600 transition-colors">
              {filteredRecords.length > 0
                ? `${Math.round(((adminOnTimeCount + adminOvertimeCount) / filteredRecords.length) * 100)}% Rate`
                : '0% Rate'}
            </h4>
          </div>
        </div>

        <div
          onClick={() => handleDrillDown('team-attendance', { status: 'Late' })}
          className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover:border-red-300 hover:shadow-md cursor-pointer transition-all group"
        >
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <TrendingUp size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Late Arrivals</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5 group-hover:text-red-600 transition-colors">
              {adminLateCount} Staff
            </h4>
          </div>
        </div>

        <div
          onClick={() => handleDrillDown('devices')}
          className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover:border-red-300 hover:shadow-md cursor-pointer transition-all group"
        >
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-700 flex items-center justify-center font-bold">
            <Radio size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Biometric Terminals</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5 group-hover:text-red-600 transition-colors">8 Active</h4>
          </div>
        </div>
      </div>

      {/* Integrated Employee Attendance Analytics Charts (Dynamic Monochromatic Red Palette) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          title={filters.selectedEmployees.length > 0 ? "Selected Employees Performance Comparison" : "Department Attendance Performance"}
          subtitle={filters.selectedEmployees.length > 0 ? `Displaying individual attendance analytics for ${filters.selectedEmployees.length} selected staff member(s)` : "Cross-department punctuality vs late rates"}
          className="lg:col-span-2"
        >
          <div className="h-64 flex items-center justify-center pt-2">
            <Bar data={orgAttendanceChartData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </Card>

        <Card title="Employee Attendance Distribution" subtitle="Filtered workforce shift status outcome ratio">
          <div className="h-64 flex items-center justify-center pt-2">
            <Doughnut data={employeeAttendanceDistributionData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </Card>
      </div>

      {/* Organization Employee Attendance Data Grid */}
      <Card
        title="Organization Employee Attendance Data Grid"
        subtitle={`Live attendance records for ${filteredRecords.length} organization staff member(s)`}
        action={
          <Button variant="ghost" size="sm" icon={ArrowRight} onClick={() => handleDrillDown('team-attendance')}>
            Full Attendance Roster
          </Button>
        }
      >
        <Table columns={employeeAttendanceColumns} data={filteredRecords} isLoading={isLoading} />
      </Card>

      {/* Quick Administrative Action Grid */}
      <Card title="Quick Management Actions" subtitle="Direct shortcuts to administrative modules">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div
            onClick={() => onNavigate && onNavigate('employees')}
            className="p-4 bg-slate-50 hover:bg-red-50 border-2 border-slate-200 hover:border-red-200 rounded-2xl cursor-pointer transition-all duration-200 group"
          >
            <div className="w-10 h-10 rounded-xl bg-white text-red-600 flex items-center justify-center shadow-sm group-hover:bg-red-600 group-hover:text-white transition-colors">
              <Users size={20} />
            </div>
            <h4 className="font-bold text-slate-900 mt-3 group-hover:text-red-700">Employee Directory</h4>
            <p className="text-xs text-slate-500 mt-1">Manage personnel & roles</p>
          </div>

          <div
            onClick={() => onNavigate && onNavigate('shifts')}
            className="p-4 bg-slate-50 hover:bg-red-50 border-2 border-slate-200 hover:border-red-200 rounded-2xl cursor-pointer transition-all duration-200 group"
          >
            <div className="w-10 h-10 rounded-xl bg-white text-red-600 flex items-center justify-center shadow-sm group-hover:bg-red-600 group-hover:text-white transition-colors">
              <CalendarCheck size={20} />
            </div>
            <h4 className="font-bold text-slate-900 mt-3 group-hover:text-red-700">Shift Configuration</h4>
            <p className="text-xs text-slate-500 mt-1">Schedules & grace periods</p>
          </div>

          <div
            onClick={() => onNavigate && onNavigate('devices')}
            className="p-4 bg-slate-50 hover:bg-red-50 border-2 border-slate-200 hover:border-red-200 rounded-2xl cursor-pointer transition-all duration-200 group"
          >
            <div className="w-10 h-10 rounded-xl bg-white text-red-600 flex items-center justify-center shadow-sm group-hover:bg-red-600 group-hover:text-white transition-colors">
              <Radio size={20} />
            </div>
            <h4 className="font-bold text-slate-900 mt-3 group-hover:text-red-700">Devices & Databases</h4>
            <p className="text-xs text-slate-500 mt-1">Biometric hardware & sync</p>
          </div>

          <div
            onClick={() => onNavigate && onNavigate('audit-logs')}
            className="p-4 bg-slate-50 hover:bg-red-50 border-2 border-slate-200 hover:border-red-200 rounded-2xl cursor-pointer transition-all duration-200 group"
          >
            <div className="w-10 h-10 rounded-xl bg-white text-red-600 flex items-center justify-center shadow-sm group-hover:bg-red-600 group-hover:text-white transition-colors">
              <FileSearch size={20} />
            </div>
            <h4 className="font-bold text-slate-900 mt-3 group-hover:text-red-700">Audit Logs</h4>
            <p className="text-xs text-slate-500 mt-1">Security & system activities</p>
          </div>
        </div>
      </Card>

      {/* Audit Log Trail */}
      <Card
        title="Recent System Audit Logs"
        subtitle="Recent administrative activities and automated system events"
        action={
          <Button variant="ghost" size="sm" icon={ArrowRight} onClick={() => onNavigate && onNavigate('audit-logs')}>
            View Full Audit Logs
          </Button>
        }
      >
        <Table columns={auditColumns} data={auditLogs} />
      </Card>
    </div>
  );
};

export default AdminDashboard;
