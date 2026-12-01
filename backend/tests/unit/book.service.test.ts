import '../helpers/test-db.ts';
import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/errors/app-error.ts';
import { BookModel } from '../../src/models/book.model.ts';
import { createBook, listBooks, updateBookStatus } from '../../src/services/book.service.ts';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

describe('createBook', () => {
  it('trims values, applies the default status, saves, and returns a Book DTO', async () => {
    const book = await createBook({ title: '  Дюна ', author: ' Фрэнк Герберт ' });

    expect(book).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{24}$/),
      title: 'Дюна',
      author: 'Фрэнк Герберт',
      status: 'want_to_read',
      createdAt: expect.stringMatching(ISO_DATE),
      updatedAt: expect.stringMatching(ISO_DATE),
    });
    expect(await BookModel.countDocuments()).toBe(1);
  });

  it('throws a 400 VALIDATION_ERROR with all details and saves nothing', async () => {
    const attempt = createBook({ title: '   ', author: 'б'.repeat(101) });

    await expect(attempt).rejects.toBeInstanceOf(AppError);
    await expect(attempt).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
      details: [
        { field: 'title', message: 'Укажите название книги.' },
        { field: 'author', message: 'Имя автора не может быть длиннее 100 символов.' },
      ],
    });
    expect(await BookModel.countDocuments()).toBe(0);
  });

  it('saves two books with the same title and author', async () => {
    await createBook({ title: 'Дюна', author: 'Фрэнк Герберт' });
    await createBook({ title: 'Дюна', author: 'Фрэнк Герберт' });

    expect(await BookModel.countDocuments()).toBe(2);
  });
});

describe('listBooks (BR-9)', () => {
  it('returns an empty list when there are no books', async () => {
    expect(await listBooks()).toEqual([]);
  });

  it('returns all books, newest first', async () => {
    await BookModel.create({ title: 'Первая', author: 'А', createdAt: new Date('2026-01-01') });
    await BookModel.create({ title: 'Третья', author: 'В', createdAt: new Date('2026-03-01') });
    await BookModel.create({ title: 'Вторая', author: 'Б', createdAt: new Date('2026-02-01') });

    expect((await listBooks()).map((book) => book.title)).toEqual(['Третья', 'Вторая', 'Первая']);
  });

  it('orders books with the same createdAt by id, newest id first', async () => {
    const createdAt = new Date('2026-05-05T10:00:00.000Z');
    const older = await BookModel.create({ title: 'Раньше', author: 'А', createdAt });
    const newer = await BookModel.create({ title: 'Позже', author: 'Б', createdAt });
    expect(String(newer._id) > String(older._id)).toBe(true);

    expect((await listBooks()).map((book) => book.title)).toEqual(['Позже', 'Раньше']);
  });
});

describe('listBooks with a status filter (BR-10)', () => {
  async function seed() {
    await BookModel.create({
      title: 'Хочу 1',
      author: 'А',
      status: 'want_to_read',
      createdAt: new Date('2026-01-01'),
    });
    await BookModel.create({
      title: 'Читаю 1',
      author: 'А',
      status: 'reading',
      createdAt: new Date('2026-01-02'),
    });
    await BookModel.create({
      title: 'Хочу 2',
      author: 'А',
      status: 'want_to_read',
      createdAt: new Date('2026-01-03'),
    });
    await BookModel.create({
      title: 'Читаю 2',
      author: 'А',
      status: 'reading',
      createdAt: new Date('2026-01-04'),
    });
  }

  it('returns only books with the given status, still newest first', async () => {
    await seed();

    expect((await listBooks({ status: 'reading' })).map((book) => book.title)).toEqual([
      'Читаю 2',
      'Читаю 1',
    ]);
  });

  it('returns an empty list, not an error, when no book has the status', async () => {
    await seed();

    expect(await listBooks({ status: 'read' })).toEqual([]);
  });

  it('returns all books when no status is given', async () => {
    await seed();

    expect(await listBooks({})).toHaveLength(4);
  });
});

describe('updateBookStatus (FR-012, FR-016, BR-12)', () => {
  const OLD_DATE = new Date('2026-01-01T00:00:00.000Z');

  /** Saves a book with old timestamps, so any later write is visible in updatedAt. */
  async function seedOldBook() {
    const doc = new BookModel({
      title: 'Дюна',
      author: 'Фрэнк Герберт',
      status: 'want_to_read',
      createdAt: OLD_DATE,
      updatedAt: OLD_DATE,
    });
    await doc.save({ timestamps: false });
    return String(doc._id);
  }

  it('changes the status, keeps title, author, createdAt, and changes updatedAt', async () => {
    const id = await seedOldBook();

    const book = await updateBookStatus(id, 'reading');

    expect(book).toMatchObject({
      id,
      title: 'Дюна',
      author: 'Фрэнк Герберт',
      status: 'reading',
      createdAt: OLD_DATE.toISOString(),
    });
    expect(book.updatedAt).not.toBe(OLD_DATE.toISOString());
    expect((await BookModel.findById(id))?.status).toBe('reading');
  });

  it('writes nothing when the status is the current one and returns the stored book', async () => {
    const id = await seedOldBook();

    const book = await updateBookStatus(id, 'want_to_read');

    expect(book).toEqual({
      id,
      title: 'Дюна',
      author: 'Фрэнк Герберт',
      status: 'want_to_read',
      createdAt: OLD_DATE.toISOString(),
      updatedAt: OLD_DATE.toISOString(),
    });
    expect((await BookModel.findById(id))?.updatedAt.toISOString()).toBe(OLD_DATE.toISOString());
  });

  it('keeps the last of two updates in a row (FR-016)', async () => {
    const id = await seedOldBook();

    await updateBookStatus(id, 'reading');
    const book = await updateBookStatus(id, 'read');

    expect(book.status).toBe('read');
    expect((await BookModel.findById(id))?.status).toBe('read');
  });

  it('throws a 404 BOOK_NOT_FOUND for a valid id that does not exist (BR-12)', async () => {
    const attempt = updateBookStatus('000000000000000000000000', 'reading');

    await expect(attempt).rejects.toBeInstanceOf(AppError);
    await expect(attempt).rejects.toMatchObject({
      code: 'BOOK_NOT_FOUND',
      status: 404,
      message: 'Книга не найдена.',
    });
  });

  it('does not change the list order (BR-9)', async () => {
    await BookModel.create({ title: 'Первая', author: 'А', createdAt: new Date('2026-01-01') });
    const middle = await BookModel.create({
      title: 'Вторая',
      author: 'Б',
      createdAt: new Date('2026-02-01'),
    });
    await BookModel.create({ title: 'Третья', author: 'В', createdAt: new Date('2026-03-01') });

    await updateBookStatus(String(middle._id), 'read');

    expect((await listBooks()).map((book) => book.title)).toEqual(['Третья', 'Вторая', 'Первая']);
  });
});
