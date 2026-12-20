import React, { useState, useEffect } from 'react';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { attendanceService } from '../../services/attendanceService';
import { useNotification } from '../../contexts/NotificationContext';
import { FileText, Download, Printer, Filter, Calendar, CheckCircle2, Clock, FileSpreadsheet } from 'lucide-react';

export const ReportsPage = () => {
  const [reportType, setReportType] = useState('MONTHLY_SUMMARY');
  const [department, setDepartment] = useState('ALL');
  const [startDate, setStartDate] = useState('2026-07-01');
  const [endDate, setEndDate] = useState('2026-07-27');
  const [records, setRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const { showSuccess } = useNotification();

  const loadReportData = async () => {
    setIsLoading(true);
    try {
      const data = await attendanceService.getAllAttendanceRecords();
      setRecords(data);
    } catch (err) {
      console.error('Failed to load report data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReportData();
  }, []);

  const handleDownloadCSV = () => {
    if (!records || records.length === 0) return;
    const headers = ['Employee ID', 'Employee Name', 'Department', 'Date', 'Check In', 'Check Out', 'Hours Logged', 'Status'];
    const rows = records.map((r) =>
      [
        `"${r.employeeId}"`,
        `"${r.employeeName}"`,
        `"${r.department}"`,
        `"${r.date}"`,
        `"${r.checkInTime || 'N/A'}"`,
        `"${r.checkOutTime || 'N/A'}"`,
        `"${r.workHours}"`,
        `"${r.status}"`,
      ].join(',')
    );

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `EAMS_${reportType}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showSuccess('Report exported as CSV file successfully!');
  };

  const handlePrintReport = () => {
    window.print();
  };

  const columns = [
    { header: 'Employee ID', accessor: 'employeeId', render: (r) => <span className="font-mono text-xs">{r.employeeId}</span> },
    { header: 'Employee Name', accessor: 'employeeName', render: (r) => <span className="font-bold">{r.employeeName}</span> },
    { header: 'Department', accessor: 'department' },
    { header: 'Date', accessor: 'date' },
    { header: 'Check In', accessor: 'checkInTime', render: (r) => r.checkInTime || '--:--' },
    { header: 'Check Out', accessor: 'checkOutTime', render: (r) => r.checkOutTime || '--:--' },
    { header: 'Hours Logged', accessor: 'workHours' },
    { header: 'Status', accessor: 'status', render: (r) => <Badge status={r.status} /> },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Attendance Reports Generator</h2>
          <p className="text-sm text-slate-500">Generate, preview, and download custom corporate attendance reports</p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="md" icon={Printer} onClick={handlePrintReport}>
            Print Roster
          </Button>
          <Button variant="primary" size="md" icon={Download} onClick={handleDownloadCSV}>
            Download CSV
          </Button>
        </div>
      </div>

      {/* Report Filter & Generator Configuration Form */}
      <Card title="Report Configuration" subtitle="Set date parameters and report criteria">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Report Type
            </label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full py-3 px-4 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500"
            >
              <option value="MONTHLY_SUMMARY">Monthly Attendance Summary</option>
              <option value="LATE_ARRIVALS">Late Arrival Analysis Report</option>
              <option value="OVERTIME_AUDIT">Overtime Hours Audit</option>
              <option value="SHIFT_COMPLIANCE">Shift Schedule Compliance</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Department
            </label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full py-3 px-4 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500"
            >
              <option value="ALL">All Corporate Departments</option>
              <option value="ENG">Software Engineering</option>
              <option value="HR">Human Resources</option>
              <option value="OPS">Operations & Logistics</option>
              <option value="QA">Quality Assurance</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <Input label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>
      </Card>

      {/* Report Summary Header Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
            <FileSpreadsheet size={20} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Report Records</span>
            <p className="text-lg font-black text-slate-900">{records.length} Entries</p>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Compliance Rate</span>
            <p className="text-lg font-black text-slate-900">96.8% Compliant</p>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Clock size={20} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Generated On</span>
            <p className="text-lg font-black text-slate-900">{new Date().toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      {/* Generated Report Live Data Grid */}
      <Card title="Generated Report Preview" subtitle={`Displaying results for ${reportType}`}>
        <Table columns={columns} data={records} isLoading={isLoading} />
      </Card>
    </div>
  );
};

export default ReportsPage;
