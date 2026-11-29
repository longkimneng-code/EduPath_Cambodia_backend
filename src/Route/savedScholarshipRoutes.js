import express from 'express';
import {
  CheckSavedScholarship,
  GetSavedScholarships,
  RemoveSavedScholarship,
  SaveScholarship,
} from '../controller/savedScholarshipController.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Saved Scholarships
 *   description: Student-specific saved scholarships management (student role only)
 */

/**
 * @swagger
 * /api/saved-scholarships:
 *   get:
 *     summary: Get authenticated student's saved scholarships
 *     description: Retrieve the list of scholarships saved by the currently authenticated student.
 *     tags: [Saved Scholarships]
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
 *         description: Number of saved scholarships per page
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [newest, oldest, title, title_desc, deadline_asc]
 *           default: newest
 *         description: Sort saved scholarships
 *     responses:
 *       200:
 *         description: Saved scholarships retrieved successfully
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
 *                       scholarship_id:
 *                         type: integer
 *                         example: 1
 *                       created_at:
 *                         type: string
 *                         example: "2026-11-29T04:00:00.000Z"
 *                       scholarship:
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
router.get('/', verifyToken, roleMiddleware('student'), GetSavedScholarships);

/**
 * @swagger
 * /api/saved-scholarships:
 *   post:
 *     summary: Save a scholarship for the authenticated student
 *     description: Bookmark a scholarship for the currently authenticated student. Student identity is derived strictly from the JWT token.
 *     tags: [Saved Scholarships]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - scholarship_id
 *             properties:
 *               scholarship_id:
 *                 type: integer
 *                 minimum: 1
 *                 example: 1
 *     responses:
 *       201:
 *         description: Scholarship saved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Scholarship saved successfully
 *                 data:
 *                   type: object
 *       400:
 *         description: Validation error (missing or invalid scholarship_id)
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - student role required
 *       404:
 *         description: Scholarship or student profile not found
 *       409:
 *         description: Scholarship already saved
 *       500:
 *         description: Internal server error
 */
router.post('/', verifyToken, roleMiddleware('student'), SaveScholarship);

/**
 * @swagger
 * /api/saved-scholarships/{scholarshipId}:
 *   get:
 *     summary: Check whether a scholarship is saved
 *     description: Check if the given scholarship ID is currently saved by the authenticated student.
 *     tags: [Saved Scholarships]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: scholarshipId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Scholarship ID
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
 *                     scholarship_id:
 *                       type: integer
 *                       example: 1
 *                     is_saved:
 *                       type: boolean
 *                       example: true
 *                     saved:
 *                       type: object
 *                       nullable: true
 *       400:
 *         description: Invalid scholarshipId
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - student role required
 *       404:
 *         description: Scholarship or student profile not found
 *       500:
 *         description: Internal server error
 */
router.get('/:scholarshipId', verifyToken, roleMiddleware('student'), CheckSavedScholarship);

/**
 * @swagger
 * /api/saved-scholarships/{scholarshipId}:
 *   delete:
 *     summary: Remove a saved scholarship
 *     description: Remove a scholarship from the authenticated student's saved scholarships list.
 *     tags: [Saved Scholarships]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: scholarshipId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Scholarship ID
 *     responses:
 *       200:
 *         description: Saved scholarship removed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Saved scholarship removed successfully
 *       400:
 *         description: Invalid scholarshipId
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - student role required
 *       404:
 *         description: Scholarship, saved record, or student profile not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:scholarshipId', verifyToken, roleMiddleware('student'), RemoveSavedScholarship);

export default router;
