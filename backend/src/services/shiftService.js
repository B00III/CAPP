import { getPool, sql } from '../config/db.js';
import { env } from '../config/env.js';
import { badRequest, conflict, notFound } from '../utils/httpError.js';
import { normalizeTimeStr, requireTimeStr } from '../utils/dates.js';
import { optionalString, parseBoolean, parseIntRange, requireString } from '../utils/validation.js';
import { toNumberOrNull } from './profileService.js';

function mapShiftRow(row) {
  return {
    id: Number(row.Id),
    shiftName: row.ShiftName,
    startTime: normalizeTimeStr(row.StartTime),
    endTime: normalizeTimeStr(row.EndTime),
    gracePeriodMinutes: toNumberOrNull(row.GracePeriodMinutes),
    breakMinutes: toNumberOrNull(row.BreakMinutes),
    minWorkingMinutes: toNumberOrNull(row.MinWorkingMinutes),
    isOvertimeAllowed: Boolean(row.IsOvertimeAllowed),
    isFlexible: Boolean(row.IsFlexible),
    statusId: toNumberOrNull(row.StatusId),
    isActive: Number(row.StatusId) === env.activeStatusId,
  };
}

function validateShiftPayload(body) {
  const shiftName = requireString(body?.shiftName, 'shiftName', { min: 1, max: 150 });
  const startTime = requireTimeStr(body?.startTime, 'startTime');
  const endTime = requireTimeStr(body?.endTime, 'endTime');
  if (startTime === endTime) throw badRequest('startTime and endTime cannot be the same.');
  const gracePeriodMinutes = parseIntRange(body?.gracePeriodMinutes, 'gracePeriodMinutes', {
    min: 0,
    max: 240,
    optional: true,
    fallback: 0,
  });
  const breakMinutes = parseIntRange(body?.breakMinutes, 'breakMinutes', {
    min: 0,
    max: 240,
    optional: true,
    fallback: 0,
  });
  const minWorkingMinutes = parseIntRange(body?.minWorkingMinutes, 'minWorkingMinutes', {
    min: 0,
    max: 1440,
    optional: true,
    fallback: 0,
  });
  const isOvertimeAllowed = parseBoolean(body?.isOvertimeAllowed, 'isOvertimeAllowed', {
    optional: true,
    fallback: false,
  });
  const isFlexible = parseBoolean(body?.isFlexible, 'isFlexible', { optional: true, fallback: false });
  return {
    shiftName,
    startTime,
    endTime,
    gracePeriodMinutes,
    breakMinutes,
    minWorkingMinutes,
    isOvertimeAllowed,
    isFlexible,
  };
}

export async function listShifts({ includeInactive = false } = {}) {
  const pool = await getPool();
  const request = pool.request();
  let where = '';
  if (!includeInactive) {
    request.input('activeStatusId', sql.Int, env.activeStatusId);
    where = 'WHERE StatusId = @activeStatusId';
  }
  const result = await request.query(`
    SELECT Id, ShiftName, CONVERT(varchar(8), StartTime, 108) AS StartTime, CONVERT(varchar(8), EndTime, 108) AS EndTime,
           GracePeriodMinutes, BreakMinutes, MinWorkingMinutes, IsOvertimeAllowed, IsFlexible, StatusId
    FROM dbo.Shifts
    ${where}
    ORDER BY ShiftName, Id
  `);
  return result.recordset.map(mapShiftRow);
}

export async function getShiftById(id) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('id', sql.BigInt, id)
    .query(`
      SELECT Id, ShiftName, CONVERT(varchar(8), StartTime, 108) AS StartTime, CONVERT(varchar(8), EndTime, 108) AS EndTime,
             GracePeriodMinutes, BreakMinutes, MinWorkingMinutes, IsOvertimeAllowed, IsFlexible, StatusId
      FROM dbo.Shifts
      WHERE Id = @id
    `);
  if (!result.recordset[0]) throw notFound('Shift not found.');
  return mapShiftRow(result.recordset[0]);
}

export async function createShift(body) {
  const data = validateShiftPayload(body);
  const pool = await getPool();
  const exists = await pool
    .request()
    .input('shiftName', sql.NVarChar(150), data.shiftName)
    .query('SELECT TOP (1) Id FROM dbo.Shifts WHERE LOWER(ShiftName) = LOWER(@shiftName)');
  if (exists.recordset[0]) throw conflict('A shift with this name already exists.');

  const result = await pool
    .request()
    .input('shiftName', sql.NVarChar(150), data.shiftName)
    .input('startTime', sql.VarChar(8), data.startTime)
    .input('endTime', sql.VarChar(8), data.endTime)
    .input('gracePeriodMinutes', sql.Int, data.gracePeriodMinutes)
    .input('breakMinutes', sql.Int, data.breakMinutes)
    .input('minWorkingMinutes', sql.Int, data.minWorkingMinutes)
    .input('isOvertimeAllowed', sql.Bit, data.isOvertimeAllowed)
    .input('isFlexible', sql.Bit, data.isFlexible)
    .input('statusId', sql.Int, env.activeStatusId)
    .query(`
      INSERT INTO dbo.Shifts
        (ShiftName, StartTime, EndTime, GracePeriodMinutes, BreakMinutes, MinWorkingMinutes,
         IsOvertimeAllowed, IsFlexible, StatusId)
      OUTPUT inserted.Id
      VALUES
        (@shiftName, @startTime, @endTime, @gracePeriodMinutes, @breakMinutes, @minWorkingMinutes,
         @isOvertimeAllowed, @isFlexible, @statusId)
    `);
  return getShiftById(Number(result.recordset[0].Id));
}

export async function updateShift(id, body) {
  const existing = await getShiftById(id);
  const data = validateShiftPayload({
    shiftName: body?.shiftName ?? existing.shiftName,
    startTime: body?.startTime ?? existing.startTime,
    endTime: body?.endTime ?? existing.endTime,
    gracePeriodMinutes: body?.gracePeriodMinutes ?? existing.gracePeriodMinutes,
    breakMinutes: body?.breakMinutes ?? existing.breakMinutes,
    minWorkingMinutes: body?.minWorkingMinutes ?? existing.minWorkingMinutes,
    isOvertimeAllowed: body?.isOvertimeAllowed ?? existing.isOvertimeAllowed,
    isFlexible: body?.isFlexible ?? existing.isFlexible,
  });

  const pool = await getPool();
  const dup = await pool
    .request()
    .input('id', sql.BigInt, id)
    .input('shiftName', sql.NVarChar(150), data.shiftName)
    .query('SELECT TOP (1) Id FROM dbo.Shifts WHERE LOWER(ShiftName) = LOWER(@shiftName) AND Id <> @id');
  if (dup.recordset[0]) throw conflict('A shift with this name already exists.');

  let statusId = existing.statusId;
  if (body?.statusId !== undefined && body?.statusId !== null) {
    statusId = parseIntRange(body.statusId, 'statusId', { min: 1 });
  } else if (body?.isActive !== undefined) {
    const isActive = parseBoolean(body.isActive, 'isActive');
    statusId = isActive ? env.activeStatusId : env.inactiveStatusId;
  }

  await pool
    .request()
    .input('id', sql.BigInt, id)
    .input('shiftName', sql.NVarChar(150), data.shiftName)
    .input('startTime', sql.VarChar(8), data.startTime)
    .input('endTime', sql.VarChar(8), data.endTime)
    .input('gracePeriodMinutes', sql.Int, data.gracePeriodMinutes)
    .input('breakMinutes', sql.Int, data.breakMinutes)
    .input('minWorkingMinutes', sql.Int, data.minWorkingMinutes)
    .input('isOvertimeAllowed', sql.Bit, data.isOvertimeAllowed)
    .input('isFlexible', sql.Bit, data.isFlexible)
    .input('statusId', sql.Int, statusId)
    .query(`
      UPDATE dbo.Shifts SET
        ShiftName = @shiftName,
        StartTime = @startTime,
        EndTime = @endTime,
        GracePeriodMinutes = @gracePeriodMinutes,
        BreakMinutes = @breakMinutes,
        MinWorkingMinutes = @minWorkingMinutes,
        IsOvertimeAllowed = @isOvertimeAllowed,
        IsFlexible = @isFlexible,
        StatusId = @statusId
      WHERE Id = @id
    `);
  return getShiftById(id);
}

export async function deleteShift(id) {
  const existing = await getShiftById(id);
  if (!existing) throw notFound('Shift not found.');
  const pool = await getPool();
  await pool
    .request()
    .input('id', sql.BigInt, id)
    .input('inactiveStatusId', sql.Int, env.inactiveStatusId)
    .query('UPDATE dbo.Shifts SET StatusId = @inactiveStatusId WHERE Id = @id');
  return { id, deleted: true, softDeleted: true, statusId: env.inactiveStatusId };
}
