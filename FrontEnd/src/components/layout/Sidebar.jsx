import React, { useEffect } from 'react';
import {
  BarChart3,
  Clock,
  CalendarCheck,
  Users,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  Radio,
  FileSearch,
} from 'lucide-react';
import { isManager, isAdministrator } from '../../utils/roleUtils';

export const Sidebar = ({ currentPage, setCurrentPage, isOpen, setIsOpen, user, onLogout }) => {
  const handleNavClick = (page) => {
    setCurrentPage(page);
    if (window.innerWidth <= 768) {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (window.innerWidth <= 768 && isOpen) {
        const sidebar = document.querySelector('.eams-sidebar');
        const hamburger = document.querySelector('.eams-hamburger');
        if (sidebar && !sidebar.contains(event.target) && !hamburger?.contains(event.target)) {
          setIsOpen(false);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, setIsOpen]);

  const isPrivileged = isManager(user) || isAdministrator(user);

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 md:hidden animate-in fade-in duration-300"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Hamburger Toggle Button for Mobile */}
      <button
        className="eams-hamburger fixed top-5 left-5 z-50 md:hidden bg-red-600 hover:bg-red-700 text-white p-3 rounded-xl shadow-lg shadow-red-600/30 transition-all duration-300 active:scale-95"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle sidebar menu"
      >
        {isOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Sidebar Shell */}
      <aside
        className={`eams-sidebar fixed top-0 left-0 h-screen w-64 md:w-56 bg-white border-r border-slate-200 flex flex-col justify-between py-6 z-40 transition-transform duration-300 ease-in-out shadow-lg md:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          {/* Logo Branding Section */}
          <div className="px-6 mb-8 flex items-center gap-3">
            <img
              src="/1732864917491%20(1).png"
              alt="Elsewedy Logo"
              className="w-10 h-10 object-contain"
            />
            <div className="flex flex-col">
              <span className="text-xl font-extrabold bg-gradient-to-r from-red-600 to-red-700 bg-clip-text text-transparent leading-tight">
                Elsewedy
              </span>
              <span className="text-xs font-bold text-slate-500 tracking-wide">
                Employee Attendance
              </span>
            </div>
          </div>

          {/* Navigation Links List */}
          <nav className="px-4 space-y-1.5 overflow-y-auto max-h-[calc(100vh-180px)]">
            {/* Dashboard - Accessible by all roles */}
            <div
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${
                currentPage === 'dashboard'
                  ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-600/30 translate-x-1'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:translate-x-1'
              }`}
              onClick={() => handleNavClick('dashboard')}
            >
              <BarChart3 size={18} />
              <span>Dashboard</span>
            </div>

            {/* Employee Views — Only rendered for standard Employees */}
            {!isPrivileged && (
              <div
                className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${
                  currentPage === 'history'
                    ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-600/30 translate-x-1'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:translate-x-1'
                }`}
                onClick={() => handleNavClick('history')}
              >
                <Clock size={18} />
                <span>My Attendance</span>
              </div>
            )}

            {/* Manager Module Links */}
            {isPrivileged && (
              <>
                <div className="pt-4 pb-1 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Manager Portal
                </div>

                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${
                    currentPage === 'team-attendance' || currentPage === 'attendance'
                      ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-600/30 translate-x-1'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:translate-x-1'
                  }`}
                  onClick={() => handleNavClick('team-attendance')}
                >
                  <Users size={18} />
                  <span>Attendance</span>
                </div>

                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${
                    currentPage === 'reports'
                      ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-600/30 translate-x-1'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:translate-x-1'
                  }`}
                  onClick={() => handleNavClick('reports')}
                >
                  <FileText size={18} />
                  <span>Reports</span>
                </div>
              </>
            )}

            {/* Administrator Module Links */}
            {isAdministrator(user) && (
              <>
                <div className="pt-4 pb-1 px-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Admin Portal
                </div>

                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${
                    currentPage === 'employees'
                      ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-600/30 translate-x-1'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:translate-x-1'
                  }`}
                  onClick={() => handleNavClick('employees')}
                >
                  <Users size={18} />
                  <span>Employees</span>
                </div>

                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${
                    currentPage === 'shifts'
                      ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-600/30 translate-x-1'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:translate-x-1'
                  }`}
                  onClick={() => handleNavClick('shifts')}
                >
                  <CalendarCheck size={18} />
                  <span>Shifts</span>
                </div>

                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${
                    currentPage === 'devices'
                      ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-600/30 translate-x-1'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:translate-x-1'
                  }`}
                  onClick={() => handleNavClick('devices')}
                >
                  <Radio size={18} />
                  <span>Devices & Databases</span>
                </div>

                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${
                    currentPage === 'audit-logs'
                      ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-600/30 translate-x-1'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:translate-x-1'
                  }`}
                  onClick={() => handleNavClick('audit-logs')}
                >
                  <FileSearch size={18} />
                  <span>Audit Logs</span>
                </div>

                <div
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${
                    currentPage === 'settings'
                      ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-600/30 translate-x-1'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:translate-x-1'
                  }`}
                  onClick={() => handleNavClick('settings')}
                >
                  <Settings size={18} />
                  <span>Settings</span>
                </div>
              </>
            )}
          </nav>
        </div>

        {/* Footer Logout Action */}
        <div className="px-4 border-t border-slate-100 pt-4">
          <div
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm text-red-600 hover:bg-red-50 hover:translate-x-1 transition-all duration-200 cursor-pointer"
            onClick={onLogout}
          >
            <LogOut size={18} />
            <span>Log Out</span>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
