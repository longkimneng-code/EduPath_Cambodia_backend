import { ForeignKeyConstraintError, UniqueConstraintError } from 'sequelize';
import { ApiError } from '../utils/ApiError.js';
import { parseUniversityInput } from './universityInput.js';
import { universityRepository } from '../repository/universityRepository.js';
import { parseUniversityQuery, positiveInteger, RequestError } from './discoveryQuery.js';

const unsafeDeletion = () => ApiError.serviceUnavailable('University deletion is unavailable because linked records could not be checked safely.');

export function createUniversityService(repository = universityRepository) {
  return {
    async create(input) {
      const values = parseUniversityInput(input);
      try {
        return { data: await repository.create(values) };
      } catch (error) {
        if (error instanceof UniqueConstraintError) {
          throw ApiError.conflict('A university with that name already exists.');
        }
        throw error;
      }
    },
    async update(value, input) {
      const id = positiveInteger(value, 'id');
      const result = await repository.update(id, current => parseUniversityInput(input, current));
      if (!result) throw ApiError.notFound('University not found.');
      if (result.duplicate) throw ApiError.conflict('A university with that name already exists.');
      return { data: result.university };
    },
    async deleteCapability() {
      try {
        await repository.assertDeleteSupport();
      } catch (error) {
        if (error instanceof ApiError) throw error;
        throw unsafeDeletion();
      }
      return { guardedUniversityDeletion: 1 };
    },
    async remove(value) {
      const id = positiveInteger(value, 'id');
      const conflict = () => ApiError.conflict('This university cannot be deleted because it has linked records.');
      let result;
      try {
        result = await repository.destroy(id);
      } catch (error) {
        if (error instanceof ForeignKeyConstraintError) throw conflict();
        if (error instanceof ApiError) throw error;
        throw unsafeDeletion();
      }
      if (!result) throw ApiError.notFound('University not found.');
      if (result.linked) throw conflict();
      return { message: 'University removed.' };
    },
    async list(query) {
      const parsed = parseUniversityQuery(query);
      const { count, rows } = await repository.list(parsed);
      return { data: rows, pagination: {
        page: parsed.page, limit: parsed.limit, total: count,
        totalPages: Math.ceil(count / parsed.limit),
      } };
    },
    async detail(value) {
      const id = positiveInteger(value, 'id');
      const university = await repository.findById(id);
      if (!university) throw new RequestError('University not found', 404);
      return { data: university };
    },
    async filters() { return { data: await repository.filters() }; },
    async homepage(query) {
      const limit = positiveInteger(query.limit, 'limit', 4, 12);
      return { data: await repository.homepage(limit) };
    },
  };
}
