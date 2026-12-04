import { Router } from 'express';
import * as controller from './test.admin.controller.js';
import validate from '../../middlewares/validate.middleware.js';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';
import {
    idRule,
    questionIdRule,
    createTestRules,
    updateTestRules,
    statusRules,
    addQuestionRules,
    updateQuestionRules,
} from './test.validator.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.post('/', createTestRules, validate, controller.create);
router.get('/', controller.list);
router.get('/:id', idRule, validate, controller.getOne);
router.put('/:id', updateTestRules, validate, controller.update);
router.patch('/:id/status', statusRules, validate, controller.setStatus);
router.delete('/:id', idRule, validate, controller.remove);

router.post('/:id/questions', addQuestionRules, validate, controller.addQuestion);
router.put('/:id/questions/:questionId', updateQuestionRules, validate, controller.updateQuestion);
router.delete('/:id/questions/:questionId', questionIdRule, validate, controller.removeQuestion);

export default router;