// Book use cases. The only module that works with BookModel; routes call these functions.
import type { Book, BookStatus, CreateBookRequest } from '@reading-list/shared';
import { AppError } from '../errors/app-error.ts';
import { MSG_BOOK_NOT_FOUND, MSG_VALIDATION } from '../errors/messages.ts';
import mongoose from 'mongoose';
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

export interface BookFilter {
  status?: BookStatus;
}

/** BR-9, BR-10: newest first; with a status, only books with that status. */
export async function listBooks(filter: BookFilter = {}): Promise<Book[]> {
  // The status is already checked against the contract enum by the request validator; the filter
  // is built from that value only, never from the raw query object (constitution V).
  const query = filter.status ? { status: filter.status } : {};
  const docs = await BookModel.find(query).sort(NEWEST_FIRST);
  return docs.map(toBook);
}

/**
 * Sets the status of one book (FR-012, BR-12). Last saved change wins, no version check
 * (FR-016, research R9). The update is one atomic call that matches only a book whose status
 * differs, so a parallel request cannot be lost between a read and a write. Setting the current
 * status writes nothing and keeps updatedAt (data-model.md "Status transitions").
 */
export async function updateBookStatus(id: string, status: BookStatus): Promise<Book> {
  // `id` and `status` are validated by the request validator. sanitizeFilter (db/connect.ts)
  // would turn our own $ne into a plain value; mongoose.trusted() exempts it. Mongoose checks
  // the trusted mark on each field's value, so it wraps only the operator object.
  const updated = await BookModel.findOneAndUpdate(
    { _id: id, status: mongoose.trusted({ $ne: status }) },
    { status },
    { new: true, runValidators: true },
  );
  if (updated) return toBook(updated);

  const current = await BookModel.findById(id);
  if (!current) {
    throw new AppError('BOOK_NOT_FOUND', 404, MSG_BOOK_NOT_FOUND);
  }
  return toBook(current);
}
