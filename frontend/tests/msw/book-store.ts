// In-memory list of books used by the MSW handlers, so page tests talk to a fake server that
// keeps state between requests. Seeded with the Book example from the contract.
import type { Book, BookStatus } from '@reading-list/shared';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';

interface ContractWithBookExample {
  components: { schemas: { Book: { example: Book } } };
}

function readContractExample(): Book {
  // import.meta.dirname, not new URL(): in jsdom the global URL class is not Node's, and
  // Node's fileURLToPath rejects it.
  const path = resolve(import.meta.dirname, '../../../packages/shared/openapi.yaml');
  const contract = parse(readFileSync(path, 'utf8')) as ContractWithBookExample;
  return contract.components.schemas.Book.example;
}

export const CONTRACT_BOOK_EXAMPLE: Book = readContractExample();

export interface LoggedRequest {
  method: string;
  url: URL;
}

let books: Book[] = [];
let requests: LoggedRequest[] = [];
let nextId = 1;

/** Builds a Book with a unique 24-hex id; fields can be overridden. */
export function makeBook(fields: Partial<Book> = {}): Book {
  const now = new Date().toISOString();
  const id = (nextId++).toString(16).padStart(24, '0');
  return {
    id,
    title: 'Книга',
    author: 'Автор',
    status: 'want_to_read',
    createdAt: now,
    updatedAt: now,
    ...fields,
  };
}

export const bookStore = {
  /** Replaces all books (newest first). With no argument, holds only the contract example. */
  reset(next: Book[] = [CONTRACT_BOOK_EXAMPLE]): void {
    books = next.map((book) => ({ ...book }));
    requests = [];
  },
  all(): Book[] {
    return books.map((book) => ({ ...book }));
  },
  /** Adds a book at the top, as the newest one. */
  add(book: Book): void {
    books = [{ ...book }, ...books];
  },
  /**
   * Changes a book's status in place: its position and createdAt stay the same. updatedAt moves
   * forward only when the status really changes. Returns the stored book, or null for an unknown id.
   */
  updateStatus(id: string, status: BookStatus): Book | null {
    const index = books.findIndex((book) => book.id === id);
    const current = books[index];
    if (current === undefined) return null;
    if (current.status === status) return { ...current };
    // At least 1 ms later than before, so the change is visible even within the same millisecond.
    const updatedAt = new Date(
      Math.max(Date.now(), Date.parse(current.updatedAt) + 1),
    ).toISOString();
    const updated: Book = { ...current, status, updatedAt };
    books = books.map((book, position) => (position === index ? updated : book));
    return { ...updated };
  },
  log(request: LoggedRequest): void {
    requests.push(request);
  },
  /** GET /api/books requests for one filter value (null means no filter, that is "Все"). */
  listRequests(status: string | null): LoggedRequest[] {
    return requests.filter(
      (request) => request.method === 'GET' && request.url.searchParams.get('status') === status,
    );
  },
  /** Requests the handlers received, optionally only one method. */
  requests(method?: string): LoggedRequest[] {
    return method ? requests.filter((request) => request.method === method) : [...requests];
  },
};

bookStore.reset();
