// In-memory list of books used by the MSW handlers, so page tests talk to a fake server that
// keeps state between requests. Seeded with the Book example from the contract.
import type { Book } from '@reading-list/shared';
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

let books: Book[] = [];

export const bookStore = {
  /** Replaces all books. With no argument, the store holds only the contract example. */
  reset(next: Book[] = [CONTRACT_BOOK_EXAMPLE]): void {
    books = next.map((book) => ({ ...book }));
  },
  all(): Book[] {
    return books.map((book) => ({ ...book }));
  },
  set(next: Book[]): void {
    books = next;
  },
};

bookStore.reset();
