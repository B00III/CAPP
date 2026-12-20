import React, { useState, useEffect } from 'react';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Building, User, Hash, Target } from 'lucide-react';

export const DepartmentModal = ({ isOpen, onClose, onSave, department }) => {
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    manager: '',
    targetAttendance: '95%',
  });

  useEffect(() => {
    if (department) {
      setFormData({
        name: department.name || '',
        code: department.code || '',
        manager: department.manager || '',
        targetAttendance: department.targetAttendance || '95%',
      });
    } else {
      setFormData({
        name: '',
        code: '',
        manager: '',
        targetAttendance: '95%',
      });
    }
  }, [department, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={department ? 'Edit Corporate Department' : 'Add New Department'}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="ghost" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="md" onClick={handleSubmit}>
            {department ? 'Update Department' : 'Create Department'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Department Name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
          icon={Building}
          placeholder="e.g. Software Engineering"
        />

        <Input
          label="Department Code"
          value={formData.code}
          onChange={(e) => setFormData({ ...formData, code: e.target.value })}
          required
          icon={Hash}
          placeholder="e.g. ENG"
        />

        <Input
          label="Designated Manager"
          value={formData.manager}
          onChange={(e) => setFormData({ ...formData, manager: e.target.value })}
          required
          icon={User}
          placeholder="e.g. Sarah Jenkins"
        />

        <Input
          label="Target Attendance Rate"
          value={formData.targetAttendance}
          onChange={(e) => setFormData({ ...formData, targetAttendance: e.target.value })}
          icon={Target}
          placeholder="e.g. 95%"
        />
      </form>
    </Modal>
  );
};

export default DepartmentModal;
