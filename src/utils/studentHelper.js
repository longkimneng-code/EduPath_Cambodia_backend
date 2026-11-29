import { StudentProfile } from '../model/index.js';
import { ApiError } from './ApiError.js';

/**
 * Resolves the StudentProfile record for an authenticated user ID.
 * Never trusts client-supplied student IDs.
 */
export async function resolveStudentProfile(userId) {
  if (!userId) {
    throw ApiError.unauthorized('Authentication required');
  }

  const profile = await StudentProfile.findOne({
    where: { user_id: userId },
  });

  if (!profile) {
    throw ApiError.notFound('Student profile not found');
  }

  return profile;
}
