import { Router } from 'express';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { requireSchoolId } from '../../middleware/tenant';
import { validateBody } from '../../middleware/validate';
import * as service from './academicYear.service';
import { academicYearSchema, type AcademicYearInput } from './academicYear.validator';

export const academicYearRouter = Router();
academicYearRouter.use(authenticate, requirePermission(Permission.AcademicsManage));

academicYearRouter.get('/', async (req, res) => {
  res.json({ data: await service.listAcademicYears(requireSchoolId(req)) });
});

academicYearRouter.post('/', validateBody(academicYearSchema), async (req, res) => {
  res.status(201).json({ data: await service.createAcademicYear(requireSchoolId(req), req.body as AcademicYearInput) });
});

academicYearRouter.post('/:id/make-current', async (req, res) => {
  res.json({ data: await service.makeCurrent(requireSchoolId(req), String(req.params.id)) });
});
