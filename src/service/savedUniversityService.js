import { Favorite, University } from '../model/index.js';
import { createSavedResourceService } from '../utils/savedResourceHelper.js';

const UNIVERSITY_INCLUDE = {
  model: University,
  as: 'university',
  attributes: [
    'id',
    'slug',
    'name',
    'shortName',
    'description',
    'type',
    'province',
    'imageUrl',
    'logoUrl',
    'tuitionMin',
    'tuitionMax',
    'currency',
    'tuitionPeriod',
    'isFeatured',
    'website',
    'sourceUrl',
    'informationVerifiedAt',
  ],
};

function getSavedUniversityOrder(sort) {
  switch (sort) {
    case 'oldest':
      return [
        ['created_at', 'ASC'],
        ['id', 'ASC'],
      ];
    case 'name':
      return [
        [{ model: University, as: 'university' }, 'name', 'ASC'],
        ['id', 'ASC'],
      ];
    case 'name_desc':
      return [
        [{ model: University, as: 'university' }, 'name', 'DESC'],
        ['id', 'ASC'],
      ];
    case 'newest':
    default:
      return [
        ['created_at', 'DESC'],
        ['id', 'DESC'],
      ];
  }
}

const service = createSavedResourceService({
  SavedModel: Favorite,
  TargetModel: University,
  targetInclude: UNIVERSITY_INCLUDE,
  foreignKey: 'university_id',
  bodyKeys: ['university_id', 'universityId'],
  paramName: 'universityId',
  targetName: 'University',
  sortOptions: ['newest', 'oldest', 'name', 'name_desc'],
  getOrder: getSavedUniversityOrder,
});

export const getSavedUniversities = (userId, query) => service.list(userId, query);
export const saveUniversity = (userId, body) => service.save(userId, body);
export const checkSavedUniversity = (userId, universityId) => service.check(userId, universityId);
export const removeSavedUniversity = (userId, universityId) => service.remove(userId, universityId);
