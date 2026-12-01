import { Link } from 'react-router';
import { BookList } from '../components/book-list.tsx';
import { useListBooksQuery } from '../store/books-api.ts';

export function BookListPage() {
  const { data, isLoading, isError } = useListBooksQuery(undefined);

  return (
    <main>
      <h1>Мой список книг</h1>
      <p>
        <Link to="/books/new">Добавить книгу</Link>
      </p>
      {isLoading ? <p role="status">Загрузка…</p> : null}
      {isError ? (
        <p role="alert">Не удалось загрузить список. Попробуйте обновить страницу.</p>
      ) : null}
      {data ? <BookList books={data.items} /> : null}
    </main>
  );
}
