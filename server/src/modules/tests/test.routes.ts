import { Router } from 'express';
import { Permission } from '../../common/constants/permissions';
import { authenticate } from '../../middleware/authenticate';
import { requirePermission } from '../../middleware/authorize';
import { validateBody, validateQuery } from '../../middleware/validate';
import * as service from './test.service';
import {
  createTestSchema,
  saveMarksSchema,
  testListQuery,
  updateTestSchema,
  type CreateTestInput,
  type SaveMarksInput,
  type TestListQuery,
  type UpdateTestInput,
} from './test.validator';

export const testRouter = Router();
testRouter.use(authenticate, requirePermission(Permission.TestsWrite));

testRouter.get('/options', async (req, res) => {
  res.json({ data: await service.testOptions(req.auth!) });
});

testRouter.get('/', validateQuery(testListQuery), async (req, res) => {
  res.json(await service.listTests(req.auth!, res.locals.query as TestListQuery));
});

testRouter.post('/', validateBody(createTestSchema), async (req, res) => {
  res.status(201).json({ data: await service.createTest(req.auth!, req.body as CreateTestInput) });
});

testRouter.get('/:id', async (req, res) => {
  res.json({ data: await service.getTest(req.auth!, String(req.params.id)) });
});

testRouter.patch('/:id', validateBody(updateTestSchema), async (req, res) => {
  res.json({ data: await service.updateTest(req.auth!, String(req.params.id), req.body as UpdateTestInput) });
});

testRouter.put('/:id/marks', validateBody(saveMarksSchema), async (req, res) => {
  res.json({ data: await service.saveMarks(req.auth!, String(req.params.id), req.body as SaveMarksInput) });
});

testRouter.post('/:id/publish', requirePermission(Permission.ResultsPublish), async (req, res) => {
  res.json({ data: await service.publishTest(req.auth!, String(req.params.id)) });
});
