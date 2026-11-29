import {
  checkSavedMajor,
  getSavedMajors,
  removeSavedMajor,
  saveMajor,
} from '../service/savedMajorService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const GetSavedMajors = asyncHandler(async (req, res) => {
  const result = await getSavedMajors(req.user.id, req.query);
  return res.status(200).json(result);
});

export const SaveMajor = asyncHandler(async (req, res) => {
  const saved = await saveMajor(req.user.id, req.body);
  return res.status(201).json({
    message: 'Major saved successfully',
    data: saved,
  });
});

export const CheckSavedMajor = asyncHandler(async (req, res) => {
  const status = await checkSavedMajor(req.user.id, req.params.majorId);
  return res.status(200).json({ data: status });
});

export const RemoveSavedMajor = asyncHandler(async (req, res) => {
  await removeSavedMajor(req.user.id, req.params.majorId);
  return res.status(200).json({
    message: 'Saved major removed successfully',
  });
});
