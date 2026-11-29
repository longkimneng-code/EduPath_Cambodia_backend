import {
  createMajor,
  deleteMajor,
  getMajorById,
  listMajors,
  updateMajor,
} from '../service/majorService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const GetMajors = asyncHandler(async (req, res) => {
  const result = await listMajors(req.query);
  return res.status(200).json(result);
});

export const GetMajorById = asyncHandler(async (req, res) => {
  const major = await getMajorById(req.params.id);
  return res.status(200).json({ data: major });
});

export const CreateMajor = asyncHandler(async (req, res) => {
  const major = await createMajor(req.body);
  return res.status(201).json({
    message: 'Major created successfully',
    data: major,
  });
});

export const UpdateMajor = asyncHandler(async (req, res) => {
  const major = await updateMajor(req.params.id, req.body);
  return res.status(200).json({
    message: 'Major updated successfully',
    data: major,
  });
});

export const DeleteMajor = asyncHandler(async (req, res) => {
  await deleteMajor(req.params.id);
  return res.status(200).json({
    message: 'Major deleted successfully',
  });
});
