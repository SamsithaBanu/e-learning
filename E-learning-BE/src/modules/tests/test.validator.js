import { body, param } from 'express-validator';

export const idRule = [param('id').isMongoId().withMessage('Invalid test id')];

export const questionIdRule = [
    ...idRule,
    param('questionId').isMongoId().withMessage('Invalid question id'),
];

export const createTestRules = [
    body('course').isMongoId().withMessage('A valid course id is required'),
    body('title').trim().notEmpty().withMessage('Title is required')
        .isLength({ max: 150 }).withMessage('Title must be 150 characters or fewer'),
    body('durationMinutes').isInt({ min: 1, max: 300 })
        .withMessage('Duration must be a whole number between 1 and 300 minutes').toInt(),
];

export const updateTestRules = [
    ...idRule,
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty')
        .isLength({ max: 150 }).withMessage('Title must be 150 characters or fewer'),
    body('durationMinutes').optional().isInt({ min: 1, max: 300 })
        .withMessage('Duration must be a whole number between 1 and 300 minutes').toInt(),
];

export const statusRules = [
    ...idRule,
    body('isActive').exists().withMessage('isActive is required')
        .isBoolean().withMessage('isActive must be true or false').toBoolean(),
];

const questionBodyRules = [
    body('questionText').trim().notEmpty().withMessage('Question text is required'),
    body('options').isArray({ min: 2, max: 6 })
        .withMessage('Provide between 2 and 6 options'),
    body('options.*.optionText').trim().notEmpty().withMessage('Option text cannot be empty'),
    body('options.*.isCorrect').optional().isBoolean()
        .withMessage('isCorrect must be true or false').toBoolean(),
    body('options').custom((options) => {
        if (!Array.isArray(options)) return true;
        const correct = options.filter((o) => o && o.isCorrect === true).length;
        if (correct !== 1) throw new Error('Exactly one option must be marked correct');
        return true;
    }),
];

export const addQuestionRules = [...idRule, ...questionBodyRules];
export const updateQuestionRules = [...questionIdRule, ...questionBodyRules];