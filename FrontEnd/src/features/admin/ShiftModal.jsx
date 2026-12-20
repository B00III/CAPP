import React, { useState, useEffect } from 'react';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { CalendarCheck, Clock, ShieldAlert } from 'lucide-react';

export const ShiftModal = ({ isOpen, onClose, onSave, shift }) => {
  const [formData, setFormData] = useState({
    name: '',
    startTime: '09:00',
    endTime: '17:00',
    gracePeriodMinutes: 15,
    isFlexible: false,
  });

  useEffect(() => {
    if (shift) {
      setFormData({
        name: shift.name || '',
        startTime: shift.startTime || '09:00',
        endTime: shift.endTime || '17:00',
        gracePeriodMinutes: shift.gracePeriodMinutes || 15,
        isFlexible: !!shift.isFlexible,
      });
    } else {
      setFormData({
        name: '',
        startTime: '09:00',
        endTime: '17:00',
        gracePeriodMinutes: 15,
        isFlexible: false,
      });
    }
  }, [shift, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={shift ? 'Edit Work Shift Rule' : 'Create New Shift Rule'}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="ghost" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="md" onClick={handleSubmit}>
            {shift ? 'Update Shift' : 'Save Shift Rule'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Shift Name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
          icon={CalendarCheck}
          placeholder="e.g. Morning Standard"
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Start Time"
            type="time"
            value={formData.startTime}
            onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
            required
            icon={Clock}
          />

          <Input
            label="End Time"
            type="time"
            value={formData.endTime}
            onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
            required
            icon={Clock}
          />
        </div>

        <Input
          label="Punctuality Grace Period (Minutes)"
          type="number"
          value={formData.gracePeriodMinutes}
          onChange={(e) => setFormData({ ...formData, gracePeriodMinutes: parseInt(e.target.value) || 0 })}
          required
          icon={ShieldAlert}
          placeholder="e.g. 15"
        />

        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
          <input
            type="checkbox"
            id="isFlexible"
            checked={formData.isFlexible}
            onChange={(e) => setFormData({ ...formData, isFlexible: e.target.checked })}
            className="w-5 h-5 text-red-600 rounded focus:ring-red-500"
          />
          <label htmlFor="isFlexible" className="text-sm font-bold text-slate-800 cursor-pointer">
            Flexible Core Hours Schedule
          </label>
        </div>
      </form>
    </Modal>
  );
};

export default ShiftModal;
