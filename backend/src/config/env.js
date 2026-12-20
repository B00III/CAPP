import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const toInt = (value, fallback) => {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
};

const toBool = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).trim().toLowerCase());
};

const toList = (value, fallback = []) => {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: (process.env.NODE_ENV || 'development') === 'production',
  port: (() => {
    const p = toInt(process.env.PORT, 4000);
    return p > 0 && p <= 65535 ? p : 4000;
  })(),
  host: process.env.HOST || '127.0.0.1',

  // Database connection
  dbServer: process.env.DB_SERVER || 'localhost',
  dbPort: toInt(process.env.DB_PORT, 1433),
  dbDatabase: process.env.DB_DATABASE || 'ElsewedySchoolSys',
  dbUser: process.env.DB_USER || '',
  dbPassword: process.env.DB_PASSWORD || '',
  dbTrustedConnection: toBool(process.env.DB_TRUSTED_CONNECTION, false),
  dbEncrypt: toBool(process.env.DB_ENCRYPT, false),
  dbTrustServerCertificate: toBool(process.env.DB_TRUST_SERVER_CERTIFICATE, true),
  dbUseUtc: toBool(process.env.DB_USE_UTC, false),
  dbInstanceName: process.env.DB_INSTANCE_NAME || '',
  dbOdbcDriver: process.env.DB_ODBC_DRIVER || 'ODBC Driver 17 for SQL Server',
  dbOdbcPort: process.env.DB_ODBC_PORT || '',
  dbPoolMax: toInt(process.env.DB_POOL_MAX, 15),
  dbRequestTimeoutMs: toInt(process.env.DB_REQUEST_TIMEOUT_MS, 30000),

  // Auth
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  loginRateLimitWindowMinutes: toInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MINUTES, 15),
  loginRateLimitMax: toInt(process.env.LOGIN_RATE_LIMIT_MAX, 20),

  // Status IDs
  activeStatusId: toInt(process.env.ACTIVE_STATUS_ID, 1),
  inactiveStatusId: toInt(process.env.INACTIVE_STATUS_ID, 2),
  transactionPendingStatusId: toInt(process.env.TRANSACTION_PENDING_STATUS_ID, 1),
  transactionApprovedStatusId: toInt(process.env.TRANSACTION_APPROVED_STATUS_ID, 2),
  transactionRejectedStatusId: toInt(process.env.TRANSACTION_REJECTED_STATUS_ID, 3),
  transactionCancelledStatusId: toInt(process.env.TRANSACTION_CANCELLED_STATUS_ID, 4),

  // Roles
  allowedRoleNames: toList(process.env.ALLOWED_ROLE_NAMES, ['HR', 'Board', 'Teacher', 'Engineer']),
  hrRoleNames: toList(process.env.HR_ROLE_NAMES, ['HR']),
  hrBusinessEntities: toList(process.env.HR_BUSINESS_ENTITIES, ['EmployeeAttendance', 'EmployeeAttendace']),
  employeeBusinessEntities: toList(process.env.EMPLOYEE_BUSINESS_ENTITIES, ['General']),

  // Attendance rules
  workingDays: toList(process.env.WORKING_DAYS, ['1', '2', '3', '4', '5']).map((n) => Number.parseInt(n, 10)).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6),
  maxRangeDays: toInt(process.env.MAX_RANGE_DAYS, 366),
  overtimeThresholdMinutes: toInt(process.env.OVERTIME_THRESHOLD_MINUTES, 15),

  // Misc
  deviceApiKey: process.env.DEVICE_API_KEY || '',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  logRequests: toBool(process.env.LOG_REQUESTS, process.env.NODE_ENV !== 'test'),
};

if (env.workingDays.length === 0) env.workingDays = [1, 2, 3, 4, 5];
