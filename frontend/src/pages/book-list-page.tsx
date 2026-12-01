import { Link } from 'react-router';
import { BookList } from '../components/book-list.tsx';
import { StatusFilter } from '../components/status-filter.tsx';
import { useStatusFilter } from '../hooks/use-status-filter.ts';
import { statusLabel } from '../lib/status.ts';
import { useListBooksQuery } from '../store/books-api.ts';

export function BookListPage() {
  const [filter, setFilter] = useStatusFilter();
  // Loaded again on every filter change and every return to this page, so changes by other
  // people appear after the user's own action (FR-013).
  const { currentData, isFetching, isError } = useListBooksQuery(filter ?? undefined, {
    refetchOnMountOrArgChange: true,
  });
  // currentData belongs to the current filter only, so books from the previous filter are never
  // shown under the new one.
  const books = currentData?.items;

  return (
    <main>
      <h1>Мой список книг</h1>
      <p>
        <Link to="/books/new">Добавить книгу</Link>
      </p>
      <StatusFilter value={filter} onChange={setFilter} />

      {isError ? (
        <p role="alert">Не удалось загрузить список. Попробуйте обновить страницу.</p>
      ) : null}
      {!books && isFetching ? <p role="status">Загрузка…</p> : null}

      {books && books.length === 0 && filter === null ? (
        <p role="status">
          Список пуст. <Link to="/books/new">Добавить первую книгу</Link>
        </p>
      ) : null}
      {books && books.length === 0 && filter !== null ? (
        <p role="status">Нет книг со статусом «{statusLabel(filter)}».</p>
      ) : null}
      {books && books.length > 0 ? <BookList books={books} /> : null}
    </main>
  );
}
