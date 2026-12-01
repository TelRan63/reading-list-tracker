// Application routes. Pages are named components imported directly; React.lazy is not used
// because it needs default exports (constitution VI). User stories add "/" and "/books/new".
import { createBrowserRouter, type RouteObject } from 'react-router';
import { NotFoundPage } from './pages/not-found-page.tsx';

export const routes: RouteObject[] = [{ path: '*', element: <NotFoundPage /> }];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
