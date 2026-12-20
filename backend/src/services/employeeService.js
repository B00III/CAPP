import { getPool, sql, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/httpError.js';
import { formatDateOnly, parseDateOnly } from '../utils/dates.js';
import {
  isAllowedAttendanceRole,
  isHRRole,
  loadRolesForAccount,
  mapRoleRow,
  summarizeRoles,
} from '../utils/roles.js';
import {
  parseBoolean,
  parseId,
  parseIntRange,
  parsePagination,
  optionalString,
  requireEmail,
  requireString,
} from '../utils/validation.js';
import { buildUserDto, getStaffAndShift, mapShift, toNumberOrNull } from './profileService.js';

function escapeLike(value) {
  return value.replace(/[\\%_\[]/g, '\\$&');
}

const EMPLOYEE_SELECT = `
  SELECT
    a.Id AS accountId,
    a.Email,
    a.FullNameEN AS fullNameEn,
    a.FullNameAR AS fullNameAr,
    a.NationalId AS nationalId,
    a.Phone,
    a.RoleId AS roleId,
    CONVERT(varchar(19), a.Created_at, 120) AS createdAt,
    a.IsActive AS isActive,
    a.StatusId AS accountStatusId,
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
`;

const STAFF_APPLY = `
  CROSS APPLY (
    SELECT TOP (1) se.*
    FROM dbo.StaffExtension se
    WHERE se.AccountId = a.Id
    ORDER BY CASE WHEN se.StatusId = @activeStatusId THEN 0 ELSE 1 END, se.Id DESC
  ) s
`;

async function loadRolesForAccounts(pool, accountRows) {
  const accountIds = accountRows.map((r) => Number(r.accountId));
  const map = new Map(accountIds.map((id) => [id, []]));
  if (accountIds.length === 0) return new Map();

  const request = pool.request();
  const idParams = accountIds.map((id, i) => {
    request.input(`a${i}`, sql.BigInt, id);
    return `@a${i}`;
  });

  const arResult = await request.query(`
    SELECT
      ar.AccountID AS accountId,
      ar.RoleID AS roleId,
      ar.BusinessEntityName AS businessEntityName,
      r.RoleName AS roleName,
      r.BusinessEntity AS businessEntity,
      r.OrderNo AS orderNo
    FROM dbo.AccountRoles ar
    INNER JOIN dbo.Roles r ON r.Id = ar.RoleID
    WHERE ar.AccountID IN (${idParams.join(', ')})
  `);

  for (const row of arResult.recordset) {
    const id = Number(row.accountId);
    if (!map.has(id)) map.set(id, []);
    map.get(id).push(mapRoleRow(row));
  }

  // Fallback roles from Account.RoleId.
  const roleIds = [...new Set(accountRows.map((r) => toNumberOrNull(r.roleId)).filter((v) => v !== null))];
  if (roleIds.length > 0) {
    const roleReq = pool.request();
    const roleParams = roleIds.map((id, i) => {
      roleReq.input(`r${i}`, sql.BigInt, id);
      return `@r${i}`;
    });
    const fallback = await roleReq.query(`
      SELECT r.Id AS roleId, r.RoleName AS roleName, r.BusinessEntity AS businessEntity,
             r.BusinessEntity AS businessEntityName, r.OrderNo AS orderNo
      FROM dbo.Roles r
      WHERE r.Id IN (${roleParams.join(', ')})
    `);
    const rolesById = new Map(fallback.recordset.map((r) => [Number(r.roleId), mapRoleRow(r)]));
    for (const row of accountRows) {
      const rid = toNumberOrNull(row.roleId);
      if (rid !== null && rolesById.has(rid)) {
        map.get(Number(row.accountId)).push(rolesById.get(rid));
      }
    }
  }

  const out = new Map();
  for (const [id, raw] of map) out.set(id, summarizeRoles(raw));
  return out;
}

function mapEmployeeRow(row, roleInfo) {
  const staff =
    row.staffId !== null && row.staffId !== undefined
      ? {
          id: Number(row.staffId),
          accountId: Number(row.accountId),
          dateOfEmployment: formatDateOnly(row.DateofEmployment),
          fingerPrintUserId: row.FingerPrintUserID ?? null,
          departmentStatusId: toNumberOrNull(row.Department_StatusId),
          statusId: toNumberOrNull(row.staffStatusId),
          macAddress: row.MACAddress ?? null,
          hostName: row.HostName ?? null,
          shiftId: toNumberOrNull(row.ShiftId),
        }
      : null;
  const shift = mapShift(row);
  return buildUserDto(
    {
      Id: row.accountId,
      Email: row.Email,
      FullNameEN: row.fullNameEn,
      FullNameAR: row.fullNameAr,
      NationalId: row.nationalId,
      Phone: row.Phone,
      IsActive: row.isActive,
      RoleId: row.roleId,
      StatusId: row.accountStatusId,
      Created_at: row.createdAt,
    },
    roleInfo,
    staff,
    shift
  );
}

export async function listEmployees(query = {}) {
  const pool = await getPool();
  const { page, pageSize, offset } = parsePagination(query, { defaultPageSize: 50, maxPageSize: 200 });
  const request = pool.request();
  const countRequest = pool.request();
  const conditions = ['1 = 1'];

  const add = (text, name, type, value) => {
    conditions.push(text);
    request.input(name, type, value);
    countRequest.input(name, type, value);
  };

  request.input('activeStatusId', sql.Int, env.activeStatusId);
  countRequest.input('activeStatusId', sql.Int, env.activeStatusId);

  if (query.accountId !== undefined && query.accountId !== '') {
    add('a.Id = @accountId', 'accountId', sql.BigInt, parseId(query.accountId, 'accountId'));
  }
  if (query.departmentStatusId !== undefined && query.departmentStatusId !== '') {
    add('s.Department_StatusId = @departmentStatusId', 'departmentStatusId', sql.Int, parseIntRange(query.departmentStatusId, 'departmentStatusId', { min: 1 }));
  }
  if (query.shiftId !== undefined && query.shiftId !== '') {
    add('s.ShiftId = @shiftId', 'shiftId', sql.BigInt, parseId(query.shiftId, 'shiftId'));
  }
  if (query.isActive !== undefined && query.isActive !== '' && String(query.isActive).toLowerCase() !== 'all') {
    add('a.IsActive = @isActive', 'isActive', sql.Bit, parseBoolean(query.isActive, 'isActive'));
  } else if (!(String(query.includeInactive || '').toLowerCase() === 'true')) {
    conditions.push('a.IsActive = CAST(1 AS bit)');
  }
  if (query.search !== undefined && query.search !== null && String(query.search).trim() !== '') {
    const search = `%${escapeLike(String(query.search).trim())}%`;
    add(
      `(a.FullNameEN LIKE @search ESCAPE '\\' OR a.FullNameAR LIKE @search ESCAPE '\\' OR a.Email LIKE @search ESCAPE '\\' OR a.NationalId LIKE @search ESCAPE '\\' OR a.Phone LIKE @search ESCAPE '\\' OR s.FingerPrintUserID LIKE @search ESCAPE '\\')`,
      'search',
      sql.NVarChar(200),
      search
    );
  }
  if (query.roleName !== undefined && query.roleName !== null && query.roleName !== '') {
    add(
      `(
        EXISTS (
          SELECT 1
          FROM dbo.AccountRoles ar2
          INNER JOIN dbo.Roles r2 ON r2.Id = ar2.RoleID
          WHERE ar2.AccountID = a.Id AND LOWER(LTRIM(RTRIM(r2.RoleName))) = LOWER(@roleName)
        )
        OR EXISTS (
          SELECT 1
          FROM dbo.Roles r3
          WHERE r3.Id = a.RoleId AND LOWER(LTRIM(RTRIM(r3.RoleName))) = LOWER(@roleName)
        )
      )`,
      'roleName',
      sql.NVarChar(100),
      String(query.roleName).trim()
    );
  }

  const where = `WHERE ${conditions.join(' AND ')}`;
  const fromPart = `
    FROM dbo.Account a
    ${STAFF_APPLY}
    LEFT JOIN dbo.Shifts sh ON sh.Id = s.ShiftId
  `;

  const countResult = await countRequest.query(`SELECT COUNT(*) AS total ${fromPart} ${where}`);
  const total = Number(countResult.recordset[0].total);

  request.input('offset', sql.Int, offset);
  request.input('pageSize', sql.Int, pageSize);
  const result = await request.query(`
    ${EMPLOYEE_SELECT}
    ${fromPart}
    ${where}
    ORDER BY a.FullNameEN, a.Id
    OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY
  `);

  const rolesMap = await loadRolesForAccounts(pool, result.recordset);
  const employees = result.recordset.map((row) =>
    mapEmployeeRow(row, rolesMap.get(Number(row.accountId)) || summarizeRoles([]))
  );

  return {
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    employees,
  };
}

export async function getEmployeeById(id) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('accountId', sql.BigInt, id)
    .query(`
      SELECT TOP (1)
        Id, NationalId, Email, Phone, RoleId, FullNameEN, FullNameAR,
        CONVERT(varchar(19), Created_at, 120) AS Created_at, IsActive, StatusId
      FROM dbo.Account
      WHERE Id = @accountId
    `);
  const account = result.recordset[0];
  if (!account) throw notFound('Employee not found.');
  const roleInfo = await loadRolesForAccount(pool, account);
  const { staff, shift } = await getStaffAndShift(pool, Number(account.Id));
  return buildUserDto(account, roleInfo, staff, shift);
}

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

export async function updateEmployee(id, body) {
  if (!body || typeof body !== 'object') throw badRequest('Request body is required.');

  const accountChanges = {};
  const staffChanges = {};
  let hasAccountChange = false;
  let hasStaffChange = false;

  if (hasOwn(body, 'fullNameEn')) {
    accountChanges.FullNameEN = optionalString(body.fullNameEn, 'fullNameEn', { max: 200 });
    hasAccountChange = true;
  }
  if (hasOwn(body, 'fullNameAr')) {
    accountChanges.FullNameAR = optionalString(body.fullNameAr, 'fullNameAr', { max: 200 });
    hasAccountChange = true;
  }
  if (hasOwn(body, 'phone')) {
    accountChanges.Phone = optionalString(body.phone, 'phone', { max: 50 });
    hasAccountChange = true;
  }
  if (hasOwn(body, 'nationalId')) {
    accountChanges.NationalId = optionalString(body.nationalId, 'nationalId', { max: 50 });
    hasAccountChange = true;
  }
  if (hasOwn(body, 'email')) {
    if (body.email === null || body.email === '') throw badRequest('email cannot be empty.');
    accountChanges.Email = requireEmail(body.email, 'email');
    hasAccountChange = true;
  }
  if (hasOwn(body, 'isActive')) {
    accountChanges.IsActive = parseBoolean(body.isActive, 'isActive');
    hasAccountChange = true;
  }
  if (hasOwn(body, 'accountStatusId')) {
    accountChanges.StatusId = parseIntRange(body.accountStatusId, 'accountStatusId', { min: 1, optional: true, fallback: null });
    hasAccountChange = true;
  }

  if (hasOwn(body, 'dateOfEmployment')) {
    staffChanges.DateofEmployment = parseDateOnly(body.dateOfEmployment, 'dateOfEmployment', { optional: true });
    hasStaffChange = true;
  }
  if (hasOwn(body, 'fingerPrintUserId')) {
    staffChanges.FingerPrintUserID = optionalString(body.fingerPrintUserId, 'fingerPrintUserId', { max: 100 });
    hasStaffChange = true;
  }
  if (hasOwn(body, 'departmentStatusId')) {
    staffChanges.Department_StatusId =
      body.departmentStatusId === null || body.departmentStatusId === ''
        ? null
        : parseIntRange(body.departmentStatusId, 'departmentStatusId', { min: 1 });
    hasStaffChange = true;
  }
  if (hasOwn(body, 'staffStatusId')) {
    staffChanges.StatusId = parseIntRange(body.staffStatusId, 'staffStatusId', { min: 1 });
    hasStaffChange = true;
  }
  if (hasOwn(body, 'macAddress')) {
    staffChanges.MACAddress = optionalString(body.macAddress, 'macAddress', { max: 50 });
    hasStaffChange = true;
  }
  if (hasOwn(body, 'hostName')) {
    staffChanges.HostName = optionalString(body.hostName, 'hostName', { max: 100 });
    hasStaffChange = true;
  }
  if (hasOwn(body, 'shiftId')) {
    staffChanges.ShiftId =
      body.shiftId === null || body.shiftId === '' ? null : parseId(body.shiftId, 'shiftId');
    hasStaffChange = true;
  }

  if (!hasAccountChange && !hasStaffChange) {
    throw badRequest('No supported fields were provided.');
  }

  await withTransaction(async (_request, transaction, lib) => {
    const req = () => new lib.Request(transaction);

    const accRes = await req()
      .input('id', sql.BigInt, id)
      .query('SELECT TOP (1) Id, Email, IsActive FROM dbo.Account WHERE Id = @id');
    if (!accRes.recordset[0]) throw notFound('Employee not found.');

    if (hasAccountChange) {
      if (accountChanges.Email) {
        const dup = await req()
          .input('id', sql.BigInt, id)
          .input('email', sql.NVarChar(150), accountChanges.Email)
          .query('SELECT TOP (1) Id FROM dbo.Account WHERE LOWER(LTRIM(RTRIM(Email))) = @email AND Id <> @id');
        if (dup.recordset[0]) throw conflict('Another account already uses this email.');
      }
      const setParts = [];
      const upd = req().input('id', sql.BigInt, id);
      if (hasOwn(accountChanges, 'FullNameEN')) {
        upd.input('FullNameEN', sql.NVarChar(200), accountChanges.FullNameEN);
        setParts.push('FullNameEN = @FullNameEN');
      }
      if (hasOwn(accountChanges, 'FullNameAR')) {
        upd.input('FullNameAR', sql.NVarChar(200), accountChanges.FullNameAR);
        setParts.push('FullNameAR = @FullNameAR');
      }
      if (hasOwn(accountChanges, 'Phone')) {
        upd.input('Phone', sql.NVarChar(50), accountChanges.Phone);
        setParts.push('Phone = @Phone');
      }
      if (hasOwn(accountChanges, 'NationalId')) {
        upd.input('NationalId', sql.NVarChar(50), accountChanges.NationalId);
        setParts.push('NationalId = @NationalId');
      }
      if (hasOwn(accountChanges, 'Email')) {
        upd.input('Email', sql.NVarChar(150), accountChanges.Email);
        setParts.push('Email = @Email');
      }
      if (hasOwn(accountChanges, 'IsActive')) {
        upd.input('IsActive', sql.Bit, accountChanges.IsActive);
        setParts.push('IsActive = @IsActive');
      }
      if (hasOwn(accountChanges, 'StatusId')) {
        upd.input('StatusId', sql.Int, accountChanges.StatusId);
        setParts.push('StatusId = @StatusId');
      }
      await upd.query(`UPDATE dbo.Account SET ${setParts.join(', ')} WHERE Id = @id`);
    }

    if (hasStaffChange) {
      if (staffChanges.ShiftId !== undefined && staffChanges.ShiftId !== null) {
        const shift = await req()
          .input('shiftId', sql.BigInt, staffChanges.ShiftId)
          .query('SELECT TOP (1) Id FROM dbo.Shifts WHERE Id = @shiftId');
        if (!shift.recordset[0]) throw badRequest('shiftId does not exist.');
      }
      if (staffChanges.FingerPrintUserID) {
        const dup = await req()
          .input('finger', sql.NVarChar(100), staffChanges.FingerPrintUserID)
          .input('accountId', sql.BigInt, id)
          .query(`
            SELECT TOP (1) Id
            FROM dbo.StaffExtension
            WHERE FingerPrintUserID = @finger AND AccountId <> @accountId
          `);
        if (dup.recordset[0]) throw conflict('This FingerPrintUserID is already assigned to another employee.');
      }

      const existing = await req()
        .input('accountId', sql.BigInt, id)
        .input('activeStatusId', sql.Int, env.activeStatusId)
        .query(`
          SELECT TOP (1) Id, CONVERT(varchar(10), DateofEmployment, 23) AS DateofEmployment,
                 FingerPrintUserID, Department_StatusId, StatusId, MACAddress, HostName, ShiftId
          FROM dbo.StaffExtension
          WHERE AccountId = @accountId
          ORDER BY CASE WHEN StatusId = @activeStatusId THEN 0 ELSE 1 END, Id DESC
        `);
      const current = existing.recordset[0];

      const merged = {
        DateofEmployment: hasOwn(staffChanges, 'DateofEmployment')
          ? staffChanges.DateofEmployment
          : current
            ? formatDateOnly(current.DateofEmployment)
            : null,
        FingerPrintUserID: hasOwn(staffChanges, 'FingerPrintUserID')
          ? staffChanges.FingerPrintUserID
          : current
            ? current.FingerPrintUserID
            : null,
        Department_StatusId: hasOwn(staffChanges, 'Department_StatusId')
          ? staffChanges.Department_StatusId
          : current
            ? toNumberOrNull(current.Department_StatusId)
            : null,
        StatusId: hasOwn(staffChanges, 'StatusId')
          ? staffChanges.StatusId
          : current
            ? toNumberOrNull(current.StatusId)
            : env.activeStatusId,
        MACAddress: hasOwn(staffChanges, 'MACAddress') ? staffChanges.MACAddress : current ? current.MACAddress : null,
        HostName: hasOwn(staffChanges, 'HostName') ? staffChanges.HostName : current ? current.HostName : null,
        ShiftId: hasOwn(staffChanges, 'ShiftId')
          ? staffChanges.ShiftId
          : current
            ? toNumberOrNull(current.ShiftId)
            : null,
      };

      if (current) {
        await req()
          .input('id', sql.BigInt, current.Id)
          .input('DateofEmployment', sql.NVarChar(10), merged.DateofEmployment)
          .input('FingerPrintUserID', sql.NVarChar(100), merged.FingerPrintUserID)
          .input('Department_StatusId', sql.Int, merged.Department_StatusId)
          .input('StatusId', sql.Int, merged.StatusId)
          .input('MACAddress', sql.NVarChar(50), merged.MACAddress)
          .input('HostName', sql.NVarChar(100), merged.HostName)
          .input('ShiftId', sql.BigInt, merged.ShiftId)
          .query(`
            UPDATE dbo.StaffExtension SET
              DateofEmployment = @DateofEmployment,
              FingerPrintUserID = @FingerPrintUserID,
              Department_StatusId = @Department_StatusId,
              StatusId = @StatusId,
              MACAddress = @MACAddress,
              HostName = @HostName,
              ShiftId = @ShiftId
            WHERE Id = @id
          `);
      } else {
        await req()
          .input('AccountId', sql.BigInt, id)
          .input('DateofEmployment', sql.NVarChar(10), merged.DateofEmployment)
          .input('FingerPrintUserID', sql.NVarChar(100), merged.FingerPrintUserID)
          .input('Department_StatusId', sql.Int, merged.Department_StatusId)
          .input('StatusId', sql.Int, merged.StatusId)
          .input('MACAddress', sql.NVarChar(50), merged.MACAddress)
          .input('HostName', sql.NVarChar(100), merged.HostName)
          .input('ShiftId', sql.BigInt, merged.ShiftId)
          .query(`
            INSERT INTO dbo.StaffExtension
              (DateofEmployment, AccountId, FingerPrintUserID, Department_StatusId, StatusId, MACAddress, HostName, ShiftId)
            VALUES
              (@DateofEmployment, @AccountId, @FingerPrintUserID, @Department_StatusId, @StatusId, @MACAddress, @HostName, @ShiftId)
          `);
      }
    }
  });

  return getEmployeeById(id);
}

export async function getRolesCatalog() {
  const pool = await getPool();
  const result = await pool.query(`
    SELECT Id AS roleId, RoleName AS roleName, BusinessEntity AS businessEntity, OrderNo AS orderNo
    FROM dbo.Roles
    ORDER BY ISNULL(OrderNo, 2147483647), RoleName
  `);
  return result.recordset
    .map(mapRoleRow)
    .filter((r) => isAllowedAttendanceRole(r))
    .map((r) => ({
      roleId: r.roleId,
      roleName: r.roleName,
      businessEntity: r.businessEntity,
      defaultBusinessEntityName: r.businessEntity,
      orderNo: r.orderNo,
      isHR: isHRRole(r),
    }));
}

export async function setEmployeeRoles(employeeId, body) {
  let assignments = body?.roles;
  if (!Array.isArray(assignments) && Array.isArray(body?.roleIds)) {
    assignments = body.roleIds.map((roleId) => ({ roleId }));
  }
  if (!Array.isArray(assignments) || assignments.length === 0) {
    throw badRequest('roles must be a non-empty array of { roleId, businessEntityName? }.');
  }

  const pool = await getPool();
  const catalog = await getRolesCatalog();
  const catalogById = new Map(catalog.map((r) => [r.roleId, r]));

  const normalized = [];
  const seenRoleIds = new Set();
  for (const item of assignments) {
    const roleId = parseId(typeof item === 'object' ? item?.roleId : item, 'roleId');
    if (seenRoleIds.has(roleId)) continue;
    seenRoleIds.add(roleId);
    const role = catalogById.get(roleId);
    if (!role) {
      throw badRequest(`roleId ${roleId} is not an allowed attendance role.`);
    }
    const requestedEntity = typeof item === 'object' ? item?.businessEntityName : undefined;
    const businessEntityName =
      requestedEntity !== undefined && requestedEntity !== null && String(requestedEntity).trim() !== ''
        ? requireString(requestedEntity, 'businessEntityName', { max: 100 })
        : role.defaultBusinessEntityName || role.businessEntity;
    if (!businessEntityName) {
      throw badRequest(`businessEntityName is required for role ${role.roleName}.`);
    }
    normalized.push({ roleId, businessEntityName });
  }

  if (normalized.length === 0) throw badRequest('roles must contain at least one role.');

  await withTransaction(async (_request, transaction, lib) => {
    const req = () => new lib.Request(transaction);
    const acc = await req().input('id', sql.BigInt, employeeId).query('SELECT TOP (1) Id FROM dbo.Account WHERE Id = @id');
    if (!acc.recordset[0]) throw notFound('Employee not found.');

    const existing = await req()
      .input('accountId', sql.BigInt, employeeId)
      .query(`
        SELECT ar.ID, r.RoleName
        FROM dbo.AccountRoles ar
        INNER JOIN dbo.Roles r ON r.Id = ar.RoleID
        WHERE ar.AccountID = @accountId
      `);
    for (const row of existing.recordset) {
      if (isAllowedAttendanceRole({ roleName: row.RoleName })) {
        await req()
          .input('id', sql.BigInt, row.ID)
          .query('DELETE FROM dbo.AccountRoles WHERE ID = @id');
      }
    }

    for (const item of normalized) {
      await req()
        .input('roleId', sql.BigInt, item.roleId)
        .input('accountId', sql.BigInt, employeeId)
        .input('businessEntityName', sql.NVarChar(100), item.businessEntityName)
        .query(`
          INSERT INTO dbo.AccountRoles (RoleID, AccountID, BusinessEntityName)
          VALUES (@roleId, @accountId, @businessEntityName)
        `);
    }

    const primary = normalized.find((n) => catalogById.get(n.roleId)?.isHR) || normalized[0];
    await req()
      .input('id', sql.BigInt, employeeId)
      .input('roleId', sql.BigInt, primary.roleId)
      .query('UPDATE dbo.Account SET RoleId = @roleId WHERE Id = @id');
  });

  return getEmployeeById(employeeId);
}

export async function getDepartments() {
  const pool = await getPool();
  const result = await pool.query(`
    SELECT s.Department_StatusId AS departmentStatusId, COUNT(DISTINCT s.AccountId) AS employeeCount
    FROM dbo.StaffExtension s
    INNER JOIN dbo.Account a ON a.Id = s.AccountId AND a.IsActive = CAST(1 AS bit)
    WHERE s.Department_StatusId IS NOT NULL
    GROUP BY s.Department_StatusId
    ORDER BY s.Department_StatusId
  `);
  return result.recordset.map((r) => ({
    departmentStatusId: Number(r.departmentStatusId),
    employeeCount: Number(r.employeeCount),
  }));
}
