import React, { useState } from 'react';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import DepartmentModal from './DepartmentModal';
import { MOCK_DEPARTMENTS } from '../../services/providers/mock/mockAttendanceData';
import { useNotification } from '../../contexts/NotificationContext';
import { Building, Plus, Search, Edit, Trash2, Users, CheckCircle2, TrendingUp } from 'lucide-react';

export const DepartmentsView = () => {
  const [departments, setDepartments] = useState(
    MOCK_DEPARTMENTS.map((d) => ({
      ...d,
      attendanceRate: '96.2%',
      status: 'Active & Compliant',
    }))
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { showSuccess } = useNotification();

  const handleSaveDepartment = (formData) => {
    if (selectedDepartment) {
      setDepartments((prev) =>
        prev.map((d) => (d.id === selectedDepartment.id ? { ...d, ...formData } : d))
      );
      showSuccess(`Department '${formData.name}' updated successfully!`);
    } else {
      const newDept = {
        id: Date.now(),
        employeeCount: 0,
        attendanceRate: '100%',
        status: 'Active & Compliant',
        ...formData,
      };
      setDepartments((prev) => [newDept, ...prev]);
      showSuccess(`New department '${formData.name}' created successfully!`);
    }
  };

  const handleDeleteDepartment = (id, name) => {
    if (window.confirm(`Are you sure you want to remove department '${name}'?`)) {
      setDepartments((prev) => prev.filter((d) => d.id !== id));
      showSuccess(`Department '${name}' removed.`);
    }
  };

  const handleOpenAdd = () => {
    setSelectedDepartment(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (dept) => {
    setSelectedDepartment(dept);
    setIsModalOpen(true);
  };

  const filteredDepartments = departments.filter(
    (d) =>
      d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.manager.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns = [
    {
      header: 'Department Name',
      accessor: 'name',
      render: (r) => (
        <div>
          <p className="font-bold text-slate-900">{r.name}</p>
          <p className="text-xs text-slate-400 font-mono">Code: {r.code}</p>
        </div>
      ),
    },
    { header: 'Designated Manager', accessor: 'manager', render: (r) => <span className="font-semibold">{r.manager}</span> },
    { header: 'Headcount', accessor: 'employeeCount', render: (r) => <span className="font-bold">{r.employeeCount} Staff</span> },
    {
      header: 'Attendance Rate',
      accessor: 'attendanceRate',
      render: (r) => <span className="font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">{r.attendanceRate}</span>,
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => <Badge status="Checked In" text={r.status} />,
    },
    {
      header: 'Actions',
      accessor: 'id',
      render: (r) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" icon={Edit} onClick={() => handleOpenEdit(r)}>
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-600 hover:bg-red-50"
            icon={Trash2}
            onClick={() => handleDeleteDepartment(r.id, r.name)}
          >
            Remove
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">General Corporate Departments</h2>
          <p className="text-sm text-slate-500">Overview of all company departments, managers, and general attendance health</p>
        </div>

        <Button variant="primary" size="md" icon={Plus} onClick={handleOpenAdd}>
          Add New Department
        </Button>
      </div>

      {/* Corporate Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
            <Building size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Departments</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">{departments.length} Core Divisions</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Users size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Workforce</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">44 Staff Assigned</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <TrendingUp size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Avg Corporate Attendance</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">96.2% Overall</h4>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <Card accent={false} className="p-4">
        <Input
          placeholder="Search department by name, code, or manager..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          icon={Search}
        />
      </Card>

      {/* Departments Table */}
      <Card title="Corporate Departments Directory" subtitle={`Displaying ${filteredDepartments.length} department(s)`}>
        <Table columns={columns} data={filteredDepartments} />
      </Card>

      {/* Add / Edit Modal */}
      <DepartmentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveDepartment}
        department={selectedDepartment}
      />
    </div>
  );
};

export default DepartmentsView;
