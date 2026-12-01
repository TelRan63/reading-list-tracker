// HTTP only: read the validated request, call the service, send the response (constitution VI).
// Express 5 passes rejected promises from handlers to the error handler.
import type { BookStatus, CreateBookRequest } from '@reading-list/shared';
import { Router } from 'express';
import { createBook, listBooks } from '../services/book.service.ts';

export const booksRouter = Router();

booksRouter.get('/books', async (req, res) => {
  // The validator has already accepted `status` as one of the contract's enum values or absent.
  const status = req.query.status as BookStatus | undefined;
  res.status(200).json({ items: await listBooks({ status }) });
});

booksRouter.post('/books', async (req, res) => {
  const book = await createBook(req.body as CreateBookRequest);
  res.status(201).location(`/api/books/${book.id}`).json(book);
});
