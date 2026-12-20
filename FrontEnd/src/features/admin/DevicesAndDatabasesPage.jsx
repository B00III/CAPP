import React, { useState } from 'react';
import DevicesView from './DevicesView';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { useNotification } from '../../contexts/NotificationContext';
import { Radio, Database, RefreshCw, CheckCircle2, AlertTriangle, Wifi, HardDrive, ShieldCheck } from 'lucide-react';

export const DevicesAndDatabasesPage = () => {
  const [activeTab, setActiveTab] = useState('devices');
  const { showSuccess, showError } = useNotification();

  // Mock Databases State
  const [databases, setDatabases] = useState([
    {
      id: 'db-1',
      name: 'HQ Gate 1 Primary Biometric DB',
      sourceDevice: 'Biometric Scanner A1 (192.168.1.101)',
      connectionStatus: 'Connected',
      lastSync: '10 mins ago',
      pendingRecords: 0,
      syncResult: 'Success',
      totalRecords: 1420,
    },
    {
      id: 'db-2',
      name: 'HQ Gate 2 Secondary Biometric DB',
      sourceDevice: 'Biometric Scanner A2 (192.168.1.102)',
      connectionStatus: 'Connected',
      lastSync: '25 mins ago',
      pendingRecords: 3,
      syncResult: 'Pending Sync',
      totalRecords: 980,
    },
    {
      id: 'db-3',
      name: 'Executive Suite Face ID Storage DB',
      sourceDevice: 'Face ID Terminal B (192.168.1.103)',
      connectionStatus: 'Connected',
      lastSync: '1 hour ago',
      pendingRecords: 0,
      syncResult: 'Success',
      totalRecords: 450,
    },
    {
      id: 'db-4',
      name: 'Logistics Hub RFID Local Buffer',
      sourceDevice: 'RFID Reader L1 (192.168.1.104)',
      connectionStatus: 'Connected',
      lastSync: '2 hours ago',
      pendingRecords: 12,
      syncResult: 'Warning',
      totalRecords: 2150,
    },
  ]);

  const [syncingId, setSyncingId] = useState(null);
  const [isSyncingAll, setIsSyncingAll] = useState(false);

  // Synchronize single database row
  const handleSyncDatabase = (db) => {
    setSyncingId(db.id);
    setTimeout(() => {
      setDatabases((prev) =>
        prev.map((item) =>
          item.id === db.id
            ? {
                ...item,
                lastSync: 'Just Now',
                pendingRecords: 0,
                syncResult: 'Success',
              }
            : item
        )
      );
      setSyncingId(null);
      showSuccess(`Database '${db.name}' synchronized successfully with EAMS server!`);
    }, 1200);
  };

  // Synchronize all databases
  const handleSyncAllDatabases = () => {
    setIsSyncingAll(true);
    setTimeout(() => {
      setDatabases((prev) =>
        prev.map((item) => ({
          ...item,
          lastSync: 'Just Now',
          pendingRecords: 0,
          syncResult: 'Success',
        }))
      );
      setIsSyncingAll(false);
      showSuccess('All biometric hardware databases synchronized cleanly!');
    }, 1800);
  };

  const databaseColumns = [
    {
      header: 'Database Source',
      accessor: 'name',
      render: (r) => (
        <div>
          <p className="font-bold text-slate-900">{r.name}</p>
          <p className="text-xs text-slate-400 font-mono">{r.sourceDevice}</p>
        </div>
      ),
    },
    {
      header: 'Connection',
      accessor: 'connectionStatus',
      render: (r) => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
          {r.connectionStatus}
        </span>
      ),
    },
    { header: 'Last Sync', accessor: 'lastSync', render: (r) => <span className="text-xs font-mono text-slate-600">{r.lastSync}</span> },
    {
      header: 'Pending Logs',
      accessor: 'pendingRecords',
      render: (r) => (
        <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md ${r.pendingRecords > 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
          {r.pendingRecords} records
        </span>
      ),
    },
    {
      header: 'Sync Health',
      accessor: 'syncResult',
      render: (r) => (
        <Badge
          status={r.syncResult === 'Success' ? 'On Time' : r.syncResult === 'Warning' ? 'Late' : 'Checked In'}
          text={r.syncResult}
        />
      ),
    },
    {
      header: 'Action',
      accessor: 'id',
      render: (r) => (
        <Button
          variant="primary"
          size="sm"
          icon={RefreshCw}
          isLoading={syncingId === r.id}
          onClick={() => handleSyncDatabase(r)}
        >
          Synchronize
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Top Page Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">Devices and Databases</h2>
        <p className="text-sm text-slate-500">Manage biometric fingerprint scanner hardware, IP reachability, and database sync pipelines</p>
      </div>

      {/* Tab Controls */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('devices')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all duration-200 ${
            activeTab === 'devices'
              ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
              : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <Radio size={16} />
          <span>Biometric Devices</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('databases')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all duration-200 ${
            activeTab === 'databases'
              ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
              : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <Database size={16} />
          <span>Biometric Databases</span>
        </button>
      </div>

      {/* Tab 1: Biometric Devices View */}
      {activeTab === 'devices' && <DevicesView />}

      {/* Tab 2: Biometric Databases View */}
      {activeTab === 'databases' && (
        <div className="space-y-6">
          {/* Databases Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">Hardware Database Pipeline</h3>
              <p className="text-sm text-slate-500">Biometric template databases & punch sync queues</p>
            </div>

            <Button
              variant="primary"
              size="md"
              icon={RefreshCw}
              isLoading={isSyncingAll}
              onClick={handleSyncAllDatabases}
            >
              Synchronize All Databases
            </Button>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
                <Database size={22} />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Registered Sources</span>
                <h4 className="text-2xl font-black text-slate-900 mt-0.5">{databases.length} Databases</h4>
              </div>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-100 text-red-800 flex items-center justify-center font-bold">
                <ShieldCheck size={22} />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Connection Health</span>
                <h4 className="text-2xl font-black text-slate-900 mt-0.5">100% Online</h4>
              </div>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
                <HardDrive size={22} />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Synced Logs</span>
                <h4 className="text-2xl font-black text-slate-900 mt-0.5">5,000+ Records</h4>
              </div>
            </div>
          </div>

          {/* Databases Data Table */}
          <Card
            title="Biometric Hardware Database Sources"
            subtitle="Real-time status of local terminal database buffers and sync targets"
          >
            <Table columns={databaseColumns} data={databases} />
          </Card>
        </div>
      )}
    </div>
  );
};

export default DevicesAndDatabasesPage;
