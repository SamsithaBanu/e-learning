import { describe, expect, it } from 'vitest';
import { getErrorMessage, getFieldErrors } from './errors';

const httpError = (status, data) => ({ response: { status, data } });

describe('getErrorMessage', () => {
    it('prefers the message sent by the API', () => {
        expect(getErrorMessage(httpError(409, { message: 'Email is already registered' }))).toBe('Email is already registered');
    });

    it('falls back to friendly messages by status code', () => {
        expect(getErrorMessage(httpError(401, {}))).toMatch(/session has expired/);
        expect(getErrorMessage(httpError(403, {}))).toMatch(/permission/);
        expect(getErrorMessage(httpError(404, {}))).toMatch(/not found/);
        expect(getErrorMessage(httpError(500, {}))).toMatch(/server ran into a problem/);
    });

    it('handles network errors and timeouts', () => {
        expect(getErrorMessage({ request: {} })).toMatch(/Cannot reach the server/);
        expect(getErrorMessage({ code: 'ECONNABORTED' })).toMatch(/timed out/);
    });
});

describe('getFieldErrors', () => {
    it('maps backend validation details to { field: message }', () => {
        const err = httpError(400, {
            details: [
                { field: 'email', message: 'A valid email is required' },
                { field: 'email', message: 'second message is ignored' },
                { field: 'password', message: 'Too short' },
            ],
        });
        expect(getFieldErrors(err)).toEqual({ email: 'A valid email is required', password: 'Too short' });
    });

    it('returns {} when there are no details', () => {
        expect(getFieldErrors(httpError(400, { details: ['plain string'] }))).toEqual({});
        expect(getFieldErrors(new Error('x'))).toEqual({});
    });
});
