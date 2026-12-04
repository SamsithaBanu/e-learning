import jwt from 'jsonwebtoken';
import User from '../modules/auth/user.model.js';
import ApiError from '../utils/apiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { jwtSecret } from '../config/env.js';

export const authenticate = asyncHandler(async (req, res, next) => {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) {
        throw ApiError.unauthorized('Authentication token missing');
    }

    const payload = jwt.verify(token, jwtSecret);

    const user = await User.findById(payload.sub);
    if (!user) throw ApiError.unauthorized('User no longer exists');

    req.user = user;
    next();
});

export const authorize =
    (...roles) =>
        (req, res, next) => {
            if (!req.user) return next(ApiError.unauthorized());
            if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
            next();
        };