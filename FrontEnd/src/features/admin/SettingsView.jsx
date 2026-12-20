import React, { useState } from 'react';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useNotification } from '../../contexts/NotificationContext';
import { Settings, Save, Shield, Server, Clock, Globe } from 'lucide-react';

export const SettingsView = () => {
  const [settings, setSettings] = useState({
    systemTitle: 'Elsewedy Employee Attendance System',
    timezone: 'UTC+03:00 (Cairo / Riyadh)',
    dateFormat: 'YYYY-MM-DD',
    autoCheckOutHours: '12',
    overtimeRate: '1.5',
    gracePeriod: '15',
    apiEndpoint: 'https://localhost:7001/api',
    useMockData: true,
    enableNotifications: true,
  });

  const { showSuccess } = useNotification();

  const handleSaveSettings = (e) => {
    e.preventDefault();
    showSuccess('System configuration parameters saved successfully!');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">System Configuration & Settings</h2>
          <p className="text-sm text-slate-500">Configure global parameters, attendance rules, and API integration</p>
        </div>

        <Button variant="primary" size="md" icon={Save} onClick={handleSaveSettings}>
          Save Configuration
        </Button>
      </div>

      {/* General System Identity */}
      <Card title="General Branding & System Identity" subtitle="System title, timezone, and locale settings">
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <Input
            label="System Title Name"
            value={settings.systemTitle}
            onChange={(e) => setSettings({ ...settings, systemTitle: e.target.value })}
            icon={Globe}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Default Timezone
              </label>
              <select
                value={settings.timezone}
                onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                className="w-full py-3 px-4 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500"
              >
                <option value="UTC+03:00 (Cairo / Riyadh)">UTC+03:00 (Cairo / Riyadh)</option>
                <option value="UTC+02:00 (Eastern Europe)">UTC+02:00 (Eastern Europe)</option>
                <option value="UTC+00:00 (GMT)">UTC+00:00 (GMT)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Date Display Format
              </label>
              <select
                value={settings.dateFormat}
                onChange={(e) => setSettings({ ...settings, dateFormat: e.target.value })}
                className="w-full py-3 px-4 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500"
              >
                <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              </select>
            </div>
          </div>
        </form>
      </Card>

      {/* Attendance & Overtime Policy Rules */}
      <Card title="Attendance Policy & Thresholds" subtitle="Global punctuality, auto check-out, and overtime rates">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Grace Period (Minutes)"
            type="number"
            value={settings.gracePeriod}
            onChange={(e) => setSettings({ ...settings, gracePeriod: e.target.value })}
            icon={Clock}
            required
          />

          <Input
            label="Auto Check-Out (Hours)"
            type="number"
            value={settings.autoCheckOutHours}
            onChange={(e) => setSettings({ ...settings, autoCheckOutHours: e.target.value })}
            icon={Clock}
            required
          />

          <Input
            label="Overtime Rate Multiplier"
            value={settings.overtimeRate}
            onChange={(e) => setSettings({ ...settings, overtimeRate: e.target.value })}
            icon={Shield}
            required
          />
        </div>
      </Card>

      {/* API & Backend Integration Config */}
      <Card title="ASP.NET Core Web API Integration" subtitle="Endpoint URL and Provider configuration">
        <div className="space-y-4">
          <Input
            label="ASP.NET Core Web API URL"
            value={settings.apiEndpoint}
            onChange={(e) => setSettings({ ...settings, apiEndpoint: e.target.value })}
            icon={Server}
            required
          />

          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <div>
              <p className="font-bold text-slate-900">Mock Data Provider Mode</p>
              <p className="text-xs text-slate-500">
                Active: Simulates ASP.NET Core endpoints locally. Disable when connecting to live backend API.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.useMockData}
              onChange={(e) => setSettings({ ...settings, useMockData: e.target.checked })}
              className="w-5 h-5 text-red-600 rounded focus:ring-red-500 cursor-pointer"
            />
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SettingsView;
