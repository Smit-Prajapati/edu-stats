import { Router } from 'express';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { requireSchoolId } from '../../middleware/tenant';
import { validateQuery } from '../../middleware/validate';
import { auditListQuery, listAudit } from './audit.service';

export const auditRouter = Router();
auditRouter.use(authenticate, requirePermission(Permission.AuditView));

auditRouter.get('/', validateQuery(auditListQuery), async (req, res) => {
  res.json(await listAudit(requireSchoolId(req), res.locals.query));
});
