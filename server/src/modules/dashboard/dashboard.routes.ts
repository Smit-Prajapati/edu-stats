import { Router } from 'express';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { requireSchoolId } from '../../middleware/tenant';
import { marksPendingSummary } from '../tests';
import { getSchoolSummary } from './dashboard.service';

export const dashboardRouter = Router();
dashboardRouter.use(authenticate);

/** School overview counts (principals / admins). */
dashboardRouter.get('/summary', requirePermission(Permission.AcademicsManage), async (req, res) => {
  res.json({ data: await getSchoolSummary(requireSchoolId(req)) });
});

/** One small element of the dashboard: tests waiting for marks (a teacher's own, or the whole school's). */
dashboardRouter.get('/marks-pending', requirePermission(Permission.TestsWrite), async (req, res) => {
  res.json({ data: await marksPendingSummary(req.auth!) });
});
