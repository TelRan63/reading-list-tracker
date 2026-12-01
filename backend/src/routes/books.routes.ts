// HTTP only: read the validated request, call the service, send the response (constitution VI).
// Express 5 passes rejected promises from handlers to the error handler.
import type { BookStatus, CreateBookRequest, UpdateBookStatusRequest } from '@reading-list/shared';
import { Router } from 'express';
import { createBook, listBooks, updateBookStatus } from '../services/book.service.ts';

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

booksRouter.patch('/books/:id', async (req, res) => {
  // The validator has already checked the id pattern and that the body is exactly { status }.
  const { status } = req.body as UpdateBookStatusRequest;
  res.status(200).json(await updateBookStatus(req.params.id, status));
});
