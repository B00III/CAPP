/**
 * Seeds demo data for local development and tests.
 * Demo accounts (password for all: Password@123):
 *   hr@sewedy.local          - HR       / EmployeeAttendance
 *   board@sewedy.local       - Board    / General
 *   teacher@sewedy.local     - Teacher  / General
 *   engineer@sewedy.local    - Engineer / General
 *   engineer2@sewedy.local   - Engineer / General
 *   inactive@sewedy.local    - Teacher  / General (inactive account)
 *
 * Safe to run again: only demo rows (by email / name / finger id) are replaced.
 */
import bcrypt from 'bcryptjs';
import { getPool, closePool, sql } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { addDays, dayOfWeek, localDateStr } from '../src/utils/dates.js';

const DEMO_PASSWORD = 'Password@123';

const ROLES = [
  { roleName: 'HR', businessEntity: 'EmployeeAttendance', orderNo: 1 },
  { roleName: 'Board', businessEntity: 'General', orderNo: 2 },
  { roleName: 'Teacher', businessEntity: 'General', orderNo: 3 },
  { roleName: 'Engineer', businessEntity: 'General', orderNo: 4 },
];

const SHIFTS = [
  {
    shiftName: 'Main Morning Shift',
    startTime: '08:00:00',
    endTime: '16:00:00',
    gracePeriodMinutes: 15,
    breakMinutes: 30,
    minWorkingMinutes: 420,
    isOvertimeAllowed: true,
    isFlexible: false,
  },
  {
    shiftName: 'Morning Shift',
    startTime: '09:00:00',
    endTime: '17:00:00',
    gracePeriodMinutes: 15,
    breakMinutes: 30,
    minWorkingMinutes: 420,
    isOvertimeAllowed: true,
    isFlexible: false,
  },
  {
    shiftName: 'Flexible Day Shift',
    startTime: '09:00:00',
    endTime: '17:00:00',
    gracePeriodMinutes: 30,
    breakMinutes: 30,
    minWorkingMinutes: 420,
    isOvertimeAllowed: true,
    isFlexible: true,
  },
  {
    shiftName: 'Evening Shift',
    startTime: '16:00:00',
    endTime: '00:00:00',
    gracePeriodMinutes: 15,
    breakMinutes: 30,
    minWorkingMinutes: 420,
    isOvertimeAllowed: true,
    isFlexible: false,
  },
];

const TRANSACTION_TYPES = [
  { name: 'Annual Leave', description: 'Annual leave request', unit: 'Day', sign: -1, stock: 21, orderNo: 1 },
  { name: 'Casual Leave', description: 'Casual leave request', unit: 'Day', sign: -1, stock: 7, orderNo: 2 },
  { name: 'Sick Leave', description: 'Sick leave request', unit: 'Day', sign: -1, stock: 14, orderNo: 3 },
  { name: 'HalfDay', description: 'Half day leave', unit: 'Day', sign: -1, stock: 0, orderNo: 4 },
  { name: 'QuarterDay', description: 'Quarter day leave', unit: 'Day', sign: -1, stock: 0, orderNo: 5 },
  { name: 'AdditionalRegularLeave', description: 'Additional regular leave balance', unit: 'Day', sign: 1, stock: 0, orderNo: 6 },
  { name: 'AdditionalCasualLeave', description: 'Additional casual leave balance', unit: 'Day', sign: 1, stock: 0, orderNo: 7 },
  { name: 'Late', description: 'Late arrival correction', unit: 'Minutes', sign: 0, stock: 0, orderNo: 8 },
  { name: 'EarlyLeave', description: 'Early leave correction', unit: 'Minutes', sign: 0, stock: 0, orderNo: 9 },
  { name: 'Overtime', description: 'Overtime request', unit: 'Minutes', sign: 1, stock: 0, orderNo: 10 },
  { name: 'Absent', description: 'Absence record', unit: 'Day', sign: -1, stock: 0, orderNo: 11 },
];

const USERS = [
  {
    email: 'hr@sewedy.local',
    fullNameEn: 'Hana Reda',
    fullNameAr: 'هناء رضا',
    nationalId: 'NID-HR-001',
    phone: '01000000001',
    roleName: 'HR',
    businessEntityName: 'EmployeeAttendance',
    isActive: true,
    finger: 'FP1001',
    departmentStatusId: 10,
    shiftName: 'Main Morning Shift',
    dateOfEmployment: '2022-09-01',
  },
  {
    email: 'board@sewedy.local',
    fullNameEn: 'Omar Hassan',
    fullNameAr: 'عمر حسن',
    nationalId: 'NID-BRD-002',
    phone: '01000000002',
    roleName: 'Board',
    businessEntityName: 'General',
    isActive: true,
    finger: 'FP1002',
    departmentStatusId: 20,
    shiftName: 'Main Morning Shift',
    dateOfEmployment: '2022-09-01',
  },
  {
    email: 'teacher@sewedy.local',
    fullNameEn: 'Tarek Ali',
    fullNameAr: 'طارق علي',
    nationalId: 'NID-TCH-003',
    phone: '01000000003',
    roleName: 'Teacher',
    businessEntityName: 'General',
    isActive: true,
    finger: 'FP1003',
    departmentStatusId: 30,
    shiftName: 'Morning Shift',
    dateOfEmployment: '2023-09-01',
  },
  {
    email: 'engineer@sewedy.local',
    fullNameEn: 'Eman Adel',
    fullNameAr: 'إيمان عادل',
    nationalId: 'NID-ENG-004',
    phone: '01000000004',
    roleName: 'Engineer',
    businessEntityName: 'General',
    isActive: true,
    finger: 'FP1004',
    departmentStatusId: 40,
    shiftName: 'Main Morning Shift',
    dateOfEmployment: '2023-01-15',
  },
  {
    email: 'engineer2@sewedy.local',
    fullNameEn: 'Karim Sami',
    fullNameAr: 'كريم سامي',
    nationalId: 'NID-ENG-005',
    phone: '01000000005',
    roleName: 'Engineer',
    businessEntityName: 'General',
    isActive: true,
    finger: 'FP1005',
    departmentStatusId: 40,
    shiftName: 'Flexible Day Shift',
    dateOfEmployment: '2023-03-01',
  },
  {
    email: 'inactive@sewedy.local',
    fullNameEn: 'Sara Inactive',
    fullNameAr: 'سارة غير نشطة',
    nationalId: 'NID-TCH-006',
    phone: '01000000006',
    roleName: 'Teacher',
    businessEntityName: 'General',
    isActive: false,
    finger: 'FP1006',
    departmentStatusId: 30,
    shiftName: 'Morning Shift',
    dateOfEmployment: '2023-09-01',
  },
];

function recentWorkingDays(today, count) {
  const days = [];
  let cursor = today;
  let guard = 0;
  const working = new Set(env.workingDays);
  while (days.length < count && guard < 60) {
    if (working.has(dayOfWeek(cursor))) days.push(cursor);
    cursor = addDays(cursor, -1);
    guard += 1;
  }
  return days; // newest first
}

async function upsertRole(pool, role) {
  const existing = await pool
    .request()
    .input('roleName', sql.NVarChar(100), role.roleName)
    .input('businessEntity', sql.NVarChar(100), role.businessEntity)
    .query('SELECT TOP (1) Id FROM dbo.Roles WHERE RoleName = @roleName AND ISNULL(BusinessEntity, \'\') = @businessEntity');
  if (existing.recordset[0]) {
    const id = Number(existing.recordset[0].Id);
    await pool.request().input('id', sql.BigInt, id).input('orderNo', sql.Int, role.orderNo).query('UPDATE dbo.Roles SET OrderNo = @orderNo WHERE Id = @id');
    return id;
  }
  const inserted = await pool
    .request()
    .input('roleName', sql.NVarChar(100), role.roleName)
    .input('businessEntity', sql.NVarChar(100), role.businessEntity)
    .input('orderNo', sql.Int, role.orderNo)
    .query('INSERT INTO dbo.Roles (RoleName, OrderNo, BusinessEntity) OUTPUT inserted.Id VALUES (@roleName, @orderNo, @businessEntity)');
  // Also update any other row with the same RoleName to keep the role unique for the demo.
  return Number(inserted.recordset[0].Id);
}

async function upsertShift(pool, shift) {
  const existing = await pool
    .request()
    .input('shiftName', sql.NVarChar(150), shift.shiftName)
    .query('SELECT TOP (1) Id FROM dbo.Shifts WHERE ShiftName = @shiftName');
  if (existing.recordset[0]) {
    const id = Number(existing.recordset[0].Id);
    await pool
      .request()
      .input('id', sql.BigInt, id)
      .input('startTime', sql.VarChar(8), shift.startTime)
      .input('endTime', sql.VarChar(8), shift.endTime)
      .input('grace', sql.Int, shift.gracePeriodMinutes)
      .input('brk', sql.Int, shift.breakMinutes)
      .input('minWork', sql.Int, shift.minWorkingMinutes)
      .input('ot', sql.Bit, shift.isOvertimeAllowed ? 1 : 0)
      .input('flex', sql.Bit, shift.isFlexible ? 1 : 0)
      .input('status', sql.Int, env.activeStatusId)
      .query(`
        UPDATE dbo.Shifts SET StartTime = @startTime, EndTime = @endTime, GracePeriodMinutes = @grace,
          BreakMinutes = @brk, MinWorkingMinutes = @minWork, IsOvertimeAllowed = @ot, IsFlexible = @flex, StatusId = @status
        WHERE Id = @id
      `);
    return id;
  }
  const inserted = await pool
    .request()
    .input('shiftName', sql.NVarChar(150), shift.shiftName)
    .input('startTime', sql.VarChar(8), shift.startTime)
    .input('endTime', sql.VarChar(8), shift.endTime)
    .input('grace', sql.Int, shift.gracePeriodMinutes)
    .input('brk', sql.Int, shift.breakMinutes)
    .input('minWork', sql.Int, shift.minWorkingMinutes)
    .input('ot', sql.Bit, shift.isOvertimeAllowed ? 1 : 0)
    .input('flex', sql.Bit, shift.isFlexible ? 1 : 0)
    .input('status', sql.Int, env.activeStatusId)
    .query(`
      INSERT INTO dbo.Shifts (ShiftName, StartTime, EndTime, GracePeriodMinutes, BreakMinutes, MinWorkingMinutes, IsOvertimeAllowed, IsFlexible, StatusId)
      OUTPUT inserted.Id
      VALUES (@shiftName, @startTime, @endTime, @grace, @brk, @minWork, @ot, @flex, @status)
    `);
  return Number(inserted.recordset[0].Id);
}

async function upsertTransactionType(pool, type) {
  const existing = await pool
    .request()
    .input('name', sql.NVarChar(150), type.name)
    .query('SELECT TOP (1) Id FROM dbo.TranscationTypes WHERE Name = @name');
  if (existing.recordset[0]) {
    const id = Number(existing.recordset[0].Id);
    await pool
      .request()
      .input('id', sql.BigInt, id)
      .input('description', sql.NVarChar(500), type.description)
      .input('unit', sql.NVarChar(50), type.unit)
      .input('sign', sql.Int, type.sign)
      .input('stock', sql.Int, type.stock)
      .input('orderNo', sql.Int, type.orderNo)
      .query('UPDATE dbo.TranscationTypes SET Description=@description, Unit=@unit, Sign=@sign, Stock=@stock, OrderNo=@orderNo WHERE Id=@id');
    return id;
  }
  const inserted = await pool
    .request()
    .input('name', sql.NVarChar(150), type.name)
    .input('description', sql.NVarChar(500), type.description)
    .input('unit', sql.NVarChar(50), type.unit)
    .input('sign', sql.Int, type.sign)
    .input('stock', sql.Int, type.stock)
    .input('orderNo', sql.Int, type.orderNo)
    .query(`
      INSERT INTO dbo.TranscationTypes (BusinessEntityId, Name, Description, Unit, Sign, Stock, OrderNo)
      OUTPUT inserted.Id
      VALUES (NULL, @name, @description, @unit, @sign, @stock, @orderNo)
    `);
  return Number(inserted.recordset[0].Id);
}

function buildDemoLogs(today) {
  const logs = [];
  const shiftStartByUser = {
    'FP1001': '07:52:00',
    'FP1002': '07:50:00',
    'FP1003': '08:58:00',
    'FP1004': '07:55:00',
    'FP1005': '08:57:00',
  };
  const shiftEndByUser = {
    'FP1001': '16:06:00',
    'FP1002': '16:10:00',
    'FP1003': '17:02:00',
    'FP1004': '16:05:00',
    'FP1005': '17:03:00',
  };
  const workingDays = recentWorkingDays(today, 12); // newest first
  const pastDays = workingDays.filter((d) => d < today);
  const todayIsWorking = workingDays[0] === today;

  const add = (finger, date, time, eventType) => {
    logs.push({
      finger,
      logTime: `${date} ${time}`,
      eventType,
      deviceInfo: 'Biometric Gate 1',
    });
  };

  // Past working days (only logs for working days)
  pastDays.forEach((date, index) => {
    const addDay = (finger, inTime, outTime) => {
      if (inTime) add(finger, date, inTime, 'IN');
      if (outTime) add(finger, date, outTime, 'OUT');
    };

    addDay('FP1001', shiftStartByUser.FP1001, shiftEndByUser.FP1001);

    // Board: no logs on index 2 (2 working days ago) because of approved Annual Leave.
    if (index !== 2) {
      addDay('FP1002', shiftStartByUser.FP1002, shiftEndByUser.FP1002);
    }

    // Teacher: late on index 3, otherwise normal.
    if (index === 3) addDay('FP1003', '09:20:00', '17:05:00');
    else addDay('FP1003', shiftStartByUser.FP1003, shiftEndByUser.FP1003);

    // Engineer: late on index 1, overtime on index 4, otherwise normal.
    if (index === 1) addDay('FP1004', '08:22:00', '16:05:00');
    else if (index === 4) addDay('FP1004', '07:55:00', '17:30:00');
    else addDay('FP1004', shiftStartByUser.FP1004, shiftEndByUser.FP1004);

    addDay('FP1005', shiftStartByUser.FP1005, shiftEndByUser.FP1005);
  });

  // Today's logs (only if today is a working day).
  if (todayIsWorking) {
    add('FP1001', today, '07:55:00', 'IN');
    add('FP1001', today, '16:05:00', 'OUT');
    add('FP1002', today, '07:50:00', 'IN'); // still checked in
    // Teacher (FP1003): no logs today -> Not Checked In
    add('FP1004', today, '08:00:00', 'IN'); // still checked in, on time
    add('FP1005', today, '08:58:00', 'IN');
    add('FP1005', today, '17:02:00', 'OUT');
  }

  return { logs, pastDays, todayIsWorking };
}

async function main() {
  const pool = await getPool();
  const today = localDateStr();

  const roleIds = {};
  for (const role of ROLES) {
    roleIds[role.roleName] = await upsertRole(pool, role);
  }

  const shiftIds = {};
  for (const shift of SHIFTS) {
    shiftIds[shift.shiftName] = await upsertShift(pool, shift);
  }

  const typeIds = {};
  for (const type of TRANSACTION_TYPES) {
    typeIds[type.name] = await upsertTransactionType(pool, type);
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const accountIds = {};
  for (const user of USERS) {
    const existing = await pool
      .request()
      .input('email', sql.NVarChar(150), user.email)
      .query('SELECT TOP (1) Id FROM dbo.Account WHERE LOWER(LTRIM(RTRIM(Email))) = @email');
    if (existing.recordset[0]) {
      const id = Number(existing.recordset[0].Id);
      accountIds[user.email] = id;
      await pool
        .request()
        .input('id', sql.BigInt, id)
        .input('passwordHash', sql.NVarChar(255), passwordHash)
        .input('nationalId', sql.NVarChar(50), user.nationalId)
        .input('email', sql.NVarChar(150), user.email)
        .input('phone', sql.NVarChar(50), user.phone)
        .input('roleId', sql.BigInt, roleIds[user.roleName])
        .input('fullNameEn', sql.NVarChar(200), user.fullNameEn)
        .input('fullNameAr', sql.NVarChar(200), user.fullNameAr)
        .input('isActive', sql.Bit, user.isActive ? 1 : 0)
        .input('statusId', sql.Int, user.isActive ? env.activeStatusId : env.inactiveStatusId)
        .query(`
          UPDATE dbo.Account SET
            PasswordHash=@passwordHash, NationalId=@nationalId, Email=@email, Phone=@phone,
            RoleId=@roleId, FullNameEN=@fullNameEn, FullNameAR=@fullNameAr, IsActive=@isActive, StatusId=@statusId
          WHERE Id=@id
        `);
    } else {
      const inserted = await pool
        .request()
        .input('passwordHash', sql.NVarChar(255), passwordHash)
        .input('nationalId', sql.NVarChar(50), user.nationalId)
        .input('email', sql.NVarChar(150), user.email)
        .input('phone', sql.NVarChar(50), user.phone)
        .input('roleId', sql.BigInt, roleIds[user.roleName])
        .input('fullNameEn', sql.NVarChar(200), user.fullNameEn)
        .input('fullNameAr', sql.NVarChar(200), user.fullNameAr)
        .input('isActive', sql.Bit, user.isActive ? 1 : 0)
        .input('statusId', sql.Int, user.isActive ? env.activeStatusId : env.inactiveStatusId)
        .query(`
          INSERT INTO dbo.Account
            (NationalId, PasswordHash, Email, Phone, RoleId, FullNameEN, FullNameAR, Created_at, IsActive, StatusId)
          OUTPUT inserted.Id
          VALUES (@nationalId, @passwordHash, @email, @phone, @roleId, @fullNameEn, @fullNameAr, GETDATE(), @isActive, @statusId)
        `);
      accountIds[user.email] = Number(inserted.recordset[0].Id);
    }
  }

  const demoIds = Object.values(accountIds);
  const idList = demoIds.join(',');

  // Roles mapping
  for (const user of USERS) {
    const accountId = accountIds[user.email];
    await pool
      .request()
      .input('accountId', sql.BigInt, accountId)
      .query('DELETE FROM dbo.AccountRoles WHERE AccountID = @accountId');
    await pool
      .request()
      .input('roleId', sql.BigInt, roleIds[user.roleName])
      .input('accountId', sql.BigInt, accountId)
      .input('businessEntityName', sql.NVarChar(100), user.businessEntityName)
      .query('INSERT INTO dbo.AccountRoles (RoleID, AccountID, BusinessEntityName) VALUES (@roleId, @accountId, @businessEntityName)');
  }

  // Staff extensions
  await pool.request().query(`DELETE FROM dbo.StaffExtension WHERE AccountId IN (${idList})`);
  for (const user of USERS) {
    await pool
      .request()
      .input('dateOfEmployment', sql.NVarChar(10), user.dateOfEmployment)
      .input('accountId', sql.BigInt, accountIds[user.email])
      .input('finger', sql.NVarChar(100), user.finger)
      .input('departmentStatusId', sql.Int, user.departmentStatusId)
      .input('statusId', sql.Int, user.isActive ? env.activeStatusId : env.inactiveStatusId)
      .input('macAddress', sql.NVarChar(50), `00:1A:2B:3C:4D:${user.finger.slice(-2)}`)
      .input('hostName', sql.NVarChar(100), `WS-${user.finger}`)
      .input('shiftId', sql.BigInt, shiftIds[user.shiftName])
      .query(`
        INSERT INTO dbo.StaffExtension
          (DateofEmployment, AccountId, FingerPrintUserID, Department_StatusId, StatusId, MACAddress, HostName, ShiftId)
        VALUES (@dateOfEmployment, @accountId, @finger, @departmentStatusId, @statusId, @macAddress, @hostName, @shiftId)
      `);
  }

  // Fingerprint logs
  const fingers = USERS.map((u) => u.finger);
  for (const finger of fingers) {
    await pool.request().input('finger', sql.NVarChar(100), finger).query('DELETE FROM dbo.FingerprintLogs WHERE FingerPrintUserID = @finger');
  }
  const { logs, pastDays, todayIsWorking } = buildDemoLogs(today);
  for (const log of logs) {
    await pool
      .request()
      .input('finger', sql.NVarChar(100), log.finger)
      .input('logTime', sql.NVarChar(19), log.logTime)
      .input('eventType', sql.NVarChar(50), log.eventType)
      .input('deviceInfo', sql.NVarChar(150), log.deviceInfo)
      .input('statusId', sql.Int, env.activeStatusId)
      .query(`
        INSERT INTO dbo.FingerprintLogs (FingerPrintUserID, LogTime, EventType, DeviceInfo, StatusId)
        VALUES (@finger, CONVERT(datetime2, @logTime), @eventType, @deviceInfo, @statusId)
      `);
  }

  // Transactions
  await pool.request().query(`DELETE FROM dbo.Tbl_transaction WHERE AssignedToAccountId IN (${idList}) OR AssignedByAccountId IN (${idList})`);

  const leaveDay = pastDays[2] || addDays(today, -1); // 2 working days ago (Board has no logs)
  const lateDay = pastDays[1] || addDays(today, -1); // Engineer late day
  const futureStart = addDays(today, 7);
  const futureEnd = addDays(today, 8);

  const insertTransaction = async ({ type, quantity, by, to, statusId, startDate, endDate }) => {
    const res = await pool
      .request()
      .input('typeId', sql.BigInt, typeIds[type])
      .input('quantity', sql.Int, quantity)
      .input('by', sql.BigInt, accountIds[by])
      .input('to', sql.BigInt, accountIds[to])
      .input('statusId', sql.Int, statusId)
      .input('startDate', sql.NVarChar(10), startDate)
      .input('endDate', sql.NVarChar(10), endDate)
      .query(`
        INSERT INTO dbo.Tbl_transaction
          (TransactionTypeId, Quantity, CreatedAt, AssignedByAccountId, AssignedToAccountId, StatusId, StartDate, EndDate)
        OUTPUT inserted.Id
        VALUES (@typeId, @quantity, GETDATE(), @by, @to, @statusId, @startDate, @endDate)
      `);
    return Number(res.recordset[0].Id);
  };

  await insertTransaction({
    type: 'Annual Leave',
    quantity: 1,
    by: 'hr@sewedy.local',
    to: 'board@sewedy.local',
    statusId: env.transactionApprovedStatusId,
    startDate: leaveDay,
    endDate: leaveDay,
  });
  await insertTransaction({
    type: 'Late',
    quantity: 1,
    by: 'hr@sewedy.local',
    to: 'engineer@sewedy.local',
    statusId: env.transactionApprovedStatusId,
    startDate: lateDay,
    endDate: lateDay,
  });
  await insertTransaction({
    type: 'Annual Leave',
    quantity: 2,
    by: 'teacher@sewedy.local',
    to: 'teacher@sewedy.local',
    statusId: env.transactionPendingStatusId,
    startDate: futureStart,
    endDate: futureEnd,
  });
  await insertTransaction({
    type: 'Casual Leave',
    quantity: 1,
    by: 'engineer@sewedy.local',
    to: 'engineer@sewedy.local',
    statusId: env.transactionPendingStatusId,
    startDate: addDays(today, 10),
    endDate: addDays(today, 10),
  });
  await insertTransaction({
    type: 'Sick Leave',
    quantity: 1,
    by: 'engineer2@sewedy.local',
    to: 'engineer2@sewedy.local',
    statusId: env.transactionRejectedStatusId,
    startDate: addDays(today, -5),
    endDate: addDays(today, -5),
  });

  console.log('Demo data seeded successfully.');
  console.log(`Today: ${today} (${todayIsWorking ? 'working day' : 'weekend'})`);
  console.log('Demo accounts (password: Password@123):');
  for (const user of USERS) {
    console.log(`  ${user.email.padEnd(24)} ${user.roleName.padEnd(9)} ${user.businessEntityName}${user.isActive ? '' : ' (inactive)'}`);
  }
  console.log(`Logs inserted: ${logs.length}`);
}

main()
  .catch((error) => {
    console.error('seed-demo failed:', error?.message || error?.code || JSON.stringify(error));
    if (error?.stack) console.error(error.stack);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
