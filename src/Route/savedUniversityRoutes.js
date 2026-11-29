import express from 'express';
import {
  CheckSavedUniversity,
  GetSavedUniversities,
  RemoveSavedUniversity,
  SaveUniversity,
} from '../controller/savedUniversityController.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Saved Universities
 *   description: Student-specific saved universities management (student role only)
 */

/**
 * @swagger
 * /api/saved-universities:
 *   get:
 *     summary: Get authenticated student's saved universities
 *     description: Retrieve the list of universities saved by the currently authenticated student.
 *     tags: [Saved Universities]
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
 *         description: Number of saved universities per page
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [newest, oldest, name, name_desc]
 *           default: newest
 *         description: Sort saved universities
 *     responses:
 *       200:
 *         description: Saved universities retrieved successfully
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
 *                       university_id:
 *                         type: integer
 *                         example: 1
 *                       created_at:
 *                         type: string
 *                         example: "2026-11-29T04:00:00.000Z"
 *                       university:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                             example: 1
 *                           name:
 *                             type: string
 *                             example: Royal University of Phnom Penh
 *                           shortName:
 *                             type: string
 *                             example: RUPP
 *                           type:
 *                             type: string
 *                             example: public
 *                           province:
 *                             type: string
 *                             example: Phnom Penh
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
router.get('/', verifyToken, roleMiddleware('student'), GetSavedUniversities);

/**
 * @swagger
 * /api/saved-universities:
 *   post:
 *     summary: Save a university for the authenticated student
 *     description: Bookmark a university for the currently authenticated student. Student identity is derived strictly from the JWT token.
 *     tags: [Saved Universities]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - university_id
 *             properties:
 *               university_id:
 *                 type: integer
 *                 minimum: 1
 *                 example: 1
 *     responses:
 *       201:
 *         description: University saved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: University saved successfully
 *                 data:
 *                   type: object
 *       400:
 *         description: Validation error (missing or invalid university_id)
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - student role required
 *       404:
 *         description: University or student profile not found
 *       409:
 *         description: University already saved
 *       500:
 *         description: Internal server error
 */
router.post('/', verifyToken, roleMiddleware('student'), SaveUniversity);

/**
 * @swagger
 * /api/saved-universities/{universityId}:
 *   get:
 *     summary: Check whether a university is saved
 *     description: Check if the given university ID is currently saved by the authenticated student.
 *     tags: [Saved Universities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: universityId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: University ID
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
 *                     university_id:
 *                       type: integer
 *                       example: 1
 *                     is_saved:
 *                       type: boolean
 *                       example: true
 *                     saved:
 *                       type: object
 *                       nullable: true
 *       400:
 *         description: Invalid universityId
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - student role required
 *       404:
 *         description: University or student profile not found
 *       500:
 *         description: Internal server error
 */
router.get('/:universityId', verifyToken, roleMiddleware('student'), CheckSavedUniversity);

/**
 * @swagger
 * /api/saved-universities/{universityId}:
 *   delete:
 *     summary: Remove a saved university
 *     description: Remove a university from the authenticated student's saved universities list.
 *     tags: [Saved Universities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: universityId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: University ID
 *     responses:
 *       200:
 *         description: Saved university removed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Saved university removed successfully
 *       400:
 *         description: Invalid universityId
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - student role required
 *       404:
 *         description: University, saved record, or student profile not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:universityId', verifyToken, roleMiddleware('student'), RemoveSavedUniversity);

export default router;
