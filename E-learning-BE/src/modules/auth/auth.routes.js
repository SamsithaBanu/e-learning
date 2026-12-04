import { Router } from 'express';
import * as controller from './auth.controller.js';
import validate from '../../middlewares/validate.middleware.js';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';
import { registerRules, loginRules } from './auth.validator.js';

const router = Router();

router.post('/register', registerRules, validate, controller.register);
router.post('/login', loginRules, validate, controller.login);
router.get('/me', authenticate, controller.me);

router.get('/admin-check', authenticate, authorize('admin'), (req, res) => {
    res.json({ success: true, message: 'You are an admin' });
});

export default router;