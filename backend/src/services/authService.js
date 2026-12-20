import bcrypt from 'bcryptjs';
import { getPool, sql } from '../config/db.js';
import { signToken } from '../middleware/auth.js';
import { HttpError, badRequest, forbidden, unauthorized } from '../utils/httpError.js';
import { loadRolesForAccount } from '../utils/roles.js';
import { buildUserDto, getStaffAndShift } from './profileService.js';

function validateLoginBody(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || !password) throw badRequest('Email and password are required.');
  if (email.length > 150) throw badRequest('Email is too long.');
  if (password.length > 200) throw badRequest('Password is too long.');
  return { email, password };
}

export async function login(body) {
  const { email, password } = validateLoginBody(body);
  const pool = await getPool();

  const result = await pool
    .request()
    .input('email', sql.NVarChar(150), email)
    .query(`
      SELECT TOP (1)
        Id, NationalId, PasswordHash, Email, Phone, RoleId, FullNameEN, FullNameAR,
        CONVERT(varchar(19), Created_at, 120) AS Created_at, IsActive, StatusId
      FROM dbo.Account
      WHERE LOWER(LTRIM(RTRIM(Email))) = @email
    `);

  const account = result.recordset[0];
  if (!account || !account.PasswordHash) {
    throw unauthorized('Invalid email or password.');
  }

  let passwordOk = false;
  try {
    passwordOk = await bcrypt.compare(password, String(account.PasswordHash));
  } catch {
    passwordOk = false;
  }
  if (!passwordOk) {
    throw unauthorized('Invalid email or password.');
  }

  if (!account.IsActive) {
    throw new HttpError(403, 'This account is inactive. Contact HR.');
  }

  const roleInfo = await loadRolesForAccount(pool, account);
  if (roleInfo.roles.length === 0) {
    throw forbidden('Your account has no attendance role assigned. Contact HR.');
  }

  const { staff, shift } = await getStaffAndShift(pool, Number(account.Id));
  const user = buildUserDto(account, roleInfo, staff, shift);
  const token = signToken({ id: user.id, email: user.email });

  return { token, tokenType: 'Bearer', user };
}

export async function getMe(userId) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('accountId', sql.BigInt, userId)
    .query(`
      SELECT TOP (1)
        Id, NationalId, Email, Phone, RoleId, FullNameEN, FullNameAR,
        CONVERT(varchar(19), Created_at, 120) AS Created_at, IsActive, StatusId
      FROM dbo.Account
      WHERE Id = @accountId
    `);
  const account = result.recordset[0];
  if (!account) throw unauthorized('Account not found.');

  const roleInfo = await loadRolesForAccount(pool, account);
  if (roleInfo.roles.length === 0) {
    throw forbidden('Your account has no attendance role assigned. Contact HR.');
  }
  const { staff, shift } = await getStaffAndShift(pool, Number(account.Id));
  return buildUserDto(account, roleInfo, staff, shift);
}
