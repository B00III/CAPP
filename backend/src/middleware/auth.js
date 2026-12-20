import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { getPool } from '../config/db.js';
import { HttpError, forbidden, unauthorized } from '../utils/httpError.js';
import { loadRolesForAccount } from '../utils/roles.js';

export function signToken(account) {
  return jwt.sign(
    {
      sub: String(account.id),
      email: account.email,
      typ: 'access',
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function extractToken(req) {
  const header = req.headers.authorization || req.headers.Authorization;
  if (!header || typeof header !== 'string') return null;
  const parts = header.trim().split(/\s+/);
  if (parts.length !== 2) return null;
  if (parts[0].toLowerCase() !== 'bearer') return null;
  return parts[1];
}

/**
 * Verifies the JWT and reloads the account and its roles from the database.
 * This makes deactivation and role changes take effect immediately.
 */
export async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) throw unauthorized('Authentication required. Send a Bearer token.');

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      throw unauthorized('Invalid or expired token.');
    }

    const accountId = Number(payload.sub);
    if (!Number.isInteger(accountId) || accountId <= 0) throw unauthorized('Invalid token.');

    const pool = await getPool();
    const result = await pool
      .request()
      .input('accountId', accountId)
      .query(`
        SELECT TOP (1)
          Id, NationalId, Email, Phone, RoleId, FullNameEN, FullNameAR,
          Created_at, IsActive, StatusId
        FROM dbo.Account
        WHERE Id = @accountId
      `);

    const account = result.recordset[0];
    if (!account) throw unauthorized('Account not found.');
    if (!account.IsActive) throw new HttpError(403, 'This account is inactive. Contact HR.');

    const roleInfo = await loadRolesForAccount(pool, account);
    if (roleInfo.roles.length === 0) {
      throw forbidden('Your account has no attendance role assigned. Contact HR.');
    }

    req.user = {
      id: Number(account.Id),
      email: account.Email,
      fullNameEn: account.FullNameEN,
      fullNameAr: account.FullNameAR,
      nationalId: account.NationalId,
      phone: account.Phone,
      roleId: account.RoleId !== null && account.RoleId !== undefined ? Number(account.RoleId) : null,
      isActive: Boolean(account.IsActive),
      statusId: account.StatusId !== null && account.StatusId !== undefined ? Number(account.StatusId) : null,
      ...roleInfo,
    };

    next();
  } catch (error) {
    next(error);
  }
}

export function requireHR(req, res, next) {
  if (!req.user) return next(unauthorized());
  if (!req.user.isHR) return next(forbidden('This action requires the HR role.'));
  return next();
}

export function requireSelfOrHR(paramName = 'id') {
  return (req, res, next) => {
    if (!req.user) return next(unauthorized());
    if (req.user.isHR) return next();
    const targetId = Number(req.params[paramName]);
    if (Number.isInteger(targetId) && targetId === req.user.id) return next();
    return next(forbidden('You can only access your own data.'));
  };
}

/** Allows either a valid device API key (X-Device-Key) or an authenticated HR user. */
export function requireDeviceOrHR(req, res, next) {
  const deviceKey = req.headers['x-device-key'];
  if (env.deviceApiKey && typeof deviceKey === 'string' && deviceKey === env.deviceApiKey) {
    req.isDevice = true;
    return next();
  }
  return authenticate(req, res, (err) => {
    if (err) return next(err);
    if (!req.user?.isHR) return next(forbidden('This action requires the HR role or a valid device key.'));
    return next();
  });
}
