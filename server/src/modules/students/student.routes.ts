import { Router } from 'express';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { photoSignatureLimiter } from '../../middleware/rateLimiters';
import { requireSchoolId } from '../../middleware/tenant';
import { validateBody, validateQuery } from '../../middleware/validate';
import { recordAudit } from '../audit';
import { confirmUsernameSchema } from '../teachers/teacher.lifecycle';
import * as lifecycle from './student.lifecycle';
import * as photo from './student.photo';
import * as service from './student.service';

export const studentRouter = Router();
// Teachers hold students:read but are limited to assigned classes (not built yet), so listing the
// whole school requires users:manage for now.
studentRouter.use(authenticate, requirePermission(Permission.UsersManage));

studentRouter.get('/', validateQuery(service.studentListQuery), async (req, res) => {
  res.json(await service.listStudents(requireSchoolId(req), res.locals.query));
});

studentRouter.post('/', validateBody(service.studentSchema), async (req, res) => {
  res.status(201).json({ data: await service.createStudent(requireSchoolId(req), req.body as service.StudentInput) });
});

studentRouter.patch('/:id', validateBody(service.studentSchema), async (req, res) => {
  res.json({
    data: await service.updateStudent(requireSchoolId(req), req.auth!.userId, String(req.params.id), req.body as service.StudentInput),
  });
});

/**
 * Photos. Three steps: (1) ask for a signed upload, (2) the browser sends the picture straight to Cloudinary,
 * (3) save the id Cloudinary now holds. Same permission as editing a student.
 */
studentRouter.post('/:id/photo/signature', photoSignatureLimiter, async (req, res) => {
  res.json({ data: await photo.requestPhotoUpload(requireSchoolId(req), String(req.params.id)) });
});

studentRouter.put('/:id/photo', validateBody(photo.savePhotoSchema), async (req, res) => {
  const body = req.body as photo.SavePhotoInput;
  res.json({ data: await photo.savePhoto(requireSchoolId(req), req.auth!.userId, String(req.params.id), body) });
});

studentRouter.delete('/:id/photo', async (req, res) => {
  res.json({ data: await photo.removePhoto(requireSchoolId(req), req.auth!.userId, String(req.params.id)) });
});

studentRouter.get('/:id/impact', async (req, res) => {
  res.json({ data: await lifecycle.studentImpact(requireSchoolId(req), String(req.params.id)) });
});

studentRouter.post('/:id/deactivate', validateBody(lifecycle.deactivateStudentSchema), async (req, res) => {
  const body = req.body as lifecycle.DeactivateStudentInput;
  res.json({ data: await lifecycle.deactivateStudent(requireSchoolId(req), req.auth!.userId, String(req.params.id), body) });
});

studentRouter.post('/:id/reactivate', validateBody(lifecycle.reactivateStudentSchema), async (req, res) => {
  const { classId } = req.body as { classId: string };
  res.json({ data: await lifecycle.reactivateStudent(requireSchoolId(req), req.auth!.userId, String(req.params.id), classId) });
});

studentRouter.post('/:id/delete', validateBody(confirmUsernameSchema), async (req, res) => {
  const { username } = req.body as { username: string };
  await lifecycle.deleteStudent(requireSchoolId(req), req.auth!.userId, String(req.params.id), username);
  res.status(204).end();
});

/** View-only: initial login details, for principals/admins when someone forgets them. */
studentRouter.get('/:id/credentials', requirePermission(Permission.CredentialsView), async (req, res) => {
  const schoolId = requireSchoolId(req);
  const id = String(req.params.id);
  const credentials = await service.studentCredentials(schoolId, id);
  await recordAudit({
    schoolId,
    actorId: req.auth!.userId,
    action: 'credentials.viewed',
    targetType: 'user',
    targetId: id,
    summary: `Viewed login details of student ${credentials.username}`,
  });
  res.json({ data: credentials });
});
