import { Router } from 'express';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { requireSchoolId } from '../../middleware/tenant';
import { validateBody } from '../../middleware/validate';
import * as service from './subject.service';

export const subjectRouter = Router();
subjectRouter.use(authenticate, requirePermission(Permission.AcademicsManage));

subjectRouter.get('/', async (req, res) => {
  res.json({ data: await service.listSubjects(requireSchoolId(req)) });
});

subjectRouter.post('/', validateBody(service.subjectSchema), async (req, res) => {
  res.status(201).json({ data: await service.createSubject(requireSchoolId(req), req.body as service.SubjectInput) });
});

subjectRouter.patch('/:id', validateBody(service.subjectSchema), async (req, res) => {
  res.json({ data: await service.updateSubject(requireSchoolId(req), String(req.params.id), req.body as service.SubjectInput) });
});

subjectRouter.delete('/:id', async (req, res) => {
  await service.deleteSubject(requireSchoolId(req), req.auth!.userId, String(req.params.id));
  res.status(204).end();
});
