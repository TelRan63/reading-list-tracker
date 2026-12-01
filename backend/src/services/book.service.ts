// Book use cases. The only module that works with BookModel; routes call these functions.
import type { Book, CreateBookRequest } from '@reading-list/shared';
import { AppError } from '../errors/app-error.ts';
import { MSG_VALIDATION } from '../errors/messages.ts';
import { BookModel, type BookDocument } from '../models/book.model.ts';
import { validateCreateBook } from './book-rules.ts';

/** BR-9: newest first; books with the same createdAt are ordered by id, newest first. */
const NEWEST_FIRST = { createdAt: -1, _id: -1 } as const;

/** Converts a stored document to the contract's Book shape (dates as ISO strings). */
function toBook(doc: BookDocument): Book {
  return {
    id: String(doc._id),
    title: doc.title,
    author: doc.author,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function createBook(input: CreateBookRequest): Promise<Book> {
  const result = validateCreateBook({ ...input });
  if (!result.ok) {
    throw new AppError('VALIDATION_ERROR', 400, MSG_VALIDATION, result.details);
  }
  return toBook(await BookModel.create(result.value));
}

export async function listBooks(): Promise<Book[]> {
  const docs = await BookModel.find().sort(NEWEST_FIRST);
  return docs.map(toBook);
}
