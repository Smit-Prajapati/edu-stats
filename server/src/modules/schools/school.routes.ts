import { Router } from 'express';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { validateBody, validateQuery } from '../../middleware/validate';
import * as service from './school.service';

/** Platform administration of schools. Super admin only; mounted at /api/platform/schools. */
export const platformSchoolRouter = Router();
platformSchoolRouter.use(authenticate, requirePermission(Permission.PlatformSchoolsManage));

platformSchoolRouter.get('/', validateQuery(service.schoolListQuery), async (_req, res) => {
  res.json(await service.listSchools(res.locals.query));
});

platformSchoolRouter.patch('/:id/status', validateBody(service.schoolStatusSchema), async (req, res) => {
  const { status } = req.body as { status: 'active' | 'suspended' };
  res.json({ data: await service.setSchoolStatus(String(req.params.id), status) });
});
