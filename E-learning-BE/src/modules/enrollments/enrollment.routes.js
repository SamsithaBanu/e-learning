import { Router } from 'express';
import * as controller from './enrollment.controller.js';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate, authorize('student'));

router.get('/courses', controller.myCourses);
router.get('/dashboard', controller.dashboard);

export default router;