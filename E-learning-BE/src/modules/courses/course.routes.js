import { Router } from 'express';
import * as controller from './course.controller.js';
import * as enrollmentController from '../enrollments/enrollment.controller.js';
import validate from '../../middlewares/validate.middleware.js';
import { authenticate, authorize } from '../../middlewares/auth.middleware.js';
import { uploadThumbnail } from '../../middlewares/upload.middleware.js';
import { createRules, updateRules, statusRules, idRule } from './course.validator.js';

const router = Router();
const adminOnly = [authenticate, authorize('admin')];
const studentOnly = [authenticate, authorize('student')];

router.get('/', studentOnly, controller.listActive);

router.get('/admin', adminOnly, controller.listAll);
router.post('/', adminOnly, uploadThumbnail, createRules, validate, controller.create);

router.get('/:id', studentOnly, idRule, validate, controller.getOne);
router.post('/:id/enroll', studentOnly, idRule, validate, enrollmentController.enroll);
router.get('/:id/students', adminOnly, idRule, validate, enrollmentController.courseStudents);
router.put('/:id', adminOnly, uploadThumbnail, updateRules, validate, controller.update);
router.patch('/:id/status', adminOnly, statusRules, validate, controller.setStatus);
router.delete('/:id', adminOnly, idRule, validate, controller.remove);

export default router;