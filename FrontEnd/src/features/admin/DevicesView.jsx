import React, { useState } from 'react';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import DeviceModal from './DeviceModal';
import { useNotification } from '../../contexts/NotificationContext';
import { Radio, Plus, Search, Edit, Trash2, RefreshCw, Wifi, CheckCircle2, ShieldCheck } from 'lucide-react';

export const DevicesView = () => {
  const [devices, setDevices] = useState([
    { id: 1, name: 'Biometric Fingerprint Scanner A1', ipAddress: '192.168.1.101', type: 'Biometric Fingerprint Scanner', location: 'Main HQ - Gate 1', status: 'Online', lastSync: 'Just Now' },
    { id: 2, name: 'Biometric Fingerprint Scanner A2', ipAddress: '192.168.1.102', type: 'Biometric Fingerprint Scanner', location: 'Main HQ - Gate 2', status: 'Online', lastSync: '2 mins ago' },
    { id: 3, name: 'Biometric Fingerprint Scanner B1', ipAddress: '192.168.1.103', type: 'Biometric Fingerprint Scanner', location: 'Executive Suite - Floor 3', status: 'Online', lastSync: '1 min ago' },
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { showSuccess } = useNotification();

  const handleSaveDevice = (formData) => {
    if (selectedDevice) {
      setDevices((prev) => prev.map((d) => (d.id === selectedDevice.id ? { ...d, ...formData } : d)));
      showSuccess(`Biometric terminal '${formData.name}' updated!`);
    } else {
      const newDev = { id: Date.now(), status: 'Online', lastSync: 'Just Now', type: 'Biometric Fingerprint Scanner', ...formData };
      setDevices((prev) => [newDev, ...prev]);
      showSuccess(`Biometric terminal '${formData.name}' registered successfully!`);
    }
  };

  const handleDeleteDevice = (id, name) => {
    if (window.confirm(`Are you sure you want to unregister device '${name}'?`)) {
      setDevices((prev) => prev.filter((d) => d.id !== id));
      showSuccess(`Biometric terminal '${name}' unregistered.`);
    }
  };

  const handlePingDevice = (name) => {
    showSuccess(`Ping request to '${name}' successful (Latency: 10ms).`);
  };

  const handleSyncAll = () => {
    showSuccess('Biometric fingerprint template sync dispatched to all terminals!');
  };

  const filteredDevices = devices.filter(
    (d) =>
      d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.ipAddress.includes(searchTerm)
  );

  const columns = [
    {
      header: 'Biometric Terminal',
      accessor: 'name',
      render: (r) => (
        <div>
          <p className="font-bold text-slate-900">{r.name}</p>
          <p className="text-xs text-slate-400 font-mono">IP: {r.ipAddress}</p>
        </div>
      ),
    },
    { header: 'Hardware Specification', accessor: 'type', render: () => <span className="font-semibold text-slate-700">Biometric Fingerprint Scanner</span> },
    { header: 'Physical Location', accessor: 'location' },
    { header: 'Last Heartbeat', accessor: 'lastSync', render: (r) => <span className="text-xs font-mono text-slate-500">{r.lastSync}</span> },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => <Badge status="On Time" text={r.status} />,
    },
    {
      header: 'Actions',
      accessor: 'id',
      render: (r) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" icon={Wifi} onClick={() => handlePingDevice(r.name)}>
            Ping
          </Button>
          <Button variant="ghost" size="sm" icon={Edit} onClick={() => setSelectedDevice(r) || setIsModalOpen(true)}>
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-600 hover:bg-red-50"
            icon={Trash2}
            onClick={() => handleDeleteDevice(r.id, r.name)}
          >
            Remove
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
          <h2 className="text-2xl font-extrabold text-slate-900">Biometric Fingerprint Devices</h2>
          <p className="text-sm text-slate-500">Monitor biometric fingerprint scanners, template sync, and hardware terminals</p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="md" icon={RefreshCw} onClick={handleSyncAll}>
            Sync Templates
          </Button>
          <Button variant="primary" size="md" icon={Plus} onClick={() => setSelectedDevice(null) || setIsModalOpen(true)}>
            Register Biometric Terminal
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
            <Radio size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Fingerprint Terminals</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">{devices.length} Scanners</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Hardware Connection</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">{devices.length} / {devices.length} Online</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <ShieldCheck size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Template Sync</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">Biometric Active</h4>
          </div>
        </div>
      </div>

      {/* Search Input */}
      <Card accent={false} className="p-4">
        <Input
          placeholder="Search biometric scanner by name, location, or IP..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          icon={Search}
        />
      </Card>

      {/* Devices Table */}
      <Card title="Biometric Fingerprint Terminals Directory" subtitle={`Displaying ${filteredDevices.length} scanner(s)`}>
        <Table columns={columns} data={filteredDevices} />
      </Card>

      {/* Add / Edit Modal */}
      <DeviceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveDevice}
        device={selectedDevice}
      />
    </div>
  );
};

export default DevicesView;
