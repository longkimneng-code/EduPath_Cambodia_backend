import { ApiError } from '../utils/ApiError.js';

const textFields = {
  name: 200, shortName: 30, province: 100, address: 500, description: 5000,
  website: 500, email: 150, phone: 50, imageUrl: 500, logoUrl: 500,
  sourceUrl: 500, admissionRequirements: 5000,
};
const urlFields = ['website', 'imageUrl', 'logoUrl', 'sourceUrl'];

export function parseUniversityInput(input, current) {
  const body = input ?? {};
  if (typeof body !== 'object' || Array.isArray(body)) {
    throw ApiError.badRequest('University information must be an object.');
  }
  const includes = (field) => !current || Object.hasOwn(body, field);
  const university = {};
  for (const [field, max] of Object.entries(textFields)) {
    const raw = body[field];
    if (!includes(field)) continue;
    if (raw == null || raw === '') {
      if (current) university[field] = null;
      continue;
    }
    if (typeof raw !== 'string' || raw.trim().length > max) {
      throw ApiError.badRequest(`${field} must be text of up to ${max} characters.`);
    }
    if (raw.trim() || current) university[field] = raw.trim() || null;
  }
  for (const field of ['name', 'province', 'description']) {
    if (includes(field) && !university[field]) throw ApiError.badRequest(`${field} is required.`);
  }
  for (const field of urlFields) {
    if (!university[field]) continue;
    if (['imageUrl', 'logoUrl'].includes(field) && /^\/assets\/universities\/[a-zA-Z0-9._-]+\.(?:jpg|jpeg|png|webp|svg)$/i.test(university[field])) continue;
    let url;
    try {
      url = new URL(university[field]);
    } catch {
      throw ApiError.badRequest(`${field} must be a valid web URL.`);
    }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      throw ApiError.badRequest(`${field} must be an HTTP or HTTPS URL without credentials.`);
    }
  }
  if (university.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(university.email)) {
    throw ApiError.badRequest('Enter a valid university email address.');
  }
  if (includes('type')) {
    if (!['public', 'private'].includes(body.type)) throw ApiError.badRequest('Select public or private.');
    university.type = body.type;
  }
  if (university.name) {
    const slug = university.name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    if (!slug) throw ApiError.badRequest('University name must contain letters or numbers.');
    if (!current) university.slug = slug;
  }

  for (const field of ['departments', 'facilities']) {
    if (!includes(field)) continue;
    if (body[field] == null || body[field] === '') {
      if (current) university[field] = null;
      continue;
    }
    if (typeof body[field] !== 'string' || body[field].length > 3000) {
      throw ApiError.badRequest(`${field} must be a list of up to 3000 characters.`);
    }
    university[field] = body[field].split('\n').map((entry) => entry.trim()).filter(Boolean);
  }

  for (const [field, min, max, decimals] of [
    ['tuitionMin', 0, 99999999.99, 2], ['tuitionMax', 0, 99999999.99, 2],
    ['latitude', -90, 90, 7], ['longitude', -180, 180, 7],
  ]) {
    const raw = body[field];
    if (!includes(field)) continue;
    if (raw == null || raw === '') {
      if (current) university[field] = null;
      continue;
    }
    const number = Number(raw);
    if (!['number', 'string'].includes(typeof raw) || !new RegExp(`^-?\\d+(?:\\.\\d{1,${decimals}})?$`).test(String(raw))
        || !Number.isFinite(number) || number < min || number > max) {
      throw ApiError.badRequest(`Enter a valid value for ${field}.`);
    }
    university[field] = number;
  }
  const merged = (field) => Object.hasOwn(university, field) ? university[field] : current?.[field];
  const minTuition = merged('tuitionMin');
  const maxTuition = merged('tuitionMax');
  if ((includes('tuitionMin') || includes('tuitionMax'))
      && minTuition != null && maxTuition != null && Number(minTuition) > Number(maxTuition)) {
    throw ApiError.badRequest('Minimum tuition cannot exceed maximum tuition.');
  }
  if ((includes('latitude') || includes('longitude'))
      && (merged('latitude') == null) !== (merged('longitude') == null)) {
    throw ApiError.badRequest('Provide both latitude and longitude, or leave both blank.');
  }
  if (includes('currency')) {
    const currency = current ? body.currency : body.currency ?? 'USD';
    if (!['USD', 'KHR'].includes(currency)) throw ApiError.badRequest('Select USD or KHR.');
    university.currency = currency;
  }
  if (includes('tuitionPeriod')) {
    const period = current ? body.tuitionPeriod : body.tuitionPeriod ?? 'year';
    if (!['year', 'semester', 'program'].includes(period)) throw ApiError.badRequest('Select a tuition period.');
    university.tuitionPeriod = period;
  }
  return university;
}
