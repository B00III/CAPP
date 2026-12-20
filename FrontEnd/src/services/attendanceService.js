import { API_CONFIG } from '../config/apiConfig';
import { MockAttendanceProvider } from './providers/mock/MockAttendanceProvider';

/**
 * Attendance Service Abstraction Layer
 * UI calls this service directly. Switching from Mock to API provider requires zero UI changes.
 */
class AttendanceService {
  constructor() {
    this.provider = API_CONFIG.USE_MOCK_DATA ? MockAttendanceProvider : MockAttendanceProvider; // Swap when API ready
  }

  async getMyAttendanceHistory(employeeId) {
    return await this.provider.getMyRecords(employeeId);
  }

  async getAllAttendanceRecords() {
    return await this.provider.getAllRecords();
  }

  async performCheckIn(employeeId) {
    return await this.provider.checkIn(employeeId);
  }

  async performCheckOut(recordId) {
    return await this.provider.checkOut(recordId);
  }

  async getDepartments() {
    return await this.provider.getDepartments();
  }

  async getShifts() {
    return await this.provider.getShifts();
  }
}

export const attendanceService = new AttendanceService();
