import React, { useState, useEffect } from 'react';
import { authService } from './services/authService';
import Login from './components/auth/Login';
import DashboardLayout from './components/layout/DashboardLayout';
import LoadingSpinner from './components/common/LoadingSpinner';
import EmployeeDashboard from './features/employee/EmployeeDashboard';
import ManagerDashboard from './features/manager/ManagerDashboard';
import AdminDashboard from './features/admin/AdminDashboard';
import AttendanceHistory from './features/employee/AttendanceHistory';
import AttendancePage from './features/attendance/AttendancePage';
import ReportsPage from './features/manager/ReportsPage';
import EmployeeDirectory from './features/admin/EmployeeDirectory';
import ShiftsView from './features/admin/ShiftsView';
import DevicesAndDatabasesPage from './features/admin/DevicesAndDatabasesPage';
import AuditLogsView from './features/admin/AuditLogsView';
import SettingsView from './features/admin/SettingsView';
import Card from './components/common/Card';
import './App.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [navigationParams, setNavigationParams] = useState(null);

  useEffect(() => {
    const checkAuthStatus = () => {
      if (authService.isAuthenticated()) {
        const storedUser = authService.getStoredUser();
        if (storedUser) {
          setUser(storedUser);
          setIsAuthenticated(true);
        }
      }
      setIsLoading(false);
    };
    checkAuthStatus();
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);
    setCurrentPage('dashboard');
    setNavigationParams(null);
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setIsAuthenticated(false);
    setNavigationParams(null);
  };

  const handleNavigate = (page, params = null) => {
    setCurrentPage(page);
    setNavigationParams(params);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <LoadingSpinner label="Authenticating session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const renderCurrentView = () => {
    switch (currentPage) {
      case 'dashboard':
        if (user?.role === 'Administrator') {
          return <AdminDashboard user={user} onNavigate={handleNavigate} navigationParams={navigationParams} />;
        }
        if (user?.role === 'Manager') {
          return <ManagerDashboard user={user} onNavigate={handleNavigate} navigationParams={navigationParams} />;
        }
        return <EmployeeDashboard user={user} onNavigate={handleNavigate} navigationParams={navigationParams} />;
      case 'history':
        return <AttendanceHistory user={user} navigationParams={navigationParams} />;
      case 'team-attendance':
      case 'attendance':
        return <AttendancePage user={user} navigationParams={navigationParams} />;
      case 'reports':
        return <ReportsPage user={user} navigationParams={navigationParams} />;
      case 'employees':
        return <EmployeeDirectory user={user} navigationParams={navigationParams} />;
      case 'shifts':
        return <ShiftsView user={user} navigationParams={navigationParams} />;
      case 'devices':
      case 'devices-databases':
        return <DevicesAndDatabasesPage user={user} navigationParams={navigationParams} />;
      case 'audit-logs':
        return <AuditLogsView user={user} navigationParams={navigationParams} />;
      case 'settings':
        return <SettingsView user={user} navigationParams={navigationParams} />;
      default:
        return (
          <Card title={`${currentPage.toUpperCase()} View`} subtitle="Under active development">
            <p className="text-slate-600">This administrative module view will be loaded in upcoming feature steps.</p>
          </Card>
        );
    }
  };

  return (
    <DashboardLayout
      user={user}
      onLogout={handleLogout}
      currentPage={currentPage}
      setCurrentPage={handleNavigate}
    >
      {renderCurrentView()}
    </DashboardLayout>
  );
}

export default App;
