import sqlTypes from 'mssql';
import { env } from './env.js';

let sqlLibPromise = null;
let poolPromise = null;

/**
 * Returns the mssql library that matches the configured driver.
 * - Windows Authentication uses msnodesqlv8 (ODBC Driver for SQL Server).
 * - SQL Authentication uses the default tedious driver.
 */
export async function getSqlLib() {
  if (!sqlLibPromise) {
    sqlLibPromise = env.dbTrustedConnection
      ? import('mssql/msnodesqlv8.js').then((mod) => mod.default)
      : Promise.resolve(sqlTypes);
  }
  return sqlLibPromise;
}

export const sql = sqlTypes;

function buildConnectionString() {
  const server = env.dbInstanceName ? `${env.dbServer}\\${env.dbInstanceName}` : env.dbServer;
  // ODBC drivers reject "localhost,1433" for the default instance. Use the plain
  // server name unless an explicit ODBC port was provided for a non-default port.
  const serverPart = env.dbOdbcPort ? `${server},${env.dbOdbcPort}` : server;
  const parts = [
    `Driver={${env.dbOdbcDriver}}`,
    `Server=${serverPart}`,
    `Database=${env.dbDatabase}`,
    'Trusted_Connection=yes',
    `Encrypt=${env.dbEncrypt ? 'yes' : 'no'}`,
    `TrustServerCertificate=${env.dbTrustServerCertificate ? 'yes' : 'no'}`,
    'APP=EmployeeAttendanceBackend',
  ];
  return parts.join(';');
}

async function createPool() {
  const lib = await getSqlLib();

  let config;
  if (env.dbTrustedConnection) {
    config = {
      connectionString: buildConnectionString(),
      pool: { max: env.dbPoolMax, min: 0, idleTimeoutMillis: 30000 },
      requestTimeout: env.dbRequestTimeoutMs,
    };
  } else {
    config = {
      server: env.dbServer,
      port: env.dbPort,
      database: env.dbDatabase,
      user: env.dbUser,
      password: env.dbPassword,
      options: {
        encrypt: env.dbEncrypt,
        trustServerCertificate: env.dbTrustServerCertificate,
        useUTC: env.dbUseUtc,
        instanceName: env.dbInstanceName || undefined,
        enableArithAbort: true,
      },
      pool: { max: env.dbPoolMax, min: 0, idleTimeoutMillis: 30000 },
      requestTimeout: env.dbRequestTimeoutMs,
    };
  }

  const pool = new lib.ConnectionPool(config);
  await pool.connect();
  return pool;
}

export async function getPool() {
  if (!poolPromise) {
    poolPromise = createPool().catch((error) => {
      poolPromise = null;
      throw error;
    });
  }
  return poolPromise;
}

export async function closePool() {
  if (!poolPromise) return;
  try {
    const pool = await poolPromise;
    await pool.close();
  } catch {
    // Ignore close errors during shutdown.
  } finally {
    poolPromise = null;
  }
}

/**
 * Runs a callback inside a SQL transaction. The callback receives
 * (request, transaction). It rolls back on any error.
 */
export async function withTransaction(callback) {
  const lib = await getSqlLib();
  const pool = await getPool();
  const transaction = new lib.Transaction(pool);
  await transaction.begin();
  try {
    const request = new lib.Request(transaction);
    const result = await callback(request, transaction, lib);
    await transaction.commit();
    return result;
  } catch (error) {
    try {
      await transaction.rollback();
    } catch {
      // Ignore rollback errors.
    }
    throw error;
  }
}

export async function checkDbConnection() {
  const pool = await getPool();
  const result = await pool.request().query('SELECT DB_NAME() AS databaseName, GETDATE() AS serverTime');
  return result.recordset[0];
}
