import { env } from '../config/env.js';
import { dayOfWeek, formatDateOnly, timeToMinutes, enumerateDates, isFutureDate } from './dates.js';

export const ATTENDANCE_STATUS = {
  ON_TIME: 'On Time',
  LATE: 'Late',
  ABSENT: 'Absent',
  ON_LEAVE: 'On Leave',
  EARLY_LEAVE: 'Early Leave',
  OVERTIME: 'Overtime',
  CHECKED_IN: 'Checked In',
  CHECKED_OUT: 'Checked Out',
  INCOMPLETE: 'Incomplete',
  NOT_CHECKED_IN: 'Not Checked In',
  DAY_OFF: 'Day Off',
  UPCOMING: 'Upcoming',
};

const workingDaySet = new Set(env.workingDays);
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function normalizeEventDirection(eventType) {
  if (eventType === null || eventType === undefined) return null;
  const s = String(eventType).trim().toLowerCase();
  if (!s) return null;
  if (/out|exit|checkout|check-out|check_out/.test(s)) return 'out';
  if (/in|enter|arrive|checkin|check-in|check_in/.test(s)) return 'in';
  if (s === '2' || s === 'out') return 'out';
  if (s === '1') return 'in';
  return null;
}

export function normalizeShift(shift) {
  if (!shift) return null;
  const startTime = shift.startTime ?? null;
  const endTime = shift.endTime ?? null;
  const startMinutes = timeToMinutes(startTime);
  const endMinutesRaw = timeToMinutes(endTime);
  if (startMinutes === null || endMinutesRaw === null) return null;
  const overnight = endMinutesRaw <= startMinutes;
  const endMinutes = overnight ? endMinutesRaw + 1440 : endMinutesRaw;
  return {
    id: shift.id !== undefined && shift.id !== null ? Number(shift.id) : null,
    shiftName: shift.shiftName ?? null,
    startTime,
    endTime,
    startMinutes,
    endMinutes,
    overnight,
    gracePeriodMinutes: Number(shift.gracePeriodMinutes ?? 0),
    breakMinutes: Number(shift.breakMinutes ?? 0),
    minWorkingMinutes: Number(shift.minWorkingMinutes ?? 0),
    isOvertimeAllowed: Boolean(shift.isOvertimeAllowed),
    isFlexible: Boolean(shift.isFlexible),
    statusId: shift.statusId !== undefined && shift.statusId !== null ? Number(shift.statusId) : null,
  };
}

export function classifyTransactionType(typeName) {
  const n = String(typeName ?? '').trim().toLowerCase();
  if (!n) return 'leave';
  if (n.includes('absent')) return 'absent';
  if (n.includes('late')) return 'late';
  if (n.includes('early')) return 'early';
  if (n.includes('overtime') || n.includes('over time')) return 'overtime';
  if (
    n.includes('leave') ||
    n.includes('annual') ||
    n.includes('casual') ||
    n.includes('sick') ||
    n.includes('vacation') ||
    n.includes('half') ||
    n.includes('quarter') ||
    n.includes('full')
  ) {
    return 'leave';
  }
  return 'leave';
}

function isPartialLeaveType(typeName) {
  const n = String(typeName ?? '').toLowerCase();
  return n.includes('half') || n.includes('quarter');
}

/** Groups raw log rows by finger print id and local date. */
export function groupLogsByFingerprint(logs) {
  const map = new Map();
  for (const log of logs) {
    const finger = String(log.fingerPrintUserID ?? '').trim();
    if (!finger) continue;
    const date = log.logDate ? formatDateOnly(log.logDate) : null;
    if (!date) continue;
    if (!map.has(finger)) map.set(finger, new Map());
    const byDate = map.get(finger);
    if (!byDate.has(date)) byDate.set(date, []);
    byDate.get(date).push({
      id: log.id !== undefined && log.id !== null ? Number(log.id) : null,
      time: log.logTime ?? null,
      eventType: log.eventType ?? null,
      deviceInfo: log.deviceInfo ?? null,
    });
  }
  for (const byDate of map.values()) {
    for (const list of byDate.values()) {
      list.sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
    }
  }
  return map;
}

function buildLeaveMap(transactions, typesById, from, to) {
  const byDate = new Map();
  for (const tx of transactions) {
    const start = tx.startDate ? formatDateOnly(tx.startDate) : null;
    const end = tx.endDate ? formatDateOnly(tx.endDate) : start;
    if (!start && !end) continue;
    const s = start || end;
    const e = end || start;
    const type = typesById.get(Number(tx.transactionTypeId)) || null;
    const typeName = type?.name || 'Leave';
    const effect = classifyTransactionType(typeName);
    const entry = {
      transactionId: Number(tx.id),
      transactionTypeId: Number(tx.transactionTypeId),
      typeName,
      effect,
      isPartial: isPartialLeaveType(typeName),
      quantity: tx.quantity !== null && tx.quantity !== undefined ? Number(tx.quantity) : null,
      startDate: s,
      endDate: e,
      statusId: tx.statusId !== undefined && tx.statusId !== null ? Number(tx.statusId) : null,
      createdAt: tx.createdAt ?? null,
    };
    const low = s < from ? from : s;
    const high = e > to ? to : e;
    if (low > high) continue;
    for (const d of enumerateDates(low, high)) {
      if (!byDate.has(d)) byDate.set(d, []);
      byDate.get(d).push(entry);
    }
  }
  for (const [d, list] of byDate) {
    // Full-day leave first, then partial, then corrections.
    list.sort((a, b) => {
      const score = (x) => (x.effect === 'leave' && !x.isPartial ? 0 : x.isPartial ? 1 : 2);
      return score(a) - score(b) || a.transactionId - b.transactionId;
    });
    byDate.set(d, list);
  }
  return byDate;
}

function pickLeave(leaves) {
  if (!leaves || leaves.length === 0) return null;
  return leaves[0];
}

function computeDayRecord({ date, today, employee, shift, dayLogs, leaves }) {
  const dow = dayOfWeek(date);
  const isWorkingDay = workingDaySet.has(dow);
  const future = date > today;
  const leave = pickLeave(leaves);

  const base = {
    date,
    dayOfWeek: dow,
    dayName: DAY_NAMES[dow],
    isWorkingDay,
    accountId: employee.accountId,
    employeeCode: employee.employeeCode ?? null,
    employeeName: employee.fullNameEn || employee.fullNameAr || employee.email || `Account ${employee.accountId}`,
    employeeNameAr: employee.fullNameAr ?? null,
    email: employee.email ?? null,
    nationalId: employee.nationalId ?? null,
    departmentStatusId: employee.staff?.departmentStatusId ?? null,
    shiftId: employee.staff?.shiftId ?? (shift?.id ?? null),
    shiftName: shift?.shiftName ?? null,
    shiftStartTime: shift?.startTime ?? null,
    shiftEndTime: shift?.endTime ?? null,
    checkIn: null,
    checkOut: null,
    workMinutes: 0,
    lateMinutes: 0,
    earlyLeaveMinutes: 0,
    overtimeMinutes: 0,
    status: ATTENDANCE_STATUS.DAY_OFF,
    isWorkingDay,
    hasLogs: false,
    leave: leave
      ? {
          transactionId: leave.transactionId,
          transactionTypeId: leave.transactionTypeId,
          typeName: leave.typeName,
          effect: leave.effect,
          isPartial: leave.isPartial,
          quantity: leave.quantity,
        }
      : null,
    logs: (dayLogs || []).map((l) => ({ ...l })),
  };

  if (future) {
    base.status = ATTENDANCE_STATUS.UPCOMING;
    return base;
  }

  const logs = dayLogs || [];
  let checkIn = null;
  let checkOut = null;

  if (logs.length === 1) {
    const only = logs[0];
    if (normalizeEventDirection(only.eventType) === 'out') {
      checkOut = only.time;
    } else {
      checkIn = only.time;
    }
  } else if (logs.length >= 2) {
    checkIn = logs[0].time;
    checkOut = logs[logs.length - 1].time;
    if (checkIn === checkOut) checkOut = null;
  }

  base.checkIn = checkIn;
  base.checkOut = checkOut;
  base.hasLogs = logs.length > 0;

  if (checkIn && checkOut) {
    const inMin = timeToMinutes(checkIn);
    let outMin = timeToMinutes(checkOut);
    if (inMin !== null && outMin !== null) {
      if (shift?.overnight && outMin < inMin) outMin += 1440;
      base.workMinutes = Math.max(0, Math.round(outMin - inMin));
    }
  }

  const effect = leave?.effect ?? null;

  if (!checkIn) {
    // No check-in for this day.
    if (effect === 'leave') {
      base.status = ATTENDANCE_STATUS.ON_LEAVE;
    } else if (leave && effect === 'absent') {
      base.status = ATTENDANCE_STATUS.ABSENT;
    } else if (checkOut) {
      base.status = ATTENDANCE_STATUS.INCOMPLETE;
    } else if (date === today) {
      base.status = isWorkingDay ? ATTENDANCE_STATUS.NOT_CHECKED_IN : ATTENDANCE_STATUS.DAY_OFF;
    } else if (isWorkingDay) {
      base.status = ATTENDANCE_STATUS.ABSENT;
    } else {
      base.status = ATTENDANCE_STATUS.DAY_OFF;
    }
    return base;
  }

  // Has a check-in.
  let inMin = timeToMinutes(checkIn);
  let outMin = checkOut ? timeToMinutes(checkOut) : null;
  if (inMin === null) inMin = 0;
  if (outMin !== null && shift?.overnight && outMin < inMin) outMin += 1440;

  if (shift && !shift.isFlexible) {
    const lateAfter = shift.startMinutes + shift.gracePeriodMinutes;
    if (inMin > lateAfter) base.lateMinutes = Math.round(inMin - shift.startMinutes);

    if (outMin !== null && outMin < shift.endMinutes) {
      const early = shift.endMinutes - outMin;
      if (early > 0) base.earlyLeaveMinutes = Math.round(early);
    }
  }

  if (shift && outMin !== null) {
    const overtime = outMin - shift.endMinutes;
    if (overtime > env.overtimeThresholdMinutes) {
      base.overtimeMinutes = Math.round(overtime);
    }
  }

  if (!checkOut) {
    base.status = date === today ? ATTENDANCE_STATUS.CHECKED_IN : ATTENDANCE_STATUS.INCOMPLETE;
  } else if (base.lateMinutes > 0 || effect === 'late') {
    base.status = ATTENDANCE_STATUS.LATE;
  } else if (base.earlyLeaveMinutes > 0 || effect === 'early') {
    base.status = ATTENDANCE_STATUS.EARLY_LEAVE;
  } else if (base.overtimeMinutes > 0 || effect === 'overtime') {
    base.status = ATTENDANCE_STATUS.OVERTIME;
  } else if (base.workMinutes === 0 && base.isWorkingDay === false) {
    base.status = ATTENDANCE_STATUS.ON_TIME;
  } else {
    base.status = ATTENDANCE_STATUS.ON_TIME;
  }

  return base;
}

export function summarizeRecords(records) {
  const summary = {
    totalDays: 0,
    presentDays: 0,
    onTimeDays: 0,
    lateDays: 0,
    earlyLeaveDays: 0,
    overtimeDays: 0,
    absentDays: 0,
    onLeaveDays: 0,
    incompleteDays: 0,
    notCheckedInDays: 0,
    dayOffDays: 0,
    totalWorkMinutes: 0,
    totalLateMinutes: 0,
    totalEarlyLeaveMinutes: 0,
    totalOvertimeMinutes: 0,
    avgWorkMinutes: 0,
    attendanceRate: 0,
  };

  for (const r of records) {
    if (r.status === ATTENDANCE_STATUS.UPCOMING) continue;
    if (r.isWorkingDay) summary.totalDays += 1;
    if (r.checkIn) summary.presentDays += 1;
    if (r.status === ATTENDANCE_STATUS.ON_TIME) summary.onTimeDays += 1;
    if (r.status === ATTENDANCE_STATUS.LATE) summary.lateDays += 1;
    if (r.status === ATTENDANCE_STATUS.EARLY_LEAVE) summary.earlyLeaveDays += 1;
    if (r.status === ATTENDANCE_STATUS.OVERTIME) summary.overtimeDays += 1;
    if (r.status === ATTENDANCE_STATUS.ABSENT) summary.absentDays += 1;
    if (r.status === ATTENDANCE_STATUS.ON_LEAVE) summary.onLeaveDays += 1;
    if (r.status === ATTENDANCE_STATUS.INCOMPLETE) summary.incompleteDays += 1;
    if (r.status === ATTENDANCE_STATUS.NOT_CHECKED_IN) summary.notCheckedInDays += 1;
    if (r.status === ATTENDANCE_STATUS.DAY_OFF) summary.dayOffDays += 1;
    summary.totalWorkMinutes += Number(r.workMinutes || 0);
    summary.totalLateMinutes += Number(r.lateMinutes || 0);
    summary.totalEarlyLeaveMinutes += Number(r.earlyLeaveMinutes || 0);
    summary.totalOvertimeMinutes += Number(r.overtimeMinutes || 0);
  }

  if (summary.presentDays > 0) {
    summary.avgWorkMinutes = Math.round(summary.totalWorkMinutes / summary.presentDays);
  }
  const expectedDays = summary.totalDays - summary.onLeaveDays;
  summary.attendanceRate = expectedDays > 0 ? Math.round((summary.presentDays / expectedDays) * 1000) / 10 : 0;
  return summary;
}

/**
 * Builds the daily attendance list for one employee.
 * @param {object} params
 * @param {object} params.employee {accountId, email, fullNameEn, fullNameAr, nationalId, employeeCode, staff, shift}
 * @param {string} params.from YYYY-MM-DD
 * @param {string} params.to YYYY-MM-DD
 * @param {Map<string, Array>} params.logsByDate Map(date => logs[])
 * @param {Array} params.approvedTransactions transactions overlapping the range
 * @param {Map<number, object>} params.typesById
 */
export function buildAttendanceForEmployee({ employee, from, to, logsByDate, approvedTransactions, typesById, today = null }) {
  const todayStr = today || localToday();
  const shift = normalizeShift(employee.shift);
  const leaveByDate = buildLeaveMap(approvedTransactions || [], typesById || new Map(), from, to);
  const dates = enumerateDates(from, to);
  const records = dates.map((date) =>
    computeDayRecord({
      date,
      today: todayStr,
      employee,
      shift,
      dayLogs: logsByDate?.get(date) || [],
      leaves: leaveByDate.get(date) || null,
    })
  );
  return {
    records,
    summary: summarizeRecords(records),
  };
}

function localToday() {
  const d = new Date();
  const pad2 = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
