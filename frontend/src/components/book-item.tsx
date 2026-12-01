import type { Book, BookStatus } from '@reading-list/shared';
import { useId } from 'react';
import { MSG_STATUS_CHANGE_FAILED } from '../lib/api-errors.ts';
import { STATUS_OPTIONS, statusLabel } from '../lib/status.ts';
import { useUpdateBookStatusMutation } from '../store/books-api.ts';

interface BookItemProps {
  book: Book;
}

/** One book in the list. React escapes the text, so user input is shown as plain text. */
export function BookItem({ book }: BookItemProps) {
  const [updateBookStatus, { isLoading, isError, reset }] = useUpdateBookStatusMutation();
  const id = useId();
  const selectId = `${id}-status`;
  const errorId = `${id}-status-error`;

  function handleChange(status: BookStatus) {
    // Clear the last error before the next attempt. The new status is shown only after the
    // server confirms it and the list loads again (FR-014).
    reset();
    void updateBookStatus({ id: book.id, status });
  }

  return (
    <li className="book-item">
      <p className="book-item__title">{book.title}</p>
      <p className="book-item__author">{book.author}</p>
      <p className="book-item__status">
        Статус: <span>{statusLabel(book.status)}</span>
      </p>
      <label htmlFor={selectId}>{`Статус книги «${book.title}»`}</label>
      {/* The value is always the saved status from the props, never a local draft. */}
      <select
        id={selectId}
        value={book.status}
        disabled={isLoading}
        onChange={(event) => handleChange(event.target.value as BookStatus)}
        {...(isError ? { 'aria-describedby': errorId } : {})}
      >
        {STATUS_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {isError ? (
        <p id={errorId} role="alert" className="field-error">
          {MSG_STATUS_CHANGE_FAILED}
        </p>
      ) : null}
    </li>
  );
}
