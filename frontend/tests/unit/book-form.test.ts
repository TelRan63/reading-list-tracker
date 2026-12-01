import { describe, expect, it } from 'vitest';
import {
  EMPTY_DRAFT,
  hasFieldErrors,
  toCreateBookRequest,
  validateBookForm,
} from '../../src/lib/book-form.ts';

// The same texts as the backend (data-model.md "Messages").
const TITLE_REQUIRED = 'Укажите название книги.';
const TITLE_TOO_LONG = 'Название книги не может быть длиннее 200 символов.';
const AUTHOR_REQUIRED = 'Укажите автора книги.';
const AUTHOR_TOO_LONG = 'Имя автора не может быть длиннее 100 символов.';

const valid = { title: 'Дюна', author: 'Фрэнк Герберт', status: 'want_to_read' as const };

describe('validateBookForm (BR-1…BR-6, same rules as the backend)', () => {
  it('returns no errors for a valid draft', () => {
    expect(validateBookForm(valid)).toEqual({});
    expect(hasFieldErrors(validateBookForm(valid))).toBe(false);
  });

  it.each(['', '   '])('requires a title (%j)', (title) => {
    expect(validateBookForm({ ...valid, title })).toEqual({ title: TITLE_REQUIRED });
  });

  it.each(['', '\t '])('requires an author (%j)', (author) => {
    expect(validateBookForm({ ...valid, author })).toEqual({ author: AUTHOR_REQUIRED });
  });

  it('measures the length after trimming: 200 characters with outer spaces are accepted', () => {
    expect(validateBookForm({ ...valid, title: `  ${'а'.repeat(200)} ` })).toEqual({});
  });

  it('rejects a 201-character title and a 101-character author', () => {
    expect(validateBookForm({ ...valid, title: 'а'.repeat(201), author: 'б'.repeat(101) })).toEqual(
      {
        title: TITLE_TOO_LONG,
        author: AUTHOR_TOO_LONG,
      },
    );
  });

  it('reports all errors together (BR-6)', () => {
    const errors = validateBookForm(EMPTY_DRAFT);
    expect(errors).toEqual({ title: TITLE_REQUIRED, author: AUTHOR_REQUIRED });
    expect(hasFieldErrors(errors)).toBe(true);
  });
});

describe('toCreateBookRequest', () => {
  it('trims the text and keeps the selected status (BR-1, BR-7)', () => {
    expect(
      toCreateBookRequest({ title: ' Дюна  ', author: ' Фрэнк Герберт', status: 'reading' }),
    ).toEqual({
      title: 'Дюна',
      author: 'Фрэнк Герберт',
      status: 'reading',
    });
  });

  it('starts from the default status want_to_read', () => {
    expect(EMPTY_DRAFT).toEqual({ title: '', author: '', status: 'want_to_read' });
  });
});
