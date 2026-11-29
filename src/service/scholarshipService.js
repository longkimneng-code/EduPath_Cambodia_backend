import { Op, literal } from 'sequelize';
import { Scholarship, University } from '../model/index.js';
import { ApiError } from '../utils/ApiError.js';
import {
  buildPagination,
  ensurePlainObject,
  escapeLike,
  parseBodyEnum,
  parseBodyString,
  parseDateOnly,
  parseOptionalQueryText,
  parseOptionalUrl,
  parsePositiveIntBody,
  parsePositiveIntParam,
  parseQueryEnum,
  parseQueryPagination,
  pickAlias,
} from '../utils/validation.js';

export const FUNDING_TYPES = ['full', 'partial', 'tuition_only', 'stipend'];
export const DEGREE_LEVELS = ['associate', 'bachelor', 'master', 'phd'];
export const SCHOLARSHIP_STATUSES = ['active', 'inactive', 'pending', 'expired'];
const SORT_OPTIONS = [
  'newest',
  'oldest',
  'title',
  'title_asc',
  'title_desc',
  'name',
  'name_desc',
  'deadline',
  'deadline_asc',
  'deadline_desc',
];

const UNIVERSITY_INCLUDE = {
  model: University,
  as: 'university',
  attributes: [
    'id',
    'name',
    'shortName',
    'slug',
    'type',
    'province',
    'logoUrl',
    'imageUrl',
    'website',
  ],
};

function getScholarshipOrder(sort) {
  switch (sort) {
    case 'oldest':
      return [
        ['created_at', 'ASC'],
        ['id', 'ASC'],
      ];
    case 'title':
    case 'title_asc':
    case 'name':
      return [
        ['title', 'ASC'],
        ['id', 'ASC'],
      ];
    case 'title_desc':
    case 'name_desc':
      return [
        ['title', 'DESC'],
        ['id', 'ASC'],
      ];
    case 'deadline':
    case 'deadline_asc':
      return [
        [literal('deadline IS NULL'), 'ASC'],
        ['deadline', 'ASC'],
        ['id', 'ASC'],
      ];
    case 'deadline_desc':
      return [
        [literal('deadline IS NULL'), 'ASC'],
        ['deadline', 'DESC'],
        ['id', 'DESC'],
      ];
    case 'newest':
    default:
      return [
        ['created_at', 'DESC'],
        ['id', 'DESC'],
      ];
  }
}

function parseScholarshipQuery(query) {
  const { page, limit, offset } = parseQueryPagination(query);

  const search = parseOptionalQueryText(query.search, 'search', 150);
  const rawUniversityId = pickAlias(query, ['universityId', 'university_id'], 'universityId');
  const universityId = parsePositiveIntParam(rawUniversityId, 'universityId');

  const rawFundingType = pickAlias(
    query,
    ['funding_type', 'fundingType', 'type'],
    'funding_type'
  );
  const fundingType = parseQueryEnum(rawFundingType, 'funding_type', FUNDING_TYPES);

  const rawDegreeLevel = pickAlias(query, ['degree_level', 'degreeLevel'], 'degree_level');
  const degreeLevel = parseQueryEnum(rawDegreeLevel, 'degree_level', DEGREE_LEVELS);

  const eligibility = parseOptionalQueryText(query.eligibility, 'eligibility', 150);
  const country = parseOptionalQueryText(query.country, 'country', 100);
  const provider = parseOptionalQueryText(query.provider, 'provider', 150);
  const status = parseQueryEnum(query.status, 'status', SCHOLARSHIP_STATUSES);

  const rawDeadlineBefore = pickAlias(
    query,
    ['deadlineBefore', 'deadline_before'],
    'deadlineBefore'
  );
  const rawDeadlineAfter = pickAlias(
    query,
    ['deadlineAfter', 'deadline_after'],
    'deadlineAfter'
  );
  const deadlineBefore = parseDateOnly(rawDeadlineBefore, 'deadlineBefore', { nullable: false });
  const deadlineAfter = parseDateOnly(rawDeadlineAfter, 'deadlineAfter', { nullable: false });

  if (deadlineBefore && deadlineAfter && deadlineAfter > deadlineBefore) {
    throw ApiError.badRequest('deadlineAfter must be less than or equal to deadlineBefore');
  }

  const sort = parseQueryEnum(query.sort, 'sort', SORT_OPTIONS) ?? 'newest';

  return {
    page,
    limit,
    offset,
    search,
    universityId,
    fundingType,
    degreeLevel,
    eligibility,
    country,
    provider,
    status,
    deadlineBefore,
    deadlineAfter,
    sort,
  };
}

function buildScholarshipWhere(filters) {
  const where = {};

  if (filters.search) {
    where.title = { [Op.like]: `%${escapeLike(filters.search)}%` };
  }
  if (filters.universityId !== undefined) {
    where.university_id = filters.universityId;
  }
  if (filters.fundingType) {
    where.funding_type = filters.fundingType;
  }
  if (filters.degreeLevel) {
    where.degree_level = filters.degreeLevel;
  }
  if (filters.eligibility) {
    where.eligibility = { [Op.like]: `%${escapeLike(filters.eligibility)}%` };
  }
  if (filters.country) {
    where.country = filters.country;
  }
  if (filters.provider) {
    where.provider = { [Op.like]: `%${escapeLike(filters.provider)}%` };
  }
  if (filters.status) {
    where.status = filters.status;
  }
  if (filters.deadlineBefore || filters.deadlineAfter) {
    where.deadline = {};
    if (filters.deadlineAfter) {
      where.deadline[Op.gte] = filters.deadlineAfter;
    }
    if (filters.deadlineBefore) {
      where.deadline[Op.lte] = filters.deadlineBefore;
    }
  }

  return where;
}

async function ensureUniversityExistsIfProvided(universityId) {
  if (universityId === undefined || universityId === null) {
    return;
  }
  const university = await University.findByPk(universityId, { attributes: ['id'] });
  if (!university) {
    throw ApiError.notFound('University not found');
  }
}

function parseScholarshipPayload(rawBody, { isUpdate = false } = {}) {
  const body = ensurePlainObject(rawBody);
  const payload = {};

  const rawUniversityId = pickAlias(body, ['university_id', 'universityId'], 'university_id');
  if (rawUniversityId !== undefined) {
    payload.university_id = parsePositiveIntBody(rawUniversityId, 'university_id', {
      nullable: true,
    });
  }

  const title = parseBodyString(body.title, 'title', {
    required: !isUpdate,
    nullable: false,
    allowEmpty: false,
    max: 255,
  });
  if (title !== undefined) {
    payload.title = title;
  }

  const provider = parseBodyString(body.provider, 'provider', {
    nullable: true,
    allowEmpty: true,
    max: 255,
  });
  if (provider !== undefined) {
    payload.provider = provider === '' ? null : provider;
  }

  const country = parseBodyString(body.country, 'country', {
    nullable: true,
    allowEmpty: true,
    max: 100,
  });
  if (country !== undefined) {
    payload.country = country === '' ? null : country;
  }

  const description = parseBodyString(body.description, 'description', {
    nullable: true,
    allowEmpty: true,
  });
  if (description !== undefined) {
    payload.description = description === '' ? null : description;
  }

  const eligibility = parseBodyString(body.eligibility, 'eligibility', {
    nullable: true,
    allowEmpty: true,
  });
  if (eligibility !== undefined) {
    payload.eligibility = eligibility === '' ? null : eligibility;
  }

  const rawFundingType = pickAlias(body, ['funding_type', 'fundingType'], 'funding_type');
  const fundingType = parseBodyEnum(rawFundingType, 'funding_type', FUNDING_TYPES, {
    nullable: false,
  });
  if (fundingType !== undefined) {
    payload.funding_type = fundingType;
  } else if (!isUpdate) {
    payload.funding_type = 'full';
  }

  const rawDegreeLevel = pickAlias(body, ['degree_level', 'degreeLevel'], 'degree_level');
  const degreeLevel = parseBodyEnum(rawDegreeLevel, 'degree_level', DEGREE_LEVELS, {
    nullable: true,
  });
  if (degreeLevel !== undefined) {
    payload.degree_level = degreeLevel;
  }

  const deadline = parseDateOnly(body.deadline, 'deadline', { nullable: true });
  if (deadline !== undefined) {
    payload.deadline = deadline;
  }

  const rawAppLink = pickAlias(
    body,
    ['application_link', 'applicationLink'],
    'application_link'
  );
  const applicationLink = parseOptionalUrl(rawAppLink, 'application_link', {
    nullable: true,
    max: 500,
  });
  if (applicationLink !== undefined) {
    payload.application_link = applicationLink;
  }

  const status = parseBodyEnum(body.status, 'status', SCHOLARSHIP_STATUSES, {
    nullable: false,
  });
  if (status !== undefined) {
    payload.status = status;
  } else if (!isUpdate) {
    payload.status = 'active';
  }

  if (isUpdate && Object.keys(payload).length === 0) {
    throw ApiError.badRequest('At least one valid scholarship field is required');
  }

  return payload;
}

export async function listScholarships(query = {}) {
  const parsed = parseScholarshipQuery(query);
  const { count, rows } = await Scholarship.findAndCountAll({
    where: buildScholarshipWhere(parsed),
    include: [UNIVERSITY_INCLUDE],
    order: getScholarshipOrder(parsed.sort),
    limit: parsed.limit,
    offset: parsed.offset,
  });

  return {
    data: rows,
    pagination: buildPagination(parsed.page, parsed.limit, count),
  };
}

export async function getScholarshipById(rawId) {
  const id = parsePositiveIntParam(String(rawId), 'id');
  const scholarship = await Scholarship.findByPk(id, {
    include: [UNIVERSITY_INCLUDE],
  });

  if (!scholarship) {
    throw ApiError.notFound('Scholarship not found');
  }

  return scholarship;
}

export async function createScholarship(rawBody) {
  const payload = parseScholarshipPayload(rawBody, { isUpdate: false });
  await ensureUniversityExistsIfProvided(payload.university_id);

  const created = await Scholarship.create(payload);
  return getScholarshipById(created.id);
}

export async function updateScholarship(rawId, rawBody) {
  const id = parsePositiveIntParam(String(rawId), 'id');
  const scholarship = await Scholarship.findByPk(id);

  if (!scholarship) {
    throw ApiError.notFound('Scholarship not found');
  }

  const updates = parseScholarshipPayload(rawBody, { isUpdate: true });
  await ensureUniversityExistsIfProvided(updates.university_id);

  scholarship.set(updates);
  await scholarship.save();

  return getScholarshipById(id);
}

export async function deleteScholarship(rawId) {
  const id = parsePositiveIntParam(String(rawId), 'id');
  const scholarship = await Scholarship.findByPk(id);

  if (!scholarship) {
    throw ApiError.notFound('Scholarship not found');
  }

  await scholarship.destroy();
}
