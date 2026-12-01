// The add-book form. It shows the draft and errors from the addBookForm slice, runs the
// client-side rules from lib/book-form.ts on submit, and passes only a valid request on.
import type { BookStatus, CreateBookRequest } from '@reading-list/shared';
import { useId, type FormEvent } from 'react';
import { hasFieldErrors, toCreateBookRequest, validateBookForm } from '../lib/book-form.ts';
import { STATUS_OPTIONS } from '../lib/status.ts';
import { StatusStamp } from './status-stamp.tsx';
import {
  fieldChanged,
  selectAddBookDraft,
  selectAddBookFieldErrors,
  validationFailed,
} from '../store/add-book-form-slice.ts';
import { useAppDispatch, useAppSelector } from '../store/store.ts';

interface AddBookFormProps {
  isSaving: boolean;
  onSubmit: (request: CreateBookRequest) => void;
}

export function AddBookForm({ isSaving, onSubmit }: AddBookFormProps) {
  const dispatch = useAppDispatch();
  const draft = useAppSelector(selectAddBookDraft);
  const errors = useAppSelector(selectAddBookFieldErrors);
  const id = useId();
  const ids = {
    title: `${id}-title`,
    author: `${id}-author`,
    status: `${id}-status`,
  };

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateBookForm(draft);
    if (hasFieldErrors(found)) {
      dispatch(validationFailed(found));
      return;
    }
    onSubmit(toCreateBookRequest(draft));
  }

  /** Props that link a field to its error message for screen readers (FR-018). */
  function errorProps(field: keyof typeof ids) {
    return errors[field] ? { 'aria-invalid': true, 'aria-describedby': `${ids[field]}-error` } : {};
  }

  function errorText(field: keyof typeof ids) {
    const message = errors[field];
    return message ? (
      <p id={`${ids[field]}-error`} className="field-error">
        {message}
      </p>
    ) : null;
  }

  return (
    <form
      aria-label="Новая книга"
      className="card add-book-form"
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="field">
        <label htmlFor={ids.title}>Название</label>
        <input
          id={ids.title}
          type="text"
          value={draft.title}
          onChange={(event) =>
            dispatch(fieldChanged({ field: 'title', value: event.target.value }))
          }
          {...errorProps('title')}
        />
        {errorText('title')}
      </div>

      <div className="field">
        <label htmlFor={ids.author}>Автор</label>
        <input
          id={ids.author}
          type="text"
          value={draft.author}
          onChange={(event) =>
            dispatch(fieldChanged({ field: 'author', value: event.target.value }))
          }
          {...errorProps('author')}
        />
        {errorText('author')}
      </div>

      <div className="field field--status">
        <label htmlFor={ids.status}>Статус</label>
        <select
          id={ids.status}
          value={draft.status}
          onChange={(event) =>
            dispatch(fieldChanged({ field: 'status', value: event.target.value as BookStatus }))
          }
          {...errorProps('status')}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {/* A preview of the stamp the book will get; the select already announces the value. */}
        <StatusStamp key={draft.status} status={draft.status} decorative />
        {errorText('status')}
      </div>

      <button type="submit" className="button" disabled={isSaving}>
        {isSaving ? 'Сохранение…' : 'Сохранить'}
      </button>
    </form>
  );
}
