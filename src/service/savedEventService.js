import { Event, SavedEvent, University } from '../model/index.js';
import { createSavedResourceService } from '../utils/savedResourceHelper.js';
import { serializeEvent } from './eventService.js';

const EVENT_INCLUDE = {
  model: Event,
  as: 'event',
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

function getSavedEventOrder(sort) {
  switch (sort) {
    case 'oldest':
      return [
        ['created_at', 'ASC'],
        ['id', 'ASC'],
      ];
    case 'start_asc':
      return [
        [{ model: Event, as: 'event' }, 'start_datetime', 'ASC'],
        ['id', 'ASC'],
      ];
    case 'start_desc':
      return [
        [{ model: Event, as: 'event' }, 'start_datetime', 'DESC'],
        ['id', 'DESC'],
      ];
    case 'title':
      return [
        [{ model: Event, as: 'event' }, 'title', 'ASC'],
        ['id', 'ASC'],
      ];
    case 'title_desc':
      return [
        [{ model: Event, as: 'event' }, 'title', 'DESC'],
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

function transformSavedEvent(row) {
  const plain = typeof row.toJSON === 'function' ? row.toJSON() : { ...row };
  if (plain.event) {
    plain.event = serializeEvent(plain.event);
  }
  return plain;
}

const service = createSavedResourceService({
  SavedModel: SavedEvent,
  TargetModel: Event,
  targetInclude: EVENT_INCLUDE,
  foreignKey: 'event_id',
  bodyKeys: ['event_id', 'eventId'],
  paramName: 'eventId',
  targetName: 'Event',
  sortOptions: ['newest', 'oldest', 'start_asc', 'start_desc', 'title', 'title_desc'],
  getOrder: getSavedEventOrder,
  transformRow: transformSavedEvent,
});

export const getSavedEvents = (userId, query) => service.list(userId, query);
export const saveEvent = (userId, body) => service.save(userId, body);
export const checkSavedEvent = (userId, eventId) => service.check(userId, eventId);
export const removeSavedEvent = (userId, eventId) => service.remove(userId, eventId);
