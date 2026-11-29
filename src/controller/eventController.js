import {
  createEvent,
  deleteEvent,
  getEventById,
  listEvents,
  updateEvent,
} from '../service/eventService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const GetEvents = asyncHandler(async (req, res) => {
  const result = await listEvents(req.query);
  return res.status(200).json(result);
});

export const GetEventById = asyncHandler(async (req, res) => {
  const event = await getEventById(req.params.id);
  return res.status(200).json({ data: event });
});

export const CreateEvent = asyncHandler(async (req, res) => {
  const event = await createEvent(req.body);
  return res.status(201).json({
    message: 'Event created successfully',
    data: event,
  });
});

export const UpdateEvent = asyncHandler(async (req, res) => {
  const event = await updateEvent(req.params.id, req.body);
  return res.status(200).json({
    message: 'Event updated successfully',
    data: event,
  });
});

export const DeleteEvent = asyncHandler(async (req, res) => {
  await deleteEvent(req.params.id);
  return res.status(200).json({
    message: 'Event deleted successfully',
  });
});
