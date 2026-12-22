import sequelize from '../config/database.js';
import { Event, EventRegistration } from '../model/index.js';
import { ApiError } from '../utils/ApiError.js';
import { resolveStudentProfile } from '../utils/studentHelper.js';
import { parsePositiveIntParam } from '../utils/validation.js';
import { serializeEvent } from './eventService.js';

export async function getRegistration(userId, rawId) {
  const eventId = parsePositiveIntParam(rawId, 'id');
  const student = await resolveStudentProfile(userId);
  return EventRegistration.findOne({ where: { event_id: eventId, student_id: student.id } });
}

export async function registerForEvent(userId, rawId) {
  const eventId = parsePositiveIntParam(rawId, 'id');
  const student = await resolveStudentProfile(userId);
  return sequelize.transaction(async (transaction) => {
    const event = await Event.findByPk(eventId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!event) throw ApiError.notFound('Event not found');
    const where = { event_id: eventId, student_id: student.id };
    const previous = await EventRegistration.findOne({ where, transaction, lock: transaction.LOCK.UPDATE });
    if (previous && previous.status !== 'cancelled') return previous;
    if (!serializeEvent(event).can_register) {
      throw ApiError.conflict('Registration for this event is closed.');
    }
    if (previous) return previous.update({ status: 'registered', registered_at: new Date() }, { transaction });
    return EventRegistration.create(where, { transaction });
  });
}
