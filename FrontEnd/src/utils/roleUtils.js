/**
 * EAMS Role utility functions
 */

export const ROLES = {
  EMPLOYEE: 'Employee',
  MANAGER: 'Manager',
  ADMINISTRATOR: 'Administrator',
};

export const hasRole = (user, roleName) => {
  if (!user || !roleName) return false;
  const userRole = user.role || user.roleName;
  if (!userRole) return false;
  return userRole.toLowerCase() === roleName.toLowerCase();
};

export const isEmployee = (user) => hasRole(user, ROLES.EMPLOYEE);
export const isManager = (user) => hasRole(user, ROLES.MANAGER);
export const isAdministrator = (user) => hasRole(user, ROLES.ADMINISTRATOR);

export const getUserRole = (user) => {
  if (!user) return 'Guest';
  return user.role || user.roleName || 'Employee';
};

export const canAccessPage = (user, pageName) => {
  if (!user || !pageName) return false;

  const accessRules = {
    employee: [
      'dashboard',
      'history',
      'attendance-details',
    ],
    manager: [
      'dashboard',
      'history',
      'attendance-details',
      'team-attendance',
      'dept-stats',
      'reports',
    ],
    administrator: [
      'dashboard',
      'history',
      'attendance-details',
      'team-attendance',
      'dept-stats',
      'reports',
      'employees',
      'positions',
      'shifts',
      'attendance-records',
      'devices',
      'policies',
      'users',
      'roles',
      'audit-logs',
      'settings',
    ],
  };

  const userRole = getUserRole(user).toLowerCase();
  const allowedPages = accessRules[userRole] || accessRules['employee'];

  return allowedPages.includes(pageName.toLowerCase());
};
