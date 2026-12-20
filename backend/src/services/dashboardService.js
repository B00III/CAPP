import { getPool, sql } from '../config/db.js';
import { env } from '../config/env.js';
import { addDays, localDateStr, localDateTimeStr } from '../utils/dates.js';
import { ATTENDANCE_STATUS, summarizeRecords } from '../utils/attendance.js';
import { computeAttendanceData } from './attendanceService.js';
import { listTransactions } from './transactionService.js';
import { toNumberOrNull } from './profileService.js';

export async function getHrDashboard(user) {
  const pool = await getPool();
  const today = localDateStr();
  const from = addDays(today, -6);

  const data = await computeAttendanceData({ from, to: today, filters: {}, requireStaff: true });
  const todayRecords = data.records.filter((r) => r.date === today);

  const todayCounts = {
    totalStaff: data.employees.length,
    scheduledWorking: todayRecords.filter((r) => r.isWorkingDay).length,
    present: todayRecords.filter((r) => Boolean(r.checkIn)).length,
    checkedIn: todayRecords.filter((r) => r.status === ATTENDANCE_STATUS.CHECKED_IN).length,
    onTime: todayRecords.filter((r) => r.status === ATTENDANCE_STATUS.ON_TIME).length,
    late: todayRecords.filter((r) => r.status === ATTENDANCE_STATUS.LATE).length,
    onLeave: todayRecords.filter((r) => r.status === ATTENDANCE_STATUS.ON_LEAVE).length,
    absent: todayRecords.filter((r) => r.status === ATTENDANCE_STATUS.ABSENT).length,
    notCheckedIn: todayRecords.filter((r) => r.status === ATTENDANCE_STATUS.NOT_CHECKED_IN).length,
    dayOff: todayRecords.filter((r) => r.status === ATTENDANCE_STATUS.DAY_OFF).length,
  };

  const trendMap = new Map();
  for (let i = 6; i >= 0; i -= 1) {
    const date = addDays(today, -i);
    trendMap.set(date, {
      date,
      present: 0,
      late: 0,
      absent: 0,
      onLeave: 0,
      notCheckedIn: 0,
    });
  }
  for (const r of data.records) {
    const item = trendMap.get(r.date);
    if (!item) continue;
    if (r.checkIn) item.present += 1;
    if (r.status === ATTENDANCE_STATUS.LATE) item.late += 1;
    if (r.status === ATTENDANCE_STATUS.ABSENT) item.absent += 1;
    if (r.status === ATTENDANCE_STATUS.ON_LEAVE) item.onLeave += 1;
    if (r.status === ATTENDANCE_STATUS.NOT_CHECKED_IN) item.notCheckedIn += 1;
  }

  const shiftsResult = await pool
    .request()
    .input('activeStatusId', sql.Int, env.activeStatusId)
    .query('SELECT COUNT(*) AS total FROM dbo.Shifts WHERE StatusId = @activeStatusId');
  const activeShifts = Number(shiftsResult.recordset[0].total);

  const txCountResult = await pool
    .request()
    .input('pendingStatusId', sql.Int, env.transactionPendingStatusId)
    .query(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN StatusId = @pendingStatusId THEN 1 ELSE 0 END) AS pending
      FROM dbo.Tbl_transaction
    `);
  const txRow = txCountResult.recordset[0] || {};

  const pendingResult = await pool
    .request()
    .input('pendingStatusId', sql.Int, env.transactionPendingStatusId)
    .query('SELECT COUNT(*) AS pending FROM dbo.Tbl_transaction WHERE StatusId = @pendingStatusId');

  const recentTx = await listTransactions(user, { page: 1, pageSize: 5 });

  const todaySummary = summarizeRecords(todayRecords);

  return {
    date: today,
    generatedAt: localDateTimeStr(new Date()),
    employees: { total: data.employees.length },
    today: todayCounts,
    todaySummary,
    last7Days: [...trendMap.values()],
    shifts: { active: activeShifts },
    transactions: {
      total: Number(txRow.total || 0),
      pending: Number(pendingResult.recordset[0]?.pending || 0),
      recent: recentTx.transactions,
    },
  };
}

export async function getEmployeeDashboard(user) {
  const pool = await getPool();
  const today = localDateStr();
  const monthStart = `${today.slice(0, 8)}01`;

  const data = await computeAttendanceData({
    from: monthStart,
    to: today,
    filters: { accountId: user.id, includeInactive: true },
    requireStaff: false,
  });

  const records = data.records;
  const monthSummary = summarizeRecords(records);
  const todayRecord = records.find((r) => r.date === today) || null;
  const recentRecords = [...records].reverse().slice(0, 7);

  const counts = await pool
    .request()
    .input('accountId', sql.BigInt, user.id)
    .query(`
      SELECT StatusId, COUNT(*) AS cnt
      FROM dbo.Tbl_transaction
      WHERE AssignedToAccountId = @accountId
      GROUP BY StatusId
    `);
  const byStatus = new Map();
  let total = 0;
  for (const row of counts.recordset) {
    const statusId = toNumberOrNull(row.StatusId);
    const cnt = Number(row.cnt);
    total += cnt;
    byStatus.set(statusId, cnt);
  }

  const recentTx = await listTransactions(user, { page: 1, pageSize: 5 });

  return {
    date: today,
    generatedAt: localDateTimeStr(new Date()),
    today: todayRecord,
    month: {
      from: monthStart,
      to: today,
      summary: monthSummary,
    },
    recentRecords,
    transactions: {
      total,
      pending: byStatus.get(env.transactionPendingStatusId) || 0,
      approved: byStatus.get(env.transactionApprovedStatusId) || 0,
      rejected: byStatus.get(env.transactionRejectedStatusId) || 0,
      cancelled: byStatus.get(env.transactionCancelledStatusId) || 0,
      recent: recentTx.transactions,
    },
  };
}
