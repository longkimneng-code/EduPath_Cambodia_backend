import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoute from './Route/authRoutes.js';
import userRoute from './Route/userRoutes.js';
import studentRoute from './Route/studentRoutes.js';
import aiRoute from './Route/aiRoutes.js';
import scholarshipRoute from './Route/scholarshipRoutes.js';
import eventRoute from './Route/eventRoutes.js';
import majorRoute from './Route/majorRoutes.js';
import newsletterRoute from './Route/newsletterRoutes.js';
import savedUniversityRoute from './Route/savedUniversityRoutes.js';
import savedScholarshipRoute from './Route/savedScholarshipRoutes.js';
import savedEventRoute from './Route/savedEventRoutes.js';
import savedMajorRoute from './Route/savedMajorRoutes.js';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger.js';
import { createDiscoveryRoutes } from './Route/discoveryRoutes.js';
import { RequestError } from './service/discoveryQuery.js';
import { ApiError } from './utils/ApiError.js';

export function createApp({ discoveryService, logger = console } = {}) {
  const app = express();

  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
    : [
        process.env.FRONTEND_URL || 'http://localhost:5173',
        'http://localhost:3000',
        'http://localhost:5174',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:3000'
      ];

  app.use(cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, Postman)
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'X-AI-Guest'],
    exposedHeaders: ['Set-Cookie']
  }));

  app.use('/api/ai/guest/import', express.json({ limit: '1mb' }));
  app.use(express.json());
  app.use(cookieParser());
  app.use(express.urlencoded({ extended: true }));
  app.use('/api/auth', authRoute);
  app.use('/api/users', userRoute);
  app.use('/api/students', studentRoute);
  app.use('/api/ai', aiRoute);
  app.use('/api/scholarships', scholarshipRoute);
  app.use('/api/events', eventRoute);
  app.use('/api/majors', majorRoute);
  app.use('/api/newsletter', newsletterRoute);
  app.use('/api/saved-universities', savedUniversityRoute);
  app.use('/api/saved-scholarships', savedScholarshipRoute);
  app.use('/api/saved-events', savedEventRoute);
  app.use('/api/saved-majors', savedMajorRoute);
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.use('/api', createDiscoveryRoutes(discoveryService));
  app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
  app.use((error, req, res, next) => {
    if (error instanceof RequestError) return res.status(error.status).json({ message: error.message });
    if (error instanceof ApiError) return res.status(error.statusCode).json({ message: error.message });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body' });
    logger.error('Request failed:', error);
    return res.status(500).json({ message: 'Internal server error' });
  });
  return app;
}
