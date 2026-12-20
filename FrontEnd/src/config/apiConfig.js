// API Configuration for EAMS
export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'https://localhost:7001/api',
  TIMEOUT: 15000,
  USE_MOCK_DATA: true, // Toggle when switching to real ASP.NET Core Web API
  DEBUG: import.meta.env.MODE === 'development',
};

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/Auth/login',
    REFRESH: '/Auth/refresh-token',
    LOGOUT: '/Auth/logout',
    ME: '/Auth/me',
  },
  ATTENDANCE: {
    CHECK_IN: '/Attendance/check-in',
    CHECK_OUT: '/Attendance/check-out',
    MY_RECORDS: '/Attendance/my-records',
    TEAM_RECORDS: '/Attendance/team-records',
    ALL_RECORDS: '/Attendance/all-records',
    STATS: '/Attendance/statistics',
  },
  EMPLOYEE: {
    LIST: '/Employee',
    DETAILS: (id) => `/Employee/${id}`,
    PROFILE: '/Employee/profile',
  },
  SHIFTS: {
    LIST: '/Shifts',
    ASSIGN: '/Shifts/assign',
  },
  DEPARTMENTS: {
    LIST: '/Departments',
  },
};

export const isDevelopment = () => API_CONFIG.DEBUG;
