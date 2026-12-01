import '../helpers/test-db.ts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.ts';

// Response validation is on (NODE_ENV=test), so every response here is also checked against the
// contract; a response that breaks it becomes a 500 and fails these tests.
const app = createApp();

const MSG = {
  validation: 'Проверьте введённые данные.',
  titleRequired: 'Укажите название книги.',
  titleTooLong: 'Название книги не может быть длиннее 200 символов.',
  authorRequired: 'Укажите автора книги.',
  authorTooLong: 'Имя автора не может быть длиннее 100 символов.',
  statusInvalid: 'Выберите статус из списка.',
};

const post = (body: unknown) =>
  request(app)
    .post('/api/books')
    .send(body as object);

describe('POST /api/books', () => {
  it('creates a book: 201, Location header, and the Book in the body', async () => {
    const res = await post({
      title: 'Мастер и Маргарита',
      author: 'Михаил Булгаков',
      status: 'reading',
    });

    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/api/books/${res.body.id}`);
    expect(res.body).toMatchObject({
      title: 'Мастер и Маргарита',
      author: 'Михаил Булгаков',
      status: 'reading',
    });
  });

  it('trims title and author', async () => {
    const res = await post({ title: '  Дюна ', author: 'Фрэнк Герберт ' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ title: 'Дюна', author: 'Фрэнк Герберт' });
  });

  it('uses want_to_read when status is omitted', async () => {
    const res = await post({ title: 'Дюна', author: 'Фрэнк Герберт' });

    expect(res.body.status).toBe('want_to_read');
  });

  it.each(['want_to_read', 'reading', 'read'])('accepts status %s', async (status) => {
    expect((await post({ title: 'Дюна', author: 'Фрэнк Герберт', status })).status).toBe(201);
  });

  it('accepts a title of exactly 200 characters with outer spaces', async () => {
    const res = await post({ title: `  ${'а'.repeat(200)} `, author: 'Автор' });

    expect(res.status).toBe(201);
    expect(res.body.title).toHaveLength(200);
  });

  it.each([
    ['an empty title', { title: '', author: 'Автор' }, [['title', MSG.titleRequired]]],
    ['a title of only spaces', { title: '   ', author: 'Автор' }, [['title', MSG.titleRequired]]],
    ['a missing title', { author: 'Автор' }, [['title', MSG.titleRequired]]],
    [
      'a 201-character title',
      { title: 'а'.repeat(201), author: 'Автор' },
      [['title', MSG.titleTooLong]],
    ],
    [
      'a 1001-character title',
      { title: 'а'.repeat(1001), author: 'Автор' },
      [['title', MSG.titleTooLong]],
    ],
    [
      'a 101-character author',
      { title: 'Дюна', author: 'б'.repeat(101) },
      [['author', MSG.authorTooLong]],
    ],
    [
      'an empty title and an empty author',
      { title: '', author: '  ' },
      [
        ['title', MSG.titleRequired],
        ['author', MSG.authorRequired],
      ],
    ],
    [
      'an empty title and a 101-character author (BR-6)',
      { title: ' ', author: 'б'.repeat(101) },
      [
        ['title', MSG.titleRequired],
        ['author', MSG.authorTooLong],
      ],
    ],
    [
      'status "done"',
      { title: 'Дюна', author: 'Автор', status: 'done' },
      [['status', MSG.statusInvalid]],
    ],
    ['status ""', { title: 'Дюна', author: 'Автор', status: '' }, [['status', MSG.statusInvalid]]],
    [
      'status "Читаю"',
      { title: 'Дюна', author: 'Автор', status: 'Читаю' },
      [['status', MSG.statusInvalid]],
    ],
  ])('rejects %s with 400 and Russian messages', async (_label, body, expected) => {
    const res = await post(body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      code: 'VALIDATION_ERROR',
      message: MSG.validation,
      details: expected.map(([field, message]) => ({ field, message })),
    });
  });
});
