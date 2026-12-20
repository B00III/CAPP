import { getPool, sql, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { badRequest, notFound } from '../utils/httpError.js';
import { formatDateTime, localDateTimeStr, parseDateOnly, addDays, isValidDateStr } from '../utils/dates.js';
import { parseId, parsePagination, parseIntRange, optionalString, requireString } from '../utils/validation.js';
import { toNumberOrNull } from './profileService.js';

function mapLogRow(row) {
  return {
    id: Number(row.Id),
    fingerPrintUserId: row.FingerPrintUserID ?? null,
    logTime: row.logTime ? formatDateTime(row.logTime) : null,
    eventType: row.EventType ?? null,
    deviceInfo: row.DeviceInfo ?? null,
    statusId: toNumberOrNull(row.StatusId),
    accountId: toNumberOrNull(row.accountId),
    employeeName: row.employeeName ?? null,
    employeeEmail: row.employeeEmail ?? null,
  };
}

export async function listFingerprintLogs(query = {}) {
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

  if (query.fingerPrintUserId !== undefined && query.fingerPrintUserId !== '') {
    const finger = requireString(query.fingerPrintUserId, 'fingerPrintUserId', { max: 100 });
    add('l.FingerPrintUserID = @fingerPrintUserId', 'fingerPrintUserId', sql.NVarChar(100), finger);
  }
  if (query.accountId !== undefined && query.accountId !== '') {
    const accountId = parseId(query.accountId, 'accountId');
    add(
      'l.FingerPrintUserID IN (SELECT se.FingerPrintUserID FROM dbo.StaffExtension se WHERE se.AccountId = @accountId AND se.FingerPrintUserID IS NOT NULL)',
      'accountId',
      sql.BigInt,
      accountId
    );
  }
  if (query.eventType !== undefined && query.eventType !== '') {
    const eventType = requireString(query.eventType, 'eventType', { max: 50 });
    add('LOWER(LTRIM(RTRIM(CAST(l.EventType AS nvarchar(100))))) = LOWER(@eventType)', 'eventType', sql.NVarChar(100), eventType);
  }
  if (query.statusId !== undefined && query.statusId !== '') {
    const v = parseIntRange(query.statusId, 'statusId', { min: 1 });
    add('l.StatusId = @statusId', 'statusId', sql.Int, v);
  }
  const from = parseDateOnly(query.from, 'from', { optional: true });
  const to = parseDateOnly(query.to, 'to', { optional: true });
  if (from && to && from > to) throw badRequest('from must be before or equal to to.');
  if (from) add('l.LogTime >= CONVERT(datetime2, @fromDateTime)', 'fromDateTime', sql.NVarChar(19), `${from} 00:00:00`);
  if (to) add('l.LogTime < CONVERT(datetime2, @toNextDateTime)', 'toNextDateTime', sql.NVarChar(19), `${addDays(to, 1)} 00:00:00`);

  const where = `WHERE ${conditions.join(' AND ')}`;
  const fromJoins = `
    FROM dbo.FingerprintLogs l
    OUTER APPLY (
      SELECT TOP (1) se.AccountId
      FROM dbo.StaffExtension se
      WHERE se.FingerPrintUserID = l.FingerPrintUserID
      ORDER BY CASE WHEN se.StatusId = @activeStatusId THEN 0 ELSE 1 END, se.Id DESC
    ) s
    LEFT JOIN dbo.Account a ON a.Id = s.AccountId
  `;
  request.input('activeStatusId', sql.Int, env.activeStatusId);
  countRequest.input('activeStatusId', sql.Int, env.activeStatusId);

  request.input('offset', sql.Int, offset);
  request.input('pageSize', sql.Int, pageSize);

  const countResult = await countRequest.query(`SELECT COUNT(*) AS total ${fromJoins} ${where}`);
  const total = Number(countResult.recordset[0].total);

  const result = await request.query(`
    SELECT
      l.Id, l.FingerPrintUserID, l.EventType, l.DeviceInfo, l.StatusId,
      CONVERT(varchar(19), l.LogTime, 120) AS logTime,
      s.AccountId AS accountId,
      a.FullNameEN AS employeeName,
      a.Email AS employeeEmail
    ${fromJoins}
    ${where}
    ORDER BY l.LogTime DESC, l.Id DESC
    OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY
  `);

  return {
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    logs: result.recordset.map(mapLogRow),
  };
}

function normalizeLogTime(value) {
  if (value === undefined || value === null || value === '') return localDateTimeStr(new Date());
  if (typeof value !== 'string') throw badRequest('logTime must be a date-time string.');
  const s = value.trim().replace('T', ' ');
  const m = /^(\d{4}-\d{2}-\d{2})(?: (\d{2}:\d{2})(?::(\d{2}))?)?$/.exec(s);
  if (!m) throw badRequest('logTime must use format YYYY-MM-DD HH:mm:ss or ISO 8601.');
  const datePart = m[1];
  if (!isValidDateStr(datePart)) throw badRequest('logTime is not a valid date.');
  const timePart = m[2] ? `${m[2]}:${m[3] || '00'}` : '00:00:00';
  const [h, mi, sec] = timePart.split(':').map(Number);
  if (h > 23 || mi > 59 || sec > 59) throw badRequest('logTime is not a valid time.');
  return `${datePart} ${timePart}`;
}

export async function ingestFingerprintLogs(body) {
  let entries;
  if (Array.isArray(body)) entries = body;
  else if (Array.isArray(body?.logs)) entries = body.logs;
  else if (body && typeof body === 'object') entries = [body];
  else entries = [];

  if (entries.length === 0) throw badRequest('Send one log object or a non-empty "logs" array.');
  if (entries.length > 500) throw badRequest('A maximum of 500 logs can be ingested per request.');

  const normalized = entries.map((entry, index) => {
    if (!entry || typeof entry !== 'object') throw badRequest(`Log at index ${index} is invalid.`);
    const fingerPrintUserId = requireString(entry.fingerPrintUserID ?? entry.fingerPrintUserId, 'fingerPrintUserID', { max: 100 });
    const logTime = normalizeLogTime(entry.logTime);
    const rawEvent = entry.eventType;
    const eventType =
      rawEvent === undefined || rawEvent === null || rawEvent === ''
        ? null
        : String(rawEvent).trim().slice(0, 50);
    const deviceInfo = optionalString(entry.deviceInfo, 'deviceInfo', { max: 150 });
    let statusId = env.activeStatusId;
    if (entry.statusId !== undefined && entry.statusId !== null && entry.statusId !== '') {
      statusId = parseIntRange(entry.statusId, 'statusId', { min: 1 });
    }
    return { fingerPrintUserId, logTime, eventType, deviceInfo, statusId };
  });

  const pool = await getPool();
  const uniqueFingers = [...new Set(normalized.map((l) => l.fingerPrintUserId))];
  const request = pool.request();
  const params = uniqueFingers.map((finger, i) => {
    request.input(`f${i}`, sql.NVarChar(100), finger);
    return `@f${i}`;
  });
  const knownResult = await request.query(
    `SELECT DISTINCT FingerPrintUserID FROM dbo.StaffExtension WHERE FingerPrintUserID IN (${params.join(', ')})`
  );
  const known = new Set(knownResult.recordset.map((r) => String(r.FingerPrintUserID).trim()));
  const unknown = uniqueFingers.filter((f) => !known.has(f));
  if (unknown.length > 0) {
    throw badRequest('Unknown FingerPrintUserID. Add the user to StaffExtension first.', { unknownFingerPrintUserIds: unknown });
  }

  const insertedIds = await withTransaction(async (txRequest) => {
    const ids = [];
    for (let i = 0; i < normalized.length; i += 1) {
      const entry = normalized[i];
      const res = await txRequest
        .input(`finger${i}`, sql.NVarChar(100), entry.fingerPrintUserId)
        .input(`time${i}`, sql.NVarChar(19), entry.logTime)
        .input(`event${i}`, sql.NVarChar(50), entry.eventType)
        .input(`device${i}`, sql.NVarChar(150), entry.deviceInfo)
        .input(`status${i}`, sql.Int, entry.statusId)
        .query(`
          INSERT INTO dbo.FingerprintLogs (FingerPrintUserID, LogTime, EventType, DeviceInfo, StatusId)
          OUTPUT inserted.Id
          VALUES (@finger${i}, CONVERT(datetime2, @time${i}), @event${i}, @device${i}, @status${i})
        `);
      ids.push(Number(res.recordset[0].Id));
    }
    return ids;
  });

  // Return the inserted rows.
  const selectRequest = pool.request();
  const idParams = insertedIds.map((id, i) => {
    selectRequest.input(`id${i}`, sql.BigInt, id);
    return `@id${i}`;
  });
  const inserted = await selectRequest.query(`
    SELECT Id, FingerPrintUserID, CONVERT(varchar(19), LogTime, 120) AS logTime, EventType, DeviceInfo, StatusId
    FROM dbo.FingerprintLogs
    WHERE Id IN (${idParams.join(', ')})
    ORDER BY Id
  `);
  return inserted.recordset.map(mapLogRow);
}

export async function getFingerprintLogById(id) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('id', sql.BigInt, id)
    .query(`
      SELECT l.Id, l.FingerPrintUserID, CONVERT(varchar(19), l.LogTime, 120) AS logTime, l.EventType, l.DeviceInfo, l.StatusId
      FROM dbo.FingerprintLogs l
      WHERE l.Id = @id
    `);
  if (!result.recordset[0]) throw notFound('Fingerprint log not found.');
  return mapLogRow(result.recordset[0]);
}
