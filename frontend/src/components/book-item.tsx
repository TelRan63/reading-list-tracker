import type { Book } from '@reading-list/shared';
import { statusLabel } from '../lib/status.ts';

interface BookItemProps {
  book: Book;
}

/** One book in the list. React escapes the text, so user input is shown as plain text. */
export function BookItem({ book }: BookItemProps) {
  return (
    <li className="book-item">
      <p className="book-item__title">{book.title}</p>
      <p className="book-item__author">{book.author}</p>
      <p className="book-item__status">
        Статус: <span>{statusLabel(book.status)}</span>
      </p>
    </li>
  );
}
