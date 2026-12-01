import { describe, expect, it } from 'vitest';
import { validateCreateBook } from '../../src/services/book-rules.ts';

// Texts from data-model.md "Messages".
const TITLE_REQUIRED = 'Укажите название книги.';
const TITLE_TOO_LONG = 'Название книги не может быть длиннее 200 символов.';
const AUTHOR_REQUIRED = 'Укажите автора книги.';
const AUTHOR_TOO_LONG = 'Имя автора не может быть длиннее 100 символов.';
const STATUS_INVALID = 'Выберите статус из списка.';

const valid = { title: 'Дюна', author: 'Фрэнк Герберт' };

function errorsOf(input: Record<string, unknown>) {
  const result = validateCreateBook(input);
  if (result.ok) throw new Error('Expected validation to fail');
  return result.details;
}

function valueOf(input: Record<string, unknown>) {
  const result = validateCreateBook(input);
  if (!result.ok) throw new Error(`Expected validation to pass: ${JSON.stringify(result.details)}`);
  return result.value;
}

describe('validateCreateBook (data-model.md BR-1…BR-8)', () => {
  describe('BR-1: trimming', () => {
    it('removes leading and trailing spaces from title and author', () => {
      expect(valueOf({ title: '  Дюна ', author: '\tФрэнк Герберт\n' })).toMatchObject(valid);
    });

    it('keeps inner spaces', () => {
      expect(valueOf({ ...valid, title: 'Война  и мир' }).title).toBe('Война  и мир');
    });
  });

  describe('BR-2: title is required', () => {
    it('accepts a non-empty title', () => {
      expect(valueOf(valid).title).toBe('Дюна');
    });

    it.each([
      ['empty', ''],
      ['only spaces', '   '],
      ['missing', undefined],
      ['not a string', 42],
    ])('rejects a title that is %s', (_label, title) => {
      expect(errorsOf({ ...valid, title })).toEqual([{ field: 'title', message: TITLE_REQUIRED }]);
    });
  });

  describe('BR-3: title is at most 200 characters after trimming', () => {
    it('accepts exactly 200 characters, also with outer spaces', () => {
      expect(valueOf({ ...valid, title: ` ${'а'.repeat(200)}  ` }).title).toHaveLength(200);
    });

    it('rejects 201 characters with a message that states the limit', () => {
      expect(errorsOf({ ...valid, title: 'а'.repeat(201) })).toEqual([
        { field: 'title', message: TITLE_TOO_LONG },
      ]);
    });
  });

  describe('BR-4: author is required', () => {
    it.each([
      ['empty', ''],
      ['only spaces', '   '],
      ['missing', undefined],
    ])('rejects an author that is %s', (_label, author) => {
      expect(errorsOf({ ...valid, author })).toEqual([
        { field: 'author', message: AUTHOR_REQUIRED },
      ]);
    });
  });

  describe('BR-5: author is at most 100 characters after trimming', () => {
    it('accepts exactly 100 characters', () => {
      expect(valueOf({ ...valid, author: 'б'.repeat(100) }).author).toHaveLength(100);
    });

    it('rejects 101 characters with a message that states the limit', () => {
      expect(errorsOf({ ...valid, author: 'б'.repeat(101) })).toEqual([
        { field: 'author', message: AUTHOR_TOO_LONG },
      ]);
    });
  });

  describe('BR-6: all field errors are reported together', () => {
    it('reports empty title and empty author together', () => {
      expect(errorsOf({ title: '', author: ' ' })).toEqual([
        { field: 'title', message: TITLE_REQUIRED },
        { field: 'author', message: AUTHOR_REQUIRED },
      ]);
    });

    it('reports an empty title and a too-long author together', () => {
      expect(errorsOf({ title: '  ', author: 'б'.repeat(101), status: 'done' })).toEqual([
        { field: 'title', message: TITLE_REQUIRED },
        { field: 'author', message: AUTHOR_TOO_LONG },
        { field: 'status', message: STATUS_INVALID },
      ]);
    });
  });

  describe('BR-7: status defaults to want_to_read', () => {
    it('uses want_to_read when status is missing', () => {
      expect(valueOf(valid).status).toBe('want_to_read');
    });

    it('keeps a given status', () => {
      expect(valueOf({ ...valid, status: 'reading' }).status).toBe('reading');
    });
  });

  describe('BR-8: status must be one of the three codes', () => {
    it.each(['want_to_read', 'reading', 'read'])('accepts %s', (status) => {
      expect(valueOf({ ...valid, status }).status).toBe(status);
    });

    it.each(['done', '', 'Читаю', null])('rejects %j', (status) => {
      expect(errorsOf({ ...valid, status })).toEqual([
        { field: 'status', message: STATUS_INVALID },
      ]);
    });
  });

  it('keeps Cyrillic, Latin, digits, and punctuation exactly as entered', () => {
    const title = 'Гарри Поттер и философский камень (Harry Potter #1): «Издание 2-е»!';
    expect(valueOf({ ...valid, title }).title).toBe(title);
  });
});
