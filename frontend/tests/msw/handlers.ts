// MSW request handlers that act like the backend described by the contract. The validation here
// is written separately from the frontend's own validation on purpose, so tests do not check the
// frontend against itself.
import type { Book, BookStatus, ErrorDetail, ErrorResponse } from '@reading-list/shared';
import { delay, http, HttpResponse, type RequestHandler } from 'msw';
import { bookStore, makeBook } from './book-store.ts';

const BOOKS_URL = '*/api/books';
const STATUSES: readonly string[] = ['want_to_read', 'reading', 'read'];

function validationError(details: ErrorDetail[]): ErrorResponse {
  return { code: 'VALIDATION_ERROR', message: 'Проверьте введённые данные.', details };
}

/** Same rules as the backend (data-model.md BR-1…BR-8). */
function createFromBody(body: Record<string, unknown>): Book | ErrorResponse {
  const details: ErrorDetail[] = [];
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const author = typeof body.author === 'string' ? body.author.trim() : '';
  if (!title) details.push({ field: 'title', message: 'Укажите название книги.' });
  else if (title.length > 200)
    details.push({ field: 'title', message: 'Название книги не может быть длиннее 200 символов.' });
  if (!author) details.push({ field: 'author', message: 'Укажите автора книги.' });
  else if (author.length > 100)
    details.push({ field: 'author', message: 'Имя автора не может быть длиннее 100 символов.' });
  const status = body.status ?? 'want_to_read';
  if (typeof status !== 'string' || !STATUSES.includes(status))
    details.push({ field: 'status', message: 'Выберите статус из списка.' });

  if (details.length > 0) return validationError(details);
  return makeBook({ title, author, status: status as BookStatus });
}

async function handleCreate(request: Request) {
  const result = createFromBody((await request.json()) as Record<string, unknown>);
  if ('code' in result) return HttpResponse.json(result, { status: 400 });
  bookStore.add(result);
  return HttpResponse.json(result, {
    status: 201,
    headers: { Location: `/api/books/${result.id}` },
  });
}

export const handlers: RequestHandler[] = [
  http.get(BOOKS_URL, ({ request }) => {
    const url = new URL(request.url);
    bookStore.log({ method: 'GET', url });
    const status = url.searchParams.get('status');
    if (status === null) return HttpResponse.json({ items: bookStore.all() });
    if (!STATUSES.includes(status)) {
      return HttpResponse.json(
        validationError([{ field: 'status', message: 'Выберите статус из списка.' }]),
        { status: 400 },
      );
    }
    return HttpResponse.json({ items: bookStore.all().filter((book) => book.status === status) });
  }),
  http.post(BOOKS_URL, ({ request }) => {
    bookStore.log({ method: 'POST', url: new URL(request.url) });
    return handleCreate(request);
  }),
];

/** POST /api/books fails with the given status and body (a network error when status is 0). */
export function postFailsWith(status: number, body?: ErrorResponse): RequestHandler {
  return http.post(BOOKS_URL, ({ request }) => {
    bookStore.log({ method: 'POST', url: new URL(request.url) });
    if (status === 0) return HttpResponse.error();
    return HttpResponse.json(
      body ?? { code: 'INTERNAL_ERROR', message: 'Что-то пошло не так. Попробуйте ещё раз.' },
      { status },
    );
  });
}

/** POST /api/books works, but answers only after a delay (for double-submission tests). */
export function postIsSlow(ms = 150): RequestHandler {
  return http.post(BOOKS_URL, async ({ request }) => {
    bookStore.log({ method: 'POST', url: new URL(request.url) });
    await delay(ms);
    return handleCreate(request);
  });
}
