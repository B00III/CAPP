import { badRequest } from './httpError.js';

export function requireString(value, name, { min = 1, max = 255, trim = true } = {}) {
  if (typeof value !== 'string') throw badRequest(`${name} is required.`);
  const v = trim ? value.trim() : value;
  if (v.length < min) throw badRequest(`${name} must have at least ${min} character(s).`);
  if (v.length > max) throw badRequest(`${name} must have at most ${max} characters.`);
  return v;
}

export function optionalString(value, name, { max = 255, trim = true } = {}) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw badRequest(`${name} must be text.`);
  const v = trim ? value.trim() : value;
  if (v.length === 0) return null;
  if (v.length > max) throw badRequest(`${name} must have at most ${max} characters.`);
  return v;
}

export function parseId(value, name, { optional = false, allowZero = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return null;
    throw badRequest(`${name} is required.`);
  }
  const n = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isInteger(n) || n < (allowZero ? 0 : 1)) {
    throw badRequest(`${name} must be a valid positive integer.`);
  }
  return n;
}

export function parseOptionalId(value, name) {
  return parseId(value, name, { optional: true });
}

export function parseIntRange(value, name, { min = -Infinity, max = Infinity, optional = false, fallback = undefined } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return fallback;
    throw badRequest(`${name} is required.`);
  }
  const n = Number(value);
  if (!Number.isInteger(n)) throw badRequest(`${name} must be an integer.`);
  if (n < min || n > max) throw badRequest(`${name} must be between ${min} and ${max}.`);
  return n;
}

export function parseNumberRange(value, name, { min = -Infinity, max = Infinity, optional = false, fallback = undefined } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return fallback;
    throw badRequest(`${name} is required.`);
  }
  const n = Number(value);
  if (!Number.isFinite(n)) throw badRequest(`${name} must be a number.`);
  if (n < min || n > max) throw badRequest(`${name} must be between ${min} and ${max}.`);
  return n;
}

export function parseBoolean(value, name, { optional = false, fallback = undefined } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return fallback;
    throw badRequest(`${name} is required.`);
  }
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const s = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(s)) return true;
  if (['false', '0', 'no', 'off'].includes(s)) return false;
  throw badRequest(`${name} must be true or false.`);
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function requireEmail(value, name = 'Email') {
  const email = requireString(value, name, { max: 150 });
  if (!isValidEmail(email)) throw badRequest(`${name} is not a valid email address.`);
  return email.toLowerCase();
}

export function parsePagination(query, { defaultPageSize = 50, maxPageSize = 200 } = {}) {
  const page = parseIntRange(query.page, 'page', { min: 1, optional: true, fallback: 1 });
  const pageSize = parseIntRange(query.pageSize, 'pageSize', {
    min: 1,
    max: maxPageSize,
    optional: true,
    fallback: defaultPageSize,
  });
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function parseEnum(value, name, allowed, { optional = false, fallback = undefined } = {}) {
  if (value === undefined || value === null || value === '') {
    if (optional) return fallback;
    throw badRequest(`${name} is required.`);
  }
  const s = String(value).trim();
  const match = allowed.find((a) => a.toLowerCase() === s.toLowerCase());
  if (!match) throw badRequest(`${name} must be one of: ${allowed.join(', ')}.`);
  return match;
}
