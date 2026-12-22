import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import NewsletterSubscription from '../model/newsletterSubscription.js';
import { ApiError } from '../utils/ApiError.js';

const router = Router();
const subscribeLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 15, message: { message: 'Please try again later.' } });

/**
 * @swagger
 * /api/newsletter/subscriptions:
 *   post:
 *     tags: [Newsletter]
 *     summary: Subscribe an email address to EduPath updates
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email, maxLength: 254 }
 *     responses:
 *       200: { description: Subscription saved }
 *       400: { description: Invalid email address }
 *       429: { description: Too many requests }
 */
router.post('/subscriptions', subscribeLimit, async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw ApiError.badRequest('Enter a valid email address.');
  await NewsletterSubscription.findOrCreate({ where: { email } });
  res.status(200).json({ message: 'Your subscription has been saved.' });
});

export default router;
