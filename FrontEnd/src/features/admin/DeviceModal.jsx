import React, { useState, useEffect } from 'react';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Radio, MapPin, Network } from 'lucide-react';

export const DeviceModal = ({ isOpen, onClose, onSave, device }) => {
  const [formData, setFormData] = useState({
    name: '',
    ipAddress: '192.168.1.101',
    type: 'Biometric Fingerprint Scanner',
    location: 'Main HQ - Gate 1',
  });

  useEffect(() => {
    if (device) {
      setFormData({
        name: device.name || '',
        ipAddress: device.ipAddress || '192.168.1.101',
        type: 'Biometric Fingerprint Scanner',
        location: device.location || 'Main HQ - Gate 1',
      });
    } else {
      setFormData({
        name: '',
        ipAddress: `192.168.1.${Math.floor(100 + Math.random() * 90)}`,
        type: 'Biometric Fingerprint Scanner',
        location: 'Main HQ - Gate 1',
      });
    }
  }, [device, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={device ? 'Edit Biometric Fingerprint Terminal' : 'Register Biometric Terminal'}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="ghost" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="md" onClick={handleSubmit}>
            {device ? 'Update Terminal' : 'Register Terminal'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Biometric Terminal Name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
          icon={Radio}
          placeholder="e.g. Biometric Fingerprint Scanner A1"
        />

        <Input
          label="IP Address / Serial Number"
          value={formData.ipAddress}
          onChange={(e) => setFormData({ ...formData, ipAddress: e.target.value })}
          required
          icon={Network}
          placeholder="e.g. 192.168.1.101"
        />

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Hardware Terminal Type
          </label>
          <input
            type="text"
            value="Biometric Fingerprint Scanner"
            disabled
            className="w-full py-3 px-4 bg-slate-100 border-2 border-slate-200 rounded-xl font-bold text-sm text-slate-700"
          />
        </div>

        <Input
          label="Physical Location"
          value={formData.location}
          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          required
          icon={MapPin}
          placeholder="e.g. Main HQ - Gate 1"
        />
      </form>
    </Modal>
  );
};

export default DeviceModal;
