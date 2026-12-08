import { asyncHandler } from '../utils/asyncHandler.js';
import { createUniversity, deleteUniversity, updateUniversity } from '../service/adminUniversityService.js';

export const CreateUniversity = asyncHandler(async (req, res) => {
  const data = await createUniversity(req.body);
  return res.status(201).json({ message: 'University created successfully', data });
});

export const UpdateUniversity = asyncHandler(async (req, res) => {
  const data = await updateUniversity(req.params.id, req.body);
  return res.status(200).json({ message: 'University updated successfully', data });
});

export const DeleteUniversity = asyncHandler(async (req, res) => {
  await deleteUniversity(req.params.id);
  return res.status(200).json({ message: 'University deleted successfully' });
});
