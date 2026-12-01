import type { Book } from '@reading-list/shared';
import { BookItem } from './book-item.tsx';

interface BookListProps {
  books: readonly Book[];
}

export function BookList({ books }: BookListProps) {
  return (
    <ul aria-label="Список книг" className="book-list">
      {books.map((book) => (
        <BookItem key={book.id} book={book} />
      ))}
    </ul>
  );
}
