import '@testing-library/jest-dom/vitest';

// jsdom has no layout, so there is never a size change to report.
globalThis.ResizeObserver ??= class {
  observe(): void {
    return;
  }
  unobserve(): void {
    return;
  }
  disconnect(): void {
    return;
  }
};
