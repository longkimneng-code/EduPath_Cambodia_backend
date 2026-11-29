import { Op, fn, col } from 'sequelize';
import { Event, EventRegistration, University } from '../model/index.js';
import { ApiError } from '../utils/ApiError.js';
import {
  buildPagination,
  ensurePlainObject,
  escapeLike,
  parseBodyBoolean,
  parseBodyEnum,
  parseBodyString,
  parseDateOnly,
  parseDateTime,
  parseOptionalQueryText,
  parsePositiveIntBody,
  parsePositiveIntParam,
  parseQueryBoolean,
  parseQueryEnum,
  parseQueryPagination,
  pickAlias,
} from '../utils/validation.js';

export const EVENT_TYPES = ['workshop', 'seminar', 'open_house', 'webinar', 'fair', 'other'];
export const EVENT_STATUSES = ['active', 'inactive', 'pending', 'cancelled'];
const TIMEFRAME_OPTIONS = ['upcoming', 'ongoing', 'expired', 'past', 'all'];
const SORT_OPTIONS = [
  'start_asc',
  'start_desc',
  'date_asc',
  'date_desc',
  'upcoming',
  'newest',
  'oldest',
  'title',
  'title_asc',
  'title_desc',
  'name',
  'name_desc',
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

export function serializeEvent(event, registrationCount) {
  const plain = typeof event.toJSON === 'function' ? event.toJSON() : { ...event };
  const nowMs = Date.now();
  const startMs = plain.start_datetime ? new Date(plain.start_datetime).getTime() : null;
  const endMs = plain.end_datetime ? new Date(plain.end_datetime).getTime() : null;
  const effectiveEndMs = endMs ?? startMs;

  const isExpired = effectiveEndMs !== null ? effectiveEndMs < nowMs : false;
  const isOngoing = Boolean(
    startMs !== null &&
      endMs !== null &&
      startMs <= nowMs &&
      endMs >= nowMs &&
      plain.status === 'active'
  );
  const isUpcoming = Boolean(
    !isExpired && startMs !== null && startMs > nowMs && plain.status === 'active'
  );
  const canRegister = Boolean(
    plain.registration_enabled && !isExpired && plain.status === 'active'
  );

  const result = {
    ...plain,
    is_expired: isExpired,
    is_ongoing: isOngoing,
    is_upcoming: isUpcoming,
    can_register: canRegister,
  };
  if (registrationCount !== undefined) {
    result.registration_count = registrationCount;
  }
  return result;
}

function getEventOrder(sort) {
  switch (sort) {
    case 'start_desc':
    case 'date_desc':
      return [
        ['start_datetime', 'DESC'],
        ['id', 'DESC'],
      ];
    case 'newest':
      return [
        ['created_at', 'DESC'],
        ['id', 'DESC'],
      ];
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
    case 'start_asc':
    case 'date_asc':
    case 'upcoming':
    default:
      return [
        ['start_datetime', 'ASC'],
        ['id', 'ASC'],
      ];
  }
}

function parseEventQuery(query) {
  const { page, limit, offset } = parseQueryPagination(query);

  const search = parseOptionalQueryText(query.search, 'search', 150);
  const rawUniversityId = pickAlias(query, ['universityId', 'university_id'], 'universityId');
  const universityId = parsePositiveIntParam(rawUniversityId, 'universityId');

  const rawEventType = pickAlias(query, ['event_type', 'eventType', 'type'], 'event_type');
  const eventType = parseQueryEnum(rawEventType, 'event_type', EVENT_TYPES);

  const status = parseQueryEnum(query.status, 'status', EVENT_STATUSES);

  const date = parseDateOnly(query.date, 'date', { nullable: false });

  const rawStartDate = pickAlias(query, ['startDate', 'dateFrom', 'from'], 'startDate');
  const rawEndDate = pickAlias(query, ['endDate', 'dateTo', 'to'], 'endDate');
  const startDate = parseDateTime(rawStartDate, 'startDate');
  const endDate = parseDateTime(rawEndDate, 'endDate', { endOfDayIfDateOnly: true });

  if (startDate && endDate && startDate.getTime() > endDate.getTime()) {
    throw ApiError.badRequest('startDate must be less than or equal to endDate');
  }

  const upcoming = parseQueryBoolean(query.upcoming, 'upcoming');
  const expired = parseQueryBoolean(query.expired, 'expired');
  const timeframe = parseQueryEnum(query.timeframe, 'timeframe', TIMEFRAME_OPTIONS);

  if (upcoming !== undefined && expired !== undefined && upcoming === expired) {
    throw ApiError.badRequest('upcoming and expired cannot have the same value');
  }
  if (timeframe !== undefined && (upcoming !== undefined || expired !== undefined)) {
    throw ApiError.badRequest('timeframe cannot be combined with upcoming or expired');
  }

  const sort = parseQueryEnum(query.sort, 'sort', SORT_OPTIONS) ?? 'start_asc';

  return {
    page,
    limit,
    offset,
    search,
    universityId,
    eventType,
    status,
    date,
    startDate,
    endDate,
    upcoming,
    expired,
    timeframe,
    sort,
  };
}

function buildEventWhere(filters) {
  const andClauses = [];
  const now = new Date();

  if (filters.search) {
    andClauses.push({ title: { [Op.like]: `%${escapeLike(filters.search)}%` } });
  }
  if (filters.universityId !== undefined) {
    andClauses.push({ university_id: filters.universityId });
  }
  if (filters.eventType) {
    andClauses.push({ event_type: filters.eventType });
  }
  if (filters.status) {
    andClauses.push({ status: filters.status });
  }

  if (filters.date) {
    const dayStart = new Date(`${filters.date}T00:00:00.000Z`);
    const dayEnd = new Date(`${filters.date}T23:59:59.999Z`);
    andClauses.push({ start_datetime: { [Op.lte]: dayEnd } });
    andClauses.push({
      [Op.or]: [
        { end_datetime: { [Op.gte]: dayStart } },
        { end_datetime: null, start_datetime: { [Op.gte]: dayStart } },
      ],
    });
  }

  if (filters.startDate) {
    andClauses.push({ start_datetime: { [Op.gte]: filters.startDate } });
  }
  if (filters.endDate) {
    andClauses.push({ start_datetime: { [Op.lte]: filters.endDate } });
  }

  const notExpiredClause = {
    [Op.or]: [
      { end_datetime: { [Op.gte]: now } },
      { end_datetime: null, start_datetime: { [Op.gte]: now } },
    ],
  };
  const expiredClause = {
    [Op.or]: [
      { end_datetime: { [Op.lt]: now } },
      { end_datetime: null, start_datetime: { [Op.lt]: now } },
    ],
  };

  if (filters.upcoming === true || filters.timeframe === 'upcoming') {
    if (filters.timeframe === 'upcoming') {
      andClauses.push({ start_datetime: { [Op.gt]: now } });
    } else {
      andClauses.push(notExpiredClause);
    }
    if (!filters.status) {
      andClauses.push({ status: 'active' });
    }
  } else if (
    filters.upcoming === false ||
    filters.expired === true ||
    filters.timeframe === 'expired' ||
    filters.timeframe === 'past'
  ) {
    andClauses.push(expiredClause);
  } else if (filters.expired === false) {
    andClauses.push(notExpiredClause);
  } else if (filters.timeframe === 'ongoing') {
    andClauses.push({
      start_datetime: { [Op.lte]: now },
      end_datetime: { [Op.gte]: now },
    });
    if (!filters.status) {
      andClauses.push({ status: 'active' });
    }
  }

  if (andClauses.length === 0) {
    return {};
  }
  if (andClauses.length === 1) {
    return andClauses[0];
  }
  return { [Op.and]: andClauses };
}

async function ensureUniversityExists(universityId) {
  const university = await University.findByPk(universityId, { attributes: ['id'] });
  if (!university) {
    throw ApiError.notFound('University not found');
  }
}

function parseEventPayload(rawBody, { isUpdate = false } = {}) {
  const body = ensurePlainObject(rawBody);
  const payload = {};

  const rawUniversityId = pickAlias(body, ['university_id', 'universityId'], 'university_id');
  const universityId = parsePositiveIntBody(rawUniversityId, 'university_id', {
    required: !isUpdate,
    nullable: false,
  });
  if (universityId !== undefined) {
    payload.university_id = universityId;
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

  const description = parseBodyString(body.description, 'description', {
    nullable: true,
    allowEmpty: true,
  });
  if (description !== undefined) {
    payload.description = description === '' ? null : description;
  }

  const rawEventType = pickAlias(body, ['event_type', 'eventType'], 'event_type');
  const eventType = parseBodyEnum(rawEventType, 'event_type', EVENT_TYPES, {
    nullable: false,
  });
  if (eventType !== undefined) {
    payload.event_type = eventType;
  } else if (!isUpdate) {
    payload.event_type = 'workshop';
  }

  const rawStart = pickAlias(body, ['start_datetime', 'startDatetime'], 'start_datetime');
  const startDatetime = parseDateTime(rawStart, 'start_datetime', {
    required: !isUpdate,
    nullable: false,
  });
  if (startDatetime !== undefined) {
    payload.start_datetime = startDatetime;
  }

  const rawEnd = pickAlias(body, ['end_datetime', 'endDatetime'], 'end_datetime');
  const endDatetime = parseDateTime(rawEnd, 'end_datetime', {
    required: false,
    nullable: true,
  });
  if (endDatetime !== undefined) {
    payload.end_datetime = endDatetime;
  }

  const location = parseBodyString(body.location, 'location', {
    nullable: true,
    allowEmpty: true,
    max: 255,
  });
  if (location !== undefined) {
    payload.location = location === '' ? null : location;
  }

  const rawRegEnabled = pickAlias(
    body,
    ['registration_enabled', 'registrationEnabled'],
    'registration_enabled'
  );
  const registrationEnabled = parseBodyBoolean(rawRegEnabled, 'registration_enabled');
  if (registrationEnabled !== undefined) {
    payload.registration_enabled = registrationEnabled;
  } else if (!isUpdate) {
    payload.registration_enabled = true;
  }

  const status = parseBodyEnum(body.status, 'status', EVENT_STATUSES, {
    nullable: false,
  });
  if (status !== undefined) {
    payload.status = status;
  } else if (!isUpdate) {
    payload.status = 'active';
  }

  if (isUpdate && Object.keys(payload).length === 0) {
    throw ApiError.badRequest('At least one valid event field is required');
  }

  return payload;
}

async function fetchRegistrationCounts(eventIds) {
  if (eventIds.length === 0) {
    return new Map();
  }
  const counts = await EventRegistration.findAll({
    attributes: ['event_id', [fn('COUNT', col('id')), 'count']],
    where: {
      event_id: { [Op.in]: eventIds },
      status: { [Op.ne]: 'cancelled' },
    },
    group: ['event_id'],
    raw: true,
  });

  const countMap = new Map();
  for (const row of counts) {
    countMap.set(Number(row.event_id), Number(row.count));
  }
  return countMap;
}

export async function listEvents(query = {}) {
  const parsed = parseEventQuery(query);
  const { count, rows } = await Event.findAndCountAll({
    where: buildEventWhere(parsed),
    include: [UNIVERSITY_INCLUDE],
    order: getEventOrder(parsed.sort),
    limit: parsed.limit,
    offset: parsed.offset,
  });

  const countMap = await fetchRegistrationCounts(rows.map((row) => row.id));
  const data = rows.map((row) => serializeEvent(row, countMap.get(row.id) || 0));

  return {
    data,
    pagination: buildPagination(parsed.page, parsed.limit, count),
  };
}

export async function getEventById(rawId) {
  const id = parsePositiveIntParam(String(rawId), 'id');
  const event = await Event.findByPk(id, {
    include: [UNIVERSITY_INCLUDE],
  });

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const registrationCount = await EventRegistration.count({
    where: {
      event_id: id,
      status: { [Op.ne]: 'cancelled' },
    },
  });

  return serializeEvent(event, registrationCount);
}

export async function createEvent(rawBody) {
  const payload = parseEventPayload(rawBody, { isUpdate: false });

  if (
    payload.end_datetime !== undefined &&
    payload.end_datetime !== null &&
    payload.end_datetime.getTime() < payload.start_datetime.getTime()
  ) {
    throw ApiError.badRequest('end_datetime must be greater than or equal to start_datetime');
  }

  await ensureUniversityExists(payload.university_id);

  const created = await Event.create(payload);
  return getEventById(created.id);
}

export async function updateEvent(rawId, rawBody) {
  const id = parsePositiveIntParam(String(rawId), 'id');
  const event = await Event.findByPk(id);

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const updates = parseEventPayload(rawBody, { isUpdate: true });

  if (updates.university_id !== undefined) {
    await ensureUniversityExists(updates.university_id);
  }

  const effectiveStart = updates.start_datetime ?? new Date(event.start_datetime);
  const effectiveEnd =
    updates.end_datetime !== undefined
      ? updates.end_datetime
      : event.end_datetime
        ? new Date(event.end_datetime)
        : null;

  if (effectiveEnd !== null && effectiveEnd.getTime() < effectiveStart.getTime()) {
    throw ApiError.badRequest('end_datetime must be greater than or equal to start_datetime');
  }

  event.set(updates);
  await event.save();

  return getEventById(id);
}

export async function deleteEvent(rawId) {
  const id = parsePositiveIntParam(String(rawId), 'id');
  const event = await Event.findByPk(id);

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  await event.destroy();
}
