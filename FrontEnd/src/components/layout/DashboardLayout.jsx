import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { canAccessPage } from '../../utils/roleUtils';
import { useNotification } from '../../contexts/NotificationContext';

export const DashboardLayout = ({ user, onLogout, children, currentPage, setCurrentPage }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { showWarning } = useNotification();

  const handlePageChange = (newPage) => {
    if (!canAccessPage(user, newPage)) {
      showWarning(`Access denied to page '${newPage}' for your current role.`);
      return;
    }
    setCurrentPage(newPage);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Navigation Sidebar */}
      <Sidebar
        currentPage={currentPage}
        setCurrentPage={handlePageChange}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        user={user}
        onLogout={onLogout}
      />

      {/* Main Content Area */}
      <div className="flex-1 md:ml-56 p-4 sm:p-6 lg:p-8 min-h-screen max-w-7xl mx-auto transition-all duration-300">
        <Header user={user} />
        <main className="animate-in fade-in duration-500">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;
