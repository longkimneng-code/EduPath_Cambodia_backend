import {
  checkSavedEvent,
  getSavedEvents,
  removeSavedEvent,
  saveEvent,
} from '../service/savedEventService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const GetSavedEvents = asyncHandler(async (req, res) => {
  const result = await getSavedEvents(req.user.id, req.query);
  return res.status(200).json(result);
});

export const SaveEvent = asyncHandler(async (req, res) => {
  const saved = await saveEvent(req.user.id, req.body);
  return res.status(201).json({
    message: 'Event saved successfully',
    data: saved,
  });
});

export const CheckSavedEvent = asyncHandler(async (req, res) => {
  const status = await checkSavedEvent(req.user.id, req.params.eventId);
  return res.status(200).json({ data: status });
});

export const RemoveSavedEvent = asyncHandler(async (req, res) => {
  await removeSavedEvent(req.user.id, req.params.eventId);
  return res.status(200).json({
    message: 'Saved event removed successfully',
  });
});
