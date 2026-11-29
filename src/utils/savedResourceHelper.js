import { UniqueConstraintError } from 'sequelize';
import { ApiError } from './ApiError.js';
import { resolveStudentProfile } from './studentHelper.js';
import {
  buildPagination,
  ensurePlainObject,
  parsePositiveIntBody,
  parsePositiveIntParam,
  parseQueryEnum,
  parseQueryPagination,
  pickAlias,
} from './validation.js';

/**
 * Creates standard student-scoped list, save, check, and remove operations
 * for saved/bookmarked resources.
 */
export function createSavedResourceService({
  SavedModel,
  TargetModel,
  targetInclude,
  foreignKey,
  bodyKeys,
  paramName,
  targetName,
  sortOptions,
  getOrder,
  transformRow = null,
}) {
  const notFoundTargetMessage = `${targetName} not found`;
  const alreadySavedMessage = `${targetName} already saved`;
  const notSavedMessage = `Saved ${targetName.toLowerCase()} not found`;

  const formatRow = (row) => (transformRow ? transformRow(row) : row);

  return {
    async list(userId, query = {}) {
      const profile = await resolveStudentProfile(userId);
      const { page, limit, offset } = parseQueryPagination(query);
      const sort = parseQueryEnum(query.sort, 'sort', sortOptions) ?? 'newest';

      const { count, rows } = await SavedModel.findAndCountAll({
        where: { student_id: profile.id },
        include: [targetInclude],
        order: getOrder(sort),
        limit,
        offset,
      });

      return {
        data: rows.map(formatRow),
        pagination: buildPagination(page, limit, count),
      };
    },

    async save(userId, rawBody) {
      const profile = await resolveStudentProfile(userId);
      const body = ensurePlainObject(rawBody);
      const rawTargetId = pickAlias(body, bodyKeys, foreignKey);
      const targetId = parsePositiveIntBody(rawTargetId, foreignKey, {
        required: true,
        nullable: false,
      });

      const target = await TargetModel.findByPk(targetId, { attributes: ['id'] });
      if (!target) {
        throw ApiError.notFound(notFoundTargetMessage);
      }

      const existing = await SavedModel.findOne({
        where: {
          student_id: profile.id,
          [foreignKey]: targetId,
        },
      });
      if (existing) {
        throw ApiError.conflict(alreadySavedMessage);
      }

      let created;
      try {
        created = await SavedModel.create({
          student_id: profile.id,
          [foreignKey]: targetId,
        });
      } catch (error) {
        if (error instanceof UniqueConstraintError) {
          throw ApiError.conflict(alreadySavedMessage);
        }
        throw error;
      }

      const reloaded = await SavedModel.findByPk(created.id, {
        include: [targetInclude],
      });
      return formatRow(reloaded);
    },

    async check(userId, rawTargetId) {
      const profile = await resolveStudentProfile(userId);
      const targetId = parsePositiveIntParam(String(rawTargetId), paramName);

      const target = await TargetModel.findByPk(targetId, { attributes: ['id'] });
      if (!target) {
        throw ApiError.notFound(notFoundTargetMessage);
      }

      const saved = await SavedModel.findOne({
        where: {
          student_id: profile.id,
          [foreignKey]: targetId,
        },
        include: [targetInclude],
      });

      return {
        [foreignKey]: targetId,
        is_saved: Boolean(saved),
        saved: saved ? formatRow(saved) : null,
      };
    },

    async remove(userId, rawTargetId) {
      const profile = await resolveStudentProfile(userId);
      const targetId = parsePositiveIntParam(String(rawTargetId), paramName);

      const target = await TargetModel.findByPk(targetId, { attributes: ['id'] });
      if (!target) {
        throw ApiError.notFound(notFoundTargetMessage);
      }

      const saved = await SavedModel.findOne({
        where: {
          student_id: profile.id,
          [foreignKey]: targetId,
        },
      });
      if (!saved) {
        throw ApiError.notFound(notSavedMessage);
      }

      await saved.destroy();
    },
  };
}
