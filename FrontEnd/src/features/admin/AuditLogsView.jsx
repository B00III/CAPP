import React, { useState } from 'react';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import { useNotification } from '../../contexts/NotificationContext';
import { FileSearch, Search, Filter, Download, ShieldCheck, Clock, Eye, AlertTriangle } from 'lucide-react';

export const AuditLogsView = () => {
  const [logs] = useState([
    { id: 'LOG-9001', timestamp: '2026-07-27 08:52:10', user: 'System Auto-Sync', action: 'Biometric Gate 1 Template Sync', category: 'Device', status: 'Success', ipAddress: '192.168.1.101' },
    { id: 'LOG-9002', timestamp: '2026-07-27 08:30:00', user: 'David Chen (Admin)', action: 'Updated Shift Grace Period to 15m', category: 'Policy', status: 'Success', ipAddress: '10.0.0.45' },
    { id: 'LOG-9003', timestamp: '2026-07-27 07:45:12', user: 'David Chen (Admin)', action: 'Registered Employee EMP-1004 (Michael Brown)', category: 'User Management', status: 'Success', ipAddress: '10.0.0.45' },
    { id: 'LOG-9004', timestamp: '2026-07-26 18:00:00', user: 'System Health Check', action: 'Biometric Scanner A2 Heartbeat Pulse', category: 'Device', status: 'Success', ipAddress: '192.168.1.102' },
    { id: 'LOG-9005', timestamp: '2026-07-26 14:22:05', user: 'Alex Morgan (Employee)', action: 'User Login Session Initiated', category: 'Security Auth', status: 'Success', ipAddress: '192.168.1.55' },
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedLog, setSelectedLog] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { showSuccess } = useNotification();

  const handleExportCSV = () => {
    const headers = ['Log ID', 'Timestamp', 'User', 'Action', 'Category', 'Status', 'IP Address'];
    const rows = logs.map((l) =>
      [`"${l.id}"`, `"${l.timestamp}"`, `"${l.user}"`, `"${l.action}"`, `"${l.category}"`, `"${l.status}"`, `"${l.ipAddress}"`].join(',')
    );

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `EAMS_Audit_Logs_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showSuccess('Audit log trail exported as CSV!');
  };

  const handleViewLogDetails = (log) => {
    setSelectedLog(log);
    setIsModalOpen(true);
  };

  const filteredLogs = logs.filter((l) => {
    const matchesSearch =
      l.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.ipAddress.includes(searchTerm);

    const matchesCategory = categoryFilter === 'ALL' || l.category.toLowerCase() === categoryFilter.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  const columns = [
    { header: 'Log ID', accessor: 'id', render: (r) => <span className="font-mono text-xs font-bold text-slate-700">{r.id}</span> },
    { header: 'Timestamp', accessor: 'timestamp', render: (r) => <span className="font-mono text-xs text-slate-500">{r.timestamp}</span> },
    { header: 'User / Source', accessor: 'user', render: (r) => <span className="font-bold text-slate-900">{r.user}</span> },
    { header: 'Action Description', accessor: 'action' },
    { header: 'Category', accessor: 'category', render: (r) => <span className="px-2.5 py-0.5 bg-slate-100 font-semibold rounded-md text-xs text-slate-700">{r.category}</span> },
    { header: 'Status', accessor: 'status', render: (r) => <Badge status="On Time" text={r.status} /> },
    {
      header: 'Actions',
      accessor: 'id',
      render: (r) => (
        <Button variant="ghost" size="sm" icon={Eye} onClick={() => handleViewLogDetails(r)}>
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">System Audit Trail</h2>
          <p className="text-sm text-slate-500">Inspect system security events, configuration changes, and administrative actions</p>
        </div>

        <Button variant="outline" size="md" icon={Download} onClick={handleExportCSV}>
          Export Audit Trail (CSV)
        </Button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
            <FileSearch size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Audit Events Logged</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">1,420 Events</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <ShieldCheck size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Security Vulnerabilities</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">0 Active Threats</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Clock size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Retention Policy</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">90 Days Rolling</h4>
          </div>
        </div>
      </div>

      {/* Search & Category Filter */}
      <Card accent={false} className="p-4">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="flex-1 w-full">
            <Input
              placeholder="Search audit trail by log ID, user, action, or IP..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              icon={Search}
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter size={18} className="text-slate-400 hidden sm:block" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full sm:w-48 py-3 px-4 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500"
            >
              <option value="ALL">All Event Categories</option>
              <option value="Security Auth">Security Auth</option>
              <option value="User Management">User Management</option>
              <option value="Device">Device Hardware</option>
              <option value="Policy">Policy Configuration</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Audit Log Table */}
      <Card title="Audit Event Roster" subtitle={`Displaying ${filteredLogs.length} event record(s)`}>
        <Table columns={columns} data={filteredLogs} />
      </Card>

      {/* Audit Detail Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`Audit Event Metadata (${selectedLog?.id})`}
        maxWidth="max-w-md"
        footer={
          <Button variant="secondary" size="md" onClick={() => setIsModalOpen(false)}>
            Close
          </Button>
        }
      >
        {selectedLog && (
          <div className="space-y-3 text-sm">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 font-mono text-xs space-y-1">
              <p><span className="text-slate-400 font-bold">EVENT_ID:</span> {selectedLog.id}</p>
              <p><span className="text-slate-400 font-bold">TIMESTAMP:</span> {selectedLog.timestamp}</p>
              <p><span className="text-slate-400 font-bold">IP_ADDRESS:</span> {selectedLog.ipAddress}</p>
              <p><span className="text-slate-400 font-bold">CATEGORY:</span> {selectedLog.category}</p>
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">User Account</span>
              <p className="font-bold text-slate-900 mt-0.5">{selectedLog.user}</p>
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Action Executed</span>
              <p className="font-semibold text-slate-800 mt-0.5">{selectedLog.action}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AuditLogsView;
