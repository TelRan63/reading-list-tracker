import '../helpers/test-db.ts';
import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { BookModel } from '../../src/models/book.model.ts';

const valid = { title: 'Дюна', author: 'Фрэнк Герберт' };

async function validationErrorPaths(input: Record<string, unknown>): Promise<string[]> {
  try {
    await BookModel.create(input);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return Object.keys(error.errors).sort();
    }
    throw error;
  }
  throw new Error('Expected a validation error');
}

describe('BookModel (data-model.md Entity: Book)', () => {
  it('saves a valid book with the default status and timestamps', async () => {
    const book = await BookModel.create(valid);

    expect(book.status).toBe('want_to_read');
    expect(book.createdAt).toBeInstanceOf(Date);
    expect(book.updatedAt).toBeInstanceOf(Date);
  });

  it('trims title and author', async () => {
    const book = await BookModel.create({ title: '  Дюна ', author: ' Фрэнк Герберт  ' });

    expect(book.title).toBe('Дюна');
    expect(book.author).toBe('Фрэнк Герберт');
  });

  it('requires title and author, including text with only spaces', async () => {
    expect(await validationErrorPaths({})).toEqual(['author', 'title']);
    expect(await validationErrorPaths({ title: '   ', author: '   ' })).toEqual([
      'author',
      'title',
    ]);
  });

  it('limits title to 200 and author to 100 characters after trimming', async () => {
    await expect(
      BookModel.create({ title: ` ${'а'.repeat(200)} `, author: ` ${'б'.repeat(100)} ` }),
    ).resolves.toBeDefined();
    expect(await validationErrorPaths({ title: 'а'.repeat(201), author: 'б'.repeat(101) })).toEqual(
      ['author', 'title'],
    );
  });

  it('accepts each status code and rejects any other value', async () => {
    for (const status of ['want_to_read', 'reading', 'read']) {
      await expect(BookModel.create({ ...valid, status })).resolves.toBeDefined();
    }
    expect(await validationErrorPaths({ ...valid, status: 'Читаю' })).toEqual(['status']);
  });

  it('rejects unknown fields instead of dropping them', async () => {
    await expect(BookModel.create({ ...valid, owner: 'someone' })).rejects.toThrow(/owner/);
  });

  it('serializes to JSON with id and without _id or __v', async () => {
    const book = await BookModel.create(valid);
    const json = book.toJSON() as Record<string, unknown>;

    expect(json.id).toMatch(/^[0-9a-f]{24}$/);
    expect(json).not.toHaveProperty('_id');
    expect(json).not.toHaveProperty('__v');
    expect(json).toMatchObject({ title: 'Дюна', author: 'Фрэнк Герберт', status: 'want_to_read' });
  });
});
