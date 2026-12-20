import React, { useState } from 'react';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import { useNotification } from '../../contexts/NotificationContext';
import { User, Mail, Building, Briefcase, Calendar, Shield, Lock, Phone, MapPin, Edit, Save } from 'lucide-react';

export const ProfileView = ({ user }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const { showSuccess, showError } = useNotification();

  const [profileData, setProfileData] = useState({
    fullName: user?.fullNameEn || 'Alex Morgan',
    email: user?.email || 'alex.morgan@company.com',
    phone: '+1 (555) 234-5678',
    department: user?.department || 'Software Engineering',
    position: user?.position || 'Frontend Developer',
    employeeId: user?.employeeId || 'EMP-1001',
    hireDate: '2023-03-15',
    manager: 'Sarah Jenkins',
    workLocation: 'Main HQ - Building A, Floor 3',
    shift: user?.shift || 'Morning Standard (09:00 - 17:00)',
  });

  const handleSaveProfile = () => {
    setIsEditing(false);
    showSuccess('Profile information updated successfully!');
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showError('New passwords do not match!');
      return;
    }
    setIsPasswordModalOpen(false);
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    showSuccess('Password updated successfully!');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-4xl mx-auto">
      {/* Top Banner & Avatar Header */}
      <Card accent={true} className="p-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
          <div className="relative">
            <img
              src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
              alt={profileData.fullName}
              className="w-24 h-24 rounded-3xl object-cover ring-4 ring-red-500/20 shadow-lg"
            />
            <div className="absolute -bottom-2 -right-2 p-1.5 bg-red-600 text-white rounded-xl shadow-md cursor-pointer hover:bg-red-700 transition-colors">
              <Edit size={14} />
            </div>
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-slate-900">{profileData.fullName}</h2>
                <p className="text-sm font-semibold text-slate-500">{profileData.position}</p>
              </div>

              <Badge status="Checked In" text={user?.role || 'Employee'} size="lg" />
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-2 text-xs font-semibold text-slate-600">
              <span className="flex items-center gap-1.5">
                <Building size={14} className="text-red-500" /> {profileData.department}
              </span>
              <span className="flex items-center gap-1.5">
                <Briefcase size={14} className="text-red-500" /> ID: {profileData.employeeId}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin size={14} className="text-red-500" /> {profileData.workLocation}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Employment Details & Shift Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal & Work Details */}
        <Card
          title="Personal Information"
          subtitle="Your account details & corporate contacts"
          action={
            isEditing ? (
              <Button variant="primary" size="sm" icon={Save} onClick={handleSaveProfile}>
                Save Changes
              </Button>
            ) : (
              <Button variant="outline" size="sm" icon={Edit} onClick={() => setIsEditing(true)}>
                Edit Details
              </Button>
            )
          }
        >
          <div className="space-y-4">
            <Input
              label="Full Name"
              value={profileData.fullName}
              isDisabled={!isEditing}
              onChange={(e) => setProfileData({ ...profileData, fullName: e.target.value })}
              icon={User}
            />

            <Input
              label="Corporate Email"
              value={profileData.email}
              isDisabled={true}
              icon={Mail}
            />

            <Input
              label="Phone Number"
              value={profileData.phone}
              isDisabled={!isEditing}
              onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
              icon={Phone}
            />

            <div className="pt-2">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Direct Manager
              </span>
              <p className="text-sm font-bold text-slate-800 p-3 bg-slate-50 rounded-xl border border-slate-200">
                {profileData.manager}
              </p>
            </div>
          </div>
        </Card>

        {/* Assigned Shift & Work Policy */}
        <div className="space-y-6">
          <Card title="Assigned Work Shift" subtitle="Configured by HR & System Administrator">
            <div className="space-y-4">
              <div className="p-4 bg-red-50/50 rounded-2xl border border-red-100 space-y-2">
                <span className="text-xs font-bold text-red-600 uppercase tracking-wider">Active Schedule</span>
                <h4 className="text-lg font-black text-slate-900">{profileData.shift}</h4>
                <p className="text-xs text-slate-600">Standard 8-hour workday schedule with 15-min grace period.</p>
              </div>

              <div className="space-y-3 pt-2 text-sm">
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Grace Period</span>
                  <span className="font-bold text-emerald-700">15 Minutes</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Working Days</span>
                  <span className="font-bold text-slate-800">Monday – Friday</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-500 font-medium">Overtime Eligibility</span>
                  <span className="font-bold text-purple-700">Eligible (1.5x rate)</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Security & Password */}
          <Card title="Account Security" subtitle="Manage password & security settings">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-800">Password Security</p>
                <p className="text-xs text-slate-500">Last updated 30 days ago</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                icon={Lock}
                onClick={() => setIsPasswordModalOpen(true)}
              >
                Change Password
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Change Password Modal */}
      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        title="Change Security Password"
        footer={
          <>
            <Button variant="ghost" size="md" onClick={() => setIsPasswordModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="md" onClick={handleChangePassword}>
              Update Password
            </Button>
          </>
        }
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            value={passwordForm.currentPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
            required
          />
          <Input
            label="New Password"
            type="password"
            value={passwordForm.newPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
            required
          />
          <Input
            label="Confirm New Password"
            type="password"
            value={passwordForm.confirmPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
            required
          />
        </form>
      </Modal>
    </div>
  );
};

export default ProfileView;
