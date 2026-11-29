import { literal } from 'sequelize';
import { SavedScholarship, Scholarship, University } from '../model/index.js';
import { createSavedResourceService } from '../utils/savedResourceHelper.js';

const SCHOLARSHIP_INCLUDE = {
  model: Scholarship,
  as: 'scholarship',
  include: [
    {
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
    },
  ],
};

function getSavedScholarshipOrder(sort) {
  switch (sort) {
    case 'oldest':
      return [
        ['created_at', 'ASC'],
        ['id', 'ASC'],
      ];
    case 'title':
      return [
        [{ model: Scholarship, as: 'scholarship' }, 'title', 'ASC'],
        ['id', 'ASC'],
      ];
    case 'title_desc':
      return [
        [{ model: Scholarship, as: 'scholarship' }, 'title', 'DESC'],
        ['id', 'ASC'],
      ];
    case 'deadline_asc':
      return [
        [literal('`scholarship`.`deadline` IS NULL'), 'ASC'],
        [{ model: Scholarship, as: 'scholarship' }, 'deadline', 'ASC'],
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
  SavedModel: SavedScholarship,
  TargetModel: Scholarship,
  targetInclude: SCHOLARSHIP_INCLUDE,
  foreignKey: 'scholarship_id',
  bodyKeys: ['scholarship_id', 'scholarshipId'],
  paramName: 'scholarshipId',
  targetName: 'Scholarship',
  sortOptions: ['newest', 'oldest', 'title', 'title_desc', 'deadline_asc'],
  getOrder: getSavedScholarshipOrder,
});

export const getSavedScholarships = (userId, query) => service.list(userId, query);
export const saveScholarship = (userId, body) => service.save(userId, body);
export const checkSavedScholarship = (userId, scholarshipId) =>
  service.check(userId, scholarshipId);
export const removeSavedScholarship = (userId, scholarshipId) =>
  service.remove(userId, scholarshipId);
