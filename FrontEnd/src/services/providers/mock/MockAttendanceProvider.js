import { MOCK_ATTENDANCE_RECORDS, MOCK_DEPARTMENTS, MOCK_SHIFTS, MOCK_USERS } from './mockAttendanceData';

/**
 * Mock Data Provider simulating Async Web API calls
 */
export const MockAttendanceProvider = {
  async getMyRecords(employeeId) {
    await new Promise((res) => setTimeout(res, 250));
    return MOCK_ATTENDANCE_RECORDS.filter(
      (r) => !employeeId || r.employeeId === employeeId
    );
  },

  async getAllRecords() {
    await new Promise((res) => setTimeout(res, 300));
    return MOCK_ATTENDANCE_RECORDS;
  },

  async checkIn(employeeId) {
    await new Promise((res) => setTimeout(res, 400));
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateStr = now.toISOString().split('T')[0];

    const newRecord = {
      id: Date.now(),
      employeeId: employeeId || 'EMP-1001',
      employeeName: 'Alex Morgan',
      department: 'Software Engineering',
      date: dateStr,
      checkInTime: timeStr,
      checkOutTime: null,
      workHours: 'In Progress',
      status: 'Checked In',
      location: 'Web Portal Check-In',
      device: 'Browser Client',
    };

    MOCK_ATTENDANCE_RECORDS.unshift(newRecord);
    return newRecord;
  },

  async checkOut(recordId) {
    await new Promise((res) => setTimeout(res, 400));
    const record = MOCK_ATTENDANCE_RECORDS.find((r) => r.id === recordId || r.status === 'Checked In');
    if (record) {
      const now = new Date();
      record.checkOutTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      record.workHours = '8.0 hrs';
      record.status = 'On Time';
    }
    return record;
  },

  async getDepartments() {
    await new Promise((res) => setTimeout(res, 200));
    return MOCK_DEPARTMENTS;
  },

  async getShifts() {
    await new Promise((res) => setTimeout(res, 200));
    return MOCK_SHIFTS;
  },
};
