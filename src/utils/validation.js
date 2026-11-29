import { ApiError } from './ApiError.js';

/**
 * Escapes MySQL LIKE wildcard characters in search patterns.
 */
export function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

/**
 * Ensures the request body is a plain JSON object.
 */
export function ensurePlainObject(body, message = 'Request body must be a JSON object') {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw ApiError.badRequest(message);
  }
  return body;
}

/**
 * Reads the first defined alias key from an object and rejects conflicting values.
 */
export function pickAlias(obj, keys, label) {
  let foundKey;
  let foundValue;

  for (const key of keys) {
    if (obj[key] !== undefined) {
      if (foundKey !== undefined && obj[key] !== foundValue) {
        throw ApiError.badRequest(`Conflicting values provided for ${label}`);
      }
      foundKey = key;
      foundValue = obj[key];
    }
  }

  return foundValue;
}

/**
 * Parses a positive integer from a query/path string parameter.
 */
export function parsePositiveIntParam(
  value,
  name = 'id',
  fallback = undefined,
  max = Number.MAX_SAFE_INTEGER
) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    throw ApiError.badRequest(`${name} must be a positive integer`);
  }
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number > max) {
    throw ApiError.badRequest(`${name} must be at most ${max}`);
  }
  return number;
}

/**
 * Parses a positive integer from a JSON body field (accepts integer or numeric string).
 */
export function parsePositiveIntBody(value, name, { required = false, nullable = false } = {}) {
  if (value === undefined) {
    if (required) throw ApiError.badRequest(`${name} is required`);
    return undefined;
  }
  if (value === null) {
    if (nullable) return null;
    throw ApiError.badRequest(`${name} cannot be null`);
  }

  let num;
  if (typeof value === 'number') {
    if (!Number.isInteger(value) || value < 1 || !Number.isSafeInteger(value)) {
      throw ApiError.badRequest(`${name} must be a positive integer`);
    }
    num = value;
  } else if (typeof value === 'string' && /^[1-9]\d*$/.test(value.trim())) {
    num = Number(value.trim());
    if (!Number.isSafeInteger(num)) {
      throw ApiError.badRequest(`${name} must be a valid positive integer`);
    }
  } else {
    throw ApiError.badRequest(`${name} must be a positive integer`);
  }

  return num;
}

/**
 * Parses an optional trimmed string from query parameters.
 */
export function parseOptionalQueryText(value, name, max = 150) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw ApiError.badRequest(`${name} must be text between 1 and ${max} characters`);
  }
  return value.trim();
}

/**
 * Parses a query string boolean ('true' | 'false').
 */
export function parseQueryBoolean(value, name) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !['true', 'false'].includes(value)) {
    throw ApiError.badRequest(`${name} must be true or false`);
  }
  return value === 'true';
}

/**
 * Parses an optional enum value from query parameters.
 */
export function parseQueryEnum(value, name, allowed) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw ApiError.badRequest(`${name} must be one of: ${allowed.join(', ')}`);
  }
  return value;
}

/**
 * Parses standard pagination query parameters (page, limit).
 */
export function parseQueryPagination(query, { defaultLimit = 12, maxLimit = 100 } = {}) {
  const page = parsePositiveIntParam(query.page, 'page', 1, 1000000);
  const limit = parsePositiveIntParam(query.limit, 'limit', defaultLimit, maxLimit);
  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
}

/**
 * Builds standard pagination metadata object.
 */
export function buildPagination(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

/**
 * Validates and normalizes a YYYY-MM-DD date string.
 */
export function parseDateOnly(value, name, { required = false, nullable = true } = {}) {
  if (value === undefined) {
    if (required) throw ApiError.badRequest(`${name} is required`);
    return undefined;
  }
  if (value === null) {
    if (nullable) return null;
    throw ApiError.badRequest(`${name} cannot be null`);
  }
  if (typeof value !== 'string') {
    throw ApiError.badRequest(`${name} must be a valid date in YYYY-MM-DD format`);
  }

  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    throw ApiError.badRequest(`${name} must be a valid date in YYYY-MM-DD format`);
  }

  const [year, month, day] = trimmed.split('-').map(Number);
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  if (
    dateObj.getUTCFullYear() !== year ||
    dateObj.getUTCMonth() !== month - 1 ||
    dateObj.getUTCDate() !== day
  ) {
    throw ApiError.badRequest(`${name} is not a valid calendar date`);
  }

  return trimmed;
}

/**
 * Validates and parses an ISO 8601 datetime or YYYY-MM-DD date string into a Date instance.
 */
export function parseDateTime(
  value,
  name,
  { required = false, nullable = false, endOfDayIfDateOnly = false } = {}
) {
  if (value === undefined) {
    if (required) throw ApiError.badRequest(`${name} is required`);
    return undefined;
  }
  if (value === null) {
    if (nullable) return null;
    throw ApiError.badRequest(`${name} cannot be null`);
  }
  if (typeof value !== 'string' || !value.trim()) {
    throw ApiError.badRequest(`${name} must be a valid ISO datetime string`);
  }

  const trimmed = value.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const validDate = parseDateOnly(trimmed, name, { nullable: false });
    const suffix = endOfDayIfDateOnly ? 'T23:59:59.999Z' : 'T00:00:00.000Z';
    return new Date(`${validDate}${suffix}`);
  }

  const isoPattern =
    /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,6})?)?(Z|[+-]\d{2}:?\d{2})?$/;
  const match = trimmed.match(isoPattern);
  if (!match) {
    throw ApiError.badRequest(`${name} must be a valid ISO datetime string`);
  }

  parseDateOnly(match[1], name, { nullable: false });
  const hour = Number(match[2]);
  const minute = Number(match[3]);
  const second = match[4] !== undefined ? Number(match[4]) : 0;

  if (hour > 23 || minute > 59 || second > 59) {
    throw ApiError.badRequest(`${name} contains an invalid time`);
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw ApiError.badRequest(`${name} must be a valid ISO datetime string`);
  }

  return parsed;
}

/**
 * Parses a string body field with length and nullability validation.
 */
export function parseBodyString(
  value,
  name,
  { required = false, nullable = true, allowEmpty = false, max = undefined } = {}
) {
  if (value === undefined) {
    if (required) throw ApiError.badRequest(`${name} is required`);
    return undefined;
  }
  if (value === null) {
    if (nullable) return null;
    throw ApiError.badRequest(`${name} cannot be null`);
  }
  if (typeof value !== 'string') {
    throw ApiError.badRequest(`${name} must be a string`);
  }

  const trimmed = value.trim();
  if (!allowEmpty && trimmed.length === 0) {
    throw ApiError.badRequest(`${name} cannot be empty`);
  }
  if (max !== undefined && trimmed.length > max) {
    throw ApiError.badRequest(`${name} must be at most ${max} characters`);
  }
  return trimmed;
}

/**
 * Parses an enum body field.
 */
export function parseBodyEnum(value, name, allowed, { required = false, nullable = false } = {}) {
  if (value === undefined) {
    if (required) throw ApiError.badRequest(`${name} is required`);
    return undefined;
  }
  if (value === null) {
    if (nullable) return null;
    throw ApiError.badRequest(`${name} cannot be null`);
  }
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw ApiError.badRequest(`${name} must be one of: ${allowed.join(', ')}`);
  }
  return value;
}

/**
 * Parses a boolean body field.
 */
export function parseBodyBoolean(value, name, { required = false } = {}) {
  if (value === undefined) {
    if (required) throw ApiError.badRequest(`${name} is required`);
    return undefined;
  }
  if (typeof value !== 'boolean') {
    throw ApiError.badRequest(`${name} must be a boolean`);
  }
  return value;
}

/**
 * Parses an optional HTTP/HTTPS URL body field.
 */
export function parseOptionalUrl(value, name, { nullable = true, max = 500 } = {}) {
  if (value === undefined) return undefined;
  if (value === null) {
    if (nullable) return null;
    throw ApiError.badRequest(`${name} cannot be null`);
  }
  if (typeof value !== 'string' || !value.trim()) {
    throw ApiError.badRequest(`${name} must be a valid http or https URL`);
  }

  const trimmed = value.trim();
  if (trimmed.length > max) {
    throw ApiError.badRequest(`${name} must be at most ${max} characters`);
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    throw ApiError.badRequest(`${name} must be a valid http or https URL`);
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw ApiError.badRequest(`${name} must be a valid http or https URL`);
  }

  return trimmed;
}
