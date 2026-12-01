import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { bookStore } from './msw/book-store.ts';
import { server } from './msw/server.ts';

// Any request without a handler fails the test, so no test silently reaches a real network.
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

afterEach(() => {
  // Vitest globals are off, so Testing Library cannot clean up by itself.
  cleanup();
  server.resetHandlers();
  bookStore.reset();
});

afterAll(() => server.close());
