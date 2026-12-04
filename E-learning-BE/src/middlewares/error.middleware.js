import { nodeEnv } from '../config/env.js';
import ApiError from '../utils/apiError.js';

export function notFound(req, res, next) {
    next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, next) {
    let status = err.statusCode || 500;
    let message = err.message || 'Internal server error';
    let details = err.details;

    if (err.name === 'ValidationError') {
        status = 400;
        message = 'Validation failed';
        details = Object.values(err.errors).map((e) => e.message);
    } else if (err.name === 'MulterError') {
        status = 400;
        message =
            err.code === 'LIMIT_FILE_SIZE'
                ? 'Thumbnail must be 2 MB or smaller'
                : err.message;
    } else if (err.name === 'CastError') {
        status = 400;
        message = `Invalid ${err.path}`;
    } else if (err.code === 11000) {
        status = 409;
        message = 'Duplicate value: ' + Object.keys(err.keyValue || {}).join(', ');
    } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
        status = 401;
        message = 'Invalid or expired token';
    }

    if (status === 500) console.error(err);
    if (status === 500 && nodeEnv === 'production') message = 'Internal server error';

    res.status(status).json({
        success: false,
        message,
        ...(details && { details }),
    });
}
