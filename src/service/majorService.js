import { Op, UniqueConstraintError } from 'sequelize';
import sequelize from '../config/database.js';
import { Major, University, UniversityMajor } from '../model/index.js';
import { ApiError } from '../utils/ApiError.js';
import {
  buildPagination,
  ensurePlainObject,
  escapeLike,
  parseBodyString,
  parseOptionalQueryText,
  parsePositiveIntBody,
  parsePositiveIntParam,
  parseQueryEnum,
  parseQueryPagination,
  pickAlias,
} from '../utils/validation.js';

const SORT_OPTIONS = ['name', 'name_asc', 'name_desc', 'newest', 'oldest'];

const UNIVERSITY_INCLUDE = {
  model: University,
  as: 'universities',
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
  through: { attributes: [] },
};

function getMajorOrder(sort) {
  switch (sort) {
    case 'name_desc':
      return [
        ['name', 'DESC'],
        ['id', 'ASC'],
      ];
    case 'newest':
      return [
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ];
    case 'oldest':
      return [
        ['createdAt', 'ASC'],
        ['id', 'ASC'],
      ];
    case 'name':
    case 'name_asc':
    default:
      return [
        ['name', 'ASC'],
        ['id', 'ASC'],
      ];
  }
}

function parseMajorQuery(query) {
  const { page, limit, offset } = parseQueryPagination(query);
  const search = parseOptionalQueryText(query.search, 'search', 150);

  const rawDegreeLevel = pickAlias(query, ['degreeLevel', 'degree_level'], 'degreeLevel');
  const degreeLevel = parseOptionalQueryText(rawDegreeLevel, 'degreeLevel', 50);

  const rawUniversityId = pickAlias(query, ['universityId', 'university_id'], 'universityId');
  const universityId = parsePositiveIntParam(rawUniversityId, 'universityId');

  const sort = parseQueryEnum(query.sort, 'sort', SORT_OPTIONS) ?? 'name';

  return {
    page,
    limit,
    offset,
    search,
    degreeLevel,
    universityId,
    sort,
  };
}

function parseUniversityIdsArray(rawValue) {
  if (rawValue === undefined) return undefined;
  if (!Array.isArray(rawValue)) {
    throw ApiError.badRequest('universityIds must be an array of positive integers');
  }
  const uniqueIds = new Set();
  for (const item of rawValue) {
    uniqueIds.add(parsePositiveIntBody(item, 'universityIds[]', { nullable: false }));
  }
  return Array.from(uniqueIds);
}

async function ensureUniversitiesExist(universityIds) {
  if (!universityIds || universityIds.length === 0) return;
  const found = await University.findAll({
    where: { id: { [Op.in]: universityIds } },
    attributes: ['id'],
    raw: true,
  });
  if (found.length !== universityIds.length) {
    throw ApiError.notFound('One or more referenced universities were not found');
  }
}

function parseMajorPayload(rawBody, { isUpdate = false } = {}) {
  const body = ensurePlainObject(rawBody);
  const updates = {};

  const name = parseBodyString(body.name, 'name', {
    required: !isUpdate,
    nullable: false,
    allowEmpty: false,
    max: 150,
  });
  if (name !== undefined) {
    updates.name = name;
  }

  const description = parseBodyString(body.description, 'description', {
    nullable: true,
    allowEmpty: true,
  });
  if (description !== undefined) {
    updates.description = description === '' ? null : description;
  }

  const rawDegreeLevel = pickAlias(body, ['degreeLevel', 'degree_level'], 'degreeLevel');
  const degreeLevel = parseBodyString(rawDegreeLevel, 'degreeLevel', {
    nullable: true,
    allowEmpty: true,
    max: 50,
  });
  if (degreeLevel !== undefined) {
    updates.degreeLevel = degreeLevel === '' ? null : degreeLevel;
  }

  const rawUniversityIds = pickAlias(body, ['universityIds', 'university_ids'], 'universityIds');
  const universityIds = parseUniversityIdsArray(rawUniversityIds);

  if (isUpdate && Object.keys(updates).length === 0 && universityIds === undefined) {
    throw ApiError.badRequest('At least one valid major field is required');
  }

  return { updates, universityIds };
}

export async function listMajors(query = {}) {
  const parsed = parseMajorQuery(query);
  const where = {};

  if (parsed.search) {
    where.name = { [Op.like]: `%${escapeLike(parsed.search)}%` };
  }
  if (parsed.degreeLevel) {
    where.degreeLevel = parsed.degreeLevel;
  }
  if (parsed.universityId !== undefined) {
    const joins = await UniversityMajor.findAll({
      where: { universityId: parsed.universityId },
      attributes: ['majorId'],
      raw: true,
    });
    where.id = { [Op.in]: joins.map((row) => row.majorId) };
  }

  const { count, rows } = await Major.findAndCountAll({
    where,
    include: [UNIVERSITY_INCLUDE],
    distinct: true,
    order: getMajorOrder(parsed.sort),
    limit: parsed.limit,
    offset: parsed.offset,
  });

  return {
    data: rows,
    pagination: buildPagination(parsed.page, parsed.limit, count),
  };
}

export async function getMajorById(rawId) {
  const id = parsePositiveIntParam(String(rawId), 'id');
  const major = await Major.findByPk(id, {
    include: [UNIVERSITY_INCLUDE],
  });

  if (!major) {
    throw ApiError.notFound('Major not found');
  }

  return major;
}

export async function createMajor(rawBody) {
  const { updates, universityIds } = parseMajorPayload(rawBody, { isUpdate: false });

  const existing = await Major.findOne({
    where: { name: updates.name },
    attributes: ['id'],
  });
  if (existing) {
    throw ApiError.conflict('Major name already exists');
  }

  await ensureUniversitiesExist(universityIds);

  let created;
  try {
    created = await sequelize.transaction(async (transaction) => {
      const major = await Major.create(updates, { transaction });
      if (universityIds !== undefined) {
        await major.setUniversities(universityIds, { transaction });
      }
      return major;
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw ApiError.conflict('Major name already exists');
    }
    throw error;
  }

  return getMajorById(created.id);
}

export async function updateMajor(rawId, rawBody) {
  const id = parsePositiveIntParam(String(rawId), 'id');
  const major = await Major.findByPk(id);

  if (!major) {
    throw ApiError.notFound('Major not found');
  }

  const { updates, universityIds } = parseMajorPayload(rawBody, { isUpdate: true });

  if (updates.name !== undefined) {
    const duplicate = await Major.findOne({
      where: {
        name: updates.name,
        id: { [Op.ne]: id },
      },
      attributes: ['id'],
    });
    if (duplicate) {
      throw ApiError.conflict('Major name already exists');
    }
  }

  await ensureUniversitiesExist(universityIds);

  try {
    await sequelize.transaction(async (transaction) => {
      if (Object.keys(updates).length > 0) {
        major.set(updates);
        await major.save({ transaction });
      }
      if (universityIds !== undefined) {
        await major.setUniversities(universityIds, { transaction });
      }
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw ApiError.conflict('Major name already exists');
    }
    throw error;
  }

  return getMajorById(id);
}

export async function deleteMajor(rawId) {
  const id = parsePositiveIntParam(String(rawId), 'id');
  const major = await Major.findByPk(id);

  if (!major) {
    throw ApiError.notFound('Major not found');
  }

  await major.destroy();
}
