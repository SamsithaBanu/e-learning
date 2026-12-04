import { describe, expect, it } from 'vitest';
import { formatDuration, initials, plural } from './format';

describe('formatDuration', () => {
    it('formats seconds as mm:ss or h:mm:ss', () => {
        expect(formatDuration(0)).toBe('00:00');
        expect(formatDuration(65)).toBe('01:05');
        expect(formatDuration(3725)).toBe('1:02:05');
    });

    it('never shows negative time', () => {
        expect(formatDuration(-10)).toBe('00:00');
    });
});

describe('initials', () => {
    it('takes up to two initials', () => {
        expect(initials('jane mary doe')).toBe('JM');
        expect(initials('Admin')).toBe('A');
        expect(initials('')).toBe('?');
    });
});

describe('plural', () => {
    it('adds an s except for exactly one', () => {
        expect(plural(1, 'question')).toBe('1 question');
        expect(plural(0, 'question')).toBe('0 questions');
        expect(plural(3, 'question')).toBe('3 questions');
    });
});
