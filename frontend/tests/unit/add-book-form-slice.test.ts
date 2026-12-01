import { describe, expect, it } from 'vitest';
import {
  addBookFormSlice,
  fieldChanged,
  saveSucceeded,
  selectAddBookDraft,
  selectAddBookFieldErrors,
  serverValidationFailed,
  validationFailed,
} from '../../src/store/add-book-form-slice.ts';

const reducer = addBookFormSlice.reducer;
const initial = reducer(undefined, { type: 'init' });

describe('addBookForm slice (data-model.md BR-13)', () => {
  it('starts with an empty draft, the default status, and no errors', () => {
    expect(initial).toEqual({ title: '', author: '', status: 'want_to_read', fieldErrors: {} });
  });

  it('updates a field and clears only that field’s error', () => {
    const withErrors = reducer(initial, validationFailed({ title: 'e1', author: 'e2' }));
    const next = reducer(withErrors, fieldChanged({ field: 'title', value: 'Дюна' }));

    expect(next.title).toBe('Дюна');
    expect(next.fieldErrors).toEqual({ author: 'e2' });
  });

  it('updates the status', () => {
    expect(reducer(initial, fieldChanged({ field: 'status', value: 'read' })).status).toBe('read');
  });

  it('sets the errors of a failed validation and keeps the draft', () => {
    const draft = reducer(initial, fieldChanged({ field: 'author', value: 'Автор' }));
    const next = reducer(draft, validationFailed({ title: 'Укажите название книги.' }));

    expect(next).toEqual({ ...draft, fieldErrors: { title: 'Укажите название книги.' } });
  });

  it('sets the errors of a VALIDATION_ERROR response and keeps the draft', () => {
    const draft = reducer(initial, fieldChanged({ field: 'title', value: 'Дюна' }));
    const next = reducer(draft, serverValidationFailed({ title: 'Ошибка сервера' }));

    expect(next.title).toBe('Дюна');
    expect(next.fieldErrors).toEqual({ title: 'Ошибка сервера' });
  });

  it('replaces old errors with the new ones', () => {
    const first = reducer(initial, validationFailed({ title: 'a', author: 'b' }));
    expect(reducer(first, validationFailed({ author: 'c' })).fieldErrors).toEqual({ author: 'c' });
  });

  it('resets the draft after a successful save', () => {
    let state = reducer(initial, fieldChanged({ field: 'title', value: 'Дюна' }));
    state = reducer(state, fieldChanged({ field: 'status', value: 'reading' }));

    expect(reducer(state, saveSucceeded())).toEqual(initial);
  });

  it('selects the draft and the errors from the root state', () => {
    const slice = reducer(initial, validationFailed({ title: 'e' }));
    const root = { addBookForm: slice };

    expect(selectAddBookDraft(root)).toEqual({ title: '', author: '', status: 'want_to_read' });
    expect(selectAddBookDraft(root)).toBe(selectAddBookDraft(root));
    expect(selectAddBookFieldErrors(root)).toEqual({ title: 'e' });
  });
});
