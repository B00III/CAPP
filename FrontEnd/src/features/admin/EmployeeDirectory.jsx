import React, { useState } from 'react';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import EmployeeModal from './EmployeeModal';
import { MOCK_USERS } from '../../services/providers/mock/mockAttendanceData';
import { useNotification } from '../../contexts/NotificationContext';
import { Search, Filter, Plus, Edit, Trash2 } from 'lucide-react';

export const EmployeeDirectory = () => {
  const [employees, setEmployees] = useState(MOCK_USERS);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { showSuccess } = useNotification();

  const handleSaveEmployee = (formData) => {
    if (selectedEmployee) {
      setEmployees((prev) =>
        prev.map((emp) => (emp.id === selectedEmployee.id ? { ...emp, ...formData } : emp))
      );
      showSuccess(`Employee '${formData.fullNameEn}' updated successfully!`);
    } else {
      const newEmp = { id: Date.now(), ...formData };
      setEmployees((prev) => [newEmp, ...prev]);
      showSuccess(`New employee '${formData.fullNameEn}' registered successfully!`);
    }
  };

  const handleDeleteEmployee = (id, name) => {
    if (window.confirm(`Are you sure you want to deactivate employee '${name}'?`)) {
      setEmployees((prev) => prev.filter((e) => e.id !== id));
      showSuccess(`Employee '${name}' deactivated.`);
    }
  };

  const handleOpenAdd = () => {
    setSelectedEmployee(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (emp) => {
    setSelectedEmployee(emp);
    setIsModalOpen(true);
  };

  const filteredEmployees = employees.filter((emp) => {
    const matchesSearch =
      emp.fullNameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.employeeId?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = roleFilter === 'ALL' || emp.role.toLowerCase() === roleFilter.toLowerCase();
    return matchesSearch && matchesRole;
  });

  const columns = [
    {
      header: 'Employee Name',
      accessor: 'fullNameEn',
      render: (r) => (
        <div>
          <p className="font-bold text-slate-900">{r.fullNameEn}</p>
          <p className="text-xs text-slate-400 font-mono">{r.employeeId}</p>
        </div>
      ),
    },
    { header: 'Corporate Email', accessor: 'email' },
    { header: 'Position', accessor: 'position', render: (r) => r.position || 'Staff' },
    {
      header: 'Role',
      accessor: 'role',
      render: (r) => <Badge status="Checked In" text={r.role} />,
    },
    { header: 'Shift', accessor: 'shift' },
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
            onClick={() => handleDeleteEmployee(r.id, r.fullNameEn)}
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
          <h2 className="text-2xl font-extrabold text-slate-900">Employee Directory Management</h2>
          <p className="text-sm text-slate-500">Register new staff, update system roles, and assign work shifts</p>
        </div>

        <Button variant="primary" size="md" icon={Plus} onClick={handleOpenAdd}>
          Register New Employee
        </Button>
      </div>

      {/* Search & Role Filter */}
      <Card accent={false} className="p-4">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="flex-1 w-full">
            <Input
              placeholder="Search by employee name, email, or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              icon={Search}
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter size={18} className="text-slate-400 hidden sm:block" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full sm:w-48 py-3 px-4 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500"
            >
              <option value="ALL">All System Roles</option>
              <option value="Employee">Employee</option>
              <option value="Manager">Manager</option>
              <option value="Administrator">Administrator</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Employee List Table */}
      <Card title="Corporate Personnel Directory" subtitle={`Displaying ${filteredEmployees.length} staff record(s)`}>
        <Table columns={columns} data={filteredEmployees} />
      </Card>

      {/* Add / Edit Employee Modal */}
      <EmployeeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveEmployee}
        employee={selectedEmployee}
      />
    </div>
  );
};

export default EmployeeDirectory;
