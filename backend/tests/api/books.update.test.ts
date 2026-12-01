import '../helpers/test-db.ts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.ts';

// Response validation is on (NODE_ENV=test), so every response here is also checked against the
// contract; a response that breaks it becomes a 500 and fails these tests.
const app = createApp();

const MSG = {
  validation: 'Проверьте введённые данные.',
  statusInvalid: 'Выберите статус из списка.',
  bookNotFound: 'Книга не найдена.',
};

async function createBook(): Promise<{ id: string; createdAt: string }> {
  const res = await request(app)
    .post('/api/books')
    .send({ title: 'Дюна', author: 'Фрэнк Герберт' })
    .expect(201);
  return res.body as { id: string; createdAt: string };
}

const patch = (id: string, body: unknown) =>
  request(app)
    .patch(`/api/books/${id}`)
    .send(body as object);

describe('PATCH /api/books/{id}', () => {
  it('changes the status: 200 with the updated Book', async () => {
    const created = await createBook();

    const res = await patch(created.id, { status: 'reading' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: created.id,
      title: 'Дюна',
      author: 'Фрэнк Герберт',
      status: 'reading',
      createdAt: created.createdAt,
    });
  });

  it('returns 200 with the stored book when the status is the current one', async () => {
    const created = await createBook();
    const first = await patch(created.id, { status: 'reading' }).expect(200);

    const res = await patch(created.id, { status: 'reading' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(first.body);
  });

  it('returns 404 BOOK_NOT_FOUND for a valid id that does not exist', async () => {
    const res = await patch('000000000000000000000000', { status: 'reading' });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ code: 'BOOK_NOT_FOUND', message: MSG.bookNotFound });
  });

  it('returns 400 for an id that is not an ObjectId', async () => {
    const res = await patch('abc', { status: 'reading' });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'VALIDATION_ERROR', message: MSG.validation });
  });

  it('returns 400 with a status detail for status "done"', async () => {
    const { id } = await createBook();

    const res = await patch(id, { status: 'done' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      code: 'VALIDATION_ERROR',
      message: MSG.validation,
      details: [{ field: 'status', message: MSG.statusInvalid }],
    });
  });

  it('returns 400 when status is missing', async () => {
    const { id } = await createBook();

    const res = await patch(id, {});

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'VALIDATION_ERROR', message: MSG.validation });
  });

  it('returns 400 for an extra field such as title and does not change the book', async () => {
    const { id } = await createBook();

    const res = await patch(id, { status: 'read', title: 'Другое название' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      code: 'VALIDATION_ERROR',
      message: MSG.validation,
      details: [{ field: 'title', message: 'Недопустимое значение.' }],
    });
    const list = await request(app).get('/api/books').expect(200);
    expect(list.body.items[0]).toMatchObject({ title: 'Дюна', status: 'want_to_read' });
  });
});
