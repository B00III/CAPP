import React, { useState, useEffect } from 'react';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import AttendanceDetailsModal from './AttendanceDetailsModal';
import { attendanceService } from '../../services/attendanceService';
import { useNotification } from '../../contexts/NotificationContext';
import { Search, Filter, Download, Eye, Calendar, Clock, AlertTriangle } from 'lucide-react';

export const AttendanceHistory = ({ user }) => {
  const [records, setRecords] = useState([]);
  const [filteredRecords, setFilteredRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { showSuccess, showError } = useNotification();

  useEffect(() => {
    const fetchHistory = async () => {
      setIsLoading(true);
      try {
        const data = await attendanceService.getMyAttendanceHistory(user?.employeeId);
        setRecords(data);
        setFilteredRecords(data);
      } catch (err) {
        console.error('Failed to fetch attendance history:', err);
      } fontFinally: {
        setIsLoading(false);
      }
    };
    fetchHistory();
  }, [user]);

  // Apply filters
  useEffect(() => {
    let result = [...records];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (r) =>
          r.date.includes(term) ||
          r.location?.toLowerCase().includes(term) ||
          r.status.toLowerCase().includes(term)
      );
    }

    if (statusFilter !== 'ALL') {
      result = result.filter((r) => r.status.toLowerCase() === statusFilter.toLowerCase());
    }

    setFilteredRecords(result);
  }, [searchTerm, statusFilter, records]);

  // Real CSV Export File Download Functionality
  const handleExportCSV = () => {
    if (!filteredRecords || filteredRecords.length === 0) {
      showError('No attendance records available to export.');
      return;
    }

    const headers = ['Date', 'Check In', 'Check Out', 'Logged Hours', 'Location', 'Device', 'Status'];
    
    const csvRows = [
      headers.join(','),
      ...filteredRecords.map((r) => {
        const date = `"${r.date || ''}"`;
        const checkIn = `"${r.checkInTime || ''}"`;
        const checkOut = `"${r.checkOutTime || '--'}"`;
        const hours = `"${r.workHours || ''}"`;
        const location = `"${(r.location || '').replace(/"/g, '""')}"`;
        const device = `"${(r.device || '').replace(/"/g, '""')}"`;
        const status = `"${r.status || ''}"`;

        return [date, checkIn, checkOut, hours, location, device, status].join(',');
      }),
    ];

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `attendance_history_${user?.employeeId || 'export'}_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showSuccess('Attendance history CSV generated and downloaded successfully!');
  };

  const handleViewDetails = (record) => {
    setSelectedRecord(record);
    setIsModalOpen(true);
  };

  const columns = [
    { header: 'Date', accessor: 'date' },
    { header: 'Check In', accessor: 'checkInTime' },
    { header: 'Check Out', accessor: 'checkOutTime', render: (r) => r.checkOutTime || '--' },
    { header: 'Logged Hours', accessor: 'workHours' },
    { header: 'Location', accessor: 'location' },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => <Badge status={r.status} />,
    },
    {
      header: 'Actions',
      accessor: 'id',
      render: (r) => (
        <Button variant="ghost" size="sm" onClick={() => handleViewDetails(r)} icon={Eye}>
          Details
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Page Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Attendance History</h2>
          <p className="text-sm text-slate-500">Review your past check-in records and shift logs</p>
        </div>

        <Button variant="outline" size="md" icon={Download} onClick={handleExportCSV}>
          Export Logs (CSV)
        </Button>
      </div>

      {/* Monthly Summary Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
            <Clock size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Monthly Hours</span>
            <h4 className="text-xl font-extrabold text-slate-900 mt-0.5">168.5 Hours</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <AlertTriangle size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Late Arrivals</span>
            <h4 className="text-xl font-extrabold text-slate-900 mt-0.5">1 Session</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Calendar size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overtime Days</span>
            <h4 className="text-xl font-extrabold text-slate-900 mt-0.5">3 Days</h4>
          </div>
        </div>
      </div>

      {/* Filter Controls & Search */}
      <Card accent={false} className="p-4">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="flex-1 w-full">
            <Input
              placeholder="Search by date, status, or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              icon={Search}
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter size={18} className="text-slate-400 hidden sm:block" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-48 py-3 px-4 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="On Time">On Time</option>
              <option value="Late">Late</option>
              <option value="Overtime">Overtime</option>
              <option value="On Leave">On Leave</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Logs Data Table */}
      <Card title="Attendance Records Log" subtitle={`Showing ${filteredRecords.length} record(s)`}>
        <Table columns={columns} data={filteredRecords} isLoading={isLoading} onRowClick={handleViewDetails} />
      </Card>

      {/* Record Details Modal */}
      <AttendanceDetailsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        record={selectedRecord}
      />
    </div>
  );
};

export default AttendanceHistory;
