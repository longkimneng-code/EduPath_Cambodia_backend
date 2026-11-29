import express from 'express';
import {
  CheckSavedMajor,
  GetSavedMajors,
  RemoveSavedMajor,
  SaveMajor,
} from '../controller/savedMajorController.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Saved Majors
 *   description: Student-specific saved majors management (student role only)
 */

/**
 * @swagger
 * /api/saved-majors:
 *   get:
 *     summary: Get authenticated student's saved majors
 *     description: Retrieve the list of academic majors saved by the currently authenticated student.
 *     tags: [Saved Majors]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *           maximum: 1000000
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 12
 *           minimum: 1
 *           maximum: 100
 *         description: Number of saved majors per page
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [newest, oldest, name, name_desc]
 *           default: newest
 *         description: Sort saved majors
 *     responses:
 *       200:
 *         description: Saved majors retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 1
 *                       student_id:
 *                         type: integer
 *                         example: 10
 *                       major_id:
 *                         type: integer
 *                         example: 1
 *                       created_at:
 *                         type: string
 *                         example: "2026-11-29T04:00:00.000Z"
 *                       major:
 *                         type: object
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 12
 *                     total:
 *                       type: integer
 *                       example: 1
 *                     totalPages:
 *                       type: integer
 *                       example: 1
 *       400:
 *         description: Invalid query parameters
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - student role required
 *       404:
 *         description: Student profile not found
 *       500:
 *         description: Internal server error
 */
router.get('/', verifyToken, roleMiddleware('student'), GetSavedMajors);

/**
 * @swagger
 * /api/saved-majors:
 *   post:
 *     summary: Save a major for the authenticated student
 *     description: Bookmark an academic major for the currently authenticated student. Student identity is derived strictly from the JWT token.
 *     tags: [Saved Majors]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - major_id
 *             properties:
 *               major_id:
 *                 type: integer
 *                 minimum: 1
 *                 example: 1
 *     responses:
 *       201:
 *         description: Major saved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Major saved successfully
 *                 data:
 *                   type: object
 *       400:
 *         description: Validation error (missing or invalid major_id)
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - student role required
 *       404:
 *         description: Major or student profile not found
 *       409:
 *         description: Major already saved
 *       500:
 *         description: Internal server error
 */
router.post('/', verifyToken, roleMiddleware('student'), SaveMajor);

/**
 * @swagger
 * /api/saved-majors/{majorId}:
 *   get:
 *     summary: Check whether a major is saved
 *     description: Check if the given major ID is currently saved by the authenticated student.
 *     tags: [Saved Majors]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: majorId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Major ID
 *     responses:
 *       200:
 *         description: Saved status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     major_id:
 *                       type: integer
 *                       example: 1
 *                     is_saved:
 *                       type: boolean
 *                       example: true
 *                     saved:
 *                       type: object
 *                       nullable: true
 *       400:
 *         description: Invalid majorId
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - student role required
 *       404:
 *         description: Major or student profile not found
 *       500:
 *         description: Internal server error
 */
router.get('/:majorId', verifyToken, roleMiddleware('student'), CheckSavedMajor);

/**
 * @swagger
 * /api/saved-majors/{majorId}:
 *   delete:
 *     summary: Remove a saved major
 *     description: Remove a major from the authenticated student's saved majors list.
 *     tags: [Saved Majors]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: majorId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Major ID
 *     responses:
 *       200:
 *         description: Saved major removed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Saved major removed successfully
 *       400:
 *         description: Invalid majorId
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - student role required
 *       404:
 *         description: Major, saved record, or student profile not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:majorId', verifyToken, roleMiddleware('student'), RemoveSavedMajor);

export default router;
