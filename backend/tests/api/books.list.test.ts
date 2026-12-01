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

describe('GET /api/books?status=', () => {
  async function seed() {
    const books = [
      { title: 'Хочу', author: 'А', status: 'want_to_read' },
      { title: 'Читаю 1', author: 'А', status: 'reading' },
      { title: 'Читаю 2', author: 'А', status: 'reading' },
    ];
    for (const book of books) {
      await request(app).post('/api/books').send(book).expect(201);
    }
  }

  it('returns only books with the given status', async () => {
    await seed();

    const res = await request(app).get('/api/books?status=reading');

    expect(res.status).toBe(200);
    expect(res.body.items.map((book: { title: string }) => book.title)).toEqual([
      'Читаю 2',
      'Читаю 1',
    ]);
  });

  it('returns 200 with an empty list when nothing matches', async () => {
    await seed();

    const res = await request(app).get('/api/books?status=read');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ items: [] });
  });

  it('rejects an unknown status with 400 and a status detail', async () => {
    const res = await request(app).get('/api/books?status=unknown');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Проверьте введённые данные.',
      details: [{ field: 'status', message: 'Выберите статус из списка.' }],
    });
  });

  it('rejects an operator in the query (status[$ne]=read) with 400', async () => {
    const res = await request(app).get('/api/books?status[$ne]=read');

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an unknown query parameter with 400', async () => {
    const res = await request(app).get('/api/books?sort=title');

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });
});
