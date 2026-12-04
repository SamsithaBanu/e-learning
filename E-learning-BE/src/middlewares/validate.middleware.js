import { validationResult } from 'express-validator';
import ApiError from '../utils/apiError.js';
import fs from 'fs';

const ValidateFunc = (req, res, next) => {
    const errors = validationResult(req);
    if (errors.isEmpty()) return next();

    if (req.file) fs.unlink(req.file.path, () => { });

    const details = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    next(ApiError.badRequest('Validation failed', details));
};

export default ValidateFunc;