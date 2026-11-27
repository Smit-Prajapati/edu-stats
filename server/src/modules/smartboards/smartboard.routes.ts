import { Router } from 'express';
import type { z } from 'zod';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { requireSchoolId } from '../../middleware/tenant';
import { validateBody, validateQuery } from '../../middleware/validate';
import { recordAudit } from '../audit';
import * as service from './smartboard.service';

/** Managing smartboards (principal / school admin). The boards themselves read through /api/board. */
export const smartboardRouter = Router();
smartboardRouter.use(authenticate, requirePermission(Permission.BoardManage));

smartboardRouter.get('/', validateQuery(service.smartboardListQuery), async (req, res) => {
  res.json(await service.listSmartboards(requireSchoolId(req), res.locals.query as z.infer<typeof service.smartboardListQuery>));
});

smartboardRouter.post('/', validateBody(service.smartboardSchema), async (req, res) => {
  res.status(201).json({
    data: await service.createSmartboard(requireSchoolId(req), req.auth!.userId, req.body as service.SmartboardInput),
  });
});

smartboardRouter.patch('/:id', validateBody(service.smartboardSchema), async (req, res) => {
  res.json({
    data: await service.updateSmartboard(requireSchoolId(req), req.auth!.userId, String(req.params.id), req.body as service.SmartboardInput),
  });
});

smartboardRouter.post('/:id/deactivate', async (req, res) => {
  res.json({ data: await service.deactivateSmartboard(requireSchoolId(req), req.auth!.userId, String(req.params.id)) });
});

smartboardRouter.post('/:id/reactivate', async (req, res) => {
  res.json({ data: await service.reactivateSmartboard(requireSchoolId(req), req.auth!.userId, String(req.params.id)) });
});

/** Generates a new password and signs the board out. Needs the same permission as viewing credentials. */
smartboardRouter.post('/:id/reset-password', requirePermission(Permission.CredentialsView), async (req, res) => {
  res.json({ data: await service.resetSmartboardPassword(requireSchoolId(req), req.auth!.userId, String(req.params.id)) });
});

/** View-only: the board's current login, for principals/admins. Audit-logged like teachers and students. */
smartboardRouter.get('/:id/credentials', requirePermission(Permission.CredentialsView), async (req, res) => {
  const schoolId = requireSchoolId(req);
  const id = String(req.params.id);
  const credentials = await service.smartboardCredentials(schoolId, id);
  await recordAudit({
    schoolId,
    actorId: req.auth!.userId,
    action: 'credentials.viewed',
    targetType: 'smartboard',
    targetId: id,
    summary: `Viewed login details of smartboard ${credentials.username}`,
  });
  res.json({ data: credentials });
});
