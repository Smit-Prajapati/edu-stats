import { Router } from 'express';
import { z } from 'zod';
import { Permission } from '../../common/constants/permissions';
import { paginationSchema } from '../../common/utils/pagination';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { requireSchoolId } from '../../middleware/tenant';
import { validateBody, validateQuery } from '../../middleware/validate';
import { recordAudit } from '../audit';
import * as lifecycle from './teacher.lifecycle';
import * as service from './teacher.service';

export const teacherRouter = Router();
teacherRouter.use(authenticate, requirePermission(Permission.UsersManage));

teacherRouter.get('/', validateQuery(service.teacherListQuery), async (req, res) => {
  res.json(await service.listTeachers(requireSchoolId(req), res.locals.query as z.infer<typeof service.teacherListQuery>));
});

teacherRouter.patch('/:id', validateBody(service.teacherSchema), async (req, res) => {
  res.json({
    data: await service.updateTeacher(requireSchoolId(req), req.auth!.userId, String(req.params.id), req.body as service.TeacherInput),
  });
});

teacherRouter.get('/:id/impact', async (req, res) => {
  res.json({ data: await lifecycle.teacherImpact(requireSchoolId(req), String(req.params.id)) });
});

teacherRouter.post('/:id/deactivate', validateBody(lifecycle.deactivateTeacherSchema), async (req, res) => {
  const body = req.body as lifecycle.DeactivateTeacherInput;
  res.json({ data: await lifecycle.deactivateTeacher(requireSchoolId(req), req.auth!.userId, String(req.params.id), body) });
});

teacherRouter.post('/:id/reactivate', async (req, res) => {
  res.json({ data: await lifecycle.reactivateTeacher(requireSchoolId(req), req.auth!.userId, String(req.params.id)) });
});

teacherRouter.post('/:id/delete', validateBody(lifecycle.confirmUsernameSchema), async (req, res) => {
  const { username } = req.body as { username: string };
  await lifecycle.deleteTeacher(requireSchoolId(req), req.auth!.userId, String(req.params.id), username);
  res.status(204).end();
});

teacherRouter.get('/options', async (req, res) => {
  res.json({ data: await service.listTeacherOptions(requireSchoolId(req)) });
});

teacherRouter.post('/', validateBody(service.teacherSchema), async (req, res) => {
  res.status(201).json({ data: await service.createTeacher(requireSchoolId(req), req.body as service.TeacherInput) });
});

/** View-only: initial login details, for principals/admins when someone forgets them. */
teacherRouter.get('/:id/credentials', requirePermission(Permission.CredentialsView), async (req, res) => {
  const schoolId = requireSchoolId(req);
  const id = String(req.params.id);
  const credentials = await service.teacherCredentials(schoolId, id);
  await recordAudit({
    schoolId,
    actorId: req.auth!.userId,
    action: 'credentials.viewed',
    targetType: 'user',
    targetId: id,
    summary: `Viewed login details of teacher ${credentials.username}`,
  });
  res.json({ data: credentials });
});
