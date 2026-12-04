import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
    vi.clearAllMocks();
});

class ResizeObserverStub {
    observe() { }
    unobserve() { }
    disconnect() { }
}
globalThis.ResizeObserver ??= ResizeObserverStub;
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => { };
Element.prototype.scrollIntoView ??= () => { };
window.matchMedia ??= () => ({
    matches: false,
    addListener() { },
    removeListener() { },
    addEventListener() { },
    removeEventListener() { },
    dispatchEvent: () => false,
});
