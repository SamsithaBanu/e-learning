import { describe, expect, it } from 'vitest';
import {
    hasErrors,
    validateCourse,
    validateLogin,
    validateQuestion,
    validateRegister,
    validateTest,
} from './validators';

describe('validateLogin', () => {
    it('requires email and password', () => {
        expect(validateLogin({ email: '', password: '' })).toEqual({
            email: 'Email is required',
            password: 'Password is required',
        });
    });

    it('rejects a malformed email', () => {
        expect(validateLogin({ email: 'nope', password: 'x' }).email).toMatch(/valid email/);
    });

    it('accepts valid input', () => {
        expect(hasErrors(validateLogin({ email: 'a@b.co', password: 'x' }))).toBe(false);
    });
});

describe('validateRegister', () => {
    const valid = { name: 'Jane', email: 'jane@test.com', password: 'password123', confirmPassword: 'password123' };

    it('accepts valid input', () => {
        expect(validateRegister(valid)).toEqual({});
    });

    it('requires a password of at least 8 characters', () => {
        expect(validateRegister({ ...valid, password: 'short', confirmPassword: 'short' }).password).toMatch(/8 characters/);
    });

    it('requires matching passwords', () => {
        expect(validateRegister({ ...valid, confirmPassword: 'different1' }).confirmPassword).toBe('Passwords do not match');
    });

    it('requires a name', () => {
        expect(validateRegister({ ...valid, name: '   ' }).name).toBe('Name is required');
    });
});

describe('validateCourse', () => {
    const valid = { title: 'React', description: 'Hooks' };
    const file = (type, size) => ({ type, size });

    it('requires title and description', () => {
        const errors = validateCourse({ title: '', description: '' });
        expect(errors.title).toBeDefined();
        expect(errors.description).toBeDefined();
    });

    it('limits title to 150 characters', () => {
        expect(validateCourse({ ...valid, title: 'x'.repeat(151) }).title).toMatch(/150/);
    });

    it('accepts JPG/PNG/WEBP up to 2 MB', () => {
        expect(validateCourse(valid, file('image/png', 1024))).toEqual({});
        expect(validateCourse(valid, file('image/webp', 2 * 1024 * 1024))).toEqual({});
    });

    it('rejects other file types and files over 2 MB', () => {
        expect(validateCourse(valid, file('application/pdf', 10)).thumbnail).toMatch(/JPG, PNG or WEBP/);
        expect(validateCourse(valid, file('image/png', 2 * 1024 * 1024 + 1)).thumbnail).toMatch(/2 MB/);
    });
});

describe('validateTest', () => {
    const valid = { course: 'abc', title: 'Quiz', durationMinutes: '30' };

    it('accepts valid input', () => {
        expect(validateTest(valid)).toEqual({});
    });

    it.each(['', '0', '301', '2.5', 'abc'])('rejects duration %j', (durationMinutes) => {
        expect(validateTest({ ...valid, durationMinutes }).durationMinutes).toBeDefined();
    });

    it('requires a course only when creating', () => {
        expect(validateTest({ ...valid, course: '' }).course).toBe('Select a course');
        expect(validateTest({ ...valid, course: '' }, { requireCourse: false }).course).toBeUndefined();
    });
});

describe('validateQuestion', () => {
    const opt = (optionText, isCorrect = false) => ({ optionText, isCorrect });

    it('accepts a question with one correct option', () => {
        expect(validateQuestion({ questionText: 'Q?', options: [opt('a', true), opt('b')] })).toEqual({});
    });

    it('requires question text', () => {
        expect(validateQuestion({ questionText: ' ', options: [opt('a', true), opt('b')] }).questionText).toBeDefined();
    });

    it('requires 2 to 6 options', () => {
        expect(validateQuestion({ questionText: 'Q', options: [opt('a', true)] }).options).toMatch(/between 2 and 6/);
        const seven = Array.from({ length: 7 }, (_, i) => opt(String(i), i === 0));
        expect(validateQuestion({ questionText: 'Q', options: seven }).options).toMatch(/between 2 and 6/);
    });

    it('requires non-empty option text', () => {
        expect(validateQuestion({ questionText: 'Q', options: [opt('a', true), opt('')] }).options).toMatch(/cannot be empty/);
    });

    it('requires exactly one correct option', () => {
        expect(validateQuestion({ questionText: 'Q', options: [opt('a'), opt('b')] }).options).toMatch(/exactly one/);
        expect(validateQuestion({ questionText: 'Q', options: [opt('a', true), opt('b', true)] }).options).toMatch(/exactly one/);
    });
});
