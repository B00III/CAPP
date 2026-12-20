import React, { useState, useEffect } from 'react';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { User, Mail, Briefcase, CalendarCheck, Phone } from 'lucide-react';

export const EmployeeModal = ({ isOpen, onClose, onSave, employee }) => {
  const [formData, setFormData] = useState({
    fullNameEn: '',
    email: '',
    role: 'Employee',
    position: 'Staff',
    shift: 'Morning Standard',
    employeeId: '',
    phone: '',
  });

  useEffect(() => {
    if (employee) {
      setFormData({
        fullNameEn: employee.fullNameEn || '',
        email: employee.email || '',
        role: employee.role || 'Employee',
        position: employee.position || 'Staff',
        shift: employee.shift || 'Morning Standard',
        employeeId: employee.employeeId || '',
        phone: employee.phone || '',
      });
    } else {
      setFormData({
        fullNameEn: '',
        email: '',
        role: 'Employee',
        position: 'Staff',
        shift: 'Morning Standard',
        employeeId: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
        phone: '',
      });
    }
  }, [employee, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={employee ? 'Edit Employee Record' : 'Register New Employee'}
      maxWidth="max-w-xl"
      footer={
        <>
          <Button variant="ghost" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="md" onClick={handleSubmit}>
            {employee ? 'Update Employee' : 'Save New Employee'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Full Name (English)"
          value={formData.fullNameEn}
          onChange={(e) => setFormData({ ...formData, fullNameEn: e.target.value })}
          required
          icon={User}
          placeholder="e.g. Jane Doe"
        />

        <Input
          label="Corporate Email"
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          required
          icon={Mail}
          placeholder="e.g. jane.doe@company.com"
        />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              System Role
            </label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="w-full py-3 px-4 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500"
            >
              <option value="Employee">Employee</option>
              <option value="Manager">Manager</option>
              <option value="Administrator">Administrator</option>
            </select>
          </div>

          <Input
            label="Position Title"
            value={formData.position}
            onChange={(e) => setFormData({ ...formData, position: e.target.value })}
            icon={Briefcase}
            placeholder="e.g. Developer"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Work Shift Schedule
            </label>
            <select
              value={formData.shift}
              onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
              className="w-full py-3 px-4 bg-slate-50 border-2 border-slate-200 rounded-xl font-medium text-sm text-slate-800 focus:outline-none focus:border-red-500"
            >
              <option value="Morning Standard">Morning Standard (09:00 - 17:00)</option>
              <option value="Early Bird">Early Bird (08:00 - 16:00)</option>
              <option value="Evening Shift">Evening Shift (16:00 - 00:00)</option>
              <option value="Flexible Shift">Flexible Shift (10:00 - 18:00)</option>
            </select>
          </div>

          <Input
            label="Phone Number"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            icon={Phone}
            placeholder="+1 (555) 000-0000"
          />
        </div>
      </form>
    </Modal>
  );
};

export default EmployeeModal;
