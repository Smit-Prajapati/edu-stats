import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { env, isProduction } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { authRouter } from './modules/auth';
import { academicYearRouter } from './modules/academic-years';
import { auditRouter } from './modules/audit';
import { classRouter, teachingRouter } from './modules/classes';
import { dashboardRouter } from './modules/dashboard';
import { healthRouter } from './modules/health/health.routes';
import { meRouter } from './modules/me';
import { navBadgesRouter } from './modules/nav-badges';
import { platformSchoolRouter } from './modules/schools';
import { pointsRouter } from './modules/points';
import { promotionRouter } from './modules/promotion';
import { redemptionRouter, rewardRouter } from './modules/rewards';
import { boardRouter, smartboardRouter } from './modules/smartboards';
import { studentRouter } from './modules/students';
import { subjectRouter } from './modules/subjects';
import { teacherRouter } from './modules/teachers';
import { testRouter } from './modules/tests';

export function createApp() {
  const app = express();

  // Behind a reverse proxy (Render, nginx...) so rate limiting and cookies see the real client.
  if (isProduction) app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          // Student photos are served from Cloudinary.
          'img-src': ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
          // Photos are uploaded from the browser straight to Cloudinary.
          'connect-src': ["'self'", 'https://api.cloudinary.com'],
        },
      },
    }),
  );
  app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/platform/schools', platformSchoolRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/academic-years', academicYearRouter);
  app.use('/api/promotion', promotionRouter);
  app.use('/api/classes', classRouter);
  app.use('/api/subjects', subjectRouter);
  app.use('/api/teachers', teacherRouter);
  app.use('/api/students', studentRouter);
  app.use('/api/teaching', teachingRouter);
  app.use('/api/tests', testRouter);
  app.use('/api/points', pointsRouter);
  app.use('/api/rewards', rewardRouter);
  app.use('/api/redemptions', redemptionRouter);
  app.use('/api/me', meRouter);
  app.use('/api/nav-badges', navBadgesRouter);
  app.use('/api/smartboards', smartboardRouter);
  app.use('/api/board', boardRouter);
  app.use('/api/audit-logs', auditRouter);

  // Production: the same service serves the built web app (client/dist), so the API and the app share one origin
  // (no CORS, and the refresh cookie just works). Locally the Vite dev server does this job.
  const webRoot = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(path.join(webRoot, 'index.html'))) {
    app.use(express.static(webRoot, { index: false, maxAge: '1h' }));
    app.get(/^\/(?!api\/|socket\.io\/).*/, (_req, res) => res.sendFile(path.join(webRoot, 'index.html')));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
