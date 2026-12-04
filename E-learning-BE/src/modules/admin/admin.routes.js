import { Router } from 'express';
import * as controller from './admin.controller.js';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', controller.dashboard);

export default router;
