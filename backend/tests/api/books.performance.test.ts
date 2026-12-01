import '../helpers/test-db.ts';
import { BOOK_STATUSES } from '@reading-list/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.ts';
import { BookModel } from '../../src/models/book.model.ts';

const app = createApp();
const BOOK_COUNT = 500;

describe('GET /api/books with 500 books (SC-003)', () => {
  it('returns the filtered books in under 1000 ms', async () => {
    // Spread the books evenly over the three statuses, with distinct creation times.
    const start = Date.UTC(2026, 0, 1);
    await BookModel.insertMany(
      Array.from({ length: BOOK_COUNT }, (_, index) => ({
        title: `Книга ${index}`,
        author: `Автор ${index}`,
        status: BOOK_STATUSES[index % BOOK_STATUSES.length],
        createdAt: new Date(start + index * 60_000),
      })),
    );
    const expected = await BookModel.countDocuments({ status: 'reading' });

    const begin = performance.now();
    const res = await request(app).get('/api/books?status=reading');
    const elapsed = performance.now() - begin;

    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(expected);
    expect(res.body.items.every((book: { status: string }) => book.status === 'reading')).toBe(
      true,
    );
    expect(elapsed).toBeLessThan(1000);
  });
});
