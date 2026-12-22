import { getRegistration, registerForEvent } from '../service/eventRegistrationService.js';
import express from 'express';
import {
  CreateEvent,
  DeleteEvent,
  GetEventById,
  GetEvents,
  UpdateEvent,
} from '../controller/eventController.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Events
 *   description: University event browsing and admin management APIs
 */

/**
 * @swagger
 * /api/events:
 *   get:
 *     summary: Get all events
 *     description: Retrieve university events with pagination, search by title, filtering by type/date/upcoming/expired status, and sorting.
 *     tags: [Events]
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
 *         description: Number of events per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *           maxLength: 150
 *         description: Search events by title
 *       - in: query
 *         name: universityId
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Filter by host university ID
 *       - in: query
 *         name: event_type
 *         schema:
 *           type: string
 *           enum: [workshop, seminar, open_house, webinar, fair, other]
 *         description: Filter by event type
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, pending, cancelled]
 *         description: Filter by event status
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *           example: "2026-12-15"
 *         description: Filter events occurring on a specific YYYY-MM-DD date
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           example: "2026-12-01"
 *         description: Filter events starting on or after this date/datetime
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           example: "2026-12-31"
 *         description: Filter events starting on or before this date/datetime
 *       - in: query
 *         name: upcoming
 *         schema:
 *           type: boolean
 *         description: Set true for upcoming/active non-expired events or false for expired events
 *       - in: query
 *         name: expired
 *         schema:
 *           type: boolean
 *         description: Set true for expired events or false for non-expired events
 *       - in: query
 *         name: timeframe
 *         schema:
 *           type: string
 *           enum: [upcoming, ongoing, expired, past, all]
 *         description: Filter by event lifecycle timeframe
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [start_asc, start_desc, date_asc, date_desc, upcoming, newest, oldest, title, title_asc, title_desc, name, name_desc]
 *           default: start_asc
 *         description: Sort order for events
 *     responses:
 *       200:
 *         description: Events retrieved successfully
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
 *                       university_id:
 *                         type: integer
 *                         example: 1
 *                       title:
 *                         type: string
 *                         example: RUPP Open House 2027
 *                       description:
 *                         type: string
 *                         nullable: true
 *                         example: Campus tour, faculty Q&A, and admissions briefing.
 *                       event_type:
 *                         type: string
 *                         example: open_house
 *                       start_datetime:
 *                         type: string
 *                         format: date-time
 *                         example: "2027-03-15T08:30:00.000Z"
 *                       end_datetime:
 *                         type: string
 *                         format: date-time
 *                         nullable: true
 *                         example: "2027-03-15T16:00:00.000Z"
 *                       location:
 *                         type: string
 *                         nullable: true
 *                         example: RUPP Main Campus, Phnom Penh
 *                       registration_enabled:
 *                         type: boolean
 *                         example: true
 *                       status:
 *                         type: string
 *                         example: active
 *                       created_at:
 *                         type: string
 *                         example: "2026-11-29T04:00:00.000Z"
 *                       is_expired:
 *                         type: boolean
 *                         example: false
 *                       is_ongoing:
 *                         type: boolean
 *                         example: false
 *                       is_upcoming:
 *                         type: boolean
 *                         example: true
 *                       can_register:
 *                         type: boolean
 *                         example: true
 *                       registration_count:
 *                         type: integer
 *                         example: 12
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
 *       500:
 *         description: Internal server error
 */
router.get('/', GetEvents);

/**
 * @swagger
 * /api/events/{id}:
 *   get:
 *     summary: Get event details
 *     description: Retrieve detailed information about an event by ID, including lifecycle flags, registration availability, and host university details.
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Event details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     university_id:
 *                       type: integer
 *                       example: 1
 *                     title:
 *                       type: string
 *                       example: RUPP Open House 2027
 *                     description:
 *                       type: string
 *                       nullable: true
 *                       example: Campus tour, faculty Q&A, and admissions briefing.
 *                     event_type:
 *                       type: string
 *                       example: open_house
 *                     start_datetime:
 *                       type: string
 *                       format: date-time
 *                       example: "2027-03-15T08:30:00.000Z"
 *                     end_datetime:
 *                       type: string
 *                       format: date-time
 *                       nullable: true
 *                       example: "2027-03-15T16:00:00.000Z"
 *                     location:
 *                       type: string
 *                       nullable: true
 *                       example: RUPP Main Campus, Phnom Penh
 *                     registration_enabled:
 *                       type: boolean
 *                       example: true
 *                     status:
 *                       type: string
 *                       example: active
 *                     is_expired:
 *                       type: boolean
 *                       example: false
 *                     is_ongoing:
 *                       type: boolean
 *                       example: false
 *                     is_upcoming:
 *                       type: boolean
 *                       example: true
 *                     can_register:
 *                       type: boolean
 *                       example: true
 *                     registration_count:
 *                       type: integer
 *                       example: 12
 *                     university:
 *                       type: object
 *       400:
 *         description: Invalid event ID
 *       404:
 *         description: Event not found
 *       500:
 *         description: Internal server error
 */
router.get('/:id', GetEventById);
/**
 * @swagger
 * /api/events/{id}/registration:
 *   parameters:
 *     - in: path
 *       name: id
 *       required: true
 *       schema: { type: integer, minimum: 1 }
 *   get:
 *     tags: [Events]
 *     summary: Get the signed-in student's event registration
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Registration or null when the student has not registered }
 *       401: { description: Authentication required }
 *       403: { description: Student account required }
 *   post:
 *     tags: [Events]
 *     summary: Register the signed-in student for an event
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Saved registration }
 *       404: { description: Event or student profile not found }
 *       409: { description: Registration is closed }
 */
router.get('/:id/registration', verifyToken, roleMiddleware('student'), async (req, res) => {
  res.json({ data: await getRegistration(req.user.id, req.params.id) });
});
router.post('/:id/registration', verifyToken, roleMiddleware('student'), async (req, res) => {
  res.json({ data: await registerForEvent(req.user.id, req.params.id) });
});

/**
 * @swagger
 * /api/events:
 *   post:
 *     summary: Create a new event
 *     description: Create a university event (authorized admin role only).
 *     tags: [Events]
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
 *               - title
 *               - start_datetime
 *             properties:
 *               university_id:
 *                 type: integer
 *                 example: 1
 *               title:
 *                 type: string
 *                 maxLength: 255
 *                 example: RUPP Open House 2027
 *               description:
 *                 type: string
 *                 nullable: true
 *                 example: Campus tour, faculty Q&A, and admissions briefing.
 *               event_type:
 *                 type: string
 *                 enum: [workshop, seminar, open_house, webinar, fair, other]
 *                 default: workshop
 *                 example: open_house
 *               start_datetime:
 *                 type: string
 *                 format: date-time
 *                 example: "2027-03-15T08:30:00.000Z"
 *               end_datetime:
 *                 type: string
 *                 format: date-time
 *                 nullable: true
 *                 example: "2027-03-15T16:00:00.000Z"
 *               location:
 *                 type: string
 *                 nullable: true
 *                 maxLength: 255
 *                 example: RUPP Main Campus, Phnom Penh
 *               registration_enabled:
 *                 type: boolean
 *                 default: true
 *                 example: true
 *               status:
 *                 type: string
 *                 enum: [active, inactive, pending, cancelled]
 *                 default: active
 *                 example: active
 *     responses:
 *       201:
 *         description: Event created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Event created successfully
 *                 data:
 *                   type: object
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - admin role required
 *       404:
 *         description: Referenced university not found
 *       500:
 *         description: Internal server error
 */
router.post('/', verifyToken, roleMiddleware('admin'), CreateEvent);

/**
 * @swagger
 * /api/events/{id}:
 *   put:
 *     summary: Update an event
 *     description: Update an existing event by ID (authorized admin role only).
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Event ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               university_id:
 *                 type: integer
 *                 example: 1
 *               title:
 *                 type: string
 *                 maxLength: 255
 *                 example: RUPP Open House 2027 - Updated
 *               description:
 *                 type: string
 *                 nullable: true
 *                 example: Updated schedule and registration details.
 *               event_type:
 *                 type: string
 *                 enum: [workshop, seminar, open_house, webinar, fair, other]
 *                 example: fair
 *               start_datetime:
 *                 type: string
 *                 format: date-time
 *                 example: "2027-03-16T08:30:00.000Z"
 *               end_datetime:
 *                 type: string
 *                 format: date-time
 *                 nullable: true
 *                 example: "2027-03-16T17:00:00.000Z"
 *               location:
 *                 type: string
 *                 nullable: true
 *                 example: RUPP Hall A, Phnom Penh
 *               registration_enabled:
 *                 type: boolean
 *                 example: true
 *               status:
 *                 type: string
 *                 enum: [active, inactive, pending, cancelled]
 *                 example: active
 *     responses:
 *       200:
 *         description: Event updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Event updated successfully
 *                 data:
 *                   type: object
 *       400:
 *         description: Validation error or invalid ID
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - admin role required
 *       404:
 *         description: Event or referenced university not found
 *       500:
 *         description: Internal server error
 */
router.put('/:id', verifyToken, roleMiddleware('admin'), UpdateEvent);

/**
 * @swagger
 * /api/events/{id}:
 *   delete:
 *     summary: Delete an event
 *     description: Delete an event by ID (authorized admin role only).
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Event deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Event deleted successfully
 *       400:
 *         description: Invalid event ID
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - admin role required
 *       404:
 *         description: Event not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:id', verifyToken, roleMiddleware('admin'), DeleteEvent);

export default router;
