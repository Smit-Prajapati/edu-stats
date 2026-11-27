import { Router } from 'express';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { requireSchoolId } from '../../middleware/tenant';
import { validateBody, validateQuery } from '../../middleware/validate';
import * as service from './class.service';
import {
  classListQuery,
  classSchema,
  classSubjectSchema,
  classUpdateSchema,
  type ClassInput,
  type ClassSubjectInput,
  type ClassUpdateInput,
} from './class.validator';

export const classRouter = Router();
classRouter.use(authenticate, requirePermission(Permission.AcademicsManage));

classRouter.get('/', validateQuery(classListQuery), async (req, res) => {
  const { academicYearId } = res.locals.query as { academicYearId?: string };
  res.json({ data: await service.listClasses(requireSchoolId(req), academicYearId) });
});

classRouter.post('/', validateBody(classSchema), async (req, res) => {
  res.status(201).json({ data: await service.createClass(requireSchoolId(req), req.body as ClassInput) });
});

classRouter.patch('/:id', validateBody(classUpdateSchema), async (req, res) => {
  res.json({ data: await service.updateClass(requireSchoolId(req), String(req.params.id), req.body as ClassUpdateInput) });
});

classRouter.get('/:id/subjects', async (req, res) => {
  res.json({ data: await service.listClassSubjects(requireSchoolId(req), String(req.params.id)) });
});

classRouter.post('/:id/subjects', validateBody(classSubjectSchema), async (req, res) => {
  res.status(201).json({
    data: await service.assignSubject(requireSchoolId(req), String(req.params.id), req.body as ClassSubjectInput),
  });
});

classRouter.delete('/:id/subjects/:assignmentId', async (req, res) => {
  await service.removeSubject(requireSchoolId(req), String(req.params.id), String(req.params.assignmentId));
  res.status(204).end();
});
