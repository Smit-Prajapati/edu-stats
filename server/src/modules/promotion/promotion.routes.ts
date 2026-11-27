import { Router } from 'express';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { requireSchoolId } from '../../middleware/tenant';
import { validateBody } from '../../middleware/validate';
import * as service from './promotion.service';
import { promotionSchema, type PromotionInput } from './promotion.validator';

/** Year-end promotion. Principals and school admins only (academics:manage). One endpoint per element of the page. */
export const promotionRouter = Router();
promotionRouter.use(authenticate, requirePermission(Permission.AcademicsManage));

promotionRouter.get('/overview', async (req, res) => {
  res.json({ data: await service.promotionOverview(requireSchoolId(req)) });
});

promotionRouter.get('/classes', async (req, res) => {
  res.json({ data: await service.promotionClasses(requireSchoolId(req)) });
});

promotionRouter.get('/classes/:classId/students', async (req, res) => {
  res.json({ data: await service.promotionClassStudents(requireSchoolId(req), String(req.params.classId)) });
});

promotionRouter.post('/run', validateBody(promotionSchema), async (req, res) => {
  res.json({ data: await service.runPromotion(requireSchoolId(req), req.auth!.userId, req.body as PromotionInput) });
});
