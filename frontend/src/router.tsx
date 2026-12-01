// Application routes. Pages are named components imported directly; React.lazy is not used
// because it needs default exports (constitution VI).
import { createBrowserRouter, type RouteObject } from 'react-router';
import { AddBookPage } from './pages/add-book-page.tsx';
import { BookListPage } from './pages/book-list-page.tsx';
import { NotFoundPage } from './pages/not-found-page.tsx';

export const routes: RouteObject[] = [
  { path: '/', element: <BookListPage /> },
  { path: '/books/new', element: <AddBookPage /> },
  { path: '*', element: <NotFoundPage /> },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
