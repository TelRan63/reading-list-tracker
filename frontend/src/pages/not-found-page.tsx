import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <main className="page page--narrow">
      <h1>Страница не найдена</h1>
      <p>
        <Link to="/">К списку книг</Link>
      </p>
    </main>
  );
}
