import {
  checkSavedUniversity,
  getSavedUniversities,
  removeSavedUniversity,
  saveUniversity,
} from '../service/savedUniversityService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const GetSavedUniversities = asyncHandler(async (req, res) => {
  const result = await getSavedUniversities(req.user.id, req.query);
  return res.status(200).json(result);
});

export const SaveUniversity = asyncHandler(async (req, res) => {
  const saved = await saveUniversity(req.user.id, req.body);
  return res.status(201).json({
    message: 'University saved successfully',
    data: saved,
  });
});

export const CheckSavedUniversity = asyncHandler(async (req, res) => {
  const status = await checkSavedUniversity(req.user.id, req.params.universityId);
  return res.status(200).json({ data: status });
});

export const RemoveSavedUniversity = asyncHandler(async (req, res) => {
  await removeSavedUniversity(req.user.id, req.params.universityId);
  return res.status(200).json({
    message: 'Saved university removed successfully',
  });
});
