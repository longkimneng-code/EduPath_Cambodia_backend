import {
  createScholarship,
  deleteScholarship,
  getScholarshipById,
  listScholarships,
  updateScholarship,
} from '../service/scholarshipService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const GetScholarships = asyncHandler(async (req, res) => {
  const result = await listScholarships(req.query);
  return res.status(200).json(result);
});

export const GetScholarshipById = asyncHandler(async (req, res) => {
  const scholarship = await getScholarshipById(req.params.id);
  return res.status(200).json({ data: scholarship });
});

export const CreateScholarship = asyncHandler(async (req, res) => {
  const scholarship = await createScholarship(req.body);
  return res.status(201).json({
    message: 'Scholarship created successfully',
    data: scholarship,
  });
});

export const UpdateScholarship = asyncHandler(async (req, res) => {
  const scholarship = await updateScholarship(req.params.id, req.body);
  return res.status(200).json({
    message: 'Scholarship updated successfully',
    data: scholarship,
  });
});

export const DeleteScholarship = asyncHandler(async (req, res) => {
  await deleteScholarship(req.params.id);
  return res.status(200).json({
    message: 'Scholarship deleted successfully',
  });
});
