import { getPool, sql } from '../config/db.js';
import { env } from '../config/env.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/httpError.js';
import { parseDateOnly, formatDateOnly } from '../utils/dates.js';
import { parseId, parseIntRange, parsePagination } from '../utils/validation.js';
import { toNumberOrNull } from './profileService.js';

export function statusLabel(statusId) {
  const n = Number(statusId);
  if (n === env.transactionPendingStatusId) return 'Pending';
  if (n === env.transactionApprovedStatusId) return 'Approved';
  if (n === env.transactionRejectedStatusId) return 'Rejected';
  if (n === env.transactionCancelledStatusId) return 'Cancelled';
  return `Status ${n}`;
}

function mapTransaction(row) {
  return {
    id: Number(row.Id),
    transactionTypeId: toNumberOrNull(row.TransactionTypeId),
    transactionTypeName: row.transactionTypeName ?? null,
    quantity: toNumberOrNull(row.Quantity),
    createdAt: row.createdAt ? String(row.createdAt) : null,
    assignedByAccountId: toNumberOrNull(row.AssignedByAccountId),
    assignedByName: row.assignedByName ?? null,
    assignedToAccountId: toNumberOrNull(row.AssignedToAccountId),
    assignedToName: row.assignedToName ?? null,
    assignedToEmail: row.assignedToEmail ?? null,
    statusId: toNumberOrNull(row.StatusId),
    status: statusLabel(row.StatusId),
    startDate: formatDateOnly(row.startDate),
    endDate: formatDateOnly(row.endDate),
  };
}

const SELECT_COLUMNS = `
  t.Id, t.TransactionTypeId, tt.Name AS transactionTypeName, t.Quantity,
  CONVERT(varchar(19), t.CreatedAt, 120) AS createdAt,
  t.AssignedByAccountId, byAcc.FullNameEN AS assignedByName,
  t.AssignedToAccountId, toAcc.FullNameEN AS assignedToName, toAcc.Email AS assignedToEmail,
  t.StatusId,
  CONVERT(varchar(10), t.StartDate, 23) AS startDate,
  CONVERT(varchar(10), t.EndDate, 23) AS endDate
`;

const FROM_JOINS = `
  FROM dbo.Tbl_transaction t
  LEFT JOIN dbo.TranscationTypes tt ON tt.Id = t.TransactionTypeId
  LEFT JOIN dbo.Account byAcc ON byAcc.Id = t.AssignedByAccountId
  LEFT JOIN dbo.Account toAcc ON toAcc.Id = t.AssignedToAccountId
`;

export async function listTransactions(user, query = {}) {
  const pool = await getPool();
  const { page, pageSize, offset } = parsePagination(query, { defaultPageSize: 50, maxPageSize: 200 });
  const request = pool.request();
  const countRequest = pool.request();
  const conditions = ['1 = 1'];

  const addCondition = (text, name, type, value) => {
    conditions.push(text);
    request.input(name, type, value);
    countRequest.input(name, type, value);
  };

  if (!user.isHR) {
    addCondition('(t.AssignedToAccountId = @scopeAccountId OR t.AssignedByAccountId = @scopeAccountId)', 'scopeAccountId', sql.BigInt, user.id);
  }

  if (query.accountId !== undefined && query.accountId !== '') {
    const accountId = parseId(query.accountId, 'accountId');
    if (!user.isHR && accountId !== user.id) throw forbidden('You can only view your own transactions.');
    addCondition('t.AssignedToAccountId = @accountId', 'accountId', sql.BigInt, accountId);
  }
  if (query.assignedByAccountId !== undefined && query.assignedByAccountId !== '') {
    const v = parseId(query.assignedByAccountId, 'assignedByAccountId');
    addCondition('t.AssignedByAccountId = @assignedByAccountId', 'assignedByAccountId', sql.BigInt, v);
  }
  if (query.transactionTypeId !== undefined && query.transactionTypeId !== '') {
    const v = parseId(query.transactionTypeId, 'transactionTypeId');
    addCondition('t.TransactionTypeId = @transactionTypeId', 'transactionTypeId', sql.BigInt, v);
  }
  if (query.statusId !== undefined && query.statusId !== '') {
    const v = parseIntRange(query.statusId, 'statusId', { min: 1 });
    addCondition('t.StatusId = @statusId', 'statusId', sql.Int, v);
  }
  if (query.status !== undefined && query.status !== '') {
    const map = {
      pending: env.transactionPendingStatusId,
      approved: env.transactionApprovedStatusId,
      rejected: env.transactionRejectedStatusId,
      cancelled: env.transactionCancelledStatusId,
    };
    const id = map[String(query.status).trim().toLowerCase()];
    if (id === undefined) throw badRequest('status must be one of: pending, approved, rejected, cancelled.');
    addCondition('t.StatusId = @statusByName', 'statusByName', sql.Int, id);
  }

  const from = parseDateOnly(query.from, 'from', { optional: true });
  const to = parseDateOnly(query.to, 'to', { optional: true });
  if (from && to && from > to) throw badRequest('from must be before or equal to to.');
  if (from) addCondition('ISNULL(t.EndDate, ISNULL(t.StartDate, CAST(t.CreatedAt AS date))) >= CONVERT(date, @fromDate)', 'fromDate', sql.NVarChar(10), from);
  if (to) addCondition('ISNULL(t.StartDate, CAST(t.CreatedAt AS date)) < DATEADD(day, 1, CONVERT(date, @toDate))', 'toDate', sql.NVarChar(10), to);

  const where = `WHERE ${conditions.join(' AND ')}`;

  request.input('offset', sql.Int, offset);
  request.input('pageSize', sql.Int, pageSize);

  const countResult = await countRequest.query(`SELECT COUNT(*) AS total ${FROM_JOINS} ${where}`);
  const total = Number(countResult.recordset[0].total);

  const result = await request.query(`
    SELECT ${SELECT_COLUMNS}
    ${FROM_JOINS}
    ${where}
    ORDER BY t.CreatedAt DESC, t.Id DESC
    OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY
  `);

  return {
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    transactions: result.recordset.map(mapTransaction),
  };
}

export async function getTransactionById(id, user = null) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('id', sql.BigInt, id)
    .query(`SELECT ${SELECT_COLUMNS} ${FROM_JOINS} WHERE t.Id = @id`);
  const row = result.recordset[0];
  if (!row) throw notFound('Transaction not found.');
  if (user && !user.isHR) {
    const toId = toNumberOrNull(row.AssignedToAccountId);
    const byId = toNumberOrNull(row.AssignedByAccountId);
    if (toId !== user.id && byId !== user.id) throw notFound('Transaction not found.');
  }
  return mapTransaction(row);
}

function validateCreatePayload(body, user) {
  const transactionTypeId = parseId(body?.transactionTypeId, 'transactionTypeId');
  let assignedToAccountId = user.id;
  if (body?.assignedToAccountId !== undefined && body?.assignedToAccountId !== null && body?.assignedToAccountId !== '') {
    const target = parseId(body.assignedToAccountId, 'assignedToAccountId');
    if (!user.isHR && target !== user.id) {
      throw forbidden('You can only create transactions for yourself.');
    }
    assignedToAccountId = target;
  }
  const startDate = parseDateOnly(body?.startDate, 'startDate');
  const endDate = parseDateOnly(body?.endDate, 'endDate');
  if (endDate < startDate) throw badRequest('endDate must be on or after startDate.');
  const quantity = parseIntRange(body?.quantity, 'quantity', { min: 1, max: 366, optional: true, fallback: 1 });
  return { transactionTypeId, assignedToAccountId, startDate, endDate, quantity };
}

export async function createTransaction(user, body) {
  const data = validateCreatePayload(body, user);
  const pool = await getPool();

  const typeResult = await pool
    .request()
    .input('id', sql.BigInt, data.transactionTypeId)
    .query('SELECT TOP (1) Id FROM dbo.TranscationTypes WHERE Id = @id');
  if (!typeResult.recordset[0]) throw badRequest('transactionTypeId does not exist.');

  const targetResult = await pool
    .request()
    .input('id', sql.BigInt, data.assignedToAccountId)
    .query('SELECT TOP (1) Id, IsActive FROM dbo.Account WHERE Id = @id');
  const target = targetResult.recordset[0];
  if (!target) throw badRequest('assignedToAccountId does not exist.');
  if (!target.IsActive) throw badRequest('The selected account is inactive.');

  const insert = await pool
    .request()
    .input('transactionTypeId', sql.BigInt, data.transactionTypeId)
    .input('quantity', sql.Int, data.quantity)
    .input('assignedByAccountId', sql.BigInt, user.id)
    .input('assignedToAccountId', sql.BigInt, data.assignedToAccountId)
    .input('statusId', sql.Int, env.transactionPendingStatusId)
    .input('startDate', sql.NVarChar(10), data.startDate)
    .input('endDate', sql.NVarChar(10), data.endDate)
    .query(`
      INSERT INTO dbo.Tbl_transaction
        (TransactionTypeId, Quantity, CreatedAt, AssignedByAccountId, AssignedToAccountId, StatusId, StartDate, EndDate)
      OUTPUT inserted.Id
      VALUES
        (@transactionTypeId, @quantity, GETDATE(), @assignedByAccountId, @assignedToAccountId, @statusId, @startDate, @endDate)
    `);

  return getTransactionById(Number(insert.recordset[0].Id), user);
}

async function changeStatus(id, fromStatusId, toStatusId, notPendingMessage) {
  const pool = await getPool();
  const update = await pool
    .request()
    .input('id', sql.BigInt, id)
    .input('fromStatusId', sql.Int, fromStatusId)
    .input('toStatusId', sql.Int, toStatusId)
    .query('UPDATE dbo.Tbl_transaction SET StatusId = @toStatusId WHERE Id = @id AND StatusId = @fromStatusId');

  if (update.rowsAffected[0] === 0) {
    const exists = await pool
      .request()
      .input('id', sql.BigInt, id)
      .query('SELECT TOP (1) Id, StatusId FROM dbo.Tbl_transaction WHERE Id = @id');
    const row = exists.recordset[0];
    if (!row) throw notFound('Transaction not found.');
    throw conflict(`${notPendingMessage} Current status: ${statusLabel(row.StatusId)}.`);
  }
  return getTransactionById(id);
}

export async function approveTransaction(id) {
  return changeStatus(id, env.transactionPendingStatusId, env.transactionApprovedStatusId, 'Only pending transactions can be approved.');
}

export async function rejectTransaction(id) {
  return changeStatus(id, env.transactionPendingStatusId, env.transactionRejectedStatusId, 'Only pending transactions can be rejected.');
}

export async function cancelTransaction(id, user) {
  const existing = await getTransactionById(id, user);
  if (existing.statusId !== env.transactionPendingStatusId) {
    throw conflict(`Only pending transactions can be cancelled. Current status: ${existing.status}.`);
  }
  const pool = await getPool();
  const update = await pool
    .request()
    .input('id', sql.BigInt, id)
    .input('fromStatusId', sql.Int, env.transactionPendingStatusId)
    .input('toStatusId', sql.Int, env.transactionCancelledStatusId)
    .query('UPDATE dbo.Tbl_transaction SET StatusId = @toStatusId WHERE Id = @id AND StatusId = @fromStatusId');
  if (update.rowsAffected[0] === 0) {
    throw conflict('This transaction is no longer pending.');
  }
  return getTransactionById(id, user);
}
