import { Op, UniqueConstraintError } from 'sequelize';
import { University } from '../model/index.js';
import { ApiError } from '../utils/ApiError.js';
import {
  ensurePlainObject,
  parseBodyBoolean,
  parseBodyString,
  parseOptionalUrl,
  parsePositiveIntParam,
} from '../utils/validation.js';

const fields = {
  name: (body, required) => parseBodyString(body.name, 'name', { required, nullable: false, max: 200 }),
  slug: (body, required) => parseBodyString(body.slug, 'slug', { required, nullable: false, max: 200 }),
  shortName: (body) => parseBodyString(body.shortName, 'shortName', { nullable: true, allowEmpty: true, max: 30 }),
  description: (body) => parseBodyString(body.description, 'description', { nullable: true, allowEmpty: true }),
  province: (body, required) => parseBodyString(body.province, 'province', { required, nullable: false, max: 100 }),
  address: (body) => parseBodyString(body.address, 'address', { nullable: true, allowEmpty: true, max: 500 }),
  website: (body) => parseOptionalUrl(body.website, 'website', { nullable: true }),
  imageUrl: (body) => parseOptionalUrl(body.imageUrl, 'imageUrl', { nullable: true }),
  logoUrl: (body) => parseOptionalUrl(body.logoUrl, 'logoUrl', { nullable: true }),
  email: (body) => parseBodyString(body.email, 'email', { nullable: true, allowEmpty: true, max: 150 }),
  phone: (body) => parseBodyString(body.phone, 'phone', { nullable: true, allowEmpty: true, max: 50 }),
};

function universityPayload(rawBody, { update = false } = {}) {
  const body = ensurePlainObject(rawBody);
  const result = {};
  for (const [key, parse] of Object.entries(fields)) {
    const value = parse(body, !update && ['name', 'slug', 'province'].includes(key));
    if (value !== undefined) result[key] = value === '' ? null : value;
  }

  if (body.type !== undefined) {
    if (!['public', 'private'].includes(body.type)) throw ApiError.badRequest('type must be public or private');
    result.type = body.type;
  } else if (!update) result.type = 'private';

  if (body.isFeatured !== undefined) result.isFeatured = parseBodyBoolean(body.isFeatured, 'isFeatured');
  if (body.tuitionMin !== undefined) result.tuitionMin = tuitionValue(body.tuitionMin, 'tuitionMin');
  if (body.tuitionMax !== undefined) result.tuitionMax = tuitionValue(body.tuitionMax, 'tuitionMax');
  if (result.tuitionMin != null && result.tuitionMax != null && Number(result.tuitionMin) > Number(result.tuitionMax)) {
    throw ApiError.badRequest('tuitionMin must be less than or equal to tuitionMax');
  }

  if (update && Object.keys(result).length === 0) throw ApiError.badRequest('At least one university field is required');
  return result;
}

function tuitionValue(value, name) {
  if (value === null || value === '') return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > 99999999.99) throw ApiError.badRequest(`${name} must be a non-negative amount`);
  return number;
}

function conflict(error) {
  if (error instanceof UniqueConstraintError) throw ApiError.conflict('A university with that slug already exists');
  throw error;
}

export async function createUniversity(rawBody) {
  const payload = universityPayload(rawBody);
  try { return await University.create(payload); } catch (error) { conflict(error); }
}

export async function updateUniversity(rawId, rawBody) {
  const id = parsePositiveIntParam(String(rawId), 'id');
  const university = await University.findByPk(id);
  if (!university) throw ApiError.notFound('University not found');
  const payload = universityPayload(rawBody, { update: true });
  try { await university.update(payload); return university; } catch (error) { conflict(error); }
}

export async function deleteUniversity(rawId) {
  const id = parsePositiveIntParam(String(rawId), 'id');
  const university = await University.findByPk(id);
  if (!university) throw ApiError.notFound('University not found');
  await university.destroy();
}

export async function findDuplicateUniversitySlug(slug, excludingId) {
  return University.findOne({ where: { slug, ...(excludingId ? { id: { [Op.ne]: excludingId } } : {}) } });
}
