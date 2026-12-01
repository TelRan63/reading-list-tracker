import type { Book, BookStatus } from '@reading-list/shared';
import { useId, useState } from 'react';
import { MSG_STATUS_CHANGE_FAILED } from '../lib/api-errors.ts';
import { STATUS_OPTIONS } from '../lib/status.ts';
import { useUpdateBookStatusMutation } from '../store/books-api.ts';
import { StatusStamp } from './status-stamp.tsx';

interface BookItemProps {
  book: Book;
}

/** One book in the list. React escapes the text, so user input is shown as plain text. */
export function BookItem({ book }: BookItemProps) {
  const [updateBookStatus, { isLoading, isError, reset }] = useUpdateBookStatusMutation();
  const id = useId();
  const selectId = `${id}-status`;
  const errorId = `${id}-status-error`;
  // The stamp is pressed again only when the status changes after the card first appeared.
  const [firstStatus] = useState(book.status);
  const statusChanged = book.status !== firstStatus;

  function handleChange(status: BookStatus) {
    // Clear the last error before the next attempt. The new status is shown only after the
    // server confirms it and the list loads again (FR-014).
    reset();
    void updateBookStatus({ id: book.id, status });
  }

  return (
    <li className="book-item" data-status={book.status}>
      <div className="book-item__text">
        <p className="book-item__title">{book.title}</p>
        <p className="book-item__author">{book.author}</p>
      </div>
      <p className="book-item__status">
        <span className="visually-hidden">Статус: </span>
        <StatusStamp key={book.status} status={book.status} fresh={statusChanged} />
      </p>
      <div className="book-item__control">
        {/* Visible "Статус"; the full name "Статус книги «…»" is for screen readers (FR-018). */}
        <label htmlFor={selectId}>
          Статус<span className="visually-hidden">{` книги «${book.title}»`}</span>
        </label>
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
      </div>
      {isError ? (
        <p id={errorId} role="alert" className="field-error book-item__error">
          {MSG_STATUS_CHANGE_FAILED}
        </p>
      ) : null}
    </li>
  );
}
