import '../helpers/test-db.ts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.ts';

const app = createApp();

describe('GET /api/books', () => {
  it('returns an empty list when there are no books', async () => {
    const res = await request(app).get('/api/books');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ items: [] });
  });

  it('returns all books, newest first; every item conforms to the Book schema', async () => {
    for (const title of ['Первая', 'Вторая', 'Третья']) {
      await request(app).post('/api/books').send({ title, author: 'Автор' }).expect(201);
    }

    const res = await request(app).get('/api/books');

    // Response validation (test mode) already rejects an item that breaks the Book schema.
    expect(res.status).toBe(200);
    expect(res.body.items.map((book: { title: string }) => book.title)).toEqual([
      'Третья',
      'Вторая',
      'Первая',
    ]);
  });
});
