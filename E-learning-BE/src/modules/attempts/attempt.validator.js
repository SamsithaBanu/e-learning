import { body, param } from 'express-validator';

export const testIdRule = [param('id').isMongoId().withMessage('Invalid test id')];

export const resultIdRule = [param('testId').isMongoId().withMessage('Invalid test id')];

export const submitRules = [
    ...testIdRule,
    body('answers').isArray({ max: 200 }).withMessage('answers must be an array'),
    body('answers.*.questionId').isMongoId().withMessage('Each answer needs a valid questionId'),
    body('answers.*.selectedOptionId')
        .isMongoId()
        .withMessage('Each answer needs a valid selectedOptionId'),
];