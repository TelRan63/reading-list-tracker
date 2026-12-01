// SC-003: after the user selects a filter, the matching books are shown in under 1 second.
// jsdom is slower than a real browser, so passing here is a safe upper bound for the real app.
import type { Book, BookStatus } from '@reading-list/shared';
import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { bookStore, makeBook } from '../msw/book-store.ts';
import { renderRoute } from '../render-with-providers.tsx';

const BOOK_COUNT = 500;
const STATUSES: readonly BookStatus[] = ['want_to_read', 'reading', 'read'];
const LIMIT_MS = 1000;

/** 500 books with unique titles, the statuses taking turns. */
function seedBooks(): Book[] {
  const books = Array.from({ length: BOOK_COUNT }, (_, index) =>
    makeBook({ title: `Книга ${index + 1}`, status: STATUSES[index % STATUSES.length] }),
  );
  bookStore.reset(books);
  return books;
}

/**
 * Titles shown in the list, in order. Plain DOM queries, not role queries: role queries over 500
 * items are slow in jsdom, and that cost belongs to the test, not to the page being measured.
 */
function shownTitles(): (string | null)[] {
  const list = document.querySelector('ul[aria-label="Список книг"]');
  return list
    ? Array.from(
        list.querySelectorAll(':scope > li .book-item__title'),
        (title) => title.textContent,
      )
    : [];
}

describe('BookListPage performance (SC-003)', () => {
  it(`shows exactly the "reading" books within ${LIMIT_MS} ms of selecting "Читаю" with ${BOOK_COUNT} books`, async () => {
    const books = seedBooks();
    const expected = books.filter((book) => book.status === 'reading').map((book) => book.title);
    const { user } = renderRoute('/');
    await waitFor(() => expect(shownTitles()).toHaveLength(BOOK_COUNT), { timeout: 10_000 });

    // Found before the timer starts: a role query over 500 books takes about 1 s in jsdom, and
    // that is the test's own cost, not the time the user waits.
    const readingFilter = screen.getByRole('radio', { name: 'Читаю' });

    const start = performance.now();
    await user.click(readingFilter);
    await waitFor(() => expect(shownTitles()).toEqual(expected), { timeout: 5_000 });
    const elapsed = performance.now() - start;

    console.info(
      `SC-003: ${expected.length} of ${BOOK_COUNT} books shown in ${elapsed.toFixed(0)} ms`,
    );
    expect(elapsed).toBeLessThan(LIMIT_MS);
  }, 20_000);
});
