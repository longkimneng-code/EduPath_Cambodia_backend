import express from 'express';
import {
  CreateScholarship,
  DeleteScholarship,
  GetScholarshipById,
  GetScholarships,
  UpdateScholarship,
} from '../controller/scholarshipController.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Scholarships
 *   description: Scholarship browsing and admin management APIs
 */

/**
 * @swagger
 * /api/scholarships:
 *   get:
 *     summary: Get all scholarships
 *     description: Retrieve scholarships with pagination, search by title, filtering, and sorting.
 *     tags: [Scholarships]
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
 *         description: Number of scholarships per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *           maxLength: 150
 *         description: Search scholarships by title
 *       - in: query
 *         name: universityId
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Filter by university ID
 *       - in: query
 *         name: funding_type
 *         schema:
 *           type: string
 *           enum: [full, partial, tuition_only, stipend]
 *         description: Filter by scholarship funding type
 *       - in: query
 *         name: degree_level
 *         schema:
 *           type: string
 *           enum: [associate, bachelor, master, phd]
 *         description: Filter by target degree level
 *       - in: query
 *         name: eligibility
 *         schema:
 *           type: string
 *           maxLength: 150
 *         description: Filter by eligibility criteria text
 *       - in: query
 *         name: country
 *         schema:
 *           type: string
 *           maxLength: 100
 *         description: Filter by scholarship country
 *       - in: query
 *         name: provider
 *         schema:
 *           type: string
 *           maxLength: 150
 *         description: Filter by scholarship provider
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, pending, expired]
 *         description: Filter by scholarship status
 *       - in: query
 *         name: deadlineAfter
 *         schema:
 *           type: string
 *           format: date
 *           example: "2026-01-01"
 *         description: Filter scholarships with deadline on or after YYYY-MM-DD
 *       - in: query
 *         name: deadlineBefore
 *         schema:
 *           type: string
 *           format: date
 *           example: "2027-12-31"
 *         description: Filter scholarships with deadline on or before YYYY-MM-DD
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [newest, oldest, title, title_asc, title_desc, name, name_desc, deadline, deadline_asc, deadline_desc]
 *           default: newest
 *         description: Sort order for scholarships
 *     responses:
 *       200:
 *         description: Scholarships retrieved successfully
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
 *                         nullable: true
 *                         example: 1
 *                       title:
 *                         type: string
 *                         example: Cambodia STEM Excellence Scholarship
 *                       provider:
 *                         type: string
 *                         nullable: true
 *                         example: Ministry of Education, Youth and Sport
 *                       country:
 *                         type: string
 *                         nullable: true
 *                         example: Cambodia
 *                       description:
 *                         type: string
 *                         nullable: true
 *                         example: Full tuition scholarship for outstanding STEM undergraduates.
 *                       eligibility:
 *                         type: string
 *                         nullable: true
 *                         example: Cambodian citizen with BacII Grade A or B
 *                       funding_type:
 *                         type: string
 *                         example: full
 *                       degree_level:
 *                         type: string
 *                         nullable: true
 *                         example: bachelor
 *                       deadline:
 *                         type: string
 *                         format: date
 *                         nullable: true
 *                         example: "2027-06-30"
 *                       application_link:
 *                         type: string
 *                         nullable: true
 *                         example: "https://moeys.gov.kh/scholarships/stem"
 *                       status:
 *                         type: string
 *                         example: active
 *                       created_at:
 *                         type: string
 *                         example: "2026-11-29T04:00:00.000Z"
 *                       university:
 *                         type: object
 *                         nullable: true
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: page must be a positive integer
 *       500:
 *         description: Internal server error
 */
router.get('/', GetScholarships);

/**
 * @swagger
 * /api/scholarships/{id}:
 *   get:
 *     summary: Get scholarship details
 *     description: Retrieve detailed information about a scholarship by ID, including related university data.
 *     tags: [Scholarships]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Scholarship ID
 *     responses:
 *       200:
 *         description: Scholarship details retrieved successfully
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
 *                       nullable: true
 *                       example: 1
 *                     title:
 *                       type: string
 *                       example: Cambodia STEM Excellence Scholarship
 *                     provider:
 *                       type: string
 *                       nullable: true
 *                       example: Ministry of Education, Youth and Sport
 *                     country:
 *                       type: string
 *                       nullable: true
 *                       example: Cambodia
 *                     description:
 *                       type: string
 *                       nullable: true
 *                       example: Full tuition scholarship for outstanding STEM undergraduates.
 *                     eligibility:
 *                       type: string
 *                       nullable: true
 *                       example: Cambodian citizen with BacII Grade A or B
 *                     funding_type:
 *                       type: string
 *                       example: full
 *                     degree_level:
 *                       type: string
 *                       nullable: true
 *                       example: bachelor
 *                     deadline:
 *                       type: string
 *                       format: date
 *                       nullable: true
 *                       example: "2027-06-30"
 *                     application_link:
 *                       type: string
 *                       nullable: true
 *                       example: "https://moeys.gov.kh/scholarships/stem"
 *                     status:
 *                       type: string
 *                       example: active
 *                     created_at:
 *                       type: string
 *                       example: "2026-11-29T04:00:00.000Z"
 *                     university:
 *                       type: object
 *                       nullable: true
 *       400:
 *         description: Invalid scholarship ID
 *       404:
 *         description: Scholarship not found
 *       500:
 *         description: Internal server error
 */
router.get('/:id', GetScholarshipById);

/**
 * @swagger
 * /api/scholarships:
 *   post:
 *     summary: Create a new scholarship
 *     description: Create a new scholarship record (authorized admin role only).
 *     tags: [Scholarships]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               university_id:
 *                 type: integer
 *                 nullable: true
 *                 example: 1
 *               title:
 *                 type: string
 *                 maxLength: 255
 *                 example: Cambodia STEM Excellence Scholarship
 *               provider:
 *                 type: string
 *                 nullable: true
 *                 maxLength: 255
 *                 example: Ministry of Education, Youth and Sport
 *               country:
 *                 type: string
 *                 nullable: true
 *                 maxLength: 100
 *                 example: Cambodia
 *               description:
 *                 type: string
 *                 nullable: true
 *                 example: Covers full tuition and monthly living stipend for STEM majors.
 *               eligibility:
 *                 type: string
 *                 nullable: true
 *                 example: Cambodian citizen, Grade 12 pass with GPA >= 3.5
 *               funding_type:
 *                 type: string
 *                 enum: [full, partial, tuition_only, stipend]
 *                 default: full
 *                 example: full
 *               degree_level:
 *                 type: string
 *                 nullable: true
 *                 enum: [associate, bachelor, master, phd]
 *                 example: bachelor
 *               deadline:
 *                 type: string
 *                 format: date
 *                 nullable: true
 *                 example: "2027-06-30"
 *               application_link:
 *                 type: string
 *                 nullable: true
 *                 maxLength: 500
 *                 example: "https://moeys.gov.kh/scholarships/stem"
 *               status:
 *                 type: string
 *                 enum: [active, inactive, pending, expired]
 *                 default: active
 *                 example: active
 *     responses:
 *       201:
 *         description: Scholarship created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Scholarship created successfully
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
router.post('/', verifyToken, roleMiddleware('admin'), CreateScholarship);

/**
 * @swagger
 * /api/scholarships/{id}:
 *   put:
 *     summary: Update a scholarship
 *     description: Update an existing scholarship by ID (authorized admin role only).
 *     tags: [Scholarships]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Scholarship ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               university_id:
 *                 type: integer
 *                 nullable: true
 *                 example: 2
 *               title:
 *                 type: string
 *                 maxLength: 255
 *                 example: Updated STEM Excellence Scholarship
 *               provider:
 *                 type: string
 *                 nullable: true
 *                 example: Ministry of Education, Youth and Sport
 *               country:
 *                 type: string
 *                 nullable: true
 *                 example: Cambodia
 *               description:
 *                 type: string
 *                 nullable: true
 *                 example: Updated scholarship description.
 *               eligibility:
 *                 type: string
 *                 nullable: true
 *                 example: Cambodian citizen with minimum GPA 3.2
 *               funding_type:
 *                 type: string
 *                 enum: [full, partial, tuition_only, stipend]
 *                 example: tuition_only
 *               degree_level:
 *                 type: string
 *                 nullable: true
 *                 enum: [associate, bachelor, master, phd]
 *                 example: bachelor
 *               deadline:
 *                 type: string
 *                 format: date
 *                 nullable: true
 *                 example: "2027-07-15"
 *               application_link:
 *                 type: string
 *                 nullable: true
 *                 example: "https://moeys.gov.kh/scholarships/stem-updated"
 *               status:
 *                 type: string
 *                 enum: [active, inactive, pending, expired]
 *                 example: active
 *     responses:
 *       200:
 *         description: Scholarship updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Scholarship updated successfully
 *                 data:
 *                   type: object
 *       400:
 *         description: Validation error or invalid ID
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - admin role required
 *       404:
 *         description: Scholarship or referenced university not found
 *       500:
 *         description: Internal server error
 */
router.put('/:id', verifyToken, roleMiddleware('admin'), UpdateScholarship);

/**
 * @swagger
 * /api/scholarships/{id}:
 *   delete:
 *     summary: Delete a scholarship
 *     description: Delete a scholarship by ID (authorized admin role only).
 *     tags: [Scholarships]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Scholarship ID
 *     responses:
 *       200:
 *         description: Scholarship deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Scholarship deleted successfully
 *       400:
 *         description: Invalid scholarship ID
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - admin role required
 *       404:
 *         description: Scholarship not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:id', verifyToken, roleMiddleware('admin'), DeleteScholarship);

export default router;
