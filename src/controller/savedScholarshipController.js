import {
  checkSavedScholarship,
  getSavedScholarships,
  removeSavedScholarship,
  saveScholarship,
} from '../service/savedScholarshipService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const GetSavedScholarships = asyncHandler(async (req, res) => {
  const result = await getSavedScholarships(req.user.id, req.query);
  return res.status(200).json(result);
});

export const SaveScholarship = asyncHandler(async (req, res) => {
  const saved = await saveScholarship(req.user.id, req.body);
  return res.status(201).json({
    message: 'Scholarship saved successfully',
    data: saved,
  });
});

export const CheckSavedScholarship = asyncHandler(async (req, res) => {
  const status = await checkSavedScholarship(req.user.id, req.params.scholarshipId);
  return res.status(200).json({ data: status });
});

export const RemoveSavedScholarship = asyncHandler(async (req, res) => {
  await removeSavedScholarship(req.user.id, req.params.scholarshipId);
  return res.status(200).json({
    message: 'Saved scholarship removed successfully',
  });
});
