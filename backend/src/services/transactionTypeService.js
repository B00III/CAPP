import { getPool, sql } from '../config/db.js';
import { conflict, notFound } from '../utils/httpError.js';
import { optionalString, parseIntRange, requireString } from '../utils/validation.js';
import { toNumberOrNull } from './profileService.js';

function mapType(row) {
  return {
    id: Number(row.Id),
    businessEntityId: toNumberOrNull(row.BusinessEntityId),
    name: row.Name,
    description: row.Description ?? null,
    unit: row.Unit ?? null,
    sign: toNumberOrNull(row.Sign),
    stock: toNumberOrNull(row.Stock),
    orderNo: toNumberOrNull(row.OrderNo),
  };
}

function validateTypePayload(body) {
  const name = requireString(body?.name, 'name', { min: 1, max: 150 });
  const description = optionalString(body?.description, 'description', { max: 500 });
  const unit = optionalString(body?.unit, 'unit', { max: 50 });
  const businessEntityId = parseIntRange(body?.businessEntityId, 'businessEntityId', {
    optional: true,
    fallback: null,
    min: -2147483648,
    max: 2147483647,
  });
  const sign = parseIntRange(body?.sign, 'sign', {
    optional: true,
    fallback: null,
    min: -2147483648,
    max: 2147483647,
  });
  const stock = parseIntRange(body?.stock, 'stock', {
    optional: true,
    fallback: null,
    min: -2147483648,
    max: 2147483647,
  });
  const orderNo = parseIntRange(body?.orderNo, 'orderNo', {
    optional: true,
    fallback: null,
    min: -2147483648,
    max: 2147483647,
  });
  return { name, description, unit, businessEntityId, sign, stock, orderNo };
}

export async function listTransactionTypes() {
  const pool = await getPool();
  const result = await pool.query(`
    SELECT Id, BusinessEntityId, Name, Description, Unit, Sign, Stock, OrderNo
    FROM dbo.TranscationTypes
    ORDER BY ISNULL(OrderNo, 2147483647), Name, Id
  `);
  return result.recordset.map(mapType);
}

export async function getTransactionTypeById(id) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('id', sql.BigInt, id)
    .query(`
      SELECT Id, BusinessEntityId, Name, Description, Unit, Sign, Stock, OrderNo
      FROM dbo.TranscationTypes
      WHERE Id = @id
    `);
  if (!result.recordset[0]) throw notFound('Transaction type not found.');
  return mapType(result.recordset[0]);
}

export async function createTransactionType(body) {
  const data = validateTypePayload(body);
  const pool = await getPool();
  const dup = await pool
    .request()
    .input('name', sql.NVarChar(150), data.name)
    .query('SELECT TOP (1) Id FROM dbo.TranscationTypes WHERE LOWER(Name) = LOWER(@name)');
  if (dup.recordset[0]) throw conflict('A transaction type with this name already exists.');

  const result = await pool
    .request()
    .input('businessEntityId', sql.Int, data.businessEntityId)
    .input('name', sql.NVarChar(150), data.name)
    .input('description', sql.NVarChar(500), data.description)
    .input('unit', sql.NVarChar(50), data.unit)
    .input('sign', sql.Int, data.sign)
    .input('stock', sql.Int, data.stock)
    .input('orderNo', sql.Int, data.orderNo)
    .query(`
      INSERT INTO dbo.TranscationTypes (BusinessEntityId, Name, Description, Unit, Sign, Stock, OrderNo)
      OUTPUT inserted.Id
      VALUES (@businessEntityId, @name, @description, @unit, @sign, @stock, @orderNo)
    `);
  return getTransactionTypeById(Number(result.recordset[0].Id));
}

export async function updateTransactionType(id, body) {
  const existing = await getTransactionTypeById(id);
  const data = validateTypePayload({
    name: body?.name ?? existing.name,
    description: body?.description !== undefined ? body.description : existing.description,
    unit: body?.unit !== undefined ? body.unit : existing.unit,
    businessEntityId: body?.businessEntityId !== undefined ? body.businessEntityId : existing.businessEntityId,
    sign: body?.sign !== undefined ? body.sign : existing.sign,
    stock: body?.stock !== undefined ? body.stock : existing.stock,
    orderNo: body?.orderNo !== undefined ? body.orderNo : existing.orderNo,
  });

  const pool = await getPool();
  const dup = await pool
    .request()
    .input('id', sql.BigInt, id)
    .input('name', sql.NVarChar(150), data.name)
    .query('SELECT TOP (1) Id FROM dbo.TranscationTypes WHERE LOWER(Name) = LOWER(@name) AND Id <> @id');
  if (dup.recordset[0]) throw conflict('A transaction type with this name already exists.');

  await pool
    .request()
    .input('id', sql.BigInt, id)
    .input('businessEntityId', sql.Int, data.businessEntityId)
    .input('name', sql.NVarChar(150), data.name)
    .input('description', sql.NVarChar(500), data.description)
    .input('unit', sql.NVarChar(50), data.unit)
    .input('sign', sql.Int, data.sign)
    .input('stock', sql.Int, data.stock)
    .input('orderNo', sql.Int, data.orderNo)
    .query(`
      UPDATE dbo.TranscationTypes SET
        BusinessEntityId = @businessEntityId,
        Name = @name,
        Description = @description,
        Unit = @unit,
        Sign = @sign,
        Stock = @stock,
        OrderNo = @orderNo
      WHERE Id = @id
    `);
  return getTransactionTypeById(id);
}

export async function deleteTransactionType(id) {
  await getTransactionTypeById(id);
  const pool = await getPool();
  const used = await pool
    .request()
    .input('id', sql.BigInt, id)
    .query('SELECT TOP (1) Id FROM dbo.Tbl_transaction WHERE TransactionTypeId = @id');
  if (used.recordset[0]) {
    throw conflict('This transaction type is used by existing transactions and cannot be deleted.');
  }
  await pool.request().input('id', sql.BigInt, id).query('DELETE FROM dbo.TranscationTypes WHERE Id = @id');
  return { id, deleted: true };
}
