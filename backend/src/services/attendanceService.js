import { getPool, sql } from '../config/db.js';
import { env } from '../config/env.js';
import { badRequest, notFound } from '../utils/httpError.js';
import { addDays, localDateStr, validateDateRange } from '../utils/dates.js';
import {
  ATTENDANCE_STATUS,
  buildAttendanceForEmployee,
  groupLogsByFingerprint,
  summarizeRecords,
} from '../utils/attendance.js';
import { parseBoolean, parseId, parseIntRange, parsePagination } from '../utils/validation.js';
import { mapShift, toNumberOrNull } from './profileService.js';

function escapeLike(value) {
  return value.replace(/[\\%_\[]/g, '\\$&');
}

export async function fetchTransactionTypesMap(pool) {
  const result = await pool.query(`
    SELECT Id, BusinessEntityId, Name, Description, Unit, Sign, Stock, OrderNo
    FROM dbo.TranscationTypes
  `);
  const map = new Map();
  for (const row of result.recordset) {
    map.set(Number(row.Id), {
      id: Number(row.Id),
      name: row.Name,
      description: row.Description ?? null,
      unit: row.Unit ?? null,
      sign: toNumberOrNull(row.Sign),
      orderNo: toNumberOrNull(row.OrderNo),
    });
  }
  return map;
}

async function loadEmployees(pool, filters = {}, { requireStaff = true } = {}) {
  const request = pool.request();
  request.input('activeStatusId', sql.Int, env.activeStatusId);
  const conditions = ['1 = 1'];

  const add = (text, name, type, value) => {
    conditions.push(text);
    request.input(name, type, value);
  };

  if (filters.accountId !== undefined && filters.accountId !== null) {
    add('a.Id = @accountId', 'accountId', sql.BigInt, filters.accountId);
  }
  if (filters.departmentStatusId !== undefined && filters.departmentStatusId !== null) {
    add('s.Department_StatusId = @departmentStatusId', 'departmentStatusId', sql.Int, filters.departmentStatusId);
  }
  if (filters.shiftId !== undefined && filters.shiftId !== null) {
    add('s.ShiftId = @shiftId', 'shiftId', sql.BigInt, filters.shiftId);
  }
  if (!filters.includeInactive) {
    conditions.push('a.IsActive = CAST(1 AS bit)');
  }
  if (filters.search) {
    const search = `%${escapeLike(filters.search)}%`;
    add(
      `(a.FullNameEN LIKE @search ESCAPE '\\' OR a.FullNameAR LIKE @search ESCAPE '\\' OR a.Email LIKE @search ESCAPE '\\' OR a.NationalId LIKE @search ESCAPE '\\' OR a.Phone LIKE @search ESCAPE '\\' OR s.FingerPrintUserID LIKE @search ESCAPE '\\')`,
      'search',
      sql.NVarChar(200),
      search
    );
  }

  const applyKeyword = requireStaff ? 'CROSS APPLY' : 'OUTER APPLY';
  const result = await request.query(`
    SELECT
      a.Id AS accountId,
      a.Email,
      a.FullNameEN AS fullNameEn,
      a.FullNameAR AS fullNameAr,
      a.NationalId AS nationalId,
      a.Phone,
      a.RoleId AS roleId,
      a.IsActive AS isActive,
      s.Id AS staffId,
      s.AccountId AS staffAccountId,
      CONVERT(varchar(10), s.DateofEmployment, 23) AS DateofEmployment,
      s.FingerPrintUserID,
      s.Department_StatusId,
      s.StatusId AS staffStatusId,
      s.MACAddress,
      s.HostName,
      s.ShiftId,
      sh.Id AS shiftDbId,
      sh.ShiftName,
      CONVERT(varchar(8), sh.StartTime, 108) AS StartTime,
      CONVERT(varchar(8), sh.EndTime, 108) AS EndTime,
      sh.GracePeriodMinutes,
      sh.BreakMinutes,
      sh.MinWorkingMinutes,
      sh.IsOvertimeAllowed,
      sh.IsFlexible,
      sh.StatusId AS shiftStatusId
    FROM dbo.Account a
    ${applyKeyword} (
      SELECT TOP (1) se.*
      FROM dbo.StaffExtension se
      WHERE se.AccountId = a.Id
      ORDER BY CASE WHEN se.StatusId = @activeStatusId THEN 0 ELSE 1 END, se.Id DESC
    ) s
    LEFT JOIN dbo.Shifts sh ON sh.Id = s.ShiftId
    WHERE ${conditions.join(' AND ')}
    ORDER BY a.FullNameEN, a.Id
  `);

  return result.recordset.map((row) => {
    const staff =
      row.staffId !== null && row.staffId !== undefined
        ? {
            id: Number(row.staffId),
            accountId: Number(row.accountId),
            dateOfEmployment: row.DateofEmployment ?? null,
            fingerPrintUserId: row.FingerPrintUserID ?? null,
            departmentStatusId: toNumberOrNull(row.Department_StatusId),
            statusId: toNumberOrNull(row.staffStatusId),
            macAddress: row.MACAddress ?? null,
            hostName: row.HostName ?? null,
            shiftId: toNumberOrNull(row.ShiftId),
          }
        : null;
    const shift = mapShift(row);
    return {
      accountId: Number(row.accountId),
      email: row.Email,
      fullNameEn: row.fullNameEn,
      fullNameAr: row.fullNameAr,
      nationalId: row.nationalId,
      phone: row.Phone,
      isActive: Boolean(row.isActive),
      roleId: toNumberOrNull(row.roleId),
      employeeCode: row.FingerPrintUserID || String(row.accountId),
      staff,
      shift,
    };
  });
}

async function fetchFingerprintLogs(pool, { from, to, fingers = null }) {
  if (Array.isArray(fingers) && fingers.length === 0) return [];
  const request = pool.request();
  request.input('fromDateTime', sql.NVarChar(19), `${from} 00:00:00`);
  request.input('toNextDateTime', sql.NVarChar(19), `${addDays(to, 1)} 00:00:00`);
  let fingerClause = '';
  if (Array.isArray(fingers)) {
    const params = fingers.map((finger, i) => {
      request.input(`f${i}`, sql.NVarChar(100), finger);
      return `@f${i}`;
    });
    fingerClause = `AND l.FingerPrintUserID IN (${params.join(', ')})`;
  }
  const result = await request.query(`
    SELECT
      l.Id,
      l.FingerPrintUserID AS fingerPrintUserID,
      CONVERT(varchar(10), l.LogTime, 23) AS logDate,
      CONVERT(varchar(8), l.LogTime, 108) AS logTime,
      l.EventType AS eventType,
      l.DeviceInfo AS deviceInfo,
      l.StatusId AS statusId
    FROM dbo.FingerprintLogs l
    WHERE l.LogTime >= CONVERT(datetime2, @fromDateTime)
      AND l.LogTime < CONVERT(datetime2, @toNextDateTime)
      ${fingerClause}
    ORDER BY l.LogTime ASC, l.Id ASC
  `);
  return result.recordset;
}

async function fetchApprovedTransactions(pool, { from, to, accountId = null }) {
  const request = pool.request();
  request.input('approvedStatusId', sql.Int, env.transactionApprovedStatusId);
  request.input('fromDate', sql.NVarChar(10), from);
  request.input('toDate', sql.NVarChar(10), to);
  let accountClause = '';
  if (accountId !== null && accountId !== undefined) {
    request.input('accountId', sql.BigInt, accountId);
    accountClause = 'AND t.AssignedToAccountId = @accountId';
  }
  const result = await request.query(`
    SELECT
      t.Id AS id,
      t.TransactionTypeId AS transactionTypeId,
      t.Quantity AS quantity,
      t.AssignedToAccountId AS assignedToAccountId,
      CONVERT(varchar(10), t.StartDate, 23) AS startDate,
      CONVERT(varchar(10), t.EndDate, 23) AS endDate,
      CONVERT(varchar(19), t.CreatedAt, 120) AS createdAt,
      t.StatusId AS statusId
    FROM dbo.Tbl_transaction t
    WHERE t.StatusId = @approvedStatusId
      AND t.AssignedToAccountId IS NOT NULL
      AND ISNULL(t.StartDate, t.EndDate) < DATEADD(day, 1, CONVERT(date, @toDate))
      AND ISNULL(t.EndDate, t.StartDate) >= CONVERT(date, @fromDate)
      ${accountClause}
  `);
  return result.recordset;
}

/**
 * Loads employees, logs, approved transactions and types, then computes
 * daily attendance records for the range.
 */
export async function computeAttendanceData({ from, to, filters = {}, requireStaff = true }) {
  const pool = await getPool();
  const days = Math.round((new Date(`${to}T12:00:00`) - new Date(`${from}T12:00:00`)) / 86400000) + 1;
  const employees = await loadEmployees(pool, filters, { requireStaff });
  if (employees.length === 0) {
    const typesById = await fetchTransactionTypesMap(pool);
    return { employees: [], records: [], typesById };
  }
  if (employees.length * days > 120000) {
    throw badRequest('Too many attendance records to compute. Narrow the date range or add filters.');
  }

  const fingers = [...new Set(employees.map((e) => (e.staff?.fingerPrintUserId || '').trim()).filter(Boolean))];
  const typesById = await fetchTransactionTypesMap(pool);
  const logs = await fetchFingerprintLogs(pool, { from, to, fingers });
  const groupedLogs = groupLogsByFingerprint(logs);

  const transactions = await fetchApprovedTransactions(pool, {
    from,
    to,
    accountId: filters.accountId !== undefined && filters.accountId !== null ? filters.accountId : null,
  });
  const txByAccount = new Map();
  for (const tx of transactions) {
    const id = Number(tx.assignedToAccountId);
    if (!txByAccount.has(id)) txByAccount.set(id, []);
    txByAccount.get(id).push(tx);
  }

  const todayStr = localDateStr();
  const records = [];
  for (const employee of employees) {
    const finger = (employee.staff?.fingerPrintUserId || '').trim();
    const logsByDate = (finger && groupedLogs.get(finger)) || new Map();
    const accountTx = txByAccount.get(employee.accountId) || [];
    const { records: employeeRecords } = buildAttendanceForEmployee({
      employee,
      from,
      to,
      logsByDate,
      approvedTransactions: accountTx,
      typesById,
      today: todayStr,
    });
    records.push(...employeeRecords);
  }

  return { employees, records, typesById };
}

function employeeDto(employee) {
  if (!employee) return null;
  return {
    ...employee,
    name: employee.fullNameEn || employee.fullNameAr || employee.email || `Account ${employee.accountId}`,
  };
}

export async function getMyAttendance(userId, query = {}) {
  const { from, to, days } = validateDateRange(query.from, query.to, { defaultDays: 30 });
  const data = await computeAttendanceData({
    from,
    to,
    filters: { accountId: userId, includeInactive: true },
    requireStaff: false,
  });
  const employee = data.employees[0];
  if (!employee) throw notFound('Account not found.');
  const summary = summarizeRecords(data.records);
  return {
    from,
    to,
    days,
    employee: employeeDto(employee),
    summary,
    records: data.records,
  };
}

export async function getToday(userId) {
  const today = localDateStr();
  const data = await computeAttendanceData({
    from: today,
    to: today,
    filters: { accountId: userId, includeInactive: true },
    requireStaff: false,
  });
  const employee = data.employees[0];
  if (!employee) throw notFound('Account not found.');
  const record = data.records[0] || null;
  return {
    date: today,
    employee: employeeDto(employee),
    currentStatus: record?.status ?? null,
    summary: summarizeRecords(data.records),
    record,
  };
}

const STATUS_FILTER_ALIASES = (() => {
  const map = new Map();
  for (const s of Object.values(ATTENDANCE_STATUS)) map.set(s.toLowerCase(), s);
  map.set('present', 'Present');
  map.set('all', 'All');
  return map;
})();

export async function getAllAttendanceRecords(query = {}) {
  const { from, to, days } = validateDateRange(query.from, query.to, { defaultDays: 7 });
  const filters = { includeInactive: false };
  if (query.accountId !== undefined && query.accountId !== '') filters.accountId = parseId(query.accountId, 'accountId');
  if (query.departmentStatusId !== undefined && query.departmentStatusId !== '') {
    filters.departmentStatusId = parseIntRange(query.departmentStatusId, 'departmentStatusId', { min: 1 });
  }
  if (query.shiftId !== undefined && query.shiftId !== '') filters.shiftId = parseId(query.shiftId, 'shiftId');
  if (query.includeInactive !== undefined && query.includeInactive !== '') {
    filters.includeInactive = parseBoolean(query.includeInactive, 'includeInactive');
  }
  if (query.search !== undefined && query.search !== null && String(query.search).trim() !== '') {
    filters.search = String(query.search).trim();
  }

  let statusFilter = null;
  if (query.status !== undefined && query.status !== null && String(query.status).trim() !== '') {
    const key = String(query.status).trim().toLowerCase();
    const canonical = STATUS_FILTER_ALIASES.get(key);
    if (!canonical) {
      throw badRequest(`status must be one of: ${[...new Set(STATUS_FILTER_ALIASES.values())].join(', ')}.`);
    }
    if (canonical !== 'All') statusFilter = canonical;
  }

  const data = await computeAttendanceData({ from, to, filters, requireStaff: true });
  let records = data.records;
  if (statusFilter === 'Present') {
    records = records.filter((r) => Boolean(r.checkIn));
  } else if (statusFilter) {
    records = records.filter((r) => r.status.toLowerCase() === statusFilter.toLowerCase());
  }

  records.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return String(a.employeeName || '').localeCompare(String(b.employeeName || '')) || a.accountId - b.accountId;
  });

  const summary = summarizeRecords(records);
  const { page, pageSize, offset } = parsePagination(query, { defaultPageSize: 100, maxPageSize: 500 });
  const total = records.length;
  const pageRecords = records.slice(offset, offset + pageSize);

  return {
    from,
    to,
    days,
    employeeCount: data.employees.length,
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    summary,
    records: pageRecords,
  };
}
