import { Major, SavedMajor } from '../model/index.js';
import { createSavedResourceService } from '../utils/savedResourceHelper.js';

const MAJOR_INCLUDE = {
  model: Major,
  as: 'major',
  attributes: ['id', 'name', 'description', 'degreeLevel', 'createdAt', 'updatedAt'],
};

function getSavedMajorOrder(sort) {
  switch (sort) {
    case 'oldest':
      return [
        ['created_at', 'ASC'],
        ['id', 'ASC'],
      ];
    case 'name':
      return [
        [{ model: Major, as: 'major' }, 'name', 'ASC'],
        ['id', 'ASC'],
      ];
    case 'name_desc':
      return [
        [{ model: Major, as: 'major' }, 'name', 'DESC'],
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
  SavedModel: SavedMajor,
  TargetModel: Major,
  targetInclude: MAJOR_INCLUDE,
  foreignKey: 'major_id',
  bodyKeys: ['major_id', 'majorId'],
  paramName: 'majorId',
  targetName: 'Major',
  sortOptions: ['newest', 'oldest', 'name', 'name_desc'],
  getOrder: getSavedMajorOrder,
});

export const getSavedMajors = (userId, query) => service.list(userId, query);
export const saveMajor = (userId, body) => service.save(userId, body);
export const checkSavedMajor = (userId, majorId) => service.check(userId, majorId);
export const removeSavedMajor = (userId, majorId) => service.remove(userId, majorId);
