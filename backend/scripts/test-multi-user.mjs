/**
 * End-to-end multi-user integration test.
 * Requires the API server to be running and the demo data seeded.
 *
 * Usage:
 *   1) npm start            (terminal 1)
 *   2) npm run test:multi-user   (terminal 2)
 *
 * Set API_BASE_URL if the server is not on http://127.0.0.1:4000/api
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = (process.env.API_BASE_URL || 'http://127.0.0.1:4000/api').replace(/\/$/, '');
const PASSWORD = 'Password@123';
const WORKING_DAYS = new Set([1, 2, 3, 4, 5]);

const results = [];
let passed = 0;
let failed = 0;

function pad2(n) {
  return String(n).padStart(2, '0');
}
function localDateStr(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function dateFromStr(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}
function addDays(s, n) {
  const d = dateFromStr(s);
  d.setDate(d.getDate() + n);
  return localDateStr(d);
}
function dayOfWeek(s) {
  return dateFromStr(s).getDay();
}
function recentWorkingDays(today, count) {
  const days = [];
  let cursor = today;
  let guard = 0;
  while (days.length < count && guard < 90) {
    if (WORKING_DAYS.has(dayOfWeek(cursor))) days.push(cursor);
    cursor = addDays(cursor, -1);
    guard += 1;
  }
  return days;
}

async function api(method, route, { token, body, headers = {}, rawBody } = {}) {
  const h = { Accept: 'application/json', ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  let payload;
  if (rawBody !== undefined) {
    h['Content-Type'] = 'application/json';
    payload = rawBody;
  } else if (body !== undefined) {
    h['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${BASE}${route}`, { method, headers: h, body: payload });
  let data = null;
  const text = await res.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data, headers: res.headers };
}

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    results.push({ ok: true, name });
    console.log(`PASS  ${name}`);
  } catch (error) {
    failed += 1;
    results.push({ ok: false, name, error });
    console.log(`FAIL  ${name}`);
    console.log(`      ${error?.message || error}`);
  }
}

function section(title) {
  console.log(`\n=== ${title} ===`);
}

async function run() {
  const today = localDateStr();
  const workingDays = recentWorkingDays(today, 12);
  const pastDays = workingDays.filter((d) => d < today);
  const todayIsWorking = WORKING_DAYS.has(dayOfWeek(today));
  // Seed assumptions (see scripts/seed-demo.mjs):
  const leaveDay = pastDays[2] || addDays(today, -1);
  const lateDayEngineer = pastDays[1] || addDays(today, -1);
  const lateDayTeacher = pastDays[3] || addDays(today, -1);
  const overtimeDayEngineer = pastDays[4] || addDays(today, -1);

  // -----------------------------------------------------------------------
  section('Health & authentication');
  let hrToken;
  let tokens = {};
  let users = {};
  let accountIds = {};
  let rolesCatalog = [];
  let annualLeaveTypeId;
  let types = [];

  await test('GET /health returns ok', async () => {
    const r = await api('GET', '/health');
    assert.equal(r.status, 200);
    assert.equal(r.data.success, true);
    assert.equal(r.data.status, 'ok');
  });

  for (const [key, email, expectedRole, expectedHR] of [
    ['hr', 'hr@sewedy.local', 'HR', true],
    ['board', 'board@sewedy.local', 'Board', false],
    ['teacher', 'teacher@sewedy.local', 'Teacher', false],
    ['engineer', 'engineer@sewedy.local', 'Engineer', false],
    ['engineer2', 'engineer2@sewedy.local', 'Engineer', false],
  ]) {
    await test(`Login as ${key} (${email})`, async () => {
      const r = await api('POST', '/auth/login', { body: { email, password: PASSWORD } });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      assert.equal(r.data.success, true);
      assert.ok(r.data.token);
      assert.equal(r.data.user.email, email);
      assert.equal(r.data.user.role, expectedRole);
      assert.equal(r.data.user.isHR, expectedHR);
      assert.ok(r.data.user.staff, 'staff info should exist');
      tokens[key] = r.data.token;
      users[key] = r.data.user;
      accountIds[key] = r.data.user.id;
    });
  }
  hrToken = tokens.hr;

  await test('Login is case-insensitive on email', async () => {
    const r = await api('POST', '/auth/login', { body: { email: 'HR@SEWEDY.LOCAL', password: PASSWORD } });
    assert.equal(r.status, 200);
    assert.equal(r.data.user.email, 'hr@sewedy.local');
  });

  await test('Wrong password returns 401', async () => {
    const r = await api('POST', '/auth/login', { body: { email: 'hr@sewedy.local', password: 'wrong' } });
    assert.equal(r.status, 401);
    assert.equal(r.data.success, false);
  });

  await test('SQL injection in login email returns 401', async () => {
    const r = await api('POST', '/auth/login', { body: { email: "' OR 1=1 --", password: 'x' } });
    assert.equal(r.status, 401);
  });

  await test('Inactive account cannot login', async () => {
    const r = await api('POST', '/auth/login', { body: { email: 'inactive@sewedy.local', password: PASSWORD } });
    assert.ok([401, 403].includes(r.status), `got ${r.status}`);
  });

  await test('Missing credentials returns 400', async () => {
    const r = await api('POST', '/auth/login', { body: { email: 'hr@sewedy.local' } });
    assert.equal(r.status, 400);
  });

  await test('GET /auth/me without token returns 401', async () => {
    const r = await api('GET', '/auth/me');
    assert.equal(r.status, 401);
  });

  await test('GET /auth/me with invalid token returns 401', async () => {
    const r = await api('GET', '/auth/me', { token: 'not-a-valid-token' });
    assert.equal(r.status, 401);
  });

  await test('GET /auth/me works for each user and returns matching roles', async () => {
    for (const key of ['hr', 'board', 'teacher', 'engineer', 'engineer2']) {
      const r = await api('GET', '/auth/me', { token: tokens[key] });
      assert.equal(r.status, 200);
      assert.equal(r.data.user.id, accountIds[key]);
      assert.equal(r.data.user.email, users[key].email);
      assert.equal(r.data.user.isHR, key === 'hr');
    }
  });

  await test('Shift times are returned exactly (no timezone shift)', async () => {
    const r = await api('GET', '/shifts', { token: tokens.engineer });
    assert.equal(r.status, 200);
    const main = r.data.shifts.find((s) => s.shiftName === 'Main Morning Shift');
    assert.ok(main);
    assert.equal(main.startTime, '08:00:00');
    assert.equal(main.endTime, '16:00:00');
    const flexible = r.data.shifts.find((s) => s.shiftName === 'Flexible Day Shift');
    assert.ok(flexible);
    assert.equal(flexible.startTime, '09:00:00');
    assert.equal(flexible.endTime, '17:00:00');
    assert.equal(flexible.isFlexible, true);
  });

  // -----------------------------------------------------------------------
  section('Authorization (role separation)');
  await test('Employee gets 403 on HR-only endpoints', async () => {
    const calls = [
      ['GET', '/employees'],
      ['GET', '/employees/departments'],
      ['GET', '/employees/roles'],
      ['GET', '/attendance/records'],
      ['GET', '/fingerprint-logs'],
      ['GET', '/dashboard/hr'],
    ];
    for (const key of ['board', 'teacher', 'engineer', 'engineer2']) {
      for (const [method, route] of calls) {
        const r = await api(method, route, { token: tokens[key] });
        assert.equal(r.status, 403, `${key} ${method} ${route} => ${r.status}`);
      }
    }
  });

  await test('Employee gets 403 when reading another employee profile', async () => {
    const r = await api('GET', `/employees/${accountIds.hr}`, { token: tokens.engineer });
    assert.equal(r.status, 403);
  });

  await test('Employee can read own profile', async () => {
    const r = await api('GET', `/employees/${accountIds.engineer}`, { token: tokens.engineer });
    assert.equal(r.status, 200);
    assert.equal(r.data.employee.email, 'engineer@sewedy.local');
  });

  await test('HR can list employees (only active staff by default)', async () => {
    const r = await api('GET', '/employees?pageSize=200', { token: hrToken });
    assert.equal(r.status, 200);
    assert.equal(r.data.pagination.total, 5);
    assert.equal(r.data.employees.length, 5);
    const emails = r.data.employees.map((e) => e.email).sort();
    assert.deepEqual(emails, [
      'board@sewedy.local',
      'engineer2@sewedy.local',
      'engineer@sewedy.local',
      'hr@sewedy.local',
      'teacher@sewedy.local',
    ]);
    const eng = r.data.employees.find((e) => e.email === 'engineer@sewedy.local');
    assert.equal(eng.role, 'Engineer');
    assert.equal(eng.shift.shiftName, 'Main Morning Shift');
    assert.equal(eng.staff.fingerPrintUserId, 'FP1004');
  });

  await test('HR employee search and filters work', async () => {
    const bySearch = await api('GET', '/employees?search=Eman', { token: hrToken });
    assert.equal(bySearch.status, 200);
    assert.equal(bySearch.data.employees.length, 1);
    assert.equal(bySearch.data.employees[0].email, 'engineer@sewedy.local');

    const byRole = await api('GET', '/employees?roleName=Engineer', { token: hrToken });
    assert.equal(byRole.status, 200);
    assert.equal(byRole.data.pagination.total, 2);

    const byDept = await api('GET', '/employees?departmentStatusId=30', { token: hrToken });
    assert.equal(byDept.status, 200);
    assert.equal(byDept.data.pagination.total, 1);
    assert.equal(byDept.data.employees[0].email, 'teacher@sewedy.local');

    const inactive = await api('GET', '/employees?includeInactive=true', { token: hrToken });
    assert.equal(inactive.status, 200);
    assert.equal(inactive.data.pagination.total, 6);
  });

  await test('HR employee search is safe against SQL wildcard/injection input', async () => {
    const r = await api('GET', `/employees?search=${encodeURIComponent("' OR 1=1 --")}`, { token: hrToken });
    assert.equal(r.status, 200);
    assert.equal(r.data.pagination.total, 0);
    const wildcard = await api('GET', `/employees?search=${encodeURIComponent('%')}`, { token: hrToken });
    assert.equal(wildcard.status, 200);
    assert.equal(wildcard.data.pagination.total, 0);
  });

  await test('HR gets roles catalog containing the 4 attendance roles', async () => {
    const r = await api('GET', '/employees/roles', { token: hrToken });
    assert.equal(r.status, 200);
    rolesCatalog = r.data.roles;
    const names = rolesCatalog.map((x) => x.roleName);
    for (const n of ['HR', 'Board', 'Teacher', 'Engineer']) assert.ok(names.includes(n), `missing role ${n}`);
    assert.ok(rolesCatalog.length >= 4);
  });

  await test('HR gets departments summary', async () => {
    const r = await api('GET', '/employees/departments', { token: hrToken });
    assert.equal(r.status, 200);
    const deptIds = r.data.departments.map((d) => d.departmentStatusId);
    for (const id of [10, 20, 30, 40]) assert.ok(deptIds.includes(id));
  });

  await test('Invalid id parameter returns 400', async () => {
    const r = await api('GET', '/employees/not-a-number', { token: hrToken });
    assert.equal(r.status, 400);
  });

  await test('Unknown route returns 404 JSON', async () => {
    const r = await api('GET', '/does-not-exist');
    assert.equal(r.status, 404);
    assert.equal(r.data.success, false);
  });

  await test('Malformed JSON returns 400', async () => {
    const r = await api('POST', '/auth/login', { rawBody: '{"email": ' });
    assert.equal(r.status, 400);
  });

  // -----------------------------------------------------------------------
  section('Shifts CRUD');
  let createdShiftId;

  await test('Employee cannot create a shift', async () => {
    const r = await api('POST', '/shifts', {
      token: tokens.engineer,
      body: { shiftName: 'Nope', startTime: '08:00', endTime: '16:00' },
    });
    assert.equal(r.status, 403);
  });

  await test('HR shift validation rejects bad payloads', async () => {
    const bad1 = await api('POST', '/shifts', { token: hrToken, body: { shiftName: '', startTime: '08:00', endTime: '16:00' } });
    assert.equal(bad1.status, 400);
    const bad2 = await api('POST', '/shifts', { token: hrToken, body: { shiftName: 'X', startTime: '25:00', endTime: '16:00' } });
    assert.equal(bad2.status, 400);
    const bad3 = await api('POST', '/shifts', { token: hrToken, body: { shiftName: 'X', startTime: '08:00', endTime: '08:00' } });
    assert.equal(bad3.status, 400);
    const bad4 = await api('POST', '/shifts', { token: hrToken, body: { shiftName: 'X', startTime: '08:00', endTime: '16:00', gracePeriodMinutes: 999 } });
    assert.equal(bad4.status, 400);
  });

  await test('HR creates, updates and soft-deletes a shift', async () => {
    const name = `Test Shift ${Date.now()}`;
    const created = await api('POST', '/shifts', {
      token: hrToken,
      body: {
        shiftName: name,
        startTime: '10:30',
        endTime: '18:30',
        gracePeriodMinutes: 10,
        breakMinutes: 20,
        minWorkingMinutes: 450,
        isOvertimeAllowed: true,
        isFlexible: false,
      },
    });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    createdShiftId = created.data.shift.id;
    assert.equal(created.data.shift.startTime, '10:30:00');
    assert.equal(created.data.shift.endTime, '18:30:00');
    assert.equal(created.data.shift.gracePeriodMinutes, 10);

    const dup = await api('POST', '/shifts', { token: hrToken, body: { shiftName: name, startTime: '08:00', endTime: '16:00' } });
    assert.equal(dup.status, 409);

    const updated = await api('PUT', `/shifts/${createdShiftId}`, {
      token: hrToken,
      body: { shiftName: `${name} Updated`, endTime: '19:00', isFlexible: true },
    });
    assert.equal(updated.status, 200, JSON.stringify(updated.data));
    assert.equal(updated.data.shift.shiftName, `${name} Updated`);
    assert.equal(updated.data.shift.endTime, '19:00:00');
    assert.equal(updated.data.shift.isFlexible, true);
    assert.equal(updated.data.shift.startTime, '10:30:00');

    const del = await api('DELETE', `/shifts/${createdShiftId}`, { token: hrToken });
    assert.equal(del.status, 200);
    assert.equal(del.data.softDeleted, true);

    const activeList = await api('GET', '/shifts', { token: tokens.engineer });
    assert.ok(!activeList.data.shifts.some((s) => s.id === createdShiftId));

    const allAsHR = await api('GET', '/shifts?includeInactive=true', { token: hrToken });
    assert.ok(allAsHR.data.shifts.some((s) => s.id === createdShiftId && s.statusId !== 1));

    const allAsEmployee = await api('GET', '/shifts?includeInactive=true', { token: tokens.engineer });
    assert.ok(!allAsEmployee.data.shifts.some((s) => s.id === createdShiftId));
  });

  await test('Employee cannot update or delete shifts', async () => {
    const upd = await api('PUT', '/shifts/1', { token: tokens.engineer, body: { shiftName: 'Hacked' } });
    assert.equal(upd.status, 403);
    const del = await api('DELETE', '/shifts/1', { token: tokens.engineer });
    assert.equal(del.status, 403);
  });

  // -----------------------------------------------------------------------
  section('Employee updates and role assignment');
  await test('HR updates employee staff fields and phone', async () => {
    const targetShift = await api('GET', '/shifts', { token: hrToken });
    const mainShift = targetShift.data.shifts.find((s) => s.shiftName === 'Morning Shift');
    const r = await api('PATCH', `/employees/${accountIds.engineer2}`, {
      token: hrToken,
      body: {
        phone: '01099999999',
        departmentStatusId: 41,
        shiftId: mainShift.id,
        hostName: 'WS-TEST-02',
      },
    });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.employee.phone, '01099999999');
    assert.equal(r.data.employee.staff.departmentStatusId, 41);
    assert.equal(r.data.employee.staff.hostName, 'WS-TEST-02');
    assert.equal(r.data.employee.shift.id, mainShift.id);
  });

  await test('HR employee update validation works', async () => {
    const badEmail = await api('PATCH', `/employees/${accountIds.engineer2}`, { token: hrToken, body: { email: 'not-an-email' } });
    assert.equal(badEmail.status, 400);
    const dupEmail = await api('PATCH', `/employees/${accountIds.engineer2}`, { token: hrToken, body: { email: 'teacher@sewedy.local' } });
    assert.equal(dupEmail.status, 409);
    const noFields = await api('PATCH', `/employees/${accountIds.engineer2}`, { token: hrToken, body: {} });
    assert.equal(noFields.status, 400);
    const missing = await api('PATCH', '/employees/99999999', { token: hrToken, body: { phone: '010' } });
    assert.equal(missing.status, 404);
    const badShift = await api('PATCH', `/employees/${accountIds.engineer2}`, { token: hrToken, body: { shiftId: 99999999 } });
    assert.equal(badShift.status, 400);
  });

  await test('Employee cannot update own employment fields (HR only)', async () => {
    const r = await api('PATCH', `/employees/${accountIds.engineer}`, { token: tokens.engineer, body: { phone: '01000000000' } });
    assert.equal(r.status, 403);
  });

  await test('HR changes account roles and access updates immediately', async () => {
    const engineerRole = rolesCatalog.find((r) => r.roleName === 'Engineer');
    const teacherRole = rolesCatalog.find((r) => r.roleName === 'Teacher');
    const bad = await api('PUT', `/employees/${accountIds.engineer2}/roles`, {
      token: hrToken,
      body: { roles: [{ roleId: 99999999 }] },
    });
    assert.equal(bad.status, 400);

    const setBoth = await api('PUT', `/employees/${accountIds.engineer2}/roles`, {
      token: hrToken,
      body: {
        roles: [
          { roleId: engineerRole.roleId, businessEntityName: 'General' },
          { roleId: teacherRole.roleId, businessEntityName: 'General' },
        ],
      },
    });
    assert.equal(setBoth.status, 200, JSON.stringify(setBoth.data));
    assert.ok(setBoth.data.employee.roleNames.includes('Engineer'));
    assert.ok(setBoth.data.employee.roleNames.includes('Teacher'));

    const me = await api('GET', '/auth/me', { token: tokens.engineer2 });
    assert.equal(me.status, 200);
    assert.ok(me.data.user.roleNames.includes('Teacher'));
    assert.equal(me.data.user.isHR, false);

    const restore = await api('PUT', `/employees/${accountIds.engineer2}/roles`, {
      token: hrToken,
      body: { roles: [{ roleId: engineerRole.roleId, businessEntityName: 'General' }] },
    });
    assert.equal(restore.status, 200);
    assert.deepEqual(restore.data.employee.roleNames, ['Engineer']);
  });

  // -----------------------------------------------------------------------
  section('Fingerprint logs');
  let futureLogDate = addDays(today, 20);

  await test('HR lists fingerprint logs for today and finds seeded logs', async () => {
    const r = await api('GET', `/fingerprint-logs?from=${today}&to=${today}&pageSize=200`, { token: hrToken });
    assert.equal(r.status, 200);
    if (todayIsWorking) {
      assert.ok(r.data.pagination.total >= 6, `expected at least 6 logs today, got ${r.data.pagination.total}`);
      const boardIn = r.data.logs.find((l) => l.fingerPrintUserId === 'FP1002');
      assert.ok(boardIn);
      assert.equal(boardIn.eventType, 'IN');
    }
  });

  await test('HR filters fingerprint logs by account and finger id', async () => {
    const r = await api('GET', `/fingerprint-logs?accountId=${accountIds.engineer}&from=${lateDayEngineer}&to=${lateDayEngineer}`, {
      token: hrToken,
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.pagination.total, 2);
    for (const log of r.data.logs) {
      assert.equal(log.fingerPrintUserId, 'FP1004');
      assert.equal(log.accountId, accountIds.engineer);
    }
  });

  await test('Employee cannot ingest fingerprint logs', async () => {
    const r = await api('POST', '/fingerprint-logs/ingest', {
      token: tokens.engineer,
      body: { fingerPrintUserID: 'FP1004', eventType: 'IN' },
    });
    assert.equal(r.status, 403);
  });

  await test('Unknown finger print id is rejected without partial writes', async () => {
    const before = await api('GET', `/fingerprint-logs?from=${futureLogDate}&to=${futureLogDate}`, { token: hrToken });
    const r = await api('POST', '/fingerprint-logs/ingest', {
      token: hrToken,
      body: {
        logs: [
          { fingerPrintUserID: 'FP1005', logTime: `${futureLogDate} 08:00:00`, eventType: 'IN' },
          { fingerPrintUserID: 'UNKNOWN-FP', logTime: `${futureLogDate} 08:01:00`, eventType: 'IN' },
        ],
      },
    });
    assert.equal(r.status, 400);
    assert.deepEqual(r.data.details.unknownFingerPrintUserIds, ['UNKNOWN-FP']);
    const after = await api('GET', `/fingerprint-logs?from=${futureLogDate}&to=${futureLogDate}`, { token: hrToken });
    assert.equal(after.data.pagination.total, before.data.pagination.total);
  });

  await test('HR ingests valid fingerprint logs (single + batch)', async () => {
    const single = await api('POST', '/fingerprint-logs/ingest', {
      token: hrToken,
      body: { fingerPrintUserID: 'FP1005', logTime: `${futureLogDate} 08:00:00`, eventType: 'IN', deviceInfo: 'Gate Test' },
    });
    assert.equal(single.status, 201, JSON.stringify(single.data));
    assert.equal(single.data.inserted, 1);

    const batch = await api('POST', '/fingerprint-logs/ingest', {
      token: hrToken,
      body: [
        { fingerPrintUserID: 'FP1005', logTime: `${futureLogDate} 17:00:00`, eventType: 'OUT', deviceInfo: 'Gate Test' },
        { fingerPrintUserID: 'FP1004', logTime: `${futureLogDate} 08:05:00`, eventType: 'IN', deviceInfo: 'Gate Test' },
      ],
    });
    assert.equal(batch.status, 201);
    assert.equal(batch.data.inserted, 2);

    const list = await api('GET', `/fingerprint-logs?from=${futureLogDate}&to=${futureLogDate}&pageSize=200`, { token: hrToken });
    assert.equal(list.status, 200);
    assert.equal(list.data.pagination.total, 3);
  });

  await test('Fingerprint log validation rejects bad times and empty payload', async () => {
    const badTime = await api('POST', '/fingerprint-logs/ingest', {
      token: hrToken,
      body: { fingerPrintUserID: 'FP1005', logTime: 'not-a-date' },
    });
    assert.equal(badTime.status, 400);
    const empty = await api('POST', '/fingerprint-logs/ingest', { token: hrToken, body: { logs: [] } });
    assert.equal(empty.status, 400);
  });

  // -----------------------------------------------------------------------
  section('Transaction types');
  let customTypeId;

  await test('Any authenticated user can list transaction types', async () => {
    const r = await api('GET', '/transaction-types', { token: tokens.engineer });
    assert.equal(r.status, 200);
    types = r.data.transactionTypes;
    const names = types.map((t) => t.name);
    for (const name of ['Annual Leave', 'Casual Leave', 'Sick Leave', 'HalfDay', 'QuarterDay', 'Late', 'EarlyLeave', 'Overtime', 'Absent']) {
      assert.ok(names.includes(name), `missing type ${name}`);
    }
    annualLeaveTypeId = types.find((t) => t.name === 'Annual Leave').id;
  });

  await test('Employee cannot manage transaction types', async () => {
    const c = await api('POST', '/transaction-types', { token: tokens.engineer, body: { name: 'Hack' } });
    assert.equal(c.status, 403);
    const u = await api('PUT', '/transaction-types/1', { token: tokens.engineer, body: { name: 'Hack' } });
    assert.equal(u.status, 403);
    const d = await api('DELETE', '/transaction-types/1', { token: tokens.engineer });
    assert.equal(d.status, 403);
  });

  await test('HR creates, updates and deletes an unused transaction type', async () => {
    const name = `Test Type ${Date.now()}`;
    const c = await api('POST', '/transaction-types', {
      token: hrToken,
      body: { name, description: 'Test description', unit: 'Day', sign: -1, stock: 3, orderNo: 99 },
    });
    assert.equal(c.status, 201, JSON.stringify(c.data));
    customTypeId = c.data.transactionType.id;
    assert.equal(c.data.transactionType.name, name);
    assert.equal(c.data.transactionType.sign, -1);

    const dup = await api('POST', '/transaction-types', { token: hrToken, body: { name } });
    assert.equal(dup.status, 409);

    const u = await api('PUT', `/transaction-types/${customTypeId}`, {
      token: hrToken,
      body: { description: 'Updated', orderNo: 100 },
    });
    assert.equal(u.status, 200);
    assert.equal(u.data.transactionType.description, 'Updated');
    assert.equal(u.data.transactionType.orderNo, 100);

    const d = await api('DELETE', `/transaction-types/${customTypeId}`, { token: hrToken });
    assert.equal(d.status, 200);
    const get = await api('GET', `/transaction-types/${customTypeId}`, { token: hrToken });
    assert.equal(get.status, 404);
  });

  await test('HR cannot delete a transaction type that is used', async () => {
    const d = await api('DELETE', `/transaction-types/${annualLeaveTypeId}`, { token: hrToken });
    assert.equal(d.status, 409);
  });

  // -----------------------------------------------------------------------
  section('Transactions (leave requests)');
  let engineerTxId;
  let boardTxId;
  let teacherTxId;
  let hrOnBehalfTxId;

  await test('Employee creates own leave request (pending)', async () => {
    const start = addDays(today, 30);
    const r = await api('POST', '/transactions', {
      token: tokens.engineer,
      body: { transactionTypeId: annualLeaveTypeId, quantity: 1, startDate: start, endDate: start },
    });
    assert.equal(r.status, 201, JSON.stringify(r.data));
    engineerTxId = r.data.transaction.id;
    assert.equal(r.data.transaction.status, 'Pending');
    assert.equal(r.data.transaction.assignedToAccountId, accountIds.engineer);
    assert.equal(r.data.transaction.assignedByAccountId, accountIds.engineer);
    assert.equal(r.data.transaction.startDate, start);
    assert.equal(r.data.transaction.endDate, start);
  });

  await test('Employee cannot create a request for another account', async () => {
    const r = await api('POST', '/transactions', {
      token: tokens.engineer,
      body: {
        transactionTypeId: annualLeaveTypeId,
        assignedToAccountId: accountIds.teacher,
        startDate: addDays(today, 31),
        endDate: addDays(today, 31),
      },
    });
    assert.equal(r.status, 403);
  });

  await test('Transaction create validation', async () => {
    const badType = await api('POST', '/transactions', {
      token: tokens.engineer,
      body: { transactionTypeId: 99999999, startDate: addDays(today, 2), endDate: addDays(today, 2) },
    });
    assert.equal(badType.status, 400);
    const badRange = await api('POST', '/transactions', {
      token: tokens.engineer,
      body: { transactionTypeId: annualLeaveTypeId, startDate: addDays(today, 5), endDate: addDays(today, 2) },
    });
    assert.equal(badRange.status, 400);
    const badDate = await api('POST', '/transactions', {
      token: tokens.engineer,
      body: { transactionTypeId: annualLeaveTypeId, startDate: '2026-13-45', endDate: '2026-13-45' },
    });
    assert.equal(badDate.status, 400);
  });

  await test('Other employees create their own requests', async () => {
    const b = await api('POST', '/transactions', {
      token: tokens.board,
      body: { transactionTypeId: annualLeaveTypeId, startDate: addDays(today, 32), endDate: addDays(today, 32) },
    });
    assert.equal(b.status, 201);
    boardTxId = b.data.transaction.id;

    const t = await api('POST', '/transactions', {
      token: tokens.teacher,
      body: { transactionTypeId: annualLeaveTypeId, startDate: addDays(today, 33), endDate: addDays(today, 33) },
    });
    assert.equal(t.status, 201);
    teacherTxId = t.data.transaction.id;
  });

  await test('HR creates a request on behalf of an employee', async () => {
    const r = await api('POST', '/transactions', {
      token: hrToken,
      body: {
        transactionTypeId: annualLeaveTypeId,
        assignedToAccountId: accountIds.engineer2,
        startDate: addDays(today, 34),
        endDate: addDays(today, 34),
      },
    });
    assert.equal(r.status, 201, JSON.stringify(r.data));
    hrOnBehalfTxId = r.data.transaction.id;
    assert.equal(r.data.transaction.assignedToAccountId, accountIds.engineer2);
    assert.equal(r.data.transaction.assignedByAccountId, accountIds.hr);
  });

  await test('Employee sees only own/involved transactions', async () => {
    const r = await api('GET', '/transactions?pageSize=200', { token: tokens.engineer });
    assert.equal(r.status, 200);
    for (const tx of r.data.transactions) {
      assert.ok(
        tx.assignedToAccountId === accountIds.engineer || tx.assignedByAccountId === accountIds.engineer,
        `engineer can see tx ${tx.id} of another account`
      );
    }
    const hasBoard = r.data.transactions.some((tx) => tx.id === boardTxId);
    assert.equal(hasBoard, false);
    const hidden = await api('GET', `/transactions/${boardTxId}`, { token: tokens.engineer });
    assert.equal(hidden.status, 404);
    const own = await api('GET', `/transactions/${engineerTxId}`, { token: tokens.engineer });
    assert.equal(own.status, 200);
  });

  await test('Employee cannot approve or reject', async () => {
    const a = await api('PATCH', `/transactions/${engineerTxId}/approve`, { token: tokens.engineer });
    assert.equal(a.status, 403);
    const rj = await api('PATCH', `/transactions/${engineerTxId}/reject`, { token: tokens.engineer });
    assert.equal(rj.status, 403);
  });

  await test('HR sees all transactions and filters work', async () => {
    const all = await api('GET', '/transactions?pageSize=200', { token: hrToken });
    assert.equal(all.status, 200);
    const ids = all.data.transactions.map((t) => t.id);
    for (const id of [engineerTxId, boardTxId, teacherTxId, hrOnBehalfTxId]) assert.ok(ids.includes(id));
    assert.ok(all.data.transactions.some((t) => t.status === 'Approved'));

    const pending = await api('GET', '/transactions?status=pending&pageSize=200', { token: hrToken });
    assert.equal(pending.status, 200);
    assert.ok(pending.data.transactions.every((t) => t.status === 'Pending'));

    const byAccount = await api('GET', `/transactions?accountId=${accountIds.teacher}&pageSize=200`, { token: hrToken });
    assert.equal(byAccount.status, 200);
    assert.ok(byAccount.data.transactions.length >= 2);
    assert.ok(byAccount.data.transactions.every((t) => t.assignedToAccountId === accountIds.teacher));
  });

  await test('HR approves and rejects transactions', async () => {
    const approve = await api('PATCH', `/transactions/${engineerTxId}/approve`, { token: hrToken });
    assert.equal(approve.status, 200, JSON.stringify(approve.data));
    assert.equal(approve.data.transaction.status, 'Approved');

    const again = await api('PATCH', `/transactions/${engineerTxId}/approve`, { token: hrToken });
    assert.equal(again.status, 409);

    const reject = await api('PATCH', `/transactions/${teacherTxId}/reject`, { token: hrToken });
    assert.equal(reject.status, 200);
    assert.equal(reject.data.transaction.status, 'Rejected');
  });

  await test('Owner can cancel own pending transaction; cancel twice conflicts', async () => {
    const mine = await api('POST', '/transactions', {
      token: tokens.board,
      body: { transactionTypeId: annualLeaveTypeId, startDate: addDays(today, 40), endDate: addDays(today, 40) },
    });
    assert.equal(mine.status, 201);
    const id = mine.data.transaction.id;
    const cancel = await api('PATCH', `/transactions/${id}/cancel`, { token: tokens.board });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.data.transaction.status, 'Cancelled');
    const cancel2 = await api('PATCH', `/transactions/${id}/cancel`, { token: tokens.board });
    assert.equal(cancel2.status, 409);
    const otherCancel = await api('PATCH', `/transactions/${hrOnBehalfTxId}/cancel`, { token: tokens.board });
    assert.equal(otherCancel.status, 404);
  });

  // -----------------------------------------------------------------------
  section('Attendance computation');
  await test('Board leave day is On Leave from the approved transaction', async () => {
    const r = await api('GET', `/attendance/records?accountId=${accountIds.board}&from=${leaveDay}&to=${leaveDay}`, {
      token: hrToken,
    });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.records.length, 1);
    const rec = r.data.records[0];
    assert.equal(rec.status, 'On Leave');
    assert.equal(rec.checkIn, null);
    assert.ok(rec.leave);
    assert.equal(rec.leave.typeName, 'Annual Leave');
    assert.equal(rec.accountId, accountIds.board);
  });

  await test('Engineer late day is Late with correct minutes', async () => {
    const r = await api('GET', `/attendance/me?from=${lateDayEngineer}&to=${lateDayEngineer}`, { token: tokens.engineer });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.records.length, 1);
    const rec = r.data.records[0];
    assert.equal(rec.status, 'Late');
    assert.equal(rec.checkIn, '08:22:00');
    assert.equal(rec.checkOut, '16:05:00');
    assert.equal(rec.lateMinutes, 22);
    assert.equal(rec.accountId, accountIds.engineer);
    assert.equal(rec.workMinutes, 463);
  });

  await test('Engineer overtime day is Overtime', async () => {
    const r = await api('GET', `/attendance/records?accountId=${accountIds.engineer}&from=${overtimeDayEngineer}&to=${overtimeDayEngineer}`, {
      token: hrToken,
    });
    assert.equal(r.status, 200);
    const rec = r.data.records[0];
    assert.equal(rec.status, 'Overtime');
    assert.equal(rec.checkOut, '17:30:00');
    assert.equal(rec.overtimeMinutes, 90);
  });

  await test('Teacher late day is Late (09:00 shift, 15 min grace)', async () => {
    const r = await api('GET', `/attendance/me?from=${lateDayTeacher}&to=${lateDayTeacher}`, { token: tokens.teacher });
    assert.equal(r.status, 200);
    const rec = r.data.records[0];
    assert.equal(rec.status, 'Late');
    assert.equal(rec.lateMinutes, 20);
    assert.equal(rec.shiftName, 'Morning Shift');
  });

  await test('Employee attendance contains only own records', async () => {
    const r = await api('GET', `/attendance/me?from=${leaveDay}&to=${today}`, { token: tokens.engineer2 });
    assert.equal(r.status, 200);
    assert.ok(r.data.records.length > 0);
    assert.ok(r.data.records.every((rec) => rec.accountId === accountIds.engineer2));
    assert.ok(!r.data.records.some((rec) => rec.status === 'On Leave' && rec.accountId === accountIds.board));
    assert.equal(r.data.employee.accountId, accountIds.engineer2);
    assert.ok(r.data.summary.presentDays > 0);
  });

  await test('Attendance date range validation', async () => {
    const bad = await api('GET', '/attendance/me?from=2026-12-10&to=2026-12-01', { token: tokens.engineer });
    assert.equal(bad.status, 400);
    const future = await api('GET', `/attendance/me?from=${today}&to=${today}&bogus=1`, { token: tokens.engineer });
    assert.equal(future.status, 200);
    const badDate = await api('GET', '/attendance/me?from=not-a-date', { token: tokens.engineer });
    assert.equal(badDate.status, 400);
    const tooLarge = await api('GET', '/attendance/me?from=2020-01-01&to=2026-12-31', { token: tokens.engineer });
    assert.equal(tooLarge.status, 400);
  });

  await test('Today status matches seeded logs', async () => {
    if (!todayIsWorking) {
      const r = await api('GET', '/attendance/me/today', { token: tokens.engineer });
      assert.equal(r.status, 200);
      assert.equal(r.data.currentStatus, 'Day Off');
      return;
    }
    const board = await api('GET', '/attendance/me/today', { token: tokens.board });
    assert.equal(board.status, 200);
    assert.equal(board.data.currentStatus, 'Checked In');
    assert.equal(board.data.record.checkIn, '07:50:00');
    assert.equal(board.data.record.checkOut, null);

    const engineer = await api('GET', '/attendance/me/today', { token: tokens.engineer });
    assert.equal(engineer.data.currentStatus, 'Checked In');
    assert.equal(engineer.data.record.checkIn, '08:00:00');

    const teacher = await api('GET', '/attendance/me/today', { token: tokens.teacher });
    assert.equal(teacher.data.currentStatus, 'Not Checked In');

    const engineer2 = await api('GET', '/attendance/me/today', { token: tokens.engineer2 });
    assert.equal(engineer2.data.currentStatus, 'On Time');
    assert.equal(engineer2.data.record.checkOut, '17:02:00');
  });

  await test('HR attendance records list excludes inactive accounts and returns all active staff', async () => {
    const from = pastDays[Math.min(4, pastDays.length - 1)] || today;
    const r = await api('GET', `/attendance/records?from=${from}&to=${today}&pageSize=500`, { token: hrToken });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.employeeCount, 5);
    const ids = new Set(r.data.records.map((rec) => rec.accountId));
    assert.equal(ids.has(accountIds.hr), true);
    assert.equal(ids.has(accountIds.board), true);
    assert.equal(ids.has(accountIds.teacher), true);
    assert.equal(ids.has(accountIds.engineer), true);
    assert.equal(ids.has(accountIds.engineer2), true);
    assert.equal(r.data.pagination.total, r.data.records.length);
    // Sorted by date descending
    const dates = r.data.records.map((rec) => rec.date);
    const sorted = [...dates].sort().reverse();
    assert.deepEqual(dates, sorted);
  });

  await test('HR attendance records pagination works', async () => {
    const from = pastDays[Math.min(4, pastDays.length - 1)] || today;
    const p1 = await api('GET', `/attendance/records?from=${from}&to=${today}&page=1&pageSize=3`, { token: hrToken });
    const p2 = await api('GET', `/attendance/records?from=${from}&to=${today}&page=2&pageSize=3`, { token: hrToken });
    assert.equal(p1.status, 200);
    assert.equal(p1.data.records.length, 3);
    assert.equal(p2.data.records.length, 3);
    assert.equal(p1.data.pagination.total, p2.data.pagination.total);
    assert.notDeepEqual(
      p1.data.records.map((r) => `${r.accountId}|${r.date}`),
      p2.data.records.map((r) => `${r.accountId}|${r.date}`)
    );
  });

  await test('HR attendance status filter works', async () => {
    const r1 = await api('GET', `/attendance/records?from=${leaveDay}&to=${leaveDay}&status=${encodeURIComponent('On Leave')}`, {
      token: hrToken,
    });
    assert.equal(r1.status, 200);
    assert.equal(r1.data.records.length, 1);
    assert.equal(r1.data.records[0].accountId, accountIds.board);
    assert.equal(r1.data.summary.onLeaveDays, 1);

    const r2 = await api('GET', `/attendance/records?from=${lateDayEngineer}&to=${lateDayEngineer}&status=Late`, { token: hrToken });
    assert.equal(r2.status, 200);
    assert.ok(r2.data.records.some((rec) => rec.accountId === accountIds.engineer));
    assert.ok(r2.data.records.every((rec) => rec.status === 'Late'));

    const bad = await api('GET', '/attendance/records?status=NotAStatus', { token: hrToken });
    assert.equal(bad.status, 400);
  });

  await test('HR attendance filters by department, shift, search and accountId', async () => {
    const dept = await api('GET', `/attendance/records?from=${today}&to=${today}&departmentStatusId=41`, { token: hrToken });
    assert.equal(dept.status, 200);
    assert.equal(dept.data.employeeCount, 1);
    assert.equal(dept.data.records[0].accountId, accountIds.engineer2);

    const search = await api('GET', `/attendance/records?from=${today}&to=${today}&search=Tarek`, { token: hrToken });
    assert.equal(search.status, 200);
    assert.equal(search.data.employeeCount, 1);
    assert.equal(search.data.records[0].accountId, accountIds.teacher);

    const one = await api('GET', `/attendance/records?from=${today}&to=${today}&accountId=${accountIds.engineer}`, { token: prTokenSafe(tokens) });
    assert.equal(one.status, 200);
    assert.equal(one.data.employeeCount, 1);
  });

  // -----------------------------------------------------------------------
  section('Dashboards');
  await test('HR dashboard returns expected structure', async () => {
    const r = await api('GET', '/dashboard/hr', { token: hrToken });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    const d = r.data.dashboard;
    assert.equal(d.employees.total, 5);
    assert.equal(d.today.totalStaff, 5);
    assert.equal(d.last7Days.length, 7);
    assert.ok(d.shifts.active >= 4);
    assert.equal(typeof d.transactions.pending, 'number');
    assert.ok(Array.isArray(d.transactions.recent));
  });

  await test('Employee dashboard returns own data only', async () => {
    const r = await api('GET', '/dashboard/me', { token: tokens.engineer });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    const d = r.data.dashboard;
    assert.equal(d.today.accountId, accountIds.engineer);
    assert.ok(d.month.summary.presentDays > 0);
    assert.ok(d.recentRecords.length <= 7);
    assert.ok(d.recentRecords.every((rec) => rec.accountId === accountIds.engineer));
    assert.ok(d.transactions.pending >= 0);
  });

  // -----------------------------------------------------------------------
  section('Multi-user concurrency');
  await test('Concurrent logins return the right user for each token', async () => {
    const accounts = [
      ['hr@sewedy.local', 'HR'],
      ['board@sewedy.local', 'Board'],
      ['teacher@sewedy.local', 'Teacher'],
      ['engineer@sewedy.local', 'Engineer'],
      ['engineer2@sewedy.local', 'Engineer'],
    ];
    const logins = await Promise.all(
      accounts.map(([email]) => api('POST', '/auth/login', { body: { email, password: PASSWORD } }))
    );
    logins.forEach((r, i) => {
      assert.equal(r.status, 200);
      assert.equal(r.data.user.email, accounts[i][0]);
      assert.equal(r.data.user.role, accounts[i][1]);
    });
    const mes = await Promise.all(logins.map((r) => api('GET', '/auth/me', { token: r.data.token })));
    mes.forEach((r, i) => {
      assert.equal(r.status, 200);
      assert.equal(r.data.user.email, accounts[i][0]);
    });
  });

  let concurrentTxIds = [];

  await test('Concurrent transaction creation from 4 users', async () => {
    const creators = ['board', 'teacher', 'engineer', 'engineer2'];
    const requests = [];
    for (const key of creators) {
      for (let i = 0; i < 4; i += 1) {
        requests.push(
          api('POST', '/transactions', {
            token: tokens[key],
            body: {
              transactionTypeId: annualLeaveTypeId,
              startDate: addDays(today, 50 + i),
              endDate: addDays(today, 50 + i),
            },
          }).then((r) => ({ key, r }))
        );
      }
    }
    const responses = await Promise.all(requests);
    for (const { key, r } of responses) {
      assert.equal(r.status, 201, `${key} => ${JSON.stringify(r.data)}`);
      assert.equal(r.data.transaction.assignedToAccountId, accountIds[key]);
      concurrentTxIds.push(r.data.transaction.id);
    }
    assert.equal(new Set(concurrentTxIds).size, 16, 'transaction ids must be unique');
  });

  await test('Concurrent approvals by HR do not corrupt state', async () => {
    const responses = await Promise.all(
      concurrentTxIds.map((id) => api('PATCH', `/transactions/${id}/approve`, { token: hrToken }))
    );
    responses.forEach((r, i) => {
      assert.equal(r.status, 200, `tx ${concurrentTxIds[i]} => ${JSON.stringify(r.data)}`);
      assert.equal(r.data.transaction.status, 'Approved');
    });
    const all = await Promise.all(concurrentTxIds.map((id) => api('GET', `/transactions/${id}`, { token: hrToken })));
    all.forEach((r, i) => {
      assert.equal(r.status, 200);
      assert.equal(r.data.transaction.status, 'Approved', `tx ${concurrentTxIds[i]} not approved`);
    });
  });

  await test('Double-approval race: exactly one succeeds, one conflicts', async () => {
    const created = await api('POST', '/transactions', {
      token: tokens.board,
      body: { transactionTypeId: annualLeaveTypeId, startDate: addDays(today, 70), endDate: addDays(today, 70) },
    });
    assert.equal(created.status, 201);
    const id = created.data.transaction.id;
    const [a, b] = await Promise.all([
      api('PATCH', `/transactions/${id}/approve`, { token: hrToken }),
      api('PATCH', `/transactions/${id}/approve`, { token: hrToken }),
    ]);
    const statuses = [a.status, b.status].sort();
    assert.deepEqual(statuses, [200, 409]);
    const final = await api('GET', `/transactions/${id}`, { token: hrToken });
    assert.equal(final.data.transaction.status, 'Approved');
  });

  await test('Concurrent employee data reads do not leak across users', async () => {
    const keys = ['board', 'teacher', 'engineer', 'engineer2'];
    const responses = await Promise.all(
      keys.map((key) => api('GET', `/attendance/me?from=${lateDayEngineer}&to=${today}`, { token: tokens[key] }))
    );
    responses.forEach((r, i) => {
      assert.equal(r.status, 200);
      assert.ok(r.data.records.every((rec) => rec.accountId === accountIds[keys[i]]));
      assert.equal(r.data.employee.accountId, accountIds[keys[i]]);
    });
  });

  await test('Concurrent fingerprint ingestion batches succeed', async () => {
    const day = addDays(today, 21);
    const batches = [
      [
        { fingerPrintUserID: 'FP1002', logTime: `${day} 08:00:00`, eventType: 'IN' },
        { fingerPrintUserID: 'FP1002', logTime: `${day} 16:00:00`, eventType: 'OUT' },
      ],
      [
        { fingerPrintUserID: 'FP1003', logTime: `${day} 09:00:00`, eventType: 'IN' },
        { fingerPrintUserID: 'FP1003', logTime: `${day} 17:00:00`, eventType: 'OUT' },
      ],
      [
        { fingerPrintUserID: 'FP1004', logTime: `${day} 08:01:00`, eventType: 'IN' },
        { fingerPrintUserID: 'FP1004', logTime: `${day} 16:01:00`, eventType: 'OUT' },
      ],
    ];
    const responses = await Promise.all(
      batches.map((logs) => api('POST', '/fingerprint-logs/ingest', { token: hrToken, body: logs }))
    );
    responses.forEach((r) => assert.equal(r.status, 201, JSON.stringify(r.data)));
    const list = await api('GET', `/fingerprint-logs?from=${day}&to=${day}&pageSize=200`, { token: hrToken });
    assert.equal(list.status, 200);
    assert.equal(list.data.pagination.total, 6);
  });

  // -----------------------------------------------------------------------
  section('Misc');
  await test('Logout responds success and token remains stateless', async () => {
    const r = await api('POST', '/auth/logout', { token: tokens.board });
    assert.equal(r.status, 200);
    assert.equal(r.data.success, true);
  });

  await test('Health endpoint works without auth and security headers are present', async () => {
    const r = await api('GET', '/health');
    assert.equal(r.status, 200);
    assert.ok(r.headers.get('x-content-type-options') !== null || r.headers.get('x-powered-by') === null);
  });

  console.log(`\n=================================================`);
  console.log(`RESULT: ${passed} passed, ${failed} failed, ${passed + failed} total`);
  console.log(`=================================================`);
  if (failed > 0) {
    console.log('\nFailed tests:');
    for (const r of results.filter((x) => !x.ok)) console.log(` - ${r.name}: ${r.error?.message || r.error}`);
    process.exitCode = 1;
  }
}

function prTokenSafe(tokens) {
  return tokens.hr;
}

function prepare() {
  if (process.argv.includes('--no-seed')) return;
  console.log('Re-seeding demo data before tests...');
  const seed = spawnSync(process.execPath, [path.resolve(__dirname, 'seed-demo.mjs')], {
    stdio: 'inherit',
    cwd: path.resolve(__dirname, '..'),
  });
  if (seed.status !== 0) {
    console.error('Failed to seed demo data.');
    process.exit(1);
  }
}

prepare();
run().catch((error) => {
  console.error('Test runner crashed:', error);
  process.exitCode = 1;
});
