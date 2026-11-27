import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { navBadges } from './navBadges.service';

/** One small endpoint for the menu's dots. Any signed-in person; the answer is always about themselves. */
export const navBadgesRouter = Router();
navBadgesRouter.use(authenticate);

navBadgesRouter.get('/', async (req, res) => {
  res.json({ data: await navBadges(req.auth!) });
});
