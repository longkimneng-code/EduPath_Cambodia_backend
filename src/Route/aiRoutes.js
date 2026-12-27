import express from 'express';
import rateLimit from 'express-rate-limit';
import { verifyToken } from '../middleware/authMiddleware.js';
import { guestStatus, importGuestChat, listImportedChats } from '../controller/aiGuestController.js';
import {
  chat,
  generate,
  health,
  recommendMajor,
  getMajorAssessmentQuestions,
  analyzeMajorAssessment,
} from '../controller/aiController.js';

const router = express.Router();
const optionalAuth = (req, res, next) => req.get('Authorization') ? verifyToken(req, res, next) : next();
const guestRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30, skip: req => Boolean(req.user),
  message: { message: 'Too many guest AI requests. Try again later or sign in.' },
});

router.get('/guest/status', optionalAuth, guestStatus);
router.post('/guest/import', verifyToken, importGuestChat);
router.get('/guest/imports', verifyToken, listImportedChats);

/**
 * @swagger
 * tags:
 *   name: AI Guidance
 *   description: Gemini-powered educational counselor & guidance APIs
 */

/**
 * @swagger
 * /api/ai/health:
 *   get:
 *     summary: Check Gemini AI service health & configured model
 *     tags: [AI Guidance]
 *     responses:
 *       200:
 *         description: AI service is healthy
 */
router.get('/health', health);

/**
 * @swagger
 * /api/ai/major-assessment/questions:
 *   get:
 *     summary: Retrieve the 9-question major assessment bank divided into 3 strategic sections
 *     tags: [AI Guidance]
 *     parameters:
 *       - in: query
 *         name: lang
 *         schema:
 *           type: string
 *           enum: [en, km]
 *         description: Optional language filter ('en' for English, 'km' for Khmer)
 *     responses:
 *       200:
 *         description: Questionnaire retrieved successfully
 */
router.get('/major-assessment/questions', getMajorAssessmentQuestions);

/**
 * @swagger
 * /api/ai/major-assessment/analyze:
 *   post:
 *     summary: Submit completed assessment answers for strategic AI diagnostic analysis
 *     tags: [AI Guidance]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - answers
 *             properties:
 *               language:
 *                 type: string
 *                 enum: [en, km]
 *                 example: en
 *               answers:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - questionId
 *                   properties:
 *                     questionId:
 *                       type: string
 *                       example: q1_free_time
 *                     selectedOptionId:
 *                       type: string
 *                       example: opt1
 *                     selectedOptionText:
 *                       type: string
 *                       example: Building websites, coding, gaming, or exploring new technologies
 *                     customText:
 *                       type: string
 *                       example: I also build mobile apps and Discord bots in my spare time.
 *     responses:
 *       200:
 *         description: Comprehensive major assessment recommendations
 *       400:
 *         description: Validation error
 */
router.post('/major-assessment/analyze', optionalAuth, guestRateLimit, analyzeMajorAssessment);

/**
 * @swagger
 * /api/ai/chat:
 *   post:
 *     summary: Educational guidance chat with bilingual Khmer/English support
 *     tags: [AI Guidance]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - message
 *             properties:
 *               message:
 *                 type: string
 *                 example: What are the best universities for Computer Science in Cambodia?
 *               history:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     role:
 *                       type: string
 *                       enum: [user, model]
 *                     text:
 *                       type: string
 *               studentProfile:
 *                 type: object
 *                 properties:
 *                   province:
 *                     type: string
 *                   bacIIGrade:
 *                     type: string
 *                   interests:
 *                     type: string
 *                   strengths:
 *                     type: string
 *                   career_goal:
 *                     type: string
 *     responses:
 *       200:
 *         description: Successful AI response
 *       400:
 *         description: Validation error
 */
router.post('/chat', optionalAuth, guestRateLimit, chat);

/**
 * @swagger
 * /api/ai/recommend-major:
 *   post:
 *     summary: Generate structured university major recommendations for Cambodia
 *     tags: [AI Guidance]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               interests:
 *                 type: string
 *                 example: coding, artificial intelligence, robotics
 *               strengths:
 *                 type: string
 *                 example: mathematics, logical reasoning, problem solving
 *               favoriteSubjects:
 *                 type: string
 *                 example: Math, Physics, English
 *               careerGoals:
 *                 type: string
 *                 example: Become a Senior Software Architect in Phnom Penh
 *     responses:
 *       200:
 *         description: Structured recommendation data
 *       400:
 *         description: Validation error
 */
router.post('/recommend-major', verifyToken, recommendMajor);

/**
 * @swagger
 * /api/ai/generate:
 *   post:
 *     summary: Execute custom prompt generation with Gemini
 *     tags: [AI Guidance]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - prompt
 *             properties:
 *               prompt:
 *                 type: string
 *                 example: Explain the difference between Software Engineering and Computer Science for a high school graduate.
 *               systemInstruction:
 *                 type: string
 *               temperature:
 *                 type: number
 *                 example: 0.7
 *     responses:
 *       200:
 *         description: Generated response
 *       400:
 *         description: Validation error
 */
router.post('/generate', verifyToken, generate);

export default router;
