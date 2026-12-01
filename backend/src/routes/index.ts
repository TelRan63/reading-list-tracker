import { Router } from 'express';
import { booksRouter } from './books.routes.ts';

/** The /api router. */
export const apiRouter = Router();

apiRouter.use(booksRouter);
