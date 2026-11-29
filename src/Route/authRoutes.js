import express from 'express'
import {
    Login,
    GoogleLogin,
    Register,
    RefreshToken,
    Logout,
    ForgotPassword,
    ResetPassword,
    ChangePassword,
    VerifyEmail
} from '../controller/authController.js'
import {authLimiter ,emailLimiter,passwordLimiter} from '../middleware/rateLimitMiddleware.js'
import { verifyToken } from '../middleware/authMiddleware.js'


const router = express.Router()

/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: EduPath user authentication and credential management
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new student account
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - phone
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: Sok Daro
 *               email:
 *                 type: string
 *                 format: email
 *                 example: daro@gmail.com
 *               phone:
 *                 type: string
 *                 example: "012345678"
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 example: Password123
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: User registered successfully
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     name:
 *                       type: string
 *                       example: Sok Daro
 *                     email:
 *                       type: string
 *                       example: daro@gmail.com
 *                     phone:
 *                       type: string
 *                       example: "012345678"
 *                     role:
 *                       type: string
 *                       example: student
 *                     profile_image:
 *                       type: string
 *                       nullable: true
 *                       example: null
 *       400:
 *         description: Missing required fields
 *       409:
 *         description: Email already exists
 *       500:
 *         description: Internal server error
 */
router.post('/register', authLimiter, Register)

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login to an existing account
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: daro@gmail.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Password123
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Login successful
 *                 accessToken:
 *                   type: string
 *                   example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     name:
 *                       type: string
 *                       example: Sok Daro
 *                     email:
 *                       type: string
 *                       example: daro@gmail.com
 *                     phone:
 *                       type: string
 *                       example: "012345678"
 *                     role:
 *                       type: string
 *                       example: student
 *                     profile_image:
 *                       type: string
 *                       nullable: true
 *                       example: null
 *       400:
 *         description: Email and password are required
 *       401:
 *         description: Invalid email or password
 *       403:
 *         description: Email not verified - please verify email before logging in
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Please verify your email before logging in
 *       500:
 *         description: Internal server error
 */
router.post('/login', authLimiter, Login)

/**
 * @swagger
 * /api/auth/google:
 *   post:
 *     summary: Authenticate or register using a Google ID token
 *     description: Verifies a Google OAuth ID token using Google OAuth2Client, safely links or creates a verified student account, issues a JWT access token, and sets the HTTP-only refreshToken cookie.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - credential
 *             properties:
 *               credential:
 *                 type: string
 *                 description: Google ID token obtained from Google Sign-In / OAuth
 *                 example: eyJhbGciOiJSUzI1NiIsImtpZCI6Ij...
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Login successful
 *                 accessToken:
 *                   type: string
 *                   example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     name:
 *                       type: string
 *                       example: Sok Daro
 *                     email:
 *                       type: string
 *                       example: daro@gmail.com
 *                     phone:
 *                       type: string
 *                       nullable: true
 *                       example: null
 *                     role:
 *                       type: string
 *                       example: student
 *                     profile_image:
 *                       type: string
 *                       nullable: true
 *                       example: "https://lh3.googleusercontent.com/..."
 *                     created_at:
 *                       type: string
 *                       example: "2026-11-29T05:00:00.000Z"
 *                     updated_at:
 *                       type: string
 *                       example: "2026-11-29T05:00:00.000Z"
 *       400:
 *         description: Google credential is required
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Google credential is required
 *       401:
 *         description: Invalid or expired Google token
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Invalid Google token
 *       403:
 *         description: Google email or existing account email is not verified
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Google account email is not verified
 *       409:
 *         description: Email is already linked to another Google account
 *       500:
 *         description: Internal server error
 */
router.post('/google', authLimiter, GoogleLogin)


/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     description: Generate a new access token and rotate refresh token using cookie.
 *     tags: [Authentication]
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Token refreshed successfully
 *                 accessToken:
 *                   type: string
 *                   example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *       401:
 *         description: Invalid or expired refresh token
 *       500:
 *         description: Internal server error
 */
router.post('/refresh', RefreshToken)

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout user
 *     description: Revoke the refresh token from database and clear the cookie.
 *     tags: [Authentication]
 *     responses:
 *       200:
 *         description: Logout successfully
 *       500:
 *         description: Logout failed
 */
router.post('/logout', Logout)

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Request a password reset link
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: student@gmail.com
 *     responses:
 *       200:
 *         description: Password reset request processed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: If your email is registered, you will receive a password reset link.
 *       400:
 *         description: Email is required
 *       500:
 *         description: Internal server error
 */
router.post('/forgot-password', emailLimiter, ForgotPassword)

/**
 * @swagger
 * /api/auth/reset-password:
 *   post:
 *     summary: Reset password with reset token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - newPassword
 *               - confirmPassword
 *             properties:
 *               token:
 *                 type: string
 *                 example: 64-character-reset-token
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *                 example: NewPassword123
 *               confirmPassword:
 *                 type: string
 *                 minLength: 8
 *                 example: NewPassword123
 *     responses:
 *       200:
 *         description: Password reset successfully
 *       400:
 *         description: Missing fields, passwords do not match, or invalid/expired reset token
 *       500:
 *         description: Internal server error
 */
router.post('/reset-password', passwordLimiter, ResetPassword)

/**
 * @swagger
 * /api/auth/change-password:
 *   put:
 *     summary: Change password for authenticated user
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 example: Password123
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *                 example: NewPassword456
 *               confirmPassword:
 *                 type: string
 *                 minLength: 8
 *                 example: NewPassword456
 *     responses:
 *       200:
 *         description: Password changed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Password changed successfully
 *       400:
 *         description: Current password incorrect, validation error, or passwords do not match
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       500:
 *         description: Internal server error
 */
router.put('/change-password', verifyToken, passwordLimiter, ChangePassword)

/**
 * @swagger
 * /api/auth/verify-email:
 *   get:
 *     summary: Verify email via link query parameter
 *     description: Endpoint visited when user clicks email verification link.
 *     tags: [Authentication]
 *     parameters:
 *       - name: token
 *         in: query
 *         required: true
 *         schema:
 *           type: string
 *         example: "64-character-hex-token"
 *     responses:
 *       200:
 *         description: Email verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Email verified successfully
 *       400:
 *         description: Token is missing, invalid, or expired
 *       500:
 *         description: Internal server error
 *   post:
 *     summary: Verify email via request body
 *     description: Endpoint used by single page apps sending JSON token.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *                 example: "64-character-hex-token"
 *     responses:
 *       200:
 *         description: Email verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Email verified successfully
 *       400:
 *         description: Token is missing, invalid, or expired
 *       500:
 *         description: Internal server error
 */
router.get('/verify-email', emailLimiter, VerifyEmail)
router.post('/verify-email', emailLimiter, VerifyEmail)

export default router
