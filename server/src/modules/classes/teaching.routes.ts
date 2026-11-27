import { Router } from 'express';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { requireSchoolId } from '../../middleware/tenant';
import { listTeachingClasses, listTeachingClassStudents } from './class.service';

/** Teacher-scoped views: only what the signed-in teacher is assigned to. Mounted at /api/teaching. */
export const teachingRouter = Router();
teachingRouter.use(authenticate, requirePermission(Permission.TestsWrite));

teachingRouter.get('/classes', async (req, res) => {
  res.json({ data: await listTeachingClasses(requireSchoolId(req), req.auth!.userId) });
});

teachingRouter.get('/classes/:id/students', async (req, res) => {
  res.json({ data: await listTeachingClassStudents(requireSchoolId(req), req.auth!.userId, String(req.params.id)) });
});
