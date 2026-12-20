import { env } from '../config/env.js';

const norm = (v) => String(v ?? '').trim().toLowerCase();
const toSet = (list) => new Set(list.map(norm));

const allowedRoleSet = toSet(env.allowedRoleNames);
const hrRoleSet = toSet(env.hrRoleNames);
const hrEntitySet = toSet(env.hrBusinessEntities);
const employeeEntitySet = toSet(env.employeeBusinessEntities);

export function isHRRole(role) {
  if (!role) return false;
  return (
    hrRoleSet.has(norm(role.roleName)) ||
    hrEntitySet.has(norm(role.businessEntity)) ||
    hrEntitySet.has(norm(role.businessEntityName))
  );
}

export function isAllowedAttendanceRole(role) {
  if (!role) return false;
  return allowedRoleSet.has(norm(role.roleName));
}

export function mapRoleRow(row) {
  if (!row) return null;
  const role = {
    roleId: row.roleId !== null && row.roleId !== undefined ? Number(row.roleId) : null,
    roleName: row.roleName ?? null,
    businessEntity: row.businessEntity ?? null,
    businessEntityName: row.businessEntityName ?? row.businessEntity ?? null,
    orderNo: row.orderNo !== null && row.orderNo !== undefined ? Number(row.orderNo) : null,
  };
  return role;
}

/**
 * Loads the attendance-relevant roles of an account from AccountRoles + Roles,
 * with Account.RoleId as a fallback. Only allowed role names are kept.
 */
export async function loadRolesForAccount(pool, account) {
  const accountId = typeof account === 'object' ? Number(account.Id ?? account.id) : Number(account);
  const roleId = typeof account === 'object' ? (account.RoleId ?? account.roleId ?? null) : null;

  const result = await pool
    .request()
    .input('accountId', accountId)
    .query(`
      SELECT
        ar.ID AS accountRoleId,
        ar.RoleID AS roleId,
        ar.BusinessEntityName AS businessEntityName,
        r.RoleName AS roleName,
        r.BusinessEntity AS businessEntity,
        r.OrderNo AS orderNo
      FROM dbo.AccountRoles ar
      INNER JOIN dbo.Roles r ON r.Id = ar.RoleID
      WHERE ar.AccountID = @accountId
    `);

  let raw = result.recordset.map(mapRoleRow).filter(Boolean);

  if (roleId !== null && roleId !== undefined) {
    const fallback = await pool
      .request()
      .input('roleId', roleId)
      .query(`
        SELECT
          r.Id AS roleId,
          r.RoleName AS roleName,
          r.BusinessEntity AS businessEntity,
          r.BusinessEntity AS businessEntityName,
          r.OrderNo AS orderNo
        FROM dbo.Roles r
        WHERE r.Id = @roleId
      `);
    raw = raw.concat(fallback.recordset.map(mapRoleRow).filter(Boolean));
  }

  return summarizeRoles(raw);
}

/** Pure helper: filters allowed roles, de-duplicates and builds role flags. */
export function summarizeRoles(rawRoles) {
  // Keep only allowed roles and de-duplicate.
  const seen = new Set();
  const roles = [];
  for (const role of rawRoles || []) {
    if (!role || !isAllowedAttendanceRole(role)) continue;
    const key = `${role.roleId ?? ''}|${norm(role.roleName)}|${norm(role.businessEntityName)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    roles.push({
      ...role,
      isHR: isHRRole(role),
    });
  }

  roles.sort((a, b) => {
    if (a.isHR !== b.isHR) return a.isHR ? -1 : 1;
    const oa = a.orderNo ?? 9999;
    const ob = b.orderNo ?? 9999;
    if (oa !== ob) return oa - ob;
    return (a.roleName || '').localeCompare(b.roleName || '');
  });

  const isHR = roles.some((r) => r.isHR);
  const primaryRole = isHR ? roles.find((r) => r.isHR) : roles[0] || null;
  const hasEmployeeGeneral = roles.some(
    (r) => !r.isHR && (employeeEntitySet.has(norm(r.businessEntity)) || employeeEntitySet.has(norm(r.businessEntityName)))
  );

  return {
    roles,
    isHR,
    hasEmployeeGeneral,
    roleNames: [...new Set(roles.map((r) => r.roleName).filter(Boolean))],
    businessEntities: [...new Set(roles.map((r) => r.businessEntityName || r.businessEntity).filter(Boolean))],
    primaryRole,
  };
}
