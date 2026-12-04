import { Router } from 'express';
import * as controller from './attempt.controller.js';
import validate from '../../middlewares/validate.middleware.js';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';
import { testIdRule, resultIdRule, submitRules } from './attempt.validator.js';

const router = Router();
const studentOnly = [authenticate, authorize('student')];

router.get('/tests', studentOnly, controller.listTests);
router.post('/tests/:id/start', studentOnly, testIdRule, validate, controller.start);
router.post('/tests/:id/submit', studentOnly, submitRules, validate, controller.submit);

router.get('/me/results', studentOnly, controller.listResults);
router.get('/me/results/:testId', studentOnly, resultIdRule, validate, controller.getResult);

export default router;