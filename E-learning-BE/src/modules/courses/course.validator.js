import { body, param } from 'express-validator';

export const idRule = [param('id').isMongoId().withMessage('Invalid course id')];

export const createRules = [
    body('title').trim().notEmpty().withMessage('Title is required')
        .isLength({ max: 150 }).withMessage('Title must be 150 characters or fewer'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
];

export const updateRules = [
    ...idRule,
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty')
        .isLength({ max: 150 }).withMessage('Title must be 150 characters or fewer'),
    body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
    body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
];

export const statusRules = [
    ...idRule,
    body('isActive').exists().withMessage('isActive is required')
        .isBoolean().withMessage('isActive must be true or false').toBoolean(),
];