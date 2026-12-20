import React, { useState, useEffect } from 'react';
import TodaySummaryCard from './TodaySummaryCard';
import DashboardFilterBar from '../../components/common/DashboardFilterBar';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { attendanceService } from '../../services/attendanceService';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { Calendar, Clock, CheckCircle, AlertTriangle, ArrowRight, Award, TrendingUp } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend);

export const EmployeeDashboard = ({ user, onNavigate }) => {
  const [records, setRecords] = useState([]);
  const [filteredRecords, setFilteredRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    timeSpan: 'THIS_MONTH',
    status: 'ALL',
    startDate: '',
    endDate: '',
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await attendanceService.getMyAttendanceHistory(user?.employeeId);
      setRecords(data);
    } catch (err) {
      console.error('Failed to load employee dashboard records:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  // Apply filters to personal records
  useEffect(() => {
    let result = [...records];

    if (filters.status !== 'ALL') {
      result = result.filter((r) => r.status.toLowerCase() === filters.status.toLowerCase());
    }

    setFilteredRecords(result);
  }, [filters, records]);

  // Handle drill-down navigation to history
  const handleDrillDown = (statusFilter = 'ALL') => {
    if (onNavigate) {
      onNavigate('history', {
        initialFilters: {
          status: statusFilter,
          timeSpan: filters.timeSpan,
        },
      });
    }
  };

  // Monochromatic Red Palette for Personal Analytics Trend Chart
  const personalTrendData = {
    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    datasets: [
      {
        label: 'Working Hours Logged',
        data: [40, 42.5, 38, 41],
        borderColor: '#dc2626', // Red-600
        backgroundColor: 'rgba(220, 38, 38, 0.1)',
        fill: true,
        tension: 0.3,
      },
      {
        label: 'Overtime Hours',
        data: [2, 4.5, 1, 3],
        borderColor: '#991b1b', // Red-800
        backgroundColor: 'rgba(153, 27, 27, 0.2)',
        borderDash: [5, 5],
        fill: false,
      },
    ],
  };

  const columns = [
    { header: 'Date', accessor: 'date' },
    { header: 'Check In (Scan 1)', accessor: 'checkInTime' },
    { header: 'Check Out (Scan 2)', accessor: 'checkOutTime', render: (r) => r.checkOutTime || '--' },
    { header: 'Work Hours', accessor: 'workHours' },
    {
      header: 'Biometric Status',
      accessor: 'status',
      render: (r) => <Badge status={r.status} />,
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Top Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">Personal Attendance Dashboard</h2>
        <p className="text-sm text-slate-500">Read-only overview of your biometric attendance, punctuality, and work hours</p>
      </div>

      {/* Read-Only Today's Attendance Summary */}
      <TodaySummaryCard user={user} />

      {/* Filter Toolbar */}
      <DashboardFilterBar
        filters={filters}
        onFilterChange={setFilters}
        onResetFilters={() => setFilters({ timeSpan: 'THIS_MONTH', status: 'ALL', startDate: '', endDate: '' })}
        showEmployeeFilter={false}
      />

      {/* Personal Interactive Analytics KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => handleDrillDown('On Time')}
          className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-red-300 hover:shadow-md cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Attendance Rate</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1 group-hover:text-red-600 transition-colors">95.4%</h3>
              <p className="text-xs text-red-700 font-semibold mt-1">21 / 22 Days Present</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
              <CheckCircle size={22} />
            </div>
          </div>
        </div>

        <div
          onClick={() => handleDrillDown('On Time')}
          className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-red-300 hover:shadow-md cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Punctuality Score</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1 group-hover:text-red-600 transition-colors">94%</h3>
              <p className="text-xs text-red-700 font-semibold mt-1">Above target (+2%)</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-800 flex items-center justify-center font-bold">
              <Award size={22} />
            </div>
          </div>
        </div>

        <div
          onClick={() => handleDrillDown('Overtime')}
          className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-red-300 hover:shadow-md cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overtime Logged</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1 group-hover:text-red-600 transition-colors">12.5 hrs</h3>
              <p className="text-xs text-red-700 font-semibold mt-1">3 sessions logged</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-700 flex items-center justify-center font-bold">
              <Clock size={22} />
            </div>
          </div>
        </div>

        <div
          onClick={() => handleDrillDown('Late')}
          className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-red-300 hover:shadow-md cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Late Arrivals</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1 group-hover:text-red-600 transition-colors">1 Session</h3>
              <p className="text-xs text-slate-500 font-semibold mt-1">Grace period applied</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
              <AlertTriangle size={22} />
            </div>
          </div>
        </div>
      </div>

      {/* Personal Hours & Overtime Trend Chart */}
      <Card title="Working Hours & Overtime Trend" subtitle="Weekly work duration breakdown using monochromatic red analytics palette">
        <div className="h-64 flex items-center justify-center pt-2">
          <Line data={personalTrendData} options={{ responsive: true, maintainAspectRatio: false }} />
        </div>
      </Card>

      {/* Recent Activity Table */}
      <Card
        title="Recent Attendance Activity"
        subtitle={`Displaying ${filteredRecords.length} recent biometric record(s)`}
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleDrillDown('ALL')}
            icon={ArrowRight}
          >
            View Full Log
          </Button>
        }
      >
        <Table columns={columns} data={filteredRecords} isLoading={isLoading} />
      </Card>
    </div>
  );
};

export default EmployeeDashboard;
