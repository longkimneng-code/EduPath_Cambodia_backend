import express from 'express';
import {
  CreateMajor,
  DeleteMajor,
  GetMajorById,
  GetMajors,
  UpdateMajor,
} from '../controller/majorController.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Majors
 *   description: Academic major browsing and admin management APIs
 */

/**
 * @swagger
 * /api/majors:
 *   get:
 *     summary: Get all majors
 *     description: Retrieve majors with pagination, search by name, filtering by degree level or university, and sorting.
 *     tags: [Majors]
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
 *         description: Number of majors per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *           maxLength: 150
 *         description: Search majors by name
 *       - in: query
 *         name: degreeLevel
 *         schema:
 *           type: string
 *           maxLength: 50
 *         description: Filter by degree level (e.g. Bachelor, Master)
 *       - in: query
 *         name: universityId
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Filter majors offered by a specific university ID
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [name, name_asc, name_desc, newest, oldest]
 *           default: name
 *         description: Sort order for majors
 *     responses:
 *       200:
 *         description: Majors retrieved successfully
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
 *                       name:
 *                         type: string
 *                         example: Computer Science
 *                       description:
 *                         type: string
 *                         nullable: true
 *                         example: Software engineering, algorithms, and systems design.
 *                       degreeLevel:
 *                         type: string
 *                         nullable: true
 *                         example: Bachelor
 *                       createdAt:
 *                         type: string
 *                         example: "2026-10-31T10:55:39.000Z"
 *                       updatedAt:
 *                         type: string
 *                         example: "2026-10-31T10:55:39.000Z"
 *                       universities:
 *                         type: array
 *                         items:
 *                           type: object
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
 *                       example: 3
 *                     totalPages:
 *                       type: integer
 *                       example: 1
 *       400:
 *         description: Invalid query parameters
 *       500:
 *         description: Internal server error
 */
router.get('/', GetMajors);

/**
 * @swagger
 * /api/majors/{id}:
 *   get:
 *     summary: Get major details
 *     description: Retrieve detailed information about a major by ID, including universities offering it.
 *     tags: [Majors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Major ID
 *     responses:
 *       200:
 *         description: Major details retrieved successfully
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
 *                     name:
 *                       type: string
 *                       example: Computer Science
 *                     description:
 *                       type: string
 *                       nullable: true
 *                     degreeLevel:
 *                       type: string
 *                       nullable: true
 *                       example: Bachelor
 *                     universities:
 *                       type: array
 *                       items:
 *                         type: object
 *       400:
 *         description: Invalid major ID
 *       404:
 *         description: Major not found
 *       500:
 *         description: Internal server error
 */
router.get('/:id', GetMajorById);

/**
 * @swagger
 * /api/majors:
 *   post:
 *     summary: Create a new major
 *     description: Create an academic major (authorized admin role only).
 *     tags: [Majors]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 150
 *                 example: Data Science & AI
 *               description:
 *                 type: string
 *                 nullable: true
 *                 example: Statistical modeling, machine learning, and data engineering.
 *               degreeLevel:
 *                 type: string
 *                 nullable: true
 *                 maxLength: 50
 *                 example: Bachelor
 *               universityIds:
 *                 type: array
 *                 items:
 *                   type: integer
 *                   minimum: 1
 *                 example: [1, 2]
 *     responses:
 *       201:
 *         description: Major created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Major created successfully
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
 *       409:
 *         description: Major name already exists
 *       500:
 *         description: Internal server error
 */
router.post('/', verifyToken, roleMiddleware('admin'), CreateMajor);

/**
 * @swagger
 * /api/majors/{id}:
 *   put:
 *     summary: Update a major
 *     description: Update an existing major by ID (authorized admin role only).
 *     tags: [Majors]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Major ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 150
 *                 example: Applied Data Science
 *               description:
 *                 type: string
 *                 nullable: true
 *                 example: Updated curriculum focus on applied ML systems.
 *               degreeLevel:
 *                 type: string
 *                 nullable: true
 *                 maxLength: 50
 *                 example: Bachelor
 *               universityIds:
 *                 type: array
 *                 items:
 *                   type: integer
 *                   minimum: 1
 *                 example: [1]
 *     responses:
 *       200:
 *         description: Major updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Major updated successfully
 *                 data:
 *                   type: object
 *       400:
 *         description: Validation error or invalid ID
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - admin role required
 *       404:
 *         description: Major or referenced university not found
 *       409:
 *         description: Major name already exists
 *       500:
 *         description: Internal server error
 */
router.put('/:id', verifyToken, roleMiddleware('admin'), UpdateMajor);

/**
 * @swagger
 * /api/majors/{id}:
 *   delete:
 *     summary: Delete a major
 *     description: Delete a major by ID (authorized admin role only).
 *     tags: [Majors]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Major ID
 *     responses:
 *       200:
 *         description: Major deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Major deleted successfully
 *       400:
 *         description: Invalid major ID
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Access denied - admin role required
 *       404:
 *         description: Major not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:id', verifyToken, roleMiddleware('admin'), DeleteMajor);

export default router;
