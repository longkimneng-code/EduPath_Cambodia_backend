import express from 'express';
import {
  CheckSavedEvent,
  GetSavedEvents,
  RemoveSavedEvent,
  SaveEvent,
} from '../controller/savedEventController.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Saved Events
 *   description: Student-specific saved events management (student role only)
 */

/**
 * @swagger
 * /api/saved-events:
 *   get:
 *     summary: Get authenticated student's saved events
 *     description: Retrieve the list of events saved by the currently authenticated student.
 *     tags: [Saved Events]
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
 *         description: Number of saved events per page
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [newest, oldest, start_asc, start_desc, title, title_desc]
 *           default: newest
 *         description: Sort saved events
 *     responses:
 *       200:
 *         description: Saved events retrieved successfully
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
 *                       event_id:
 *                         type: integer
 *                         example: 1
 *                       created_at:
 *                         type: string
 *                         example: "2026-11-29T04:00:00.000Z"
 *                       event:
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
router.get('/', verifyToken, roleMiddleware('student'), GetSavedEvents);

/**
 * @swagger
 * /api/saved-events:
 *   post:
 *     summary: Save an event for the authenticated student
 *     description: Bookmark an event for the currently authenticated student. Student identity is derived strictly from the JWT token.
 *     tags: [Saved Events]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - event_id
 *             properties:
 *               event_id:
 *                 type: integer
 *                 minimum: 1
 *                 example: 1
 *     responses:
 *       201:
 *         description: Event saved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Event saved successfully
 *                 data:
 *                   type: object
 *       400:
 *         description: Validation error (missing or invalid event_id)
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - student role required
 *       404:
 *         description: Event or student profile not found
 *       409:
 *         description: Event already saved
 *       500:
 *         description: Internal server error
 */
router.post('/', verifyToken, roleMiddleware('student'), SaveEvent);

/**
 * @swagger
 * /api/saved-events/{eventId}:
 *   get:
 *     summary: Check whether an event is saved
 *     description: Check if the given event ID is currently saved by the authenticated student.
 *     tags: [Saved Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Event ID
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
 *                     event_id:
 *                       type: integer
 *                       example: 1
 *                     is_saved:
 *                       type: boolean
 *                       example: true
 *                     saved:
 *                       type: object
 *                       nullable: true
 *       400:
 *         description: Invalid eventId
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - student role required
 *       404:
 *         description: Event or student profile not found
 *       500:
 *         description: Internal server error
 */
router.get('/:eventId', verifyToken, roleMiddleware('student'), CheckSavedEvent);

/**
 * @swagger
 * /api/saved-events/{eventId}:
 *   delete:
 *     summary: Remove a saved event
 *     description: Remove an event from the authenticated student's saved events list.
 *     tags: [Saved Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Saved event removed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Saved event removed successfully
 *       400:
 *         description: Invalid eventId
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - student role required
 *       404:
 *         description: Event, saved record, or student profile not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:eventId', verifyToken, roleMiddleware('student'), RemoveSavedEvent);

export default router;
