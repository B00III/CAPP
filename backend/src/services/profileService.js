import { sql } from '../config/db.js';
import { env } from '../config/env.js';
import { formatDateOnly, normalizeTimeStr } from '../utils/dates.js';

export function mapShift(row, prefix = '') {
  if (!row) return null;
  const id = row[`${prefix}shiftDbId`] ?? row[`${prefix}Id`] ?? row.shiftId ?? null;
  if (id === null || id === undefined) return null;
  return {
    id: Number(id),
    shiftName: row[`${prefix}ShiftName`] ?? row.shiftName ?? null,
    startTime: normalizeTimeStr(row[`${prefix}StartTime`] ?? row.startTime ?? null),
    endTime: normalizeTimeStr(row[`${prefix}EndTime`] ?? row.endTime ?? null),
    gracePeriodMinutes: toNumberOrNull(row[`${prefix}GracePeriodMinutes`] ?? row.gracePeriodMinutes),
    breakMinutes: toNumberOrNull(row[`${prefix}BreakMinutes`] ?? row.breakMinutes),
    minWorkingMinutes: toNumberOrNull(row[`${prefix}MinWorkingMinutes`] ?? row.minWorkingMinutes),
    isOvertimeAllowed: Boolean(row[`${prefix}IsOvertimeAllowed`] ?? row.isOvertimeAllowed),
    isFlexible: Boolean(row[`${prefix}IsFlexible`] ?? row.isFlexible),
    statusId: toNumberOrNull(row[`${prefix}shiftStatusId`] ?? row[`${prefix}StatusId`] ?? row.shiftStatusId ?? row.statusId),
  };
}

export function mapStaff(row) {
  if (!row) return null;
  const staffId = row.staffId ?? row.staff_Id ?? null;
  if (staffId === null || staffId === undefined) return null;
  return {
    id: Number(staffId),
    accountId: row.accountId !== undefined ? Number(row.accountId) : row.AccountId !== undefined ? Number(row.AccountId) : null,
    dateOfEmployment: formatDateOnly(row.DateofEmployment ?? row.dateOfEmployment ?? null),
    fingerPrintUserId:
      row.FingerPrintUserID !== undefined
        ? row.FingerPrintUserID
        : row.fingerPrintUserId !== undefined
          ? row.fingerPrintUserId
          : null,
    departmentStatusId: toNumberOrNull(row.Department_StatusId ?? row.departmentStatusId),
    statusId: toNumberOrNull(row.staffStatusId ?? row.statusId),
    macAddress: row.MACAddress ?? row.macAddress ?? null,
    hostName: row.HostName ?? row.hostName ?? null,
    shiftId: toNumberOrNull(row.ShiftId ?? row.shiftId),
  };
}

export function toNumberOrNull(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * Returns the staff extension and shift of an account (latest preferred active row).
 */
export async function getStaffAndShift(pool, accountId) {
  const result = await pool
    .request()
    .input('accountId', sql.BigInt, accountId)
    .input('activeStatusId', sql.Int, env.activeStatusId)
    .query(`
      SELECT TOP (1)
        s.Id AS staffId,
        s.AccountId AS accountId,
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
      FROM dbo.StaffExtension s
      LEFT JOIN dbo.Shifts sh ON sh.Id = s.ShiftId
      WHERE s.AccountId = @accountId
      ORDER BY CASE WHEN s.StatusId = @activeStatusId THEN 0 ELSE 1 END, s.Id DESC
    `);

  const row = result.recordset[0] || null;
  if (!row) return { staff: null, shift: null };
  const staff = {
    id: Number(row.staffId),
    accountId: Number(row.accountId),
    dateOfEmployment: formatDateOnly(row.DateofEmployment),
    fingerPrintUserId: row.FingerPrintUserID ?? null,
    departmentStatusId: toNumberOrNull(row.Department_StatusId),
    statusId: toNumberOrNull(row.staffStatusId),
    macAddress: row.MACAddress ?? null,
    hostName: row.HostName ?? null,
    shiftId: toNumberOrNull(row.ShiftId),
  };
  const shift = mapShift(row);
  return { staff, shift };
}

export function buildUserDto(account, roleInfo, staff, shift) {
  const primaryName = roleInfo.primaryRole?.roleName || 'Employee';
  const roleLabel = roleInfo.isHR ? 'HR' : primaryName;
  return {
    id: Number(account.Id ?? account.id),
    email: account.Email ?? account.email ?? null,
    fullNameEn: account.FullNameEN ?? account.fullNameEn ?? null,
    fullNameAr: account.FullNameAR ?? account.fullNameAr ?? null,
    name:
      account.FullNameEN ??
      account.fullNameEn ??
      account.FullNameAR ??
      account.fullNameAr ??
      account.Email ??
      account.email ??
      null,
    phone: account.Phone ?? account.phone ?? null,
    nationalId: account.NationalId ?? account.nationalId ?? null,
    isActive: Boolean(account.IsActive ?? account.isActive),
    role: roleLabel,
    roleLabel,
    accountType: roleInfo.isHR ? 'HR' : 'Employee',
    isHR: roleInfo.isHR,
    roleId: account.RoleId !== null && account.RoleId !== undefined ? Number(account.RoleId) : null,
    roles: roleInfo.roles.map((r) => ({
      roleId: r.roleId,
      roleName: r.roleName,
      businessEntity: r.businessEntity,
      businessEntityName: r.businessEntityName,
      isHR: r.isHR,
    })),
    roleNames: roleInfo.roleNames,
    businessEntities: roleInfo.businessEntities,
    staff: staff ?? null,
    shift: shift ?? null,
    createdAt: account.Created_at ?? account.createdAt ?? null,
  };
}
