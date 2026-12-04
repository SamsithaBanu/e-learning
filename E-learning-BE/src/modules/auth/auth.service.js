import User from './user.model.js';
import ApiError from '../../utils/apiError.js';
import { jwtSecret, jwtExpiresIn } from '../../config/env.js';
import jwt from 'jsonwebtoken'


const signToken = (user) => {
    return jwt.sign({ sub: user._id.toString(), role: user.role }, jwtSecret, {
        expiresIn: jwtExpiresIn,
    });
}

export const register = async ({ name, email, password }) => {
    const existing = await User.findOne({ email });
    if (existing) throw ApiError.conflict('Email is already registered');

    const user = await User.create({ name, email, password, role: 'student' });
    return { user, token: signToken(user) };
}

export const login = async ({ email, password }) => {
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
        throw ApiError.unauthorized('Invalid email or password');
    }
    return { user, token: signToken(user) };
}

