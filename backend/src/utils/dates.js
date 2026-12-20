import { badRequest } from './httpError.js';
import { env } from '../config/env.js';

const pad2 = (n) => String(n).padStart(2, '0');

export function localDateStr(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function localTimeStr(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

export function localDateTimeStr(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return `${localDateStr(d)} ${localTimeStr(d)}`;
}

export function isValidDateStr(value) {
  if (typeof value !== 'string') return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(year, month - 1, day, 12, 0, 0);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

export function parseDateOnly(value, name = 'date', { optional = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return null;
    throw badRequest(`${name} is required (format YYYY-MM-DD).`);
  }
  const s = String(value).trim().slice(0, 10);
  if (!isValidDateStr(s)) throw badRequest(`${name} must be a valid date in YYYY-MM-DD format.`);
  return s;
}

/** Returns a Date at 12:00 local time, which is safe from DST changes. */
export function dateFromStr(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(dateStr, days) {
  const d = dateFromStr(dateStr);
  d.setDate(d.getDate() + days);
  return localDateStr(d);
}

export function diffDaysInclusive(fromStr, toStr) {
  const a = dateFromStr(fromStr).getTime();
  const b = dateFromStr(toStr).getTime();
  return Math.round((b - a) / 86400000) + 1;
}

export function enumerateDates(fromStr, toStr) {
  const out = [];
  let cur = fromStr;
  const max = env.maxRangeDays;
  let guard = 0;
  while (cur <= toStr) {
    out.push(cur);
    if (out.length > max + 1 || guard > 10000) break;
    cur = addDays(cur, 1);
    guard += 1;
  }
  return out;
}

export function dayOfWeek(dateStr) {
  return dateFromStr(dateStr).getDay();
}

export function validateDateRange(fromInput, toInput, { defaultDays = 30, maxDays = env.maxRangeDays } = {}) {
  const today = localDateStr();
  const to = parseDateOnly(toInput, 'to', { optional: true }) || today;
  let from = parseDateOnly(fromInput, 'from', { optional: true });
  if (!from) {
    from = addDays(to, -(defaultDays - 1));
  }
  if (from > to) throw badRequest('from must be before or equal to to.');
  const days = diffDaysInclusive(from, to);
  if (days > maxDays) throw badRequest(`Date range is too large. Maximum is ${maxDays} days.`);
  return { from, to, days };
}

export function normalizeTimeStr(value) {
  if (value === undefined || value === null || value === '') return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return localTimeStr(value);
  }
  const s = String(value).trim();
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (!m) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  const sec = m[3] !== undefined ? Number(m[3]) : 0;
  if (h < 0 || h > 23 || mi < 0 || mi > 59 || sec < 0 || sec > 59) return null;
  return `${pad2(h)}:${pad2(mi)}:${pad2(sec)}`;
}

export function requireTimeStr(value, name) {
  const t = normalizeTimeStr(value);
  if (!t) throw badRequest(`${name} must be a valid time (HH:mm or HH:mm:ss).`);
  return t;
}

export function timeToMinutes(timeStr) {
  const t = normalizeTimeStr(timeStr);
  if (!t) return null;
  const [h, m, s] = t.split(':').map(Number);
  return h * 60 + m + s / 60;
}

export function minutesToTimeStr(minutes) {
  if (minutes === null || minutes === undefined || Number.isNaN(minutes)) return null;
  const total = Math.max(0, Math.round(minutes));
  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}

export function formatDateOnly(value) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return localDateStr(value);
  const s = String(value);
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(s);
  return m ? m[1] : s;
}

export function formatDateTime(value) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return localDateTimeStr(value);
  const s = String(value).trim();
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/.exec(s);
  if (m) return `${m[1]} ${m[2]}`;
  return s;
}

export function isFutureDate(dateStr) {
  return dateStr > localDateStr();
}

export function sqlDateTimeString(dateStr, timeStr = '00:00:00') {
  return `${dateStr} ${timeStr}`;
}

export function nextDateStr(dateStr) {
  return addDays(dateStr, 1);
}
